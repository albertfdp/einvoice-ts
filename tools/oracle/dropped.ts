/**
 * The elements of a UBL document the model has no place for: an element the Peppol UBL schema
 * does not define where it sits (unknown, in another namespace, or forbidden by the Peppol syntax
 * and so absent from the model), or an occurrence past the number of times the schema allows it
 * among its siblings. The parser drops each of them with everything inside and reports why
 * (`EINV-XML-UNKNOWN-ELEMENT`, `EINV-XML-CARDINALITY`, a `UBL-CR` warning, or the `UBL-SR` cap
 * that counts it, once per context), so no rule of the validator sees their content.
 *
 * This walks the XML against the same runtime schema the parser maps with, rather than reading the
 * parser's diagnostics, because a cap reports only its first extra occurrence while every later
 * one is dropped too.
 */
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { childByQName, schemaFor } from '@einvoice-ts/core/schema';
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import { NAMESPACE_PREFIXES } from './compare.ts';

/** The namespace bindings in scope. */
type Scope = ReadonlyMap<string, string>;

/**
 * The scope below an element: its parent's, plus its own declarations.
 *
 * @param element - The element.
 * @param parent - The parent's scope.
 * @returns The element's scope.
 */
function scopeOf(element: XmlElement, parent: Scope): Scope {
  const declared = Object.entries(element.attributes).filter(
    ([name]) => name === 'xmlns' || name.startsWith('xmlns:'),
  );
  if (declared.length === 0) {
    return parent;
  }
  const scope = new Map(parent);
  for (const [name, uri] of declared) {
    scope.set(name === 'xmlns' ? '' : name.slice('xmlns:'.length), uri);
  }
  return scope;
}

/**
 * Resolves an element name.
 *
 * @param name - The qualified name as written.
 * @param scope - The bindings in scope.
 * @returns The namespace URI (`''` when unbound) and local name.
 */
function resolve(name: string, scope: Scope): { local: string; uri: string } {
  const colon = name.indexOf(':');
  const prefix = colon === -1 ? '' : name.slice(0, colon);
  return { local: name.slice(colon + 1), uri: scope.get(prefix) ?? '' };
}

/**
 * The canonical step of an element (see `canonicalLocation`).
 *
 * @param uri - Its namespace.
 * @param local - Its local name.
 * @param position - Its position among its siblings of the same name, from 1.
 * @returns The step.
 */
function stepOf(uri: string, local: string, position: number): string {
  const prefix = NAMESPACE_PREFIXES[uri];
  const name =
    uri === '' ? local : prefix === undefined ? `Q{${uri}}${local}` : `${prefix}:${local}`;
  return `${name}[${String(position)}]`;
}

/**
 * The canonical locations of the outermost elements the model does not hold.
 *
 * @param xml - A UBL invoice or credit note.
 * @returns The locations, in document order; empty when the model holds every element.
 * @example
 * ```ts
 * droppedElements(invoiceWithTwoPeriods); // ['/ubl:Invoice[1]/cac:InvoicePeriod[2]']
 * ```
 */
export function droppedElements(xml: string): string[] {
  const root = parseXml(xml).root;
  if (root === null) {
    return [];
  }
  const scope = scopeOf(root, new Map());
  const { local, uri } = resolve(root.name, scope);
  const dropped: string[] = [];
  const pending: { element: XmlElement; location: string; node: SchemaNode; scope: Scope }[] = [
    {
      element: root,
      location: `/${stepOf(uri, local, 1)}`,
      node: schemaFor(local === 'CreditNote' ? 'CreditNote' : 'Invoice'),
      scope,
    },
  ];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const positions = new Map<string, number>();
    const kept = new Map<string, number>();
    for (const child of next.element.children) {
      if (!(child instanceof XmlElement)) {
        continue;
      }
      const childScope = scopeOf(child, next.scope);
      const name = resolve(child.name, childScope);
      const key = `{${name.uri}}${name.local}`;
      const position = (positions.get(key) ?? 0) + 1;
      positions.set(key, position);
      const location = `${next.location}/${stepOf(name.uri, name.local, position)}`;
      const schemaChild = childByQName(next.node, name.uri, name.local);
      const seen = schemaChild === undefined ? 0 : (kept.get(schemaChild.prop) ?? 0);
      if (schemaChild === undefined || seen >= schemaChild.max) {
        dropped.push(location);
        continue;
      }
      kept.set(schemaChild.prop, seen + 1);
      pending.push({ element: child, location, node: schemaChild, scope: childScope });
    }
  }
  return dropped.sort();
}

/** An element whose text is a negative zero. */
export interface NegativeZero {
  /** The element's attributes, as written. */
  readonly attributes: Readonly<Record<string, string>>;
  /** Its canonical location. */
  readonly location: string;
}

/** A negative zero in the lexical space of `xs:decimal`: `-0`, `-0.00`, ... */
const NEGATIVE_ZERO = /^-0+(?:\.0+)?$/;

/**
 * The leaf elements whose text, trimmed, is a negative zero, wherever they sit: Saxon orders such a
 * value below zero when it compares the untyped text with a number (see
 * `known-oracle-differences.ts`).
 *
 * @param xml - A UBL invoice or credit note.
 * @returns The elements, sorted by location.
 * @example
 * ```ts
 * negativeZeros(invoiceWithPriceMinusZero); // [{ attributes: { currencyID: 'EUR' }, location: '/ubl:Invoice[1]/cac:InvoiceLine[1]/cac:Price[1]/cbc:PriceAmount[1]' }]
 * ```
 */
export function negativeZeros(xml: string): NegativeZero[] {
  const root = parseXml(xml).root;
  if (root === null) {
    return [];
  }
  const scope = scopeOf(root, new Map());
  const { local, uri } = resolve(root.name, scope);
  const found: NegativeZero[] = [];
  const pending: { element: XmlElement; location: string; scope: Scope }[] = [
    { element: root, location: `/${stepOf(uri, local, 1)}`, scope },
  ];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const positions = new Map<string, number>();
    let leaf = true;
    for (const child of next.element.children) {
      if (!(child instanceof XmlElement)) {
        continue;
      }
      leaf = false;
      const childScope = scopeOf(child, next.scope);
      const name = resolve(child.name, childScope);
      const key = `{${name.uri}}${name.local}`;
      const position = (positions.get(key) ?? 0) + 1;
      positions.set(key, position);
      pending.push({
        element: child,
        location: `${next.location}/${stepOf(name.uri, name.local, position)}`,
        scope: childScope,
      });
    }
    if (leaf && NEGATIVE_ZERO.test(next.element.text.trim())) {
      found.push({ attributes: next.element.attributes, location: next.location });
    }
  }
  return found.sort((a, b) => a.location.localeCompare(b.location));
}
