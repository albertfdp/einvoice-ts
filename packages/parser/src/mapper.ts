/**
 * The schema-driven walk that turns a parsed UBL document into an `Unchecked*` model.
 *
 * The runtime schema of `@einvoice-ts/core` decides everything: which child of an element is known,
 * which property it maps to, whether it repeats, which attributes it declares and in which order
 * siblings must appear. Anything the schema does not account for becomes a diagnostic and is
 * dropped, so a document always yields a model - a best-effort one - next to the list of what is
 * wrong with it.
 *
 * The structural rules are matched on the elements' qualified names (see `qualify`), so an
 * element in a namespace the syntax does not use never matches a rule about the UBL element of the
 * same local name. A dropped element is still walked (see `walkDropped`): the Schematron runs on
 * the XML, so it sees content the model has no place for. The walk reports what the structural
 * rules find there and records the content, so the validator's rules can evaluate it too.
 *
 * Every element the walk visits, mapped or dropped, is a {@link Frame}: a possible Schematron rule
 * context. A `UBL-SR` cap counts the elements it selects in the frame of their context element,
 * and is reported once for that frame, as the Schematron reports a failed assert once per context
 * node.
 */
import type {
  DocumentKind,
  DroppedAttribute,
  DroppedElement,
  DroppedRoot,
  Issue,
  ModelPath,
  Severity,
} from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { createIssue, fractionDigits, NS } from '@einvoice-ts/core';
import { childByQName, schemaFor } from '@einvoice-ts/core/schema';
import { XmlElement, XmlText } from '@rgrove/parse-xml';

import type { UblSrRule } from './generated/structural.generated';
import type { ElementStart, Locator } from './locations';
import type { NamespaceScope } from './namespaces';
import type { CapConditions, RequiredCap, RuleConditions } from './structural';

import {
  childScope,
  isNamespaceDeclaration,
  isUblNamespace,
  qualify,
  qualifyAttribute,
  resolveAttribute,
  resolveElement,
  XSI_NAMESPACE,
} from './namespaces';
import {
  matchCaps,
  matchCountedAttribute,
  matchForbiddenAttribute,
  matchForbiddenElement,
  matchRequiredCaps,
  ruleInfoOf,
} from './structural';

/** Diagnostics the parser raises on its own, where the specification has no rule id. */
const CODES = {
  cardinality: 'EINV-XML-CARDINALITY',
  empty: 'EINV-XML-EMPTY',
  mixedContent: 'EINV-XML-MIXED-CONTENT',
  order: 'EINV-XML-ORDER',
  unknownAttribute: 'EINV-XML-UNKNOWN-ATTRIBUTE',
  unknownElement: 'EINV-XML-UNKNOWN-ELEMENT',
} as const;

/**
 * The rule that caps the fraction digits of an amount. The validator checks it on the amounts the
 * model holds; the parser, on the amounts inside an element it dropped.
 */
const AMOUNT_DIGITS_ID = 'UBL-DT-01';

/** The code unit of `:`, which separates a prefix from a local name. */
const COLON = 0x3a;

/** The `UBL-*` families, as a rule id spells them. */
const UBL_FAMILY = /^UBL-(CR|DT|SR)-/;

/** The family the parser's own diagnostics belong to. */
const XML_FAMILY = 'xml';

/**
 * XML whitespace (space, tab, CR, LF), the only characters XPath's `normalize-space()` strips.
 * JavaScript's `\s` and `trim()` also strip `U+00A0` and other Unicode spaces, which the
 * Schematron counts as content.
 */
const XML_SPACE = '\t\n\r ';

/** The attributes of a dropped element that has none in no namespace, shared by all of them. */
const NO_ATTRIBUTES: Readonly<Record<string, string>> = Object.freeze({});

/** What one document's walk accumulates. */
interface MapperState {
  /** The child position of each aggregate's children, cached per schema node. */
  readonly childOrder: WeakMap<SchemaNode, readonly string[]>;
  /** Every diagnostic, in document order. */
  readonly diagnostics: Issue[];
  /** Every outermost element the model does not hold, with its content, in document order. */
  readonly dropped: DroppedRoot[];
  /** Every attribute in no namespace of a mapped element the model does not hold, in document order. */
  readonly droppedAttributes: DroppedAttribute[];
  /** Which document is being parsed. */
  readonly kind: DocumentKind;
  /** Offset to line and column of the source text. */
  readonly locate: Locator;
  /** Every element the walk visits, parent first, as the XPath index records it. */
  readonly starts: ElementStart[];
}

/** What the rules ask about an element when it is the parent of the element they are matched against. */
interface ParentFacts extends Omit<CapConditions, 'schemeId'> {
  /** Text of the element's `cbc:DocumentTypeCode` child, when it has one. */
  readonly documentTypeCode: string | undefined;
}

/** The facts of the document element's parent, which has none. */
const NO_FACTS: ParentFacts = {
  chargeIndicator: undefined,
  documentTypeCode: undefined,
  taxSchemeNotVat: false,
  taxSchemeVat: false,
};

/** Where an occurrence or a context element is, as a diagnostic reports it. */
interface Located {
  /** The element, whose offset the diagnostic carries. */
  readonly element: XmlElement;
  /** The model path. */
  readonly path: ModelPath;
  /** The XPath. */
  readonly xpath: string;
}

