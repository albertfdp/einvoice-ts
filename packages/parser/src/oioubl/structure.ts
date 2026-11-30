/**
 * The UBL 2.1 structure step: a document's tree checked against the UBL 2.1 grammar of
 * `@einvoice-ts/core/ubl`, which is generated from the pinned OASIS schemas, and read into the
 * UBL 2.1 view in the same walk.
 *
 * It reports, as the XSD step of the official pipeline (xmllint on the pinned schemas, in the
 * oracle) rejects them, and under this library's own ids:
 *
 * - `EINV-XML-UNKNOWN-ELEMENT`: an element UBL 2.1 does not define where it stands, including an
 *   element inside a leaf, and an `ext:ExtensionContent` child in the `ext:` namespace or in none;
 * - `EINV-XML-ORDER`: an element after one the schema puts after it;
 * - `EINV-XML-CARDINALITY`: an element past the one occurrence UBL 2.1 allows, a required element
 *   or attribute that is missing, and an `ext:ExtensionContent` without its one element;
 * - `EINV-XML-UNKNOWN-ATTRIBUTE`: an attribute UBL 2.1 does not give the element (an aggregate
 *   has none, and any element may carry only `xsi:schemaLocation`, `xsi:noNamespaceSchemaLocation`
 *   and an `xsi:type` naming its own type besides its own), and an `xsi:type` that names no type;
 * - `EINV-XML-MIXED-CONTENT`: text other than whitespace, or a CDATA section, where only elements
 *   may be;
 * - `EINV-XSD-LEXICAL`: a leaf's value or an attribute's value outside the lexical space of its
 *   XSD type.
 *
 * Every issue is fatal, as every XSD error is. The walk does not stop at the first one, as
 * xmllint does: it reports each element it meets, so a document's problems come at once. It does
 * not enter an element UBL 2.1 does not define where it stands.
 *
 * The content of an extension (`ext:ExtensionContent`) is read as the schema's
 * `processContents="lax"` reads it, wherever an element stands in it:
 *
 * - an element the grammar declares (a `cac:`, `cbc:` or `ext:` element an invoice or a credit
 *   note can hold, and the document element of the document's own kind, which its schema
 *   declares) is checked as it is outside an extension;
 * - an element the signature schemas UBL 2.1 imports declare (`sig:UBLDocumentSignatures`,
 *   `sac:SignatureInformation`, `ds:Signature` and the other XML Signature and XAdES elements) is
 *   not checked, with all it holds: the signature schemas are not part of the grammar;
 * - an element with an `xsi:type` is checked as the type it names when the grammar has that type
 *   or it is a built-in type of XML Schema 1.0, whose lexical space is checked as xmllint checks
 *   it (a `QName`'s prefix against the declarations in scope; `ENTITY` and `NOTATION` take no
 *   value; an `ID` need not be unique, nor an `IDREF` match one); one that names no type of the
 *   schemas is reported; one naming a type of the schemas the grammar lacks (a data type such as
 *   `udt:AmountType`, a signature type, a type of the common libraries no invoice uses) is not
 *   checked, with its content;
 * - any other element is not checked itself, as it has no declaration, but its children are, by
 *   these same rules. That includes a `cac:` or `cbc:` element of the common libraries that
 *   neither an invoice nor a credit note holds, which the grammar does not declare.
 */
import type { Issue, ModelPath } from '@einvoice-ts/core';

import { createIssue, NS } from '@einvoice-ts/core';
import { childrenOf } from '@einvoice-ts/core/ubl';

import type { UblElement, UblNode } from '../../../core/src/tree';
import type { UblParticle, UblTerm, UblTypeName } from '../../../core/src/ubl/grammar';
import type { Locator } from '../locations';
import type { ParsedTree, Scope } from '../tree';

import { EXT_NAMESPACE, qualify, XSI_NAMESPACE } from '../namespaces';
import { inLexicalSpace } from './lexical';
import { SCHEMA_NAMESPACES, SIGNATURE_ELEMENTS } from './schema-set.generated';

/** The ids of the structure step's issues. */
const CODES = {
  cardinality: 'EINV-XML-CARDINALITY',
  lexical: 'EINV-XSD-LEXICAL',
  mixedContent: 'EINV-XML-MIXED-CONTENT',
  order: 'EINV-XML-ORDER',
  unknownAttribute: 'EINV-XML-UNKNOWN-ATTRIBUTE',
  unknownElement: 'EINV-XML-UNKNOWN-ELEMENT',
} as const;

/** The attributes of the XML Schema instance namespace an element may carry without declaring them. */
const XSI_ALLOWED = new Set(['noNamespaceSchemaLocation', 'schemaLocation']);

