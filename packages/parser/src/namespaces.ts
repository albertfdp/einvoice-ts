/**
 * Namespace resolution for the parser: a scope stack of `xmlns` declarations, and the rules that
 * turn a qualified name into a namespace URI and a local name.
 *
 * `@rgrove/parse-xml` reports names exactly as the document writes them, prefix included, so the
 * parser resolves them itself. Everything downstream matches on URIs: a document that spells the
 * aggregate namespace `n1:` parses into the same model as one that makes it the default.
 */
import { NS } from '@einvoice-ts/core';

/**
 * The namespace declarations in force at one point of the document: prefix to URI, with the
 * empty prefix standing for the default namespace.
 *
 * @example
 * ```ts
 * import { childScope, ROOT_SCOPE } from '@einvoice-ts/parser';
 *
 * const scope: NamespaceScope = childScope(ROOT_SCOPE, { 'xmlns:cbc': NS.cbc });
 * ```
 */
export type NamespaceScope = ReadonlyMap<string, string>;

/** A resolved qualified name. */
export interface ResolvedName {
  /** Local name, without the prefix. */
  readonly local: string;
  /** Namespace URI; the empty string when the name is in no namespace. */
  readonly namespace: string;
}

/** Namespace URI of the UBL extension vocabulary, which the Peppol subset forbids. */
export const EXT_NAMESPACE =
  'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2';

/** Namespace URI of the XML Schema instance vocabulary (`xsi:schemaLocation`, `xsi:nil`). */
export const XSI_NAMESPACE = 'http://www.w3.org/2001/XMLSchema-instance';

/** Namespace URI the `xml` prefix is bound to without being declared. */
export const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';

/**
 * The declarations in force outside the document element: only the two prefixes the XML
 * Namespaces specification reserves.
 *
 * @example
 * ```ts
 * import { resolveAttribute, ROOT_SCOPE } from '@einvoice-ts/parser';
 *
 * resolveAttribute(ROOT_SCOPE, 'xml:lang').namespace; // 'http://www.w3.org/XML/1998/namespace'
 * ```
 */
export const ROOT_SCOPE: NamespaceScope = new Map([['xml', XML_NAMESPACE]]);

/** The prefix each UBL namespace is spelled with in an XPath, whatever the document uses. */
const CANONICAL_PREFIX: ReadonlyMap<string, string> = new Map([
  [EXT_NAMESPACE, 'ext'],
  [NS.cac, 'cac'],
  [NS.cbc, 'cbc'],
  [NS.creditNote, 'ubl'],
  [NS.invoice, 'ubl'],
]);

/**
 * Whether an attribute name declares a namespace rather than carrying data.
 *
 * @param name - The attribute name, as written.
 * @returns `true` for `xmlns` and `xmlns:*`.
 * @example
 * ```ts
 * import { isNamespaceDeclaration } from '@einvoice-ts/parser';
 *
 * isNamespaceDeclaration('xmlns:cbc'); // true
 * ```
 */
export function isNamespaceDeclaration(name: string): boolean {
  return name === 'xmlns' || name.startsWith('xmlns:');
}

/**
 * The local part of a qualified name.
 *
 * @param name - The qualified name, as written.
 * @returns Everything after the first colon, or the whole name when it has none.
 * @example
 * ```ts
 * import { localNameOf } from '@einvoice-ts/parser';
 *
 * localNameOf('cbc:ID'); // 'ID'
 * ```
 */
export function localNameOf(name: string): string {
  const colon = name.indexOf(':');
  return colon === -1 ? name : name.slice(colon + 1);
}

/**
 * The scope in force inside an element, given the scope outside it and its attributes.
 *
 * An element that declares nothing shares its parent's scope, so a deep document allocates one
 * map per declaring element rather than one per element.
 *
 * @param parent - The scope outside the element.
 * @param attributes - Every attribute of the element, namespace declarations included.
 * @returns The scope inside the element.
 * @example
 * ```ts
 * import { childScope, ROOT_SCOPE } from '@einvoice-ts/parser';
 * import { NS } from '@einvoice-ts/core';
 *
 * const scope = childScope(ROOT_SCOPE, { 'xmlns:cbc': NS.cbc });
 * ```
 */
export function childScope(
  parent: NamespaceScope,
  attributes: Readonly<Record<string, string>>,
): NamespaceScope {
  let scope: Map<string, string> | undefined;
  for (const [name, value] of Object.entries(attributes)) {
    if (!isNamespaceDeclaration(name)) {
      continue;
    }
    scope ??= new Map(parent);
    scope.set(name === 'xmlns' ? '' : name.slice('xmlns:'.length), value);
  }
  return scope ?? parent;
}