/**
 * An element as a Schematron rule context: where it is, what the rules ask about it as a parent,
 * and how many elements each `UBL-SR` cap has counted inside it so far. Every element the walk
 * visits has one, linked to its parent's, so a cap finds its context a fixed number of levels up.
 */
interface Frame extends Located {
  /** How many elements each cap has counted in this context, by rule id; created on first count. */
  counts: Map<string, number> | undefined;
  /** What the rules ask about the element as the parent of another. */
  readonly facts: ParentFacts;
  /** The frame of its parent; `undefined` for the document element. */
  readonly parent: Frame | undefined;
  /** The index of the element's record in `MapperState.starts`. */
  readonly record: number;
  /** The caps with a lower bound whose context the element is, checked when the walk leaves it. */
  readonly required: readonly RequiredCap[];
}

/** Where in the document, the model and the schema the walk currently is. */
interface ElementContext {
  /** The element being mapped. */
  readonly element: XmlElement;
  /** Its schema node. */
  readonly node: SchemaNode;
  /** The frame of its parent; `undefined` for the document element. */
  readonly parentFrame: Frame | undefined;
  /** Its model path. */
  readonly path: ModelPath;
  /** Its position among its siblings of the same qualified name, from 1. */
  readonly position: number;
  /** The namespace declarations in force inside it. */
  readonly scope: NamespaceScope;
  /**
   * The qualified names (see `qualify`) of its ancestors below the document element and of
   * itself; empty for the document element.
   */
  readonly segments: readonly string[];
  /** Whether an ancestor is a `cac:Price` with a `cac:AllowanceCharge`. */
  readonly underPriceAllowance: boolean;
  /** Its qualified name, as a diagnostic spells it: the last step of its XPath. */
  readonly written: string;
  /** Its XPath. */
  readonly xpath: string;
}

/** An element the model does not hold, as the diagnostics-only walk visits it. */
interface DroppedContext extends Omit<ElementContext, 'node' | 'parentFrame'> {
  /** Its local name. */
  readonly local: string;
  /** Its namespace URI. */
  readonly namespace: string;
  /**
   * Its schema node, when it has one: an element over its cap does, so its descendants get the
   * paths the model would have given them; an unknown or forbidden one does not.
   */
  readonly node: SchemaNode | undefined;
  /** The frame of its parent. */
  readonly parentFrame: Frame;
  /**
   * Whether it is the element a walk starts from, which `mapElement` already checked against the
   * forbidden-element rules and counted toward the caps.
   */
  readonly root: boolean;
}

/**
 * What the walk over a dropped element has left to do: visit an element and put its record in
 * its parent's children, or check the lower bounds of an element it leaves.
 */
type DroppedStep =
  | { readonly context: DroppedContext; readonly into: DroppedElement[] }
  | { readonly leave: Frame };

/** An element a `UBL-SR` cap may count. */
interface Counted extends Located {
  /** The frame of its parent. */
  readonly parentFrame: Frame;
  /** Its qualified names, from below the document element down. */
  readonly segments: readonly string[];
  /** Its qualified name. */
  readonly written: string;
}

/** An attribute that carries data, resolved against the schema node of its element. */
interface ResolvedAttribute {
  /** Its declaration, when the element's schema node declares it. */
  readonly declared: NonNullable<SchemaNode['attrs']>[number] | undefined;
  /** Its local name, or its whole name when its prefix is not declared. */
  readonly local: string;
  /** Its name in a diagnostic (see `qualifyAttribute`). */
  readonly name: string;
  /** Its namespace URI. */
  readonly namespace: string;
  /** The model path to report it at. */
  readonly path: ModelPath;
  /** Its value. */
  readonly value: string;
  /** Its XPath. */
  readonly xpath: string;
}

/** One diagnostic, before it is completed by `createIssue`. */
interface Report {
  readonly contextPath?: ModelPath;
  readonly contextXPath?: string;
  readonly data?: Readonly<Record<string, string>>;
  readonly id: string;
  readonly message: string;
  readonly offset: number;
  readonly path: ModelPath;
  readonly severity: Severity;
  readonly xpath: string;
}

/**
 * The rule family an id belongs to: the `UBL-*` family the specification gives it, or `xml` for
 * the codes this library raises where the specification has no rule.
 *
 * @param id - The rule id or diagnostic code.
 * @returns The family.
 */
function familyOf(id: string): string {
  const ubl = UBL_FAMILY.exec(id);
  return ubl === null ? XML_FAMILY : `UBL-${String(ubl[1])}`;
}

/**
 * Records a diagnostic.
 *
 * @param state - The walk's state.
 * @param report - What to report.
 */
function emit(state: MapperState, report: Report): void {
  const { offset, ...rest } = report;
  state.diagnostics.push(
    createIssue({
      ...rest,
      family: familyOf(rest.id),
      location: state.locate(offset),
      source: 'structure',
    }),
  );
}

/**
 * The model properties of an aggregate's children, in the schema's sequence, cached per node.
 *
 * @param state - The walk's state.
 * @param node - The aggregate.
 * @returns The properties, in XSD sequence order.
 */
function childOrderOf(state: MapperState, node: SchemaNode): readonly string[] {
  let order = state.childOrder.get(node);
  if (order === undefined) {
    order = (node.children ?? []).map((child) => child.prop);
    state.childOrder.set(node, order);
  }
  return order;
}

/**
 * The text an element carries itself, with the line breaks the XML specification normalizes and
 * nothing else: no trimming, no collapsing. Rules apply `normalize-space()` exactly where the
 * Schematron does, so the parser must not do it for them.
 *
 * @param element - The element.
 * @returns Its own text, descendants excluded.
 */