/** Namespace URI of the XSD built-in types. */
const XSD_NAMESPACE = 'http://www.w3.org/2001/XMLSchema';

/** The built-in types of XML Schema 1.0 with simple content, which an `xsi:type` may name. */
const SIMPLE_TYPES = new Set(
  [
    'anySimpleType string normalizedString token language Name NCName ID IDREF IDREFS ENTITY',
    'ENTITIES NMTOKEN NMTOKENS boolean decimal integer nonPositiveInteger negativeInteger long',
    'int short byte nonNegativeInteger unsignedLong unsignedInt unsignedShort unsignedByte',
    'positiveInteger float double duration dateTime time date gYearMonth gYear gMonthDay gDay',
    'gMonth hexBinary base64Binary anyURI QName NOTATION',
  ]
    .join(' ')
    .split(' '),
);

/**
 * The document elements, the only elements of their namespaces, each of a type of its name. The
 * schema of a document declares its own and not the other.
 */
const DOCUMENTS = [
  { namespace: NS.invoice, type: 'Invoice' },
  { namespace: NS.creditNote, type: 'CreditNote' },
] as const;

/** Text other than XML whitespace. */
const CONTENT = /[^\t\n\r ]/;

/** A type name, by namespace and local name: `{cbc}IDType`. */
interface TypeName {
  /** Its local name. */
  readonly local: string;
  /** Its namespace URI. */
  readonly namespace: string;
}

/** What the walk of one document accumulates, and what it reads besides the tree. */
interface Walk {
  /** The elements that hold a CDATA section. */
  readonly cdata: ReadonlySet<UblElement>;
  /**
   * The document element's kind and namespace. The schema of an invoice declares the `Invoice`
   * element and its type and not the `CreditNote` ones, and the other way round.
   */
  readonly document: (typeof DOCUMENTS)[number];
  /** The issues, in document order. */
  readonly issues: Issue[];
  /** Offset to line and column of the source text. */
  readonly locate: Locator;
  /** The model path of every element the walk visits. */
  readonly paths: Map<UblElement, PathLink>;
  /** The namespace declarations in scope on each element. */
  readonly scopes: ReadonlyMap<UblElement, Scope>;
}

/**
 * What the structure step found: the view, its issues and the model path of each element.
 *
 * @example
 * ```ts
 * const { document, issues } = readStructure(parseTree(xml), 'Invoice', createLocator(xml));
 * ```
 */
export interface StructureReading {
  /** The view: the properties of the document element, without its `kind`. */
  readonly document: Record<string, unknown>;
  /** The issues, in document order. */
  readonly issues: readonly Issue[];
  /** The model path of every element the walk visited. */
  readonly paths: ReadonlyMap<UblElement, PathLink>;
}

/**
 * Checks a document's tree against the UBL 2.1 grammar and reads it into the view.
 *
 * @param tree - The document, its document element an `Invoice` or a `CreditNote` in its UBL
 *   namespace.
 * @param kind - Which one it is.
 * @param locate - Offset to line and column of the source text.
 * @returns The view, the issues and the model paths.
 * @example
 * ```ts
 * readStructure(parseTree(xml), 'Invoice', createLocator(xml)).issues; // [] for a valid UBL 2.1 invoice
 * ```
 */
export function readStructure(
  tree: ParsedTree,
  kind: 'CreditNote' | 'Invoice',
  locate: Locator,
): StructureReading {
  const { cdata, root, scopes } = tree;
  const own = kind === 'Invoice' ? DOCUMENTS[0] : DOCUMENTS[1];
  const walk: Walk = {
    cdata,
    document: own,
    issues: [],
    locate,
    paths: new Map([[root, ROOT_PATH]]),
    scopes,
  };
  const type = { local: `${kind}Type`, namespace: root.namespace };
  const document = readAggregate(root, own, type, ROOT_PATH, true, walk);
  return { document, issues: walk.issues, paths: walk.paths };
}

/**
 * A model path, as a link to the path of the element above it: an element the view holds adds its
 * property, and its index where UBL 2.1 lets it repeat, to its parent's path, and any other
 * shares its parent's. A link costs the same at any depth; {@link modelPath} and {@link pathText}
 * write it out where an issue or a place needs it.
 *
 * @example
 * ```ts
 * const line: PathLink = { index: 0, outer: ROOT_PATH, prop: 'invoiceLine' };
 * modelPath({ index: undefined, outer: line, prop: 'id' }); // ['invoiceLine', 0, 'id']
 * ```
 */
