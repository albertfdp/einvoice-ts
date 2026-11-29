/**
 * The runtime schema of Peppol BIS Billing 3.0 documents and the helpers that walk it.
 *
 * `invoiceSchema` and `creditNoteSchema` are generated from the specification's structure files
 * (see `packages/core/src/schema/*.schema.generated.ts`); this module adds navigation by model
 * path, by qualified XML name and by document, and the model path to XPath translation every
 * diagnostic needs.
 */
import type { ModelPath } from '../issue';
import type { DocumentKind } from '../model';
import type { SchemaNamespace, SchemaNode } from './node';

import { NS } from '../constants';
import { pathToString } from '../issue';
import { creditNoteSchema } from './credit-note.schema.generated';
import { invoiceSchema } from './invoice.schema.generated';

export type { SchemaAttribute, SchemaNamespace, SchemaNode, SchemaNodeType } from './node';
export { creditNoteSchema, invoiceSchema };

/**
 * A callback of {@link walk}: one present value of the document and the schema node it belongs
 * to.
 *
 * @example
 * ```ts
 * import type { SchemaVisitor } from '@einvoice-ts/core/schema';
 *
 * const amounts: SchemaVisitor = (node, value, path) => {
 *   if (node.type === 'Amount') console.log(path, value);
 * };
 * ```
 */
export type SchemaVisitor = (node: SchemaNode, value: unknown, path: ModelPath) => void;

/** Lazily built lookups of a node's children, by model property and by qualified name. */
interface ChildIndex {
  readonly byProp: ReadonlyMap<string, SchemaNode>;
  readonly byQName: ReadonlyMap<string, SchemaNode>;
}

/** Prefix of the namespaces child elements live in (the root's `ubl` depends on the document). */
const PREFIX_OF_NAMESPACE: ReadonlyMap<string, SchemaNamespace> = new Map([
  [NS.cac, 'cac'],
  [NS.cbc, 'cbc'],
]);

const indexes = new WeakMap<SchemaNode, ChildIndex>();

/**
 * The child lookups of a node, built on first use.
 *
 * @param node - An aggregate node.
 * @returns Its lookups.
 */
function indexOf(node: SchemaNode): ChildIndex {
  let index = indexes.get(node);
  if (index === undefined) {
    const byProp = new Map<string, SchemaNode>();
    const byQName = new Map<string, SchemaNode>();
    for (const child of node.children ?? []) {
      byProp.set(child.prop, child);
      byQName.set(`${child.ns}:${child.name}`, child);
    }
    index = { byProp, byQName };
    indexes.set(node, index);
  }
  return index;
}

/**
 * The prefixed XML name of a node, as it appears in an XPath.
 *
 * @param node - The node.
 * @returns E.g. `cbc:CustomizationID`.
 */
function qualifiedName(node: SchemaNode): string {
  return `${node.ns}:${node.name}`;
}

/**
 * The schema of a document kind.
 *
 * @param kind - `Invoice` or `CreditNote`.
 * @returns The root node.
 * @example
 * ```ts
 * import { schemaFor } from '@einvoice-ts/core/schema';
 *
 * schemaFor('CreditNote').name; // 'CreditNote'
 * ```
 */
export function schemaFor(kind: DocumentKind): SchemaNode {
  return kind === 'Invoice' ? invoiceSchema : creditNoteSchema;
}

/**
 * The child of an aggregate node with a given namespace URI and local name.
 *
 * Lookups are indexed per node on first use, so the parser can resolve every element of a
 * document in constant time.
 *
 * @param node - The parent node.
 * @param namespaceUri - Namespace URI of the child element (matched by URI, never by prefix).
 * @param local - Local name of the child element.
 * @returns The child, or `undefined` when the parent has no such child.
 * @example
 * ```ts
 * import { childByQName, invoiceSchema } from '@einvoice-ts/core/schema';
 * import { NS } from '@einvoice-ts/core';
 *
 * childByQName(invoiceSchema, NS.cac, 'InvoiceLine')?.prop; // 'invoiceLine'
 * ```
 */
export function childByQName(
  node: SchemaNode,
  namespaceUri: string,
  local: string,
): SchemaNode | undefined {
  const prefix = PREFIX_OF_NAMESPACE.get(namespaceUri);
  return prefix === undefined ? undefined : indexOf(node).byQName.get(`${prefix}:${local}`);
}