function directText(element: XmlElement): string {
  let text = '';
  for (const child of element.children) {
    if (child instanceof XmlText) {
      text += child.text;
    }
  }
  return text;
}

/**
 * Whether a name, as written, has a given local name. It compares in place instead of slicing
 * the prefix off, because it runs on every child of every element.
 *
 * @param name - The name, prefixed or not.
 * @param local - The local name.
 * @returns `true` for `local` and for any `prefix:local`.
 */
function hasLocalName(name: string, local: string): boolean {
  const start = name.length - local.length;
  return name.endsWith(local) && (start === 0 || name.charCodeAt(start - 1) === COLON);
}

/**
 * Whether a child element has a given qualified name, as the Schematron matches it. The local
 * name is compared first, so the namespace is resolved only for a likely match.
 *
 * @param child - The child.
 * @param scope - The namespace declarations in force inside its parent.
 * @param namespace - The namespace URI.
 * @param local - The local name.
 * @returns `true` when the child is `{namespace}local`, whatever its prefix.
 */
function isNamed(
  child: XmlElement,
  scope: NamespaceScope,
  namespace: string,
  local: string,
): boolean {
  return (
    hasLocalName(child.name, local) &&
    resolveElement(childScope(scope, child.attributes), child.name).namespace === namespace
  );
}

/**
 * A `cbc:ChargeIndicator`, as a boolean.
 *
 * @param raw - Its text, when there is one.
 * @returns The indicator, or `undefined` when it is absent or not a lexical boolean; the two
 *   rules that ask for it then simply do not match.
 */
function booleanOf(raw: string | undefined): boolean | undefined {
  if (raw === 'true' || raw === '1') {
    return true;
  }
  return raw === 'false' || raw === '0' ? false : undefined;
}

/**
 * `upper-case(cbc:ID) = 'VAT'` and `upper-case(cbc:ID) != 'VAT'` on a `cac:TaxScheme`, as XPath
 * compares them: against every id, where `upper-case()` of no id at all is the empty string.
 *
 * @param scheme - The tax scheme.
 * @param scope - The namespace declarations in force inside it.
 * @returns Whether one of its ids is `VAT`, in any case, and whether one is not.
 */
function vatComparisons(
  scheme: XmlElement,
  scope: NamespaceScope,
): { readonly other: boolean; readonly vat: boolean } {
  let ids = 0;
  let vatIds = 0;
  for (const child of scheme.children) {
    if (child instanceof XmlElement && isNamed(child, scope, NS.cbc, 'ID')) {
      ids += 1;
      if (directText(child).toUpperCase() === 'VAT') {
        vatIds += 1;
      }
    }
  }
  return { other: ids === 0 || ids > vatIds, vat: vatIds > 0 };
}

/**
 * What the rules ask about an element when it is the parent of the element they are matched
 * against, gathered in one pass over its children.
 *
 * @param element - The parent.
 * @param scope - The namespace declarations in force inside it.
 * @returns Its `cbc:DocumentTypeCode`, its `cbc:ChargeIndicator`, and whether
 *   `cac:TaxScheme/upper-case(cbc:ID) = 'VAT'` and `!= 'VAT'` hold on it.
 */
function factsOf(element: XmlElement, scope: NamespaceScope): ParentFacts {
  let chargeIndicator: string | undefined;
  let documentTypeCode: string | undefined;
  let taxSchemeNotVat = false;
  let taxSchemeVat = false;
  for (const child of element.children) {
    if (!(child instanceof XmlElement)) {
      continue;
    }
    if (isNamed(child, scope, NS.cbc, 'DocumentTypeCode')) {
      documentTypeCode ??= directText(child);
    } else if (isNamed(child, scope, NS.cbc, 'ChargeIndicator')) {
      chargeIndicator ??= directText(child);
    } else if (isNamed(child, scope, NS.cac, 'TaxScheme')) {
      const { other, vat } = vatComparisons(child, childScope(scope, child.attributes));
      taxSchemeNotVat ||= other;
      taxSchemeVat ||= vat;
    }
  }
  return {
    chargeIndicator: booleanOf(chargeIndicator),
    documentTypeCode,
    taxSchemeNotVat,
    taxSchemeVat,
  };
}

/**
 * Whether the amounts below an element are exempt from `UBL-DT-01`, which only checks the ones
 * with `not(ancestor::cac:Price/cac:AllowanceCharge)`.
 *
 * @param isPrice - Whether the element is a `cac:Price`.
 * @param element - The element.
 * @param scope - The namespace declarations in force inside it.
 * @returns `true` for a `cac:Price` with a `cac:AllowanceCharge` child.
 */
function exemptsAmounts(isPrice: boolean, element: XmlElement, scope: NamespaceScope): boolean {
  if (!isPrice) {
    return false;
  }
  for (const child of element.children) {
    if (child instanceof XmlElement && isNamed(child, scope, NS.cac, 'AllowanceCharge')) {
      return true;
    }
  }
  return false;
}

/**
 * Strips the XML whitespace at both ends of a text, as `normalize-space()` does at its edges.
 *
 * @param text - The text.
 * @returns The text without its leading and trailing space, tab, CR and LF.
 */