export interface PathLink {
  /** Its index among the elements of its property, for a property that is a list. */
  readonly index: number | undefined;
  /** The path it extends; `undefined` for the document element's. */
  readonly outer: PathLink | undefined;
  /** The property it adds; `''` for the document element's path. */
  readonly prop: string;
}

/**
 * The model path of the document element: the empty path.
 *
 * @example
 * ```ts
 * modelPath(ROOT_PATH); // []
 * ```
 */
export const ROOT_PATH: PathLink = { index: undefined, outer: undefined, prop: '' };

/** The model path of each link, once written out. */
const modelPaths = new WeakMap<PathLink, ModelPath>();

/**
 * The model path a link stands for, written out once per link: the issues and places of one
 * element share it.
 *
 * @param link - The link.
 * @returns The path, its segments from the document element down.
 * @example
 * ```ts
 * modelPath(ROOT_PATH); // []
 * ```
 */
export function modelPath(link: PathLink): ModelPath {
  let path = modelPaths.get(link);
  if (path === undefined) {
    const segments: (number | string)[] = [];
    // The document element's link, the last, adds nothing.
    for (let step = link; step.outer !== undefined; step = step.outer) {
      if (step.index !== undefined) {
        segments.push(step.index);
      }
      segments.push(step.prop);
    }
    // A copy of exactly its length: the list grown by pushing keeps spare room, a third more on a
    // deep path, and each issue on an element of its own holds its own path.
    path = segments.reverse().slice();
    modelPaths.set(link, path);
  }
  return path;
}

/** The model path of each link as text, once written. */
const pathTexts = new WeakMap<PathLink, string>();

/**
 * The model path a link stands for, as `pathToString()` of `@einvoice-ts/core` writes it, built
 * on the text of the path it extends, so that the texts of nested paths share their common part
 * (JavaScript engines keep a concatenation as a reference to its parts).
 *
 * @param link - The link.
 * @returns The text: `invoiceLine[2].price.priceAmount`; `''` for the document element's path.
 * @example
 * ```ts
 * pathText({ index: 2, outer: ROOT_PATH, prop: 'invoiceLine' }); // 'invoiceLine[2]'
 * ```
 */
export function pathText(link: PathLink): string {
  const known = pathTexts.get(link);
  if (known !== undefined) {
    return known;
  }
  // The links above it that have no text yet, nearest first.
  const pending: PathLink[] = [];
  let text = '';
  for (let step: PathLink | undefined = link; step !== undefined; step = step.outer) {
    const above = pathTexts.get(step);
    if (above !== undefined) {
      text = above;
      break;
    }
    pending.push(step);
  }
  for (const step of pending.reverse()) {
    if (step.outer !== undefined) {
      text = text === '' ? step.prop : `${text}.${step.prop}`;
      text = step.index === undefined ? text : `${text}[${String(step.index)}]`;
    }
    pathTexts.set(step, text);
  }
  return text;
}

/** The location of each element, once written. */
const locations = new WeakMap<UblElement, string>();

/**
 * The location of a node as the OIOUBL stylesheets write it: each element ancestor-or-self as
 * `/name[position among the siblings of that name]`, names as written. Each element's location
 * is written once, on its parent's, so that the locations of nested elements share their common
 * part (JavaScript engines keep a concatenation as a reference to its parts): the locations of
 * many elements deep in a document take memory in proportion to their number, not to their
 * depth.
 *
 * @param node - The node.
 * @returns The location; an attribute or a text is located at its element, the document node
 *   at `''`.
 * @example
 * ```ts
 * stylesheetLocation(tree.root); // '/Invoice[1]'
 * ```
 */
export function stylesheetLocation(node: UblNode): string {
  const element =
    node.kind === 'element'
      ? node
      : node.kind === 'document' || node.parent.kind === 'document'
        ? undefined
        : node.parent;
  if (element === undefined) {
    return '';
  }
  // The element and its ancestors that have no location yet, nearest first.
  const pending: UblElement[] = [];
  let location = '';
  for (let step: UblNode = element; step.kind === 'element'; step = step.parent) {
    const above = locations.get(step);
    if (above !== undefined) {
      location = above;
      break;
    }
    pending.push(step);
  }
  for (const step of pending.reverse()) {
    location = `${location}/${step.name}[${String(positionOf(step))}]`;
    locations.set(step, location);
  }
  return location;
}

/** The position of each element among its parent's children of the same name, once counted. */
const positions = new WeakMap<UblElement, number>();

/**
 * The position of an element among its parent's children of the same name, counting the
 * positions of all of them the first time one is asked for, so that locating every child of an
 * element takes time in proportion to their number.
 *
 * @param element - The element.
 * @returns Its position, from 1.
 */
