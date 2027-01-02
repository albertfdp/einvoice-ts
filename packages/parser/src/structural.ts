/**
 * Matching a document against the structural tables generated from the EN 16931 Schematron.
 *
 * The tables say which element paths and attributes the UBL subset forbids (`UBL-CR`), how often
 * an element may appear inside a rule context (`UBL-SR`) and which attributes are forbidden
 * everywhere (`UBL-DT`). This module answers one question each time the parser meets an element
 * or an attribute: which rules, if any, are about it, and do they fire here.
 */
import type { DocumentKind } from '@einvoice-ts/core';

import type {
  UblCrAttributeRule,
  UblCrRule,
  UblCrSpecial,
  UblRuleInfo,
  UblSrRule,
  UblSrSpecial,
} from './generated/structural.generated';

import {
  UBL_CR_ATTRIBUTE_TABLE,
  UBL_CR_TABLE,
  UBL_DT_ATTRIBUTE_TABLE,
  UBL_RULE_TABLE,
  UBL_SR_TABLE,
} from './generated/structural.generated';

/**
 * What the parser knows about the element a rule is being matched against, beyond its path.
 *
 * @example
 * ```ts
 * import type { RuleConditions } from './structural';
 * import { matchForbiddenElement } from './structural';
 *
 * const conditions: RuleConditions = {
 *   documentTypeCode: undefined,
 *   kind: 'Invoice',
 *   value: '2.0',
 * };
 * matchForbiddenElement(['cbc:UBLVersionID'], conditions)?.fires; // true
 * ```
 */
export interface RuleConditions {
  /** Text of the `cbc:DocumentTypeCode` child of the element's parent, when it has one. */
  readonly documentTypeCode: string | undefined;
  /** Which document is being parsed. */
  readonly kind: DocumentKind;
  /** Text of the element itself, when it is a leaf. */
  readonly value: string | undefined;
}

/**
 * What the parser knows about an element a `UBL-SR` cap may count, and about its parent: the facts
 * a cap's context predicate or counted path can filter on.
 *
 * @example
 * ```ts
 * import type { CapConditions } from './structural';
 * import { matchCaps } from './structural';
 *
 * const conditions: CapConditions = {
 *   chargeIndicator: false,
 *   schemeId: undefined,
 *   taxSchemeNotVat: false,
 *   taxSchemeVat: false,
 * };
 * matchCaps(['cac:AllowanceCharge', 'cbc:AllowanceChargeReason'], conditions)[0]?.id; // 'UBL-SR-30'
 * ```
 */
export interface CapConditions {
  /** `cbc:ChargeIndicator` of the parent, when it carries a lexical boolean. */
  readonly chargeIndicator: boolean | undefined;
  /** `@schemeID` of the element itself, when it has one. */
  readonly schemeId: string | undefined;
  /**
   * Whether the parent has a `cac:TaxScheme` whose upper-cased `cbc:ID` is not `VAT`, a tax scheme
   * without an id included: `upper-case()` of no id is the empty string.
   */
  readonly taxSchemeNotVat: boolean;
  /** Whether the parent has a `cac:TaxScheme` whose upper-cased `cbc:ID` is `VAT`. */
  readonly taxSchemeVat: boolean;
}

/**
 * A `UBL-SR` cap that also requires the elements it counts: a `count(path) = n` assert.
 *
 * @example
 * ```ts
 * import type { RequiredCap } from './structural';
 * import { matchRequiredCaps } from './structural';
 *
 * const [required]: readonly RequiredCap[] = matchRequiredCaps(['cac:InvoiceLine']);
 * required?.min; // 1, for UBL-SR-48
 * ```
 */
export interface RequiredCap extends UblSrRule {
  /** How many occurrences each context element must hold. */
  readonly min: number;
}

/**
 * A rule the parser matched, with the wording and severity the specification gives it.
 *
 * `fires` is `false` when the rule is about this element but its condition does not hold - a
 * `cbc:UBLVersionID` that says `2.1`, a payment due date in a credit note. The element is still
 * outside the model, but the specification does not complain about it.
 *
 * @example
 * ```ts
 * import type { StructuralMatch } from './structural';
 * import { matchForbiddenElement } from './structural';
 *
 * const match: StructuralMatch | undefined = matchForbiddenElement(['cbc:UUID'], {
 *   documentTypeCode: undefined,
 *   kind: 'Invoice',
 *   value: 'x',
 * });
 * ```
 */
export interface StructuralMatch extends UblRuleInfo {
  /** Whether the rule's condition holds, so that the diagnostic is reported. */
  readonly fires: boolean;
  /** Rule id, e.g. `UBL-CR-005`. */
  readonly id: string;
}