function xmlTrim(text: string): string {
  // A loop, not a regex: `/[\t\n\r ]+$/` backtracks quadratically over a long inner run.
  let start = 0;
  let end = text.length;
  while (start < end && XML_SPACE.includes(text.charAt(start))) {
    start += 1;
  }
  while (end > start && XML_SPACE.includes(text.charAt(end - 1))) {
    end -= 1;
  }
  return text.slice(start, end);
}

/**
 * Whether an element is empty in the sense of `PEPPOL-EN16931-R008`: no child elements and no
 * text beyond XML whitespace (space, tab, CR, LF).
 *
 * @param element - The element.
 * @returns `true` when the element carries nothing.
 */
function isEmpty(element: XmlElement): boolean {
  for (const child of element.children) {
    if (child instanceof XmlElement) {
      return false;
    }
    if (child instanceof XmlText && xmlTrim(child.text) !== '') {
      return false;
    }
  }
  return true;
}

/**
 * Reports an element that carries nothing, so that the validator can union these with the empty
 * values it finds in the model when it checks `PEPPOL-EN16931-R008`.
 *
 * @param state - The walk's state.
 * @param element - The element.
 * @param written - Its qualified name, as a diagnostic spells it.
 * @param path - The model path to report it at.
 * @param xpath - Its XPath.
 */
function reportIfEmpty(
  state: MapperState,
  element: XmlElement,
  written: string,
  path: ModelPath,
  xpath: string,
): void {
  if (!isEmpty(element)) {
    return;
  }
  emit(state, {
    data: { element: written },
    id: CODES.empty,
    message: `Element ${written} is empty.`,
    offset: element.start,
    path,
    severity: 'warning',
    xpath,
  });
}

/**
 * The frame of the element the walk is at, after recording the element for the XPath index.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @returns The frame, with nothing counted in it yet.
 */
function frameOf(context: DroppedContext | ElementContext, state: MapperState): Frame {
  const record = state.starts.length;
  state.starts.push([
    context.parentFrame?.record ?? -1,
    context.written,
    context.position,
    context.element.start,
  ]);
  return {
    counts: undefined,
    element: context.element,
    facts: factsOf(context.element, context.scope),
    parent: context.parentFrame,
    path: context.path,
    record,
    required: matchRequiredCaps(context.segments),
    xpath: context.xpath,
  };
}

/**
 * The element a cap counts in: the ancestor of the counted element as many levels up as the cap's
 * counted path has steps.
 *
 * @param parentFrame - The frame of the counted element's parent.
 * @param rule - The cap.
 * @returns The frame of the context element.
 * @throws {Error} When the counted element sits fewer levels deep than the cap's counted path,
 *   which a table row the generator wrote never selects.
 */
function contextOf(parentFrame: Frame, rule: UblSrRule): Frame {
  let frame = parentFrame;
  for (let level = 1; level < rule.childSegments.length; level += 1) {
    /* v8 ignore next 5 -- @preserve: a cap only selects an element whose path ends with its context and its counted path, so every level has a parent; a row that selects a shallower element is a generator bug, surfaced rather than counted in the wrong frame. */
    if (frame.parent === undefined) {
      throw new Error(
        `${rule.id} selected an element shallower than its counted path ${rule.childSegments.join('/')}.`,
      );
    }
    frame = frame.parent;
  }
  return frame;
}

/**
 * Counts one occurrence toward a cap in its context, and reports the occurrence that takes the
 * context past the cap: once per context, at the occurrence, with the context's path and XPath.
 *
 * @param state - The walk's state.
 * @param rule - The cap.
 * @param context - The frame of the context element.
 * @param at - The occurrence.
 * @param data - What the diagnostic says about it.
 * @returns Whether the context is past the cap.
 */
function tally(
  state: MapperState,
  rule: UblSrRule,
  context: Frame,
  at: Located,
  data: Readonly<Record<string, string>>,
): boolean {
  const seen = (context.counts?.get(rule.id) ?? 0) + 1;
  (context.counts ??= new Map()).set(rule.id, seen);
  if (seen === rule.max + 1) {
    emit(state, {
      ...ruleInfoOf(rule.id),
      contextPath: context.path,
      contextXPath: context.xpath,
      data,
      id: rule.id,
      offset: at.element.start,
      path: at.path,
      xpath: at.xpath,
    });
  }
  return seen > rule.max;
}

/**
 * Counts an element toward every `UBL-SR` cap that selects it.
 *
 * Every occurrence is counted - mapped, over its sibling cap, or anywhere inside an element the
 * parser dropped - because the Schematron counts them all.
 *
 * @param state - The walk's state.
 * @param counted - The element.
 * @returns Whether one of those caps is past its maximum in its context.
 */
function countElement(state: MapperState, counted: Counted): boolean {
  const caps = matchCaps(counted.segments, {
    ...counted.parentFrame.facts,
    schemeId: counted.element.attributes['schemeID'],
  });
  let exceeded = false;
  for (const rule of caps) {
    const over = tally(state, rule, contextOf(counted.parentFrame, rule), counted, {
      element: counted.written,
      max: String(rule.max),
    });
    exceeded ||= over;
  }
  return exceeded;
}

/**
 * Checks the lower bounds of the caps whose context the walk is leaving, now that everything
 * inside it is counted, and reports the ones it falls short of at the context element itself.
 *
 * @param state - The walk's state.
 * @param frame - The context element.
 */