function positionOf(element: UblElement): number {
  const known = positions.get(element);
  if (known !== undefined) {
    return known;
  }
  const counts = new Map<string, number>();
  let position = 0;
  for (const sibling of element.parent.children) {
    if (sibling.kind === 'element') {
      const count = (counts.get(sibling.name) ?? 0) + 1;
      counts.set(sibling.name, count);
      positions.set(sibling, count);
      position = sibling === element ? count : position;
    }
  }
  return position;
}

/**
 * The qualified name of an element, as an issue names it: the document element as `ubl:Invoice`
 * or `ubl:CreditNote`, as the Peppol BIS diagnostics name it; any other under UBL's prefixes
 * (`cac:Party`, `cbc:ID`, `ext:UBLExtensions`), or as the EQName `Q{uri}local` in another
 * namespace.
 *
 * @param element - The element.
 * @returns The name.
 */
function qualified(element: UblElement): string {
  return element.parent.kind === 'document'
    ? `ubl:${element.local}`
    : qualify(element.namespace, element.local, element.name);
}

/** What one issue states, before the walk completes it. */
interface Report {
  /** The values that explain it. */
  readonly data: Readonly<Record<string, string>>;
  /** Its family: `xml` or `xsd`. */
  readonly family?: string;
  /** Its id. */
  readonly id: string;
  /** Its message. */
  readonly message: string;
  /** The node it is about: an element, an attribute or a text. */
  readonly node: UblNode;
  /** Its model path. */
  readonly path: PathLink;
  /** Its XPath, when it is not the node's location. */
  readonly xpath?: string;
}

/**
 * Records an issue.
 *
 * @param walk - The walk.
 * @param report - The issue.
 */
function emit(walk: Walk, report: Report): void {
  const { node } = report;
  const element = node.kind === 'element' ? node : (node.parent as UblElement);
  walk.issues.push(
    createIssue({
      data: report.data,
      family: report.family ?? 'xml',
      id: report.id,
      location: walk.locate(node.kind === 'text' ? node.start : element.start),
      message: report.message,
      path: modelPath(report.path),
      pathString: pathText(report.path),
      severity: 'fatal',
      source: 'structure',
      xpath: report.xpath ?? stylesheetLocation(node),
    }),
  );
}

/**
 * The type UBL 2.1 declares a particle's element with: an aggregate's type, or the type of a
 * leaf's own name (`cbc:ID` is of `cbc:IDType`), in the element's namespace.
 *
 * @param particle - The particle.
 * @returns The type's name.
 */
function typeOf(particle: UblParticle): TypeName {
  return {
    local: `${particle.kind === 'aggregate' ? particle.type : particle.local}Type`,
    namespace: particle.namespace,
  };
}

/**
 * Reads an aggregate, checking its attributes, its text and its children against its type.
 *
 * @param element - The aggregate.
 * @param of - Its UBL 2.1 type, and the namespaces of the one element it holds instead of
 *   children, for `ext:ExtensionContent`.
 * @param of.type - The type.
 * @param of.wildcard - The namespaces, `##other`; absent for a type with children.
 * @param type - The name of its type, which an `xsi:type` on it may name.
 * @param path - Its model path.
 * @param inView - Whether the view holds it; its content shares its path when not.
 * @param walk - The walk.
 * @returns Its view: a property per child the view holds, in schema order.
 */