/**
 * The schema node at a model path (array indexes are skipped; attribute and `value` segments
 * are not nodes).
 *
 * @param path - Property names and array indexes, outermost first; empty for the root.
 * @param kind - Which document the path is in.
 * @returns The node, or `undefined` when the path does not exist in the schema.
 * @example
 * ```ts
 * import { nodeAt } from '@einvoice-ts/core/schema';
 *
 * nodeAt(['invoiceLine', 2, 'item', 'name'], 'Invoice')?.type; // 'Text'
 * ```
 */
export function nodeAt(path: ModelPath, kind: DocumentKind): SchemaNode | undefined {
  let node: SchemaNode | undefined = schemaFor(kind);
  for (const segment of path) {
    if (typeof segment === 'number') {
      continue;
    }
    node = node === undefined ? undefined : indexOf(node).byProp.get(segment);
  }
  return node;
}

/**
 * Translates a model path into the XPath of the same node in the UBL document.
 *
 * Array indexes are 0-based in the model and become 1-based positional predicates; attribute
 * properties become `@attribute` steps; a trailing `value` segment addresses the element itself.
 *
 * @param path - Property names and array indexes, outermost first; empty for the root.
 * @param kind - Which document the path is in.
 * @returns The XPath, with `ubl:`, `cac:` and `cbc:` prefixes.
 * @throws {RangeError} When the path does not exist in the schema.
 * @example
 * ```ts
 * import { toXPath } from '@einvoice-ts/core/schema';
 *
 * toXPath(['invoiceLine', 2, 'item', 'name'], 'Invoice');
 * // '/ubl:Invoice/cac:InvoiceLine[3]/cac:Item/cbc:Name'
 * toXPath(['legalMonetaryTotal', 'payableAmount', 'currencyId'], 'Invoice');
 * // '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID'
 * ```
 */
export function toXPath(path: ModelPath, kind: DocumentKind): string {
  const invalid = (reason: string): RangeError =>
    new RangeError(
      `Model path \`${pathToString(path)}\` does not exist in the ${kind} schema: ${reason}.`,
    );

  let node = schemaFor(kind);
  let xpath = `/${qualifiedName(node)}`;
  let inElement = true;
  for (const segment of path) {
    if (!inElement) {
      throw invalid(`nothing follows an attribute or \`value\``);
    }
    if (typeof segment === 'number') {
      xpath += `[${String(segment + 1)}]`;
      continue;
    }
    const child = indexOf(node).byProp.get(segment);
    if (child !== undefined) {
      node = child;
      xpath += `/${qualifiedName(child)}`;
      continue;
    }
    if (node.kind === 'text') {
      const attribute = node.attrs?.find((candidate) => candidate.prop === segment);
      if (attribute !== undefined) {
        xpath += `/@${attribute.name}`;
      } else if (segment !== 'value') {
        throw invalid(`\`${segment}\` is not an attribute of ${qualifiedName(node)}`);
      }
      inElement = false;
      continue;
    }
    throw invalid(`\`${segment}\` is not a child of ${qualifiedName(node)}`);
  }
  return xpath;
}

/**
 * Visits the values of a document, together with the schema node each belongs to, in schema
 * (XSD sequence) order.
 *
 * @param node - The schema node of `value`.
 * @param value - The value at `path`.
 * @param path - Model path of `value`.
 * @param visitor - The callback.
 */
function visit(node: SchemaNode, value: unknown, path: ModelPath, visitor: SchemaVisitor): void {
  visitor(node, value, path);
  if (node.kind !== 'complex' || typeof value !== 'object' || value === null) {
    return;
  }
  const record = value as Record<string, unknown>;
  for (const child of indexOf(node).byProp.values()) {
    const raw = record[child.prop];
    if (raw === undefined) {
      continue;
    }
    if (Array.isArray(raw)) {
      raw.forEach((item: unknown, index) => {
        visit(child, item, [...path, child.prop, index], visitor);
      });
    } else {
      visit(child, raw, [...path, child.prop], visitor);
    }
  }
}

/**
 * Walks a document in schema order, calling the visitor for the root and for every value that
 * is present, with its schema node and model path. Arrays are expanded with their indexes;
 * properties the schema does not know (such as `kind`) are skipped.
 *
 * @param document - A document of any family (canonical, input or unchecked).
 * @param kind - Which document it is.
 * @param visitor - Called for each visited value.
 * @example
 * ```ts
 * import { walk } from '@einvoice-ts/core/schema';
 *
 * walk(document, 'Invoice', (node, value, path) => {
 *   if (node.type === 'Amount') amounts.push({ path, value });
 * });
 * ```
 */
export function walk(document: object, kind: DocumentKind, visitor: SchemaVisitor): void {
  visit(schemaFor(kind), document, [], visitor);
}