function leave(state: MapperState, frame: Frame): void {
  for (const rule of frame.required) {
    if ((frame.counts?.get(rule.id) ?? 0) >= rule.min) {
      continue;
    }
    emit(state, {
      ...ruleInfoOf(rule.id),
      contextPath: frame.path,
      contextXPath: frame.xpath,
      data: { min: String(rule.min), path: rule.childSegments.join('/') },
      id: rule.id,
      offset: frame.element.start,
      path: frame.path,
      xpath: frame.xpath,
    });
  }
}

/**
 * Resolves an attribute of an element against the element's schema node.
 *
 * @param context - Where the walk is.
 * @param name - The attribute's name, as written.
 * @param value - Its value.
 * @returns The attribute, or `undefined` for a namespace declaration or an XML Schema instance
 *   attribute, which carry no data.
 */
function resolveAttributeOf(
  context: DroppedContext | ElementContext,
  name: string,
  value: string,
): ResolvedAttribute | undefined {
  if (isNamespaceDeclaration(name)) {
    return undefined;
  }
  const { local, namespace } = resolveAttribute(context.scope, name);
  if (namespace === XSI_NAMESPACE) {
    return undefined;
  }
  // UBL declares its attributes in no namespace.
  const declared =
    namespace === ''
      ? context.node?.attrs?.find((attribute) => attribute.name === local)
      : undefined;
  const qualified = qualifyAttribute(namespace, local);
  return {
    declared,
    local,
    name: qualified,
    namespace,
    path: declared === undefined ? context.path : [...context.path, declared.prop],
    value,
    xpath: `${context.xpath}/@${qualified}`,
  };
}

/**
 * Checks an attribute against the rules that forbid or count it, and reports the ones that fire.
 * The rules name attributes in no namespace (`@schemeName`), so no other matches one.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @param attribute - The attribute.
 * @returns Whether a rule forbids the attribute here, whether or not its condition holds.
 */
function checkAttribute(
  context: DroppedContext | ElementContext,
  state: MapperState,
  attribute: ResolvedAttribute,
): boolean {
  if (attribute.namespace !== '') {
    return false;
  }
  const match = matchForbiddenAttribute(context.segments, attribute.local, {
    documentTypeCode: (context.parentFrame?.facts ?? NO_FACTS).documentTypeCode,
    kind: state.kind,
    value: undefined,
  });
  if (match?.fires === true) {
    emit(state, {
      ...match,
      data: { attribute: attribute.name, value: attribute.value },
      offset: context.element.start,
      path: attribute.path,
      xpath: attribute.xpath,
    });
  }
  countAttribute(context, state, attribute);
  return match !== undefined;
}

/**
 * Counts an attribute a `UBL-SR` rule caps, and reports the occurrence that goes over the cap in
 * its context.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @param attribute - The attribute being counted.
 */
function countAttribute(
  context: DroppedContext | ElementContext,
  state: MapperState,
  attribute: ResolvedAttribute,
): void {
  const rule = matchCountedAttribute(context.segments, attribute.local);
  // The document element has no parent frame, and no cap counts an attribute of its own.
  if (rule === undefined || context.parentFrame === undefined) {
    return;
  }
  tally(
    state,
    rule,
    contextOf(context.parentFrame, rule),
    { element: context.element, path: attribute.path, xpath: attribute.xpath },
    { attribute: attribute.local, max: String(rule.max) },
  );
}

/**
 * Maps the attributes of a mapped element onto the object built for it, after checking them
 * against the rules; an attribute neither declared nor named by a rule is reported as unknown.
 * One in no namespace that is not declared is kept in `droppedAttributes`.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @param target - The object being built for the element.
 */
function mapAttributes(
  context: ElementContext,
  state: MapperState,
  target: Record<string, unknown>,
): void {
  for (const [name, value] of Object.entries(context.element.attributes)) {
    const attribute = resolveAttributeOf(context, name, value);
    if (attribute === undefined) {
      continue;
    }
    if (!checkAttribute(context, state, attribute) && attribute.declared === undefined) {
      emit(state, {
        data: { attribute: attribute.name, value },
        id: CODES.unknownAttribute,
        message: `Attribute ${attribute.name} of ${context.written} is not part of the Peppol BIS Billing 3.0 syntax.`,
        offset: context.element.start,
        path: attribute.path,
        severity: 'warning',
        xpath: attribute.xpath,
      });
    }
    if (attribute.declared !== undefined) {
      target[attribute.declared.prop] = value;
    } else if (attribute.namespace === '') {
      state.droppedAttributes.push({
        name: attribute.local,
        path: attribute.path,
        value,
        xpath: attribute.xpath,
      });
    }
  }
}

/**
 * Checks the attributes of a dropped element against the rules that forbid or count them. They go
 * with the element, so none is reported as unknown on its own.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 */
function checkAttributes(context: DroppedContext, state: MapperState): void {
  for (const [name, value] of Object.entries(context.element.attributes)) {
    const attribute = resolveAttributeOf(context, name, value);
    if (attribute !== undefined) {
      checkAttribute(context, state, attribute);
    }
  }
}

/**
 * Counts a child among its siblings of the same qualified name.
 *
 * @param positions - How many children of each name the parent has had so far; updated.
 * @param namespace - The child's namespace URI.
 * @param local - Its local name.
 * @returns Its position among them, from 1.
 */
function nextPosition(positions: Map<string, number>, namespace: string, local: string): number {
  // A local name never holds a space, so the key is unambiguous.
  const key = `${namespace} ${local}`;
  const position = (positions.get(key) ?? 0) + 1;
  positions.set(key, position);
  return position;
}