function readAggregate(
  element: UblElement,
  of: { readonly type: UblTypeName; readonly wildcard?: string },
  type: TypeName,
  path: PathLink,
  inView: boolean,
  walk: Walk,
): Record<string, unknown> {
  const name = qualified(element);
  checkAttributes(element, undefined, type, path, walk);
  checkText(element, name, path, walk);
  if (of.wildcard !== undefined) {
    readWildcard(element, name, path, walk);
    return {};
  }
  const particles = childrenOf(of.type);
  const values = new Map<UblParticle, unknown[]>();
  const counts = new Map<UblParticle, number>();
  // The furthest child in schema order so far, which a child before it in the schema follows.
  let highest = -1;
  let highestName = '';
  for (const child of element.children) {
    if (child.kind !== 'element') {
      continue;
    }
    const index = particles.findIndex(
      (particle) => particle.local === child.local && particle.namespace === child.namespace,
    );
    const particle = particles[index];
    if (particle === undefined) {
      walk.paths.set(child, path);
      emit(walk, {
        data: { element: qualified(child), parent: name },
        id: CODES.unknownElement,
        message: `Element ${qualified(child)} is not part of UBL 2.1 in ${name}.`,
        node: child,
        path,
      });
      continue;
    }
    const count = counts.get(particle) ?? 0;
    counts.set(particle, count + 1);
    const list = values.get(particle) ?? [];
    values.set(particle, list);
    // What an `ext:` element holds follows the extension's own schema, which the view cannot type.
    const held = inView && particle.prefix !== 'ext';
    const childPath: PathLink = held
      ? { index: particle.repeats ? list.length : undefined, outer: path, prop: particle.prop }
      : path;
    walk.paths.set(child, childPath);
    if (index < highest) {
      emit(walk, {
        data: { after: highestName, element: particle.name },
        id: CODES.order,
        message: `Element ${particle.name} is out of sequence: UBL 2.1 puts it before ${highestName}.`,
        node: child,
        path: childPath,
      });
    } else {
      highest = index;
      highestName = particle.name;
    }
    if (count > 0 && !particle.repeats) {
      emit(walk, {
        data: { element: particle.name, max: '1' },
        id: CODES.cardinality,
        message: `Element ${particle.name} may appear at most once in ${name}.`,
        node: child,
        path: childPath,
      });
    }
    const value = readParticle(child, particle, childPath, held, walk);
    if (held && (particle.repeats || count === 0)) {
      list.push(value);
    }
  }
  for (const particle of particles) {
    if (particle.min === 1 && !counts.has(particle)) {
      emit(walk, {
        data: { element: particle.name, min: '1' },
        id: CODES.cardinality,
        message: `Element ${particle.name} must appear in ${name}.`,
        node: element,
        path,
      });
    }
  }
  // In schema order, as `readUbl()` builds the view.
  const node: Record<string, unknown> = {};
  for (const particle of particles) {
    const list = values.get(particle) ?? [];
    if (list.length > 0) {
      node[particle.prop] = particle.repeats ? list : list[0];
    }
  }
  return node;
}

/**
 * Reads an element as the particle it matched.
 *
 * @param element - The element.
 * @param particle - Its particle.
 * @param path - Its model path.
 * @param inView - Whether the view holds it.
 * @param walk - The walk.
 * @returns Its view.
 */
function readParticle(
  element: UblElement,
  particle: UblParticle,
  path: PathLink,
  inView: boolean,
  walk: Walk,
): unknown {
  return particle.kind === 'aggregate'
    ? readAggregate(element, particle, typeOf(particle), path, inView, walk)
    : readLeaf(element, particle, typeOf(particle), path, walk);
}

/**
 * Reads the content of a type that holds one element of another namespace,
 * `ext:ExtensionContent`: it must hold exactly one, in a namespace other than `ext:` and not in
 * none, which is read as `processContents="lax"` reads it ({@link readLax}).
 *
 * @param element - The element.
 * @param name - Its qualified name.
 * @param path - Its model path, which its content shares.
 * @param walk - The walk.
 */
function readWildcard(element: UblElement, name: string, path: PathLink, walk: Walk): void {
  const children = element.children.filter(
    (child): child is UblElement => child.kind === 'element',
  );
  const [first] = children;
  if (first === undefined) {
    emit(walk, {
      data: { element: name, min: '1' },
      id: CODES.cardinality,
      message: `Element ${name} must hold one element of a namespace other than ext:.`,
      node: element,
      path,
    });
    return;
  }
  for (const child of children) {
    walk.paths.set(child, path);
  }
  if (first.namespace === '' || first.namespace === EXT_NAMESPACE) {
    emit(walk, {
      data: { element: qualified(first), parent: name },
      id: CODES.unknownElement,
      message: `Element ${qualified(first)} is not part of UBL 2.1 in ${name}, which holds one element of a namespace other than ext:.`,
      node: first,
      path,
    });
  } else {
    readLax(first, path, walk);
  }
  for (const extra of children.slice(1)) {
    emit(walk, {
      data: { element: qualified(extra), max: '1' },
      id: CODES.cardinality,
      message: `Element ${name} may hold one element only.`,
      node: extra,
      path,
    });
  }
}

/**
 * Reads an element of an extension's content as `processContents="lax"` reads it: an element of
 * the signature schemas is not checked, with all it holds; one the grammar declares is checked as
 * it is anywhere; one with an `xsi:type` is checked as that type; any other is not checked, but
 * its children are, by these same rules.
 *
 * @param element - The element.
 * @param path - The model path of the extension, which its content shares.
 * @param walk - The walk.
 */
