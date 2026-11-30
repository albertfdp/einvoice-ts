/**
 * `readUbl()`: the UBL 2.1 view of a parsed document, derived from the model and the elements
 * the parser dropped from it.
 */
import type { DroppedElement, DroppedRoot } from '../dropped';
import type { ModelPath } from '../issue';
import type { UncheckedDocument } from '../model';
import type { UblChild, UblTypeName } from './grammar';
import type { UblOf, UblSource } from './index';

import { pathToString } from '../issue';
import { childrenOf } from './grammar';

/** An element the model holds: its object and its model path. */
interface Held {
  readonly path: ModelPath;
  readonly value: object;
}

/** The dropped roots of one document not yet placed, by the rendered model path of their parent. */
type Unplaced = Map<string, DroppedRoot[]>;

/** A child the view reads as a leaf. */
type LeafChild = Exclude<UblChild, { readonly kind: 'aggregate' }>;

/**
 * Reads a parsed document into the UBL 2.1 model: the elements the Peppol model holds and the
 * ones the parser dropped, each on the element it belongs to.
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
 * Not in the view: an attribute the Peppol syntax does not declare on an element the model holds
 * (`parse()` reports it and does not keep it), the attributes of a text element (`languageID`),
 * `ext:UBLExtensions` (an extension's content follows its own schema; it stays in `dropped`), and
 * content outside the UBL namespaces.
 *
 * @param parsed - What `parse()` returned, or a document with its dropped elements.
 * @returns The view, with the `kind` of the document.
 * @throws {RangeError} When a dropped element sits in an element the document does not have:
 *   the dropped elements are another document's.
 * @example
 * ```ts
 * import { parse } from 'einvoice-ts';
 * import { readUbl } from 'einvoice-ts/ubl';
 *
 * const ubl = readUbl(parse(xml)); // an OIOUBL 2.02 invoice
 * ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01'
 * ubl.accountingSupplierParty?.party?.postalAddress?.buildingNumber; // '11'
 * ```
 */
export function readUbl<T extends UncheckedDocument>(parsed: UblSource<T>): UblOf<T> {
  const unplaced: Unplaced = new Map();
  for (const root of parsed.dropped) {
    const key = pathToString(root.parentPath);
    const siblings = unplaced.get(key);
    if (siblings === undefined) {
      unplaced.set(key, [root]);
    } else {
      siblings.push(root);
    }
  }

  const { kind } = parsed.document;
  const view = {
    kind,
    ...build(kind, { path: [], value: parsed.document }, take(unplaced, []), unplaced),
  };

  const [orphan] = [...unplaced.values()].flat();
  if (orphan !== undefined) {
    throw new RangeError(
      `The dropped element at ${orphan.xpath} sits in ${pathToString(orphan.parentPath)}, which the document does not have: read a document with the dropped elements of its own parse.`,
    );
  }
  return view as UblOf<T>;
}

/**
 * The dropped roots that sit in the element at a model path, in document order. They count as
 * placed from then on.
 *
 * @param unplaced - The roots not yet placed.
 * @param path - The model path of a held element.
 * @returns Its dropped children.
 */
function take(unplaced: Unplaced, path: ModelPath): readonly DroppedElement[] {
  const key = pathToString(path);
  const roots = unplaced.get(key) ?? [];
  unplaced.delete(key);
  return roots;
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
 * @param extra - Its dropped children, in document order.
 * @param unplaced - The dropped roots not yet placed, to take those of each held child from.
 * @returns The view of the element, its properties in schema order.
 */
function build(
  type: UblTypeName,
  held: Held | undefined,
  extra: readonly DroppedElement[],
  unplaced: Unplaced,
): Record<string, unknown> {
  const node: Record<string, unknown> = {};
  for (const child of childrenOf(type)) {
    const values = [
      ...(held === undefined ? [] : heldValues(child, held, unplaced)),
      ...extra
        .filter((element) => element.name === child.name)
        .map((element) =>
          child.kind === 'aggregate'
            ? build(child.type, undefined, element.children, unplaced)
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
 * elements that sit in it.
 *
 * @param child - The child.
 * @param held - What the model holds of the parent.
 * @param unplaced - The dropped roots not yet placed.
 * @returns One view per occurrence, in model order.
 */
function heldValues(child: UblChild, held: Held, unplaced: Unplaced): unknown[] {
  const raw = (held.value as Readonly<Record<string, unknown>>)[child.prop];
  const items: readonly unknown[] = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  return items.map((item, index) => {
    const path = [...held.path, child.prop, ...(Array.isArray(raw) ? [index] : [])];
    const below = take(unplaced, path);
    return child.kind === 'aggregate'
      ? build(child.type, { path, value: item as object }, below, unplaced)
      : heldLeaf(child, item);
  });
}

/**
 * A leaf the model holds, in the view's shape. The model has a string, or `{ value, ...attributes }`
 * where the Peppol syntax declares attributes, under the property names the view uses.
 *
 * @param child - How the view reads the leaf.
 * @param held - The model's value.
 * @returns The text, or the valued leaf; `undefined` for a valued leaf without a value.
 */
function heldLeaf(child: LeafChild, held: unknown): unknown {
  if (child.kind === 'text') {
    return held;
  }
  if (typeof held === 'string') {
    return { value: held };
  }
  const leaf = held as Readonly<Record<string, string | undefined>>;
  return leaf['value'] === undefined ? undefined : { ...leaf };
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