/**
 * The XPath of a child at its position: indexed always when the schema repeats it, as the model
 * indexes it, and otherwise only from the second occurrence on, so the first keeps the XPath the
 * model gives it and a dropped one gets its own (`cac:Item[2]`).
 *
 * @param xpath - The child's XPath, without a position.
 * @param position - Its position among its siblings of the same name, from 1.
 * @param repeats - Whether the schema repeats it.
 * @returns The positional XPath.
 */
function positioned(xpath: string, position: number, repeats: boolean): string {
  return repeats || position > 1 ? `${xpath}[${String(position)}]` : xpath;
}

/**
 * Where a known child sits: its model path, indexed the way the core schema indexes it, its
 * positional XPath, and whether it goes over its cap. A child over its cap gets the model index it
 * would have had and its true position.
 *
 * @param parent - The parent's model path and XPath.
 * @param parent.path - Its model path.
 * @param parent.xpath - Its XPath.
 * @param child - The child's schema node.
 * @param kept - How many children of each property the parent has kept so far; updated.
 * @param position - The child's position among its siblings of the same name, from 1.
 * @returns The child's position.
 */
function placeChild(
  parent: { readonly path: ModelPath; readonly xpath: string },
  child: SchemaNode,
  kept: Map<string, number>,
  position: number,
): { overflow: boolean; path: ModelPath; xpath: string } {
  const seen = kept.get(child.prop) ?? 0;
  const repeats = child.max > 1;
  const overflow = seen >= child.max;
  if (!overflow) {
    kept.set(child.prop, seen + 1);
  }
  return {
    overflow,
    path: repeats ? [...parent.path, child.prop, seen] : [...parent.path, child.prop],
    xpath: positioned(`${parent.xpath}/${child.ns}:${child.name}`, position, repeats),
  };
}

/**
 * Maps one element and everything below it.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @returns The value the element maps to: a string for a leaf without attributes, an object
 *   otherwise.
 */
function mapElement(context: ElementContext, state: MapperState): unknown {
  const { element, node } = context;
  const target: Record<string, unknown> = {};
  const frame = frameOf(context, state);

  mapAttributes(context, state, target);

  const order = childOrderOf(state, node);
  const kept = new Map<string, number>();
  const positions = new Map<string, number>();
  const underPriceAllowance =
    context.underPriceAllowance ||
    exemptsAmounts(node.ns === 'cac' && node.name === 'Price', element, context.scope);
  let highest = -1;
  let highestName = '';

  for (const child of element.children) {
    if (child instanceof XmlText) {
      reportMixedContent(context, state, child);
      continue;
    }
    if (!(child instanceof XmlElement)) {
      continue;
    }

    const scope = childScope(context.scope, child.attributes);
    const { local, namespace } = resolveElement(scope, child.name);
    const written = qualify(namespace, local, child.name);
    const segments = [...context.segments, written];
    const position = nextPosition(positions, namespace, local);
    const schemaChild = childByQName(node, namespace, local);
    const conditions: RuleConditions = {
      documentTypeCode: frame.facts.documentTypeCode,
      kind: state.kind,
      value: schemaChild === undefined ? directText(child) : undefined,
    };

    if (schemaChild === undefined) {
      const xpath = positioned(`${context.xpath}/${written}`, position, false);
      const match = matchForbiddenElement(segments, conditions);
      if (match === undefined) {
        emit(state, {
          data: { element: written },
          id: CODES.unknownElement,
          message: `Element ${written} is not part of the Peppol BIS Billing 3.0 syntax.`,
          offset: child.start,
          path: context.path,
          severity: 'fatal',
          xpath,
        });
      } else if (match.fires) {
        emit(state, {
          ...match,
          data: { element: written },
          offset: child.start,
          path: context.path,
          xpath,
        });
      }
      const dropped: DroppedContext = {
        element: child,
        local,
        namespace,
        node: undefined,
        parentFrame: frame,
        path: context.path,
        position,
        root: true,
        scope,
        segments,
        underPriceAllowance,
        written,
        xpath,
      };
      countElement(state, dropped);
      state.dropped.push({ ...walkDropped(dropped, state), parentPath: context.path });
      continue;
    }

    const { overflow, path, xpath } = placeChild(context, schemaChild, kept, position);

    const index = order.indexOf(schemaChild.prop);
    if (index < highest) {
      emit(state, {
        data: { after: highestName, element: written },
        id: CODES.order,
        message: `Element ${written} is out of sequence: the schema puts it before ${highestName}.`,
        offset: child.start,
        path,
        severity: 'fatal',
        xpath,
      });
    } else {
      highest = index;
      highestName = written;
    }

    const match = matchForbiddenElement(segments, conditions);
    if (match?.fires === true) {
      emit(state, { ...match, data: { element: written }, offset: child.start, path, xpath });
    }

    if (overflow) {
      const dropped: DroppedContext = {
        element: child,
        local,
        namespace,
        node: schemaChild,
        parentFrame: frame,
        path,
        position,
        root: true,
        scope,
        segments,
        underPriceAllowance,
        written,
        xpath,
      };
      // A `UBL-SR` cap already past its maximum reports this occurrence; the model-only code is
      // for the elements no cap counts.
      if (!countElement(state, dropped)) {
        reportCardinality(state, dropped, written, schemaChild.max);
      }
      state.dropped.push({ ...walkDropped(dropped, state), parentPath: context.path });
      continue;
    }

    countElement(state, { element: child, parentFrame: frame, path, segments, written, xpath });

    const value = mapElement(
      {
        element: child,
        node: schemaChild,
        parentFrame: frame,
        path,
        position,
        scope,
        segments,
        underPriceAllowance,
        written,
        xpath,
      },
      state,
    );
    if (schemaChild.max > 1) {
      const list = (target[schemaChild.prop] ??= []) as unknown[];
      list.push(value);
    } else {
      target[schemaChild.prop] = value;
    }
  }

  reportIfEmpty(state, element, `${node.ns}:${node.name}`, context.path, context.xpath);
  leave(state, frame);

  if (node.kind !== 'text') {
    return target;
  }
  const text = directText(element);
  return node.attrs === undefined ? text : { ...target, value: text };
}