/**
 * Resolves the qualified name of an element.
 *
 * An unprefixed element name is in the default namespace; an unbound prefix leaves the element in
 * no namespace, which makes it unknown to the schema rather than a parse failure.
 *
 * @param scope - The declarations in force on the element.
 * @param name - The qualified name, as written.
 * @returns Its namespace URI and local name.
 * @example
 * ```ts
 * import { childScope, resolveElement, ROOT_SCOPE } from '@einvoice-ts/parser';
 * import { NS } from '@einvoice-ts/core';
 *
 * resolveElement(childScope(ROOT_SCOPE, { xmlns: NS.invoice }), 'Invoice').namespace;
 * // 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2'
 * ```
 */
export function resolveElement(scope: NamespaceScope, name: string): ResolvedName {
  const colon = name.indexOf(':');
  const prefix = colon === -1 ? '' : name.slice(0, colon);
  return { local: colon === -1 ? name : name.slice(colon + 1), namespace: scope.get(prefix) ?? '' };
}

/**
 * Resolves the qualified name of an attribute.
 *
 * Unlike an element, an unprefixed attribute is never in the default namespace.
 *
 * @param scope - The declarations in force on the element carrying the attribute.
 * @param name - The qualified name, as written.
 * @returns Its namespace URI and local name.
 * @example
 * ```ts
 * import { resolveAttribute, ROOT_SCOPE } from '@einvoice-ts/parser';
 *
 * resolveAttribute(ROOT_SCOPE, 'schemeID'); // { local: 'schemeID', namespace: '' }
 * ```
 */
export function resolveAttribute(scope: NamespaceScope, name: string): ResolvedName {
  const colon = name.indexOf(':');
  if (colon === -1) {
    return { local: name, namespace: '' };
  }
  return { local: name.slice(colon + 1), namespace: scope.get(name.slice(0, colon)) ?? '' };
}

/**
 * The name an element is written with in a diagnostic's XPath.
 *
 * The four UBL namespaces get the prefix the Peppol documentation uses, whatever the document
 * chose; anything else is quoted as the document wrote it, because no better name exists.
 *
 * @param namespace - Namespace URI of the element.
 * @param local - Local name of the element.
 * @param written - The qualified name as the document writes it.
 * @returns The qualified name for an XPath.
 * @example
 * ```ts
 * import { qualify } from '@einvoice-ts/parser';
 * import { NS } from '@einvoice-ts/core';
 *
 * qualify(NS.cac, 'Party', 'n1:Party'); // 'cac:Party'
 * ```
 */
export function qualify(namespace: string, local: string, written: string): string {
  const prefix = CANONICAL_PREFIX.get(namespace);
  if (prefix === undefined) {
    return written;
  }
  // Most documents already use the canonical prefix: reuse the name instead of building it again.
  return written.length === prefix.length + 1 + local.length && written.startsWith(prefix)
    ? written
    : `${prefix}:${local}`;
}

/**
 * The name an element is matched with against the structural tables, which name elements the way
 * the Schematron does: its canonical qualified name in a UBL namespace (`cbc:UUID`), and a Clark
 * name (`{urn:x}UUID`) in any other namespace, which no table row can match.
 *
 * An element in a namespace the syntax does not use, or in the wrong one of the UBL namespaces
 * (`cbc:PaymentMeans` for `cac:PaymentMeans`), is not the element a rule is about, whatever its
 * local name.
 *
 * @param namespace - Namespace URI of the element.
 * @param local - Local name of the element.
 * @param qualified - Its name as {@link qualify} writes it.
 * @returns The name to match the tables with.
 * @example
 * ```ts
 * import { NS } from '@einvoice-ts/core';
 * import { segmentOf } from './namespaces';
 *
 * segmentOf(NS.cbc, 'UUID', 'cbc:UUID'); // 'cbc:UUID'
 * segmentOf('urn:x', 'UUID', 'x:UUID'); // '{urn:x}UUID'
 * ```
 */
export function segmentOf(namespace: string, local: string, qualified: string): string {
  return isUblNamespace(namespace) ? qualified : `{${namespace}}${local}`;
}

/**
 * Whether a namespace is one of the UBL vocabularies: the two document elements, the aggregate
 * and basic components, and the extensions.
 *
 * @param namespace - Namespace URI of an element.
 * @returns `true` for a UBL namespace.
 * @example
 * ```ts
 * import { NS } from '@einvoice-ts/core';
 * import { isUblNamespace } from './namespaces';
 *
 * isUblNamespace(NS.cbc); // true
 * isUblNamespace('http://www.w3.org/2000/09/xmldsig#'); // false
 * ```
 */
export function isUblNamespace(namespace: string): boolean {
  return CANONICAL_PREFIX.has(namespace);
}
