/**
 * `readUbl()`: the UBL 2.1 view of a parsed document, derived from the model and the elements
 * and attributes the parser dropped from it.
 */
import type { DroppedAttribute, DroppedElement, DroppedRoot } from '../dropped';
import type { ModelPath } from '../issue';
import type { UncheckedDocument } from '../model';
import type { UblParticle, UblTypeName } from './grammar';
import type { UblOf, UblSource } from './index';

import { pathToString } from '../issue';
import { childrenOf } from './grammar';

/** An element the model holds: its object and its model path. */
interface Held {
  readonly path: ModelPath;
  readonly value: object;
}

/** What the parser dropped from one document and the walk has not placed yet. */
interface Unplaced {
  /** The dropped attributes, by the rendered model path of the element that carries them. */
  readonly attributes: Map<string, DroppedAttribute[]>;
  /** The dropped roots, by the rendered model path of their parent. */
  readonly roots: Map<string, DroppedRoot[]>;
}

/** A child the view reads as a leaf. */
type LeafChild = Exclude<UblParticle, { readonly kind: 'aggregate' }>;

/**
 * Reads a parsed document into the UBL 2.1 model: the elements the Peppol model holds and the
 * ones the parser dropped, each on the element it belongs to, and on a held element the
 * attributes the Peppol syntax does not declare there.
 *
 * The view follows the UBL 2.1 schemas, not the Peppol subset:
 *
 * - a property is the element's local name in lower camel case, as in the model
 *   (`cbc:PaymentDueDate` is `paymentDueDate`);
 * - a property is a list exactly where UBL 2.1 lets the element repeat, so `paymentTerms` is a
 *   list and holds, in document order, the occurrences past the one the Peppol model keeps;
 * - an amount, quantity, measure, identifier, code or binary object is `{ value, ...attributes }`;
 *   any other element is its text, as written;
 * - an element UBL 2.1 does not define where it stands is left out, and stays in `dropped`.
 *
 * It reports and judges nothing: `diagnostics`, `ok` and `validate()` are as they were, and the
 * view is as complete when `ok` is `false`. Each call builds a new view and leaves its input
 * alone. A customization may give an element another meaning than UBL's; the view reports what
 * the document states, under UBL's names.
 *
 * Not in the view: an attribute UBL 2.1 does not give the element's term, the attributes of a
 * text element (`languageID`), `ext:UBLExtensions` (an extension's content follows its own
 * schema; it stays in `dropped`), and content outside the UBL namespaces.
 *
 * @param parsed - What `parse()` returned, or a document with its dropped elements and attributes.
 * @returns The view, with the `kind` of the document.
 * @throws {RangeError} When a dropped element sits in an element the document does not have, or
 *   a dropped attribute is on one: they are another document's.
 * @example
 * ```ts
 * import { parse } from 'einvoice-ts';
 * import { readUbl } from 'einvoice-ts/ubl';
 *
 * const ubl = readUbl(parse(xml)); // an OIOUBL 2.02 invoice
 * ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01'
 * ubl.accountingSupplierParty?.party?.postalAddress?.buildingNumber; // '11'
 * ubl.accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId; // { value: 'DK16356706', schemeId: 'DK:SE' }
 * ```
 */
export function readUbl<T extends UncheckedDocument>(parsed: UblSource<T>): UblOf<T> {
  const unplaced: Unplaced = {
    attributes: byPath(parsed.droppedAttributes ?? [], (attribute) => attribute.path),
    roots: byPath(parsed.dropped, (root) => root.parentPath),
  };

  const { kind } = parsed.document;
  const root = take(unplaced, []);
  const view = { kind, ...build(kind, { path: [], value: parsed.document }, root, unplaced) };

  const [orphan] = [...unplaced.roots.values()].flat();
  if (orphan !== undefined) {
    throw new RangeError(
      `The dropped element at ${orphan.xpath} sits in ${pathToString(orphan.parentPath)}, which the document does not have: read a document with the dropped elements of its own parse.`,
    );
  }
  const [stray] = [...unplaced.attributes.values()].flat();
  if (stray !== undefined) {
    throw new RangeError(
      `The dropped attribute at ${stray.xpath} is on ${pathToString(stray.path)}, which the document does not have: read a document with the dropped attributes of its own parse.`,
    );
  }
  return view as UblOf<T>;
}

/**
 * Groups records by the rendered model path of the element each belongs to, in their order.
 *
 * @param records - The records.
 * @param pathOf - The model path of a record's element.
 * @returns The groups.
 */
function byPath<R>(records: readonly R[], pathOf: (record: R) => ModelPath): Map<string, R[]> {
  const groups = new Map<string, R[]>();
  for (const record of records) {
    const key = pathToString(pathOf(record));
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, [record]);
    } else {
      group.push(record);
    }
  }
  return groups;
}

/**
 * The dropped roots that sit in the held element at a model path and the dropped attributes on
 * it, in document order. They count as placed from then on, whether or not the view reads them.
 *
 * @param unplaced - What is not yet placed.
 * @param path - The model path of a held element.
 * @returns Its dropped children and attributes.
 */