/**
 * Reports a mapped element's child over the cap the schema puts on it among its siblings, when no
 * `UBL-SR` cap reports it: the model has no place for it.
 *
 * @param state - The walk's state.
 * @param at - The child.
 * @param written - Its qualified name.
 * @param max - How often the schema allows it.
 */
function reportCardinality(state: MapperState, at: Located, written: string, max: number): void {
  const limit = String(max);
  emit(state, {
    data: { element: written, max: limit },
    id: CODES.cardinality,
    message: `Element ${written} may appear at most ${limit} time(s) here.`,
    offset: at.element.start,
    path: at.path,
    severity: 'fatal',
    xpath: at.xpath,
  });
}

/**
 * Walks an element the model does not hold - unknown, forbidden or over its cap - and everything
 * below it, reporting what the Schematron reports on that content and recording the content for
 * the rules. Nothing it visits enters the model.
 *
 * What it reports, as the Schematron does on that content:
 *
 * - on every element: `EINV-XML-EMPTY`, `UBL-DT-01` on the raw text of an amount, the rules that
 *   forbid (`UBL-DT-08..28`, `UBL-CR-648..679`) or count (`UBL-SR-46`) an attribute, and every
 *   `UBL-SR` cap that counts the element, in the frame of its context, which may be a dropped
 *   element too (two `cac:PartyName/cbc:Name` in a second `cac:TaxRepresentativeParty` are
 *   `UBL-SR-22` once, for that party);
 * - on every element below the one the walk starts from, which `mapElement` checked: the
 *   forbidden-element rules (`UBL-CR`), as for a mapped child;
 * - on leaving an element that is the context of a lower bound (`UBL-SR-48` on a line), the bound.
 *
 * Each element gets its true position in its XPath (see `positioned`) and the model path the
 * model would have given it: the path of the first of its kind, or of its parent for an element
 * the schema does not know. Never reported here, because they only concern the model: unknown
 * elements and attributes, sequence, mixed content and `EINV-XML-CARDINALITY`.
 *
 * Each element is visited once, so each finding is reported once. The walk keeps its own stack,
 * so a subtree nested thousands of levels deep does not grow the call stack; an element whose
 * lower bounds are to be checked leaves a marker under its children.
 *
 * @param root - The dropped element.
 * @param state - The walk's state.
 * @returns The record of the element, with the records of everything below it.
 */
function walkDropped(root: DroppedContext, state: MapperState): DroppedElement {
  const pending: DroppedStep[] = [];
  const visit = (context: DroppedContext): DroppedElement => {
    visitDropped(context, state);
    const frame = frameOf(context, state);
    if (frame.required.length > 0) {
      pending.push({ leave: frame });
    }
    const contexts = droppedChildrenOf(context, frame);
    const children: DroppedElement[] = [];
    for (const child of contexts.toReversed()) {
      pending.push({ context: child, into: children });
    }
    return recordOf(context, contexts.length === 0, children);
  };

  const record = visit(root);
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if ('leave' in next) {
      leave(state, next.leave);
    } else {
      next.into.push(visit(next.context));
    }
  }
  return record;
}

/**
 * The record of a dropped element, as the rules read it: its name and XPath, its attributes in no
 * namespace and, for a leaf of a UBL vocabulary, its text.
 *
 * @param context - The element.
 * @param leaf - Whether it has no child elements.
 * @param children - The records of its children, filled in as the walk visits them.
 * @returns The record.
 */
function recordOf(
  context: DroppedContext,
  leaf: boolean,
  children: readonly DroppedElement[],
): DroppedElement {
  const { element, namespace, scope, written, xpath } = context;
  const attributes: [string, string][] = [];
  for (const [name, value] of Object.entries(element.attributes)) {
    if (isNamespaceDeclaration(name)) {
      continue;
    }
    const attribute = resolveAttribute(scope, name);
    if (attribute.namespace === '') {
      attributes.push([attribute.local, value]);
    }
  }
  const record = {
    attributes: attributes.length === 0 ? NO_ATTRIBUTES : Object.fromEntries(attributes),
    children,
    name: written,
    xpath,
  };
  return leaf && isUblNamespace(namespace) ? { ...record, text: directText(element) } : record;
}

/**
 * Reports what the Schematron sees on one dropped element, in document order. An element with no
 * child elements is the only kind that can be empty, so reporting it before its children keeps
 * the diagnostics in document order.
 *
 * @param context - The element.
 * @param state - The walk's state.
 */