/** Whether each conditional rule fires, given what the parser knows about the element. */
const SPECIAL_HOLDS: Readonly<Record<UblCrSpecial, (conditions: RuleConditions) => boolean>> = {
  'document-type-code-130': (conditions) => conditions.documentTypeCode === '130',
  'document-type-code-not-130': (conditions) => conditions.documentTypeCode !== '130',
  'payment-due-date': (conditions) => conditions.kind === 'Invoice',
  'ubl-version': (conditions) => conditions.value !== '2.1',
};

/** Whether a counted element meets the predicate a `UBL-SR` row puts on it or on its parent. */
const SR_SPECIAL_HOLDS: Readonly<Record<UblSrSpecial, (conditions: CapConditions) => boolean>> = {
  // upper-case(@schemeID) != 'SEPA', where upper-case() of no attribute is the empty string.
  'scheme-id-not-sepa': (conditions) => (conditions.schemeId ?? '').toUpperCase() !== 'SEPA',
  'tax-scheme-not-vat': (conditions) => conditions.taxSchemeNotVat,
  'tax-scheme-vat': (conditions) => conditions.taxSchemeVat,
};

/** A table row paired with the path it matches on, so matching never inspects its shape. */
interface Candidate<T> {
  /** Whether the path matches at any depth rather than from the document element. */
  readonly anywhere: boolean;
  /** The local names the row selects, outermost first. */
  readonly path: readonly string[];
  /** The row itself. */
  readonly rule: T;
}

/** Candidates bucketed by the last local name of their path; `undefined` keys an empty path. */
type Buckets<T> = ReadonlyMap<string | undefined, readonly Candidate<T>[]>;

/** Nothing matched. */
const NONE: readonly never[] = [];

/** `UBL_CR_TABLE`, bucketed on first use. */
let forbiddenElements: Buckets<UblCrRule> | undefined;

/** `UBL_CR_ATTRIBUTE_TABLE`, keyed by attribute name on first use. */
let forbiddenAttributes: ReadonlyMap<string, readonly Candidate<UblCrAttributeRule>[]> | undefined;

/** The `UBL_SR_TABLE` rows that count elements, bucketed on first use. */
let cappedElements: Buckets<UblSrRule> | undefined;

/** The `UBL_SR_TABLE` rows that count attributes, keyed by attribute name on first use. */
let cappedAttributes: ReadonlyMap<string | undefined, readonly Candidate<UblSrRule>[]> | undefined;

/** The `UBL_SR_TABLE` rows with a lower bound, bucketed by their context on first use. */
let requiredCaps: Buckets<RequiredCap> | undefined;

/**
 * Groups candidates by a key, keeping the table's order inside each group.
 *
 * Matching one element then looks at a handful of rules instead of all 783.
 *
 * @param candidates - The candidates.
 * @param keyOf - The key each candidate is filed under.
 * @returns The groups.
 */
function groupBy<K, T>(
  candidates: readonly Candidate<T>[],
  keyOf: (candidate: Candidate<T>) => K,
): ReadonlyMap<K, readonly Candidate<T>[]> {
  const groups = new Map<K, Candidate<T>[]>();
  for (const candidate of candidates) {
    const key = keyOf(candidate);
    const existing = groups.get(key);
    if (existing === undefined) {
      groups.set(key, [candidate]);
    } else {
      existing.push(candidate);
    }
  }
  return groups;
}

/**
 * The last local name of a path, which is what a bucket is keyed by.
 *
 * @param path - The local names.
 * @returns The last one, or `undefined` for a path with no steps.
 */
function lastOf(path: readonly string[]): string | undefined {
  return path[path.length - 1];
}

/**
 * Pairs a `UBL-SR` row with the path it counts: its context followed by the counted path.
 *
 * @param rule - The row.
 * @returns The candidate.
 */
function countedBy(rule: UblSrRule): Candidate<UblSrRule> {
  return {
    anywhere: rule.anywhere === true,
    path: [...rule.contextSegments, ...rule.childSegments],
    rule,
  };
}

/**
 * Whether a candidate's path selects an element.
 *
 * An anchored path must be the element's whole path from the document element; a descendant path
 * (`//`) only has to be a suffix of it.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @param candidate - The candidate being tried.
 * @returns Whether the candidate is about this element.
 */
function selects<T>(segments: readonly string[], candidate: Candidate<T>): boolean {
  const { anywhere, path } = candidate;
  const offset = segments.length - path.length;
  if (!anywhere) {
    return offset === 0 && path.every((name, index) => segments[index] === name);
  }
  return offset >= 0 && path.every((name, index) => segments[offset + index] === name);
}