function readLax(element: UblElement, path: PathLink, walk: Walk): void {
  walk.paths.set(element, path);
  if (signatureElements().get(element.namespace)?.has(element.local) === true) {
    return;
  }
  const { document } = walk;
  if (element.namespace === document.namespace && element.local === document.type) {
    const type = { local: `${document.type}Type`, namespace: document.namespace };
    readAggregate(element, document, type, path, false, walk);
    return;
  }
  const particle = grammar().elements.get(`${element.namespace} ${element.local}`);
  if (particle !== undefined) {
    readParticle(element, particle, path, false, walk);
    return;
  }
  const typed = element.attributes.find(
    (attribute) => attribute.namespace === XSI_NAMESPACE && attribute.local === 'type',
  );
  if (typed === undefined) {
    readLaxChildren(element, path, walk);
    return;
  }
  const name = resolveQName(walk.scopes.get(element), typed.value);
  const type = name === undefined ? undefined : typeNamed(name, document);
  if (name === undefined || type === undefined) {
    emit(walk, {
      data: { attribute: typed.name, element: qualified(element), value: typed.value },
      id: CODES.unknownAttribute,
      message: `Attribute ${typed.name} of ${qualified(element)} names \`${typed.value}\`, which is not a type of the UBL 2.1 schemas.`,
      node: typed,
      path,
      xpath: `${stylesheetLocation(element)}/@${typed.name}`,
    });
    return;
  }
  switch (type.kind) {
    case 'aggregate': {
      readAggregate(element, type.of, name, path, false, walk);
      break;
    }
    case 'any': {
      readLaxChildren(element, path, walk);
      break;
    }
    case 'leaf': {
      readLeaf(element, type.particle, name, path, walk);
      break;
    }
    case 'simple': {
      checkAttributes(element, undefined, name, path, walk);
      readText(element, qualified(element), path, walk, (text) => {
        if (!inLexicalSpace(name.local, text, walk.scopes.get(element))) {
          emit(walk, lexical(element, qualified(element), name.local, text, path));
        }
      });
      break;
    }
    case 'unchecked': {
      break;
    }
  }
}

/**
 * Reads the element children of an element of an extension's content, as {@link readLax} reads
 * each.
 *
 * @param element - The element.
 * @param path - The model path of the extension.
 * @param walk - The walk.
 */
function readLaxChildren(element: UblElement, path: PathLink, walk: Walk): void {
  for (const child of element.children) {
    if (child.kind === 'element') {
      readLax(child, path, walk);
    }
  }
}

/**
 * The expanded name a QName written in a value stands for, resolved as xmllint resolves an
 * `xsi:type`: the prefix against the declarations in scope, no prefix against the default
 * namespace, and whitespace around it not stripped.
 *
 * @param scope - The declarations in scope on the element that carries the value.
 * @param value - The value.
 * @returns The name, or `undefined` when the value is not a QName or its prefix is not declared.
 */
function resolveQName(scope: Scope | undefined, value: string): TypeName | undefined {
  const colon = value.indexOf(':');
  const prefix = colon === -1 ? '' : value.slice(0, colon);
  const local = value.slice(colon + 1);
  const namespace = scope?.get(prefix) ?? (prefix === '' ? '' : undefined);
  return namespace === undefined || !/^[\p{L}_][\p{L}\p{N}_.\-·]*$/u.test(local)
    ? undefined
    : { local, namespace };
}

/** What an `xsi:type` makes of an element of an extension's content. */
type Typed =
  | {
      /** `xs:anyType`: any attributes, any content, read laxly. */
      readonly kind: 'any';
    }
  | {
      /** A leaf type of the grammar: the element is read as the leaf whose type it is. */
      readonly kind: 'leaf';
      /** The leaf. */
      readonly particle: Exclude<UblParticle, { readonly kind: 'aggregate' }>;
    }
  | {
      /** An aggregate type of the grammar, or a document's type. */
      readonly kind: 'aggregate';
      /** The type. */
      readonly of: { readonly type: UblTypeName; readonly wildcard?: string };
    }
  | {
      /** An XSD built-in simple type: text only, in its lexical space. */
      readonly kind: 'simple';
    }
  | {
      /** A type of the schema set the grammar does not have: the element is not checked. */
      readonly kind: 'unchecked';
    };

/**
 * What a type named by an `xsi:type` makes of an element.
 *
 * @param name - The type's name.
 * @param document - The document element's kind and namespace, whose schema declares its type
 *   and not the other document's.
 * @returns How the element is read; `undefined` for a name that is no type of the schemas.
 */