function visitDropped(context: DroppedContext, state: MapperState): void {
  const { element, path, segments, written, xpath } = context;

  if (!context.root) {
    const match = matchForbiddenElement(segments, {
      documentTypeCode: context.parentFrame.facts.documentTypeCode,
      kind: state.kind,
      value: context.node === undefined ? directText(element) : undefined,
    });
    if (match?.fires === true) {
      emit(state, { ...match, data: { element: written }, offset: element.start, path, xpath });
    }
    countElement(state, context);
  }
  checkAttributes(context, state);
  reportFractionDigits(context, state);
  reportIfEmpty(state, element, written, path, xpath);
}

/**
 * The child elements of a dropped element, as the walk visits them, in document order.
 *
 * @param context - The dropped element.
 * @param frame - Its frame.
 * @returns Its children.
 */
function droppedChildrenOf(context: DroppedContext, frame: Frame): DroppedContext[] {
  const { element, node } = context;
  const kept = new Map<string, number>();
  const positions = new Map<string, number>();
  const underPriceAllowance =
    context.underPriceAllowance ||
    exemptsAmounts(
      context.namespace === NS.cac && context.local === 'Price',
      element,
      context.scope,
    );
  const children: DroppedContext[] = [];

  for (const child of element.children) {
    if (!(child instanceof XmlElement)) {
      continue;
    }
    const scope = childScope(context.scope, child.attributes);
    const { local, namespace } = resolveElement(scope, child.name);
    const written = qualify(namespace, local, child.name);
    const position = nextPosition(positions, namespace, local);
    const schemaChild = node === undefined ? undefined : childByQName(node, namespace, local);
    const placed =
      schemaChild === undefined ? undefined : placeChild(context, schemaChild, kept, position);

    children.push({
      element: child,
      local,
      namespace,
      node: schemaChild,
      parentFrame: frame,
      path: placed?.path ?? context.path,
      position,
      root: false,
      scope,
      segments: [...context.segments, written],
      underPriceAllowance,
      written,
      xpath: placed?.xpath ?? positioned(`${context.xpath}/${written}`, position, false),
    });
  }
  return children;
}

/**
 * Reports an amount inside a dropped element whose raw text has more than two fraction digits
 * (`UBL-DT-01`), in the context the Schematron gives the rule:
 * `//*[ends-with(name(), 'Amount') and not(ends-with(name(),'PriceAmount')) and not(ancestor::cac:Price/cac:AllowanceCharge)]`.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 */
function reportFractionDigits(context: DroppedContext, state: MapperState): void {
  const { element, local } = context;
  if (!local.endsWith('Amount') || local.endsWith('PriceAmount') || context.underPriceAllowance) {
    return;
  }
  // `string-length(substring-after(., '.'))`: the string value of the element, as written.
  const value = element.text;
  if (fractionDigits(value) <= 2) {
    return;
  }
  emit(state, {
    ...ruleInfoOf(AMOUNT_DIGITS_ID),
    data: { element: context.written, value },
    id: AMOUNT_DIGITS_ID,
    offset: element.start,
    path: context.path,
    xpath: context.xpath,
  });
}

/**
 * Reports text an aggregate carries itself.
 *
 * @param context - Where the walk is.
 * @param state - The walk's state.
 * @param text - The text node.
 */
function reportMixedContent(context: ElementContext, state: MapperState, text: XmlText): void {
  if (context.node.kind === 'text') {
    return;
  }
  const own = xmlTrim(text.text);
  if (own === '') {
    return;
  }
  emit(state, {
    data: { text: own },
    id: CODES.mixedContent,
    message: `Element ${context.node.ns}:${context.node.name} must not carry text of its own.`,
    offset: text.start,
    path: context.path,
    severity: 'fatal',
    xpath: context.xpath,
  });
}

/**
 * Maps a parsed document element onto its `Unchecked*` model.
 *
 * @param root - The document element.
 * @param scope - The namespace declarations in force inside it.
 * @param kind - Which document it is.
 * @param locate - Offset to line and column of the source text.
 * @returns The model, with its `kind` discriminant, every structural diagnostic, every
 *   outermost element the model does not hold, with its content, every attribute of a mapped
 *   element it does not hold, and every element the walk visited, parent first, as the XPath index
 *   records it.
 * @example
 * ```ts
 * const { diagnostics, document, dropped, droppedAttributes, starts } = mapDocument(
 *   root,
 *   scope,
 *   'Invoice',
 *   createLocator(xml),
 * );
 * ```
 */
export function mapDocument(
  root: XmlElement,
  scope: NamespaceScope,
  kind: DocumentKind,
  locate: Locator,
): {
  diagnostics: Issue[];
  document: Record<string, unknown>;
  dropped: DroppedRoot[];
  droppedAttributes: DroppedAttribute[];
  starts: ElementStart[];
} {
  const state: MapperState = {
    childOrder: new WeakMap(),
    diagnostics: [],
    dropped: [],
    droppedAttributes: [],
    kind,
    locate,
    starts: [],
  };
  const node = schemaFor(kind);
  const written = `${node.ns}:${node.name}`;
  const value = mapElement(
    {
      element: root,
      node,
      parentFrame: undefined,
      path: [],
      position: 1,
      scope,
      segments: [],
      underPriceAllowance: false,
      written,
      xpath: `/${written}`,
    },
    state,
  ) as Record<string, unknown>;

  return {
    diagnostics: state.diagnostics,
    document: { kind, ...value },
    dropped: state.dropped,
    droppedAttributes: state.droppedAttributes,
    starts: state.starts,
  };
}