/**
 * The most specific candidate of a bucket that selects an element.
 *
 * Several rules can be about the same element - `UBL-CR-634` forbids the allowance reason of an
 * invoice line's price, `UBL-CR-670` forbids it under any price - and the longest path is the one
 * that describes it best.
 *
 * @param candidates - The candidates to try.
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @returns The matching rule with the longest path, or `undefined` when none matches.
 */
function longestMatch<T>(
  candidates: readonly Candidate<T>[],
  segments: readonly string[],
): T | undefined {
  let best: Candidate<T> | undefined;
  for (const candidate of candidates) {
    if (
      selects(segments, candidate) &&
      (best === undefined || candidate.path.length > best.path.length)
    ) {
      best = candidate;
    }
  }
  return best?.rule;
}

/**
 * What a rule says when it fires.
 *
 * Every id the tables use is worded by the generated rule table; an id that is not (a rule added
 * by hand, a table edited out of step) is reported under its own name rather than silently
 * dropped.
 *
 * @param id - The rule id.
 * @returns Its message and severity.
 * @example
 * ```ts
 * import { ruleInfoOf } from './structural';
 *
 * ruleInfoOf('UBL-SR-08').severity; // 'fatal'
 * ```
 */
export function ruleInfoOf(id: string): UblRuleInfo {
  return (
    UBL_RULE_TABLE[id] ?? {
      message: `${id}: the EN 16931 UBL syntax rules do not allow this.`,
      severity: 'fatal',
    }
  );
}

/**
 * Pairs a matched rule with its wording.
 *
 * @param id - The rule id.
 * @param fires - Whether its condition holds.
 * @returns The match.
 */
function described(id: string, fires: boolean): StructuralMatch {
  return { ...ruleInfoOf(id), fires, id };
}

/**
 * Whether a conditional rule's condition holds.
 *
 * @param special - The condition, when the rule has one.
 * @param conditions - What the parser knows about the element.
 * @returns `true` for an unconditional rule, otherwise whether its condition holds.
 */
function holds(special: UblCrSpecial | undefined, conditions: RuleConditions): boolean {
  return special === undefined || SPECIAL_HOLDS[special](conditions);
}

/**
 * The `UBL-CR` rule that forbids an element, if any.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @param conditions - What the parser knows about the element.
 * @returns The matched rule, or `undefined` when no rule is about this element.
 * @example
 * ```ts
 * import { matchForbiddenElement } from './structural';
 *
 * const conditions = { documentTypeCode: undefined, kind: 'Invoice', value: 'x' } as const;
 * matchForbiddenElement(['cbc:UUID'], conditions)?.id; // 'UBL-CR-005'
 * ```
 */
export function matchForbiddenElement(
  segments: readonly string[],
  conditions: RuleConditions,
): StructuralMatch | undefined {
  forbiddenElements ??= groupBy(
    UBL_CR_TABLE.map((rule) => ({ anywhere: rule.anywhere === true, path: rule.segments, rule })),
    (candidate) => lastOf(candidate.path),
  );
  const rule = longestMatch(forbiddenElements.get(lastOf(segments)) ?? [], segments);
  return rule === undefined ? undefined : described(rule.id, holds(rule.special, conditions));
}

/**
 * The rule that forbids an attribute on an element, if any.
 *
 * The element-specific `UBL-CR-648..679` rules are tried first; the `UBL-DT-08..28` rules forbid
 * an attribute wherever it appears, except on the elements they list.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @param attribute - Local name of the attribute.
 * @param conditions - What the parser knows about the element.
 * @returns The matched rule, or `undefined` when no rule is about this attribute.
 * @example
 * ```ts
 * import { matchForbiddenAttribute } from './structural';
 *
 * const conditions = { documentTypeCode: undefined, kind: 'Invoice', value: undefined } as const;
 * matchForbiddenAttribute(['cbc:CustomizationID'], 'schemeID', conditions)?.id; // 'UBL-CR-648'
 * ```
 */
export function matchForbiddenAttribute(
  segments: readonly string[],
  attribute: string,
  conditions: RuleConditions,
): StructuralMatch | undefined {
  forbiddenAttributes ??= groupBy(
    UBL_CR_ATTRIBUTE_TABLE.map((rule) => ({
      anywhere: rule.anywhere === true,
      path: rule.segments,
      rule,
    })),
    (candidate) => candidate.rule.attribute,
  );
  const specific = longestMatch(forbiddenAttributes.get(attribute) ?? [], segments);
  if (specific !== undefined) {
    return described(specific.id, holds(specific.special, conditions));
  }

  // The document chooses the name, which may be one every object has, such as `constructor`.
  const everywhere = Object.hasOwn(UBL_DT_ATTRIBUTE_TABLE, attribute)
    ? UBL_DT_ATTRIBUTE_TABLE[attribute]
    : undefined;
  if (everywhere === undefined) {
    return undefined;
  }
  const local = lastOf(segments);
  return everywhere.allowedOn?.some((name) => name === local) === true
    ? undefined
    : described(everywhere.id, true);
}