function take(
  unplaced: Unplaced,
  path: ModelPath,
): { attributes: readonly DroppedAttribute[]; children: readonly DroppedElement[] } {
  const key = pathToString(path);
  const children = unplaced.roots.get(key) ?? [];
  const attributes = unplaced.attributes.get(key) ?? [];
  unplaced.roots.delete(key);
  unplaced.attributes.delete(key);
  return { attributes, children };
}

/**
 * Builds the view of one element from the model object that holds it, if any, and the dropped
 * elements that are its children. Inside dropped content there is no model object and the same
 * function runs, so an element has one shape whether the model held it or not. The grammar
 * decides everything: which children the element has
 * and in what order, how each is read, and whether it is a list. A name the grammar does not list
 * is never read, so the view holds nothing its type does not declare.
 *
 * The model's content comes before the dropped content: the parser holds the first occurrences
 * of a name and drops the later ones. Where UBL 2.1 has an element once, the first occurrence
 * wins, as with the model's caps.
 *
 * @param type - The UBL type of the element.
 * @param held - What the model holds of it; `undefined` inside dropped content.
 * @param dropped - What the parser dropped of it.
 * @param dropped.children - Its dropped children, in document order.
 * @param unplaced - What is not yet placed, to take what the parser dropped of each held child
 *   from.
 * @returns The view of the element, its properties in schema order.
 */
function build(
  type: UblTypeName,
  held: Held | undefined,
  { children: extra }: { readonly children: readonly DroppedElement[] },
  unplaced: Unplaced,
): Record<string, unknown> {
  const node: Record<string, unknown> = {};
  // What an `ext:` element holds follows the extension's own schema, which the view cannot type.
  for (const child of childrenOf(type).filter(({ prefix }) => prefix !== 'ext')) {
    const values = [
      ...(held === undefined ? [] : heldValues(child, held, unplaced)),
      ...extra
        .filter((element) => element.name === child.name)
        .map((element) =>
          child.kind === 'aggregate'
            ? build(child.type, undefined, element, unplaced)
            : droppedLeaf(child, element),
        ),
    ].filter((value) => value !== undefined);
    if (values.length > 0) {
      node[child.prop] = child.repeats ? values : values[0];
    }
  }
  return node;
}

/**
 * The views of the occurrences of one child the model holds, each built with the dropped
 * elements that sit in it, or the dropped attributes on it.
 *
 * @param child - The child.
 * @param held - What the model holds of the parent.
 * @param unplaced - What is not yet placed.
 * @returns One view per occurrence, in model order.
 */
function heldValues(child: UblParticle, held: Held, unplaced: Unplaced): unknown[] {
  const raw = (held.value as Readonly<Record<string, unknown>>)[child.prop];
  const items: readonly unknown[] = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  return items.map((item, index) => {
    const path = [...held.path, child.prop, ...(Array.isArray(raw) ? [index] : [])];
    const dropped = take(unplaced, path);
    return child.kind === 'aggregate'
      ? build(child.type, { path, value: item as object }, dropped, unplaced)
      : heldLeaf(child, item, dropped.attributes);
  });
}

/**
 * A leaf the model holds, in the view's shape. The model has a string, or `{ value, ...attributes }`
 * where the Peppol syntax declares attributes, under the property names the view uses; the
 * parser keeps the other attributes apart.
 *
 * @param child - How the view reads the leaf.
 * @param held - The model's value.
 * @param dropped - The attributes on it the model has no place for.
 * @returns The text, or the valued leaf with each dropped attribute UBL 2.1 gives its term;
 *   `undefined` for a valued leaf without a value.
 */
function heldLeaf(child: LeafChild, held: unknown, dropped: readonly DroppedAttribute[]): unknown {
  if (child.kind === 'text') {
    return held;
  }
  const leaf: Record<string, string | undefined> =
    typeof held === 'string' ? { value: held } : { ...(held as Readonly<Record<string, string>>) };
  if (leaf['value'] === undefined) {
    return undefined;
  }
  for (const [name, prop] of child.attributes) {
    const attribute = dropped.find((candidate) => candidate.name === name);
    if (attribute !== undefined) {
      leaf[prop] = attribute.value;
    }
  }
  return leaf;
}

/**
 * A dropped leaf, in the view's shape. A leaf with child elements has no text in its record and
 * reads as `''`, as the parser holds such a leaf, so that it counts as an occurrence whether the
 * model held it or not.
 *
 * @param child - How the view reads the leaf.
 * @param element - The dropped element.
 * @returns Its text, or `{ value: text, ...attributes }` with each attribute UBL 2.1 gives its
 *   term that the element carries.
 */
function droppedLeaf(child: LeafChild, element: DroppedElement): unknown {
  const text = element.text ?? '';
  if (child.kind === 'text') {
    return text;
  }
  const leaf: Record<string, string> = { value: text };
  for (const [name, prop] of child.attributes) {
    const value = element.attributes[name];
    if (value !== undefined) {
      leaf[prop] = value;
    }
  }
  return leaf;
}