function typeNamed(name: TypeName, document: (typeof DOCUMENTS)[number]): Typed | undefined {
  const { local, namespace } = name;
  if (namespace === XSD_NAMESPACE) {
    if (local === 'anyType') {
      return { kind: 'any' };
    }
    return SIMPLE_TYPES.has(local) ? { kind: 'simple' } : undefined;
  }
  const known = grammar().types.get(`${namespace} ${local}`);
  if (known !== undefined) {
    return known;
  }
  if (namespace === document.namespace && local === `${document.type}Type`) {
    return { kind: 'aggregate', of: document };
  }
  return SCHEMA_NAMESPACES.includes(namespace) &&
    !DOCUMENTS.some((candidate) => candidate.namespace === namespace)
    ? { kind: 'unchecked' }
    : undefined;
}

/** The elements and types the grammar declares, by namespace URI and local name, once read. */
let declared:
  | undefined
  | {
      readonly elements: ReadonlyMap<string, UblParticle>;
      readonly types: ReadonlyMap<string, Typed>;
    };

/**
 * The elements the grammar declares and their types: UBL declares each `cac:`, `cbc:` and `ext:`
 * element once, globally, with one type, which an `xsi:type` names as `cac:PartyType`.
 *
 * @returns The elements and the types, keyed `namespace local`.
 */
function grammar(): {
  readonly elements: ReadonlyMap<string, UblParticle>;
  readonly types: ReadonlyMap<string, Typed>;
} {
  if (declared === undefined) {
    const elements = new Map<string, UblParticle>();
    const types = new Map<string, Typed>();
    const reached: UblTypeName[] = ['Invoice', 'CreditNote'];
    for (const type of reached) {
      for (const particle of childrenOf(type)) {
        const key = `${particle.namespace} ${particle.local}`;
        if (!elements.has(key)) {
          elements.set(key, particle);
          const { local, namespace } = typeOf(particle);
          types.set(
            `${namespace} ${local}`,
            particle.kind === 'aggregate'
              ? { kind: 'aggregate', of: particle }
              : { kind: 'leaf', particle },
          );
          if (particle.kind === 'aggregate' && !reached.includes(particle.type)) {
            reached.push(particle.type);
          }
        }
      }
    }
    declared = { elements, types };
  }
  return declared;
}

/** The global elements of the signature schemas, by namespace, once read. */
let signatures: ReadonlyMap<string, ReadonlySet<string>> | undefined;

/**
 * The global elements of the signature schemas UBL 2.1 imports, by namespace.
 *
 * @returns Their local names, by namespace URI.
 */
function signatureElements(): ReadonlyMap<string, ReadonlySet<string>> {
  signatures ??= new Map(
    Object.entries(SIGNATURE_ELEMENTS).map(([namespace, names]) => [
      namespace,
      new Set(names.split(' ')),
    ]),
  );
  return signatures;
}

/**
 * Reads a leaf: checks its attributes against its term, that it holds no element, and its value
 * against the lexical space of the term's XSD type.
 *
 * @param element - The leaf.
 * @param particle - Its particle.
 * @param type - The name of its type, which an `xsi:type` on it may name.
 * @param path - Its model path.
 * @param walk - The walk.
 * @returns Its text, or `{ value, ...attributes }` for a valued term.
 */
function readLeaf(
  element: UblElement,
  particle: Exclude<UblParticle, { readonly kind: 'aggregate' }>,
  type: TypeName,
  path: PathLink,
  walk: Walk,
): unknown {
  const { term } = particle;
  const attributes = checkAttributes(element, term, type, path, walk);
  const text = readText(element, particle.name, path, walk, (value) => {
    if (!inLexicalSpace(term.value, value)) {
      emit(walk, lexical(element, particle.name, term.value, value, path));
    }
  });
  if (particle.kind === 'text') {
    return text;
  }
  return {
    value: text,
    ...Object.fromEntries(
      term.attributes.flatMap(({ name, prop }) => {
        const value = attributes.get(name);
        return value === undefined ? [] : [[prop, value]];
      }),
    ),
  };
}

/**
 * Reads the text of an element of simple content, reporting every element it holds, and checks
 * the text.
 *
 * @param element - The element.
 * @param name - What the messages name it.
 * @param path - Its model path.
 * @param walk - The walk.
 * @param check - Checks the text.
 * @returns The text.
 */
function readText(
  element: UblElement,
  name: string,
  path: PathLink,
  walk: Walk,
  check: (text: string) => void,
): string {
  let text = '';
  for (const child of element.children) {
    if (child.kind === 'text') {
      text += child.value;
    } else if (child.kind === 'element') {
      walk.paths.set(child, path);
      emit(walk, {
        data: { element: qualified(child), parent: name },
        id: CODES.unknownElement,
        message: `Element ${qualified(child)} is not part of UBL 2.1 in ${name}, which holds text only.`,
        node: child,
        path,
      });
    }
  }
  check(text);
  return text;
}