/**
 * Whether a row counts an element: the `cbc:ChargeIndicator` of `UBL-SR-30`/`31` and the
 * predicate of its counted path must hold.
 *
 * @param rule - The row.
 * @param conditions - What the parser knows about the element and its parent.
 * @returns `true` when the row applies.
 */
function applies(rule: UblSrRule, conditions: CapConditions): boolean {
  return (
    (rule.chargeIndicator === undefined || rule.chargeIndicator === conditions.chargeIndicator) &&
    (rule.special === undefined || SR_SPECIAL_HOLDS[rule.special](conditions))
  );
}

/**
 * Every `UBL-SR` cap that counts an element, in table order.
 *
 * One element can count toward several caps - a company id under a supplier tax scheme whose ids
 * are `VAT` and `GST` is counted by `UBL-SR-12` and by `UBL-SR-13` - and each cap counts it in its
 * own context: the ancestor as many levels up as the row's `childSegments` has names.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @param conditions - What the parser knows about the element and its parent. The only rules that
 *   ask for a charge indicator count a direct child of a `cac:AllowanceCharge`.
 * @returns The caps, empty when none counts this element.
 * @example
 * ```ts
 * import { matchCaps } from './structural';
 *
 * const conditions = {
 *   chargeIndicator: undefined,
 *   schemeId: undefined,
 *   taxSchemeNotVat: false,
 *   taxSchemeVat: false,
 * };
 * matchCaps(['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory'], conditions)[0]?.id; // 'UBL-SR-48'
 * ```
 */
export function matchCaps(
  segments: readonly string[],
  conditions: CapConditions,
): readonly UblSrRule[] {
  cappedElements ??= groupBy(
    UBL_SR_TABLE.filter((rule) => rule.attribute === undefined).map(countedBy),
    (candidate) => lastOf(candidate.path),
  );
  const candidates = cappedElements.get(lastOf(segments));
  if (candidates === undefined) {
    return NONE;
  }
  return candidates
    .filter((candidate) => selects(segments, candidate) && applies(candidate.rule, conditions))
    .map((candidate) => candidate.rule);
}

/**
 * Every `UBL-SR` cap with a lower bound whose context is an element: the caps to check once the
 * walk has counted everything inside it.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @returns The caps, empty when the element is not the context of one.
 * @example
 * ```ts
 * import { matchRequiredCaps } from './structural';
 *
 * matchRequiredCaps(['cac:CreditNoteLine']).map((rule) => rule.id); // ['UBL-SR-48']
 * ```
 */
export function matchRequiredCaps(segments: readonly string[]): readonly RequiredCap[] {
  requiredCaps ??= groupBy(
    UBL_SR_TABLE.filter((rule): rule is RequiredCap => rule.min !== undefined).map((rule) => ({
      anywhere: rule.anywhere === true,
      path: rule.contextSegments,
      rule,
    })),
    (candidate) => lastOf(candidate.path),
  );
  const candidates = requiredCaps.get(lastOf(segments));
  if (candidates === undefined) {
    return NONE;
  }
  return candidates
    .filter((candidate) => selects(segments, candidate))
    .map((candidate) => candidate.rule);
}

/**
 * The `UBL-SR` rule that caps how often an attribute may appear, if any.
 *
 * @param segments - Qualified names of the element and its ancestors (see `qualify`), from below the
 *   document element down.
 * @param attribute - Local name of the attribute.
 * @returns The matched rule, or `undefined` when no rule counts this attribute.
 * @example
 * ```ts
 * import { matchCountedAttribute } from './structural';
 *
 * matchCountedAttribute(['cac:PaymentMeans', 'cbc:PaymentMeansCode'], 'name')?.id; // 'UBL-SR-46'
 * ```
 */
export function matchCountedAttribute(
  segments: readonly string[],
  attribute: string,
): UblSrRule | undefined {
  cappedAttributes ??= groupBy(
    UBL_SR_TABLE.filter((rule) => rule.attribute !== undefined).map(countedBy),
    (candidate) => candidate.rule.attribute,
  );
  return longestMatch(cappedAttributes.get(attribute) ?? [], segments);
}
