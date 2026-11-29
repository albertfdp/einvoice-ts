/**
 * Test-only helpers for comparing the serializer's output with the official Peppol examples.
 *
 * `toDocument` is a deliberately small, strict XML-to-model mapper - it is not the parser
 * (`@einvoice-ts/parser`): it has no diagnostics and throws on anything the runtime
 * schema does not know, which is exactly what makes it a useful oracle here. `canonicalize`
 * removes everything a serializer is free to choose - indentation, attribute order, namespace
 * prefixes, empty-element spelling - so the comparison is about content only.
 */
import type { DocumentKind, UncheckedDocument } from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { NS } from '@einvoice-ts/core';
import { childByQName, schemaFor } from '@einvoice-ts/core/schema';
import { parseXml, XmlElement } from '@rgrove/parse-xml';

/** In-scope namespace prefixes; the default namespace is the empty prefix. */
type Scope = ReadonlyMap<string, string>;

/** A qualified name resolved against a scope. */
interface QName {
  local: string;
  uri: string;
}

/**
 * The namespace scope inside an element: the scope it is in, plus its own `xmlns` declarations.
 *
 * @param outer - The scope the element appears in.
 * @param element - The element whose declarations to add.
 * @returns The scope for the element and its children.
 */
function extend(outer: Scope, element: XmlElement): Scope {
  const scope = new Map(outer);
  for (const [name, value] of Object.entries(element.attributes)) {
    if (name === 'xmlns') {
      scope.set('', value);
    } else if (name.startsWith('xmlns:')) {
      scope.set(name.slice('xmlns:'.length), value);
    }
  }
  return scope;
}

/**
 * Resolves a qualified name against a scope.
 *
 * @param name - The qualified name as written, e.g. `cbc:ID`.
 * @param scope - The namespace scope.
 * @param defaultsToScope - Whether an unprefixed name takes the default namespace (elements do,
 *   attributes do not).
 * @returns The namespace URI (empty when there is none) and the local name.
 */
function resolve(name: string, scope: Scope, defaultsToScope: boolean): QName {
  const colon = name.indexOf(':');
  if (colon === -1) {
    return { local: name, uri: defaultsToScope ? (scope.get('') ?? '') : '' };
  }
  return { local: name.slice(colon + 1), uri: scope.get(name.slice(0, colon)) ?? '' };
}

/**
 * The element children of an element, in document order.
 *
 * @param element - The parent element.
 * @returns Its children that are elements.
 */
const elementChildren = (element: XmlElement): XmlElement[] =>
  element.children.filter((child): child is XmlElement => child instanceof XmlElement);

/**
 * Maps a text element onto a model leaf: a plain string, or an object when attributes are set.
 *
 * @param node - The schema node of the element.
 * @param element - The parsed element.
 * @returns The model value.
 */
function mapLeaf(node: SchemaNode, element: XmlElement): unknown {
  const attributes: Record<string, string> = {};
  let count = 0;
  for (const attribute of node.attrs ?? []) {
    const raw = element.attributes[attribute.name];
    if (raw !== undefined) {
      attributes[attribute.prop] = raw;
      count += 1;
    }
  }
  return count === 0 ? element.text : { value: element.text, ...attributes };
}

/**
 * Maps an aggregate element onto a model object, driven by the runtime schema.
 *
 * @param node - The schema node of the element.
 * @param element - The parsed element.
 * @param outer - The namespace scope the element appears in.
 * @returns The model object.
 * @throws {Error} When the document contains an element the schema does not know.
 */
function mapComplex(node: SchemaNode, element: XmlElement, outer: Scope): Record<string, unknown> {
  const scope = extend(outer, element);
  const record: Record<string, unknown> = {};
  for (const child of elementChildren(element)) {
    const childScope = extend(scope, child);
    const { local, uri } = resolve(child.name, childScope, true);
    const childNode = childByQName(node, uri, local);
    if (childNode === undefined) {
      throw new Error(`\`${child.name}\` is not a child of \`${element.name}\` in the schema.`);
    }
    const value =
      childNode.children === undefined
        ? mapLeaf(childNode, child)
        : mapComplex(childNode, child, scope);
    if (childNode.max > 1) {
      const existing = record[childNode.prop];
      record[childNode.prop] = Array.isArray(existing) ? [...existing, value] : [value];
    } else {
      record[childNode.prop] = value;
    }
  }
  return record;
}

/**
 * Maps a UBL document onto the unchecked model.
 *
 * @param xml - The XML document.
 * @returns The document, with its `kind` taken from the root namespace.
 * @throws {Error} When the root is not an invoice or a credit note, or when any element is
 *   outside the Peppol BIS Billing 3.0 syntax.
 */
export function toDocument(xml: string): UncheckedDocument {
  const root = parseXml(xml).root;
  if (root === null) {
    throw new Error('The document has no root element.');
  }
  const scope = extend(new Map(), root);
  const { uri } = resolve(root.name, scope, true);
  if (uri !== NS.invoice && uri !== NS.creditNote) {
    throw new Error(`\`${uri}\` is not a Peppol BIS Billing 3.0 document namespace.`);
  }
  const kind: DocumentKind = uri === NS.invoice ? 'Invoice' : 'CreditNote';
  return { kind, ...mapComplex(schemaFor(kind), root, new Map()) };
}

/**
 * Rewrites an element as a canonical string: `{uri}local`, attributes sorted and namespace
 * prefixes resolved, inter-element whitespace dropped.
 *
 * @param element - The element to rewrite.
 * @param outer - The namespace scope it appears in.
 * @returns The canonical string.
 */
function canonicalElement(element: XmlElement, outer: Scope): string {
  const scope = extend(outer, element);
  const { local, uri } = resolve(element.name, scope, true);
  const name = `{${uri}}${local}`;
  const attributes = Object.entries(element.attributes)
    .filter(([attribute]) => attribute !== 'xmlns' && !attribute.startsWith('xmlns:'))
    .map(([attribute, value]) => {
      const resolved = resolve(attribute, scope, false);
      return ` {${resolved.uri}}${resolved.local}="${value}"`;
    })
    .sort()
    .join('');
  const children = elementChildren(element);
  const body =
    children.length > 0
      ? children.map((child) => canonicalElement(child, scope)).join('')
      : element.text;
  return `<${name}${attributes}>${body}</${name}>`;
}

/**
 * The canonical form of a UBL document: everything a serializer may choose freely is normalised
 * away, so two canonical forms are equal exactly when the documents say the same thing.
 *
 * @param xml - The XML document.
 * @returns The canonical string.
 * @throws {Error} When the document has no root element.
 */
export function canonicalize(xml: string): string {
  const root = parseXml(xml).root;
  if (root === null) {
    throw new Error('The document has no root element.');
  }
  return canonicalElement(root, new Map());
}