/**
 * The issue for a value outside the lexical space of its XSD type.
 *
 * @param node - The leaf or the attribute.
 * @param name - What the message names: `cbc:IssueDate`, `cbc:Note/@languageID`.
 * @param type - The XSD type.
 * @param value - The value, as written.
 * @param path - The model path.
 * @returns The report.
 */
function lexical(node: UblNode, name: string, type: string, value: string, path: PathLink): Report {
  return {
    data: { expected: `xs:${type}`, value },
    family: 'xsd',
    id: CODES.lexical,
    message: `${name} value \`${value}\` is not in the lexical space of xs:${type}.`,
    node,
    path,
    ...(node.kind === 'attribute' ? { xpath: `${stylesheetLocation(node)}/@${node.name}` } : {}),
  };
}

/**
 * Checks an element's attributes: each one its term gives it (none for an aggregate), in the
 * lexical space of its type, every required one present, and otherwise only
 * `xsi:schemaLocation`, `xsi:noNamespaceSchemaLocation` and an `xsi:type` that names the element's
 * own type.
 *
 * @param element - The element.
 * @param term - Its term; `undefined` for an aggregate.
 * @param type - The name of its type.
 * @param path - Its model path.
 * @param walk - The walk.
 * @returns The values of the attributes its term gives it, by name.
 */
function checkAttributes(
  element: UblElement,
  term: UblTerm | undefined,
  type: TypeName,
  path: PathLink,
  walk: Walk,
): Map<string, string> {
  const name = qualified(element);
  const values = new Map<string, string>();
  for (const attribute of element.attributes) {
    const declaration =
      attribute.namespace === ''
        ? term?.attributes.find((candidate) => candidate.name === attribute.local)
        : undefined;
    if (declaration !== undefined) {
      values.set(attribute.local, attribute.value);
      if (!inLexicalSpace(declaration.type, attribute.value)) {
        emit(
          walk,
          lexical(attribute, `${name}/@${attribute.name}`, declaration.type, attribute.value, path),
        );
      }
    } else if (!allowedXsi(element, attribute, type, walk)) {
      emit(walk, {
        data: { attribute: attribute.name, element: name },
        id: CODES.unknownAttribute,
        message: `Attribute ${attribute.name} of ${name} is not part of UBL 2.1.`,
        node: attribute,
        path,
        xpath: `${stylesheetLocation(element)}/@${attribute.name}`,
      });
    }
  }
  for (const required of term?.attributes ?? []) {
    if (required.required && !values.has(required.name)) {
      emit(walk, {
        data: { attribute: required.name, element: name, min: '1' },
        id: CODES.cardinality,
        message: `Attribute ${required.name} of ${name} is required.`,
        node: element,
        path,
      });
    }
  }
  return values;
}

/**
 * Whether an attribute is one of the XML Schema instance namespace an element may carry without
 * declaring it: `xsi:schemaLocation`, `xsi:noNamespaceSchemaLocation`, or an `xsi:type` that names
 * the type the element is checked as, which no other type of UBL 2.1 derives from.
 *
 * @param element - The element.
 * @param attribute - The attribute.
 * @param attribute.local - Its local name.
 * @param attribute.namespace - Its namespace URI.
 * @param attribute.value - Its value.
 * @param type - The name of the element's type.
 * @param walk - The walk.
 * @returns `true` when the element may carry it.
 */
function allowedXsi(
  element: UblElement,
  attribute: { readonly local: string; readonly namespace: string; readonly value: string },
  type: TypeName,
  walk: Walk,
): boolean {
  if (attribute.namespace !== XSI_NAMESPACE) {
    return false;
  }
  if (attribute.local !== 'type') {
    return XSI_ALLOWED.has(attribute.local);
  }
  const named = resolveQName(walk.scopes.get(element), attribute.value);
  return named?.namespace === type.namespace && named.local === type.local;
}

/**
 * Reports the first text other than whitespace an element of element-only content holds, or a
 * CDATA section it holds, which XML Schema counts as text even when it is whitespace or empty.
 *
 * @param element - The element.
 * @param name - Its qualified name.
 * @param path - Its model path.
 * @param walk - The walk.
 */
function checkText(element: UblElement, name: string, path: PathLink, walk: Walk): void {
  const text = element.children.find((child) => child.kind === 'text' && CONTENT.test(child.value));
  if (text !== undefined || walk.cdata.has(element)) {
    emit(walk, {
      data: { element: name },
      id: CODES.mixedContent,
      message: `Element ${name} must not carry text of its own.`,
      node: text ?? element,
      path,
    });
  }
}
