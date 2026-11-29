/**
 * What `DocumentView.match()` selects: the elements a Schematron context names, whether the model
 * holds them or the parser dropped them, and the XPath of a refinement below a dropped element.
 *
 * A pattern is a Schematron rule context without its predicates. The held side is located through
 * the runtime schema, so a pattern selects every place the schema has the element. The dropped
 * side is found by the names of a dropped element and of its ancestors, the held ones included,
 * and each dropped hit is given the model shape of the schema nodes the pattern names, so that one
 * test reads both.
 */
import type {
  DocumentKind,
  DroppedElement,
  DroppedRoot,
  ModelPath,
  UncheckedDocument,
} from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { schemaFor } from '@einvoice-ts/core/schema';

import type { Hit } from './rule';

/** One place the runtime schema has an element below the document element. */
interface Location {
  /** The qualified names from the document element down to the element. */
  readonly chain: readonly string[];
  /** Its model properties from the document element, joined by `.`. */
  readonly key: string;
  /** Its schema node. */
  readonly node: SchemaNode;
  /** The schema node of its parent. */
  readonly parent: SchemaNode;
}

/** The runtime schema of one document kind, as patterns are matched against it. */
interface SchemaIndex {
  /** The qualified names from the document element down to each element, by its key. */
  readonly chains: ReadonlyMap<string, readonly string[]>;
  /** Every element below the document element, in schema order. */
  readonly locations: readonly Location[];
}

/** One alternative of a pattern: its steps, and whether it starts at the document element. */
interface Alternative {
  /** Whether the pattern starts with `/`. */
  readonly anchored: boolean;
  /** The qualified names, outermost first. */
  readonly steps: readonly string[];
}

/** What an alternative selects in one kind of document. */
interface Selection extends Alternative {
  /** The keys of the held elements it selects. */
  readonly keys: ReadonlySet<string>;
  /** The merged schema node of their parents, when the alternative has two steps or more. */
  readonly parentTwin: SchemaNode | undefined;
  /** The merged schema node of the held elements, which shapes a dropped one; none without them. */
  readonly twin: SchemaNode | undefined;
}

/** A selection that can shape a dropped element: one whose document holds the element somewhere. */
type Shaping = Selection & { readonly twin: SchemaNode };

/** Schema nodes of one name, at least one. */
type Nodes = readonly [SchemaNode, ...SchemaNode[]];

/** How a compilation reports a pattern it cannot serve. */
type Refusal = (reason: string) => RangeError;

/** A step below an element of a given name: its XPath step and the element it reaches, if any. */
interface Step {
  /** The element the step reaches; `undefined` for an attribute. */
  readonly element: string | undefined;
  /** The XPath step, `/cac:TaxCategory` or `/@currencyID`. */
  readonly xpath: string;
}

const KINDS: readonly DocumentKind[] = ['Invoice', 'CreditNote'];

/** A positional predicate at the end of an XPath step. */
const POSITION = /\[\d+\]$/;

const indexes = new Map<DocumentKind, SchemaIndex>();

let steps: ReadonlyMap<string, ReadonlyMap<string, Step>> | undefined;

/**
 * The qualified name of a schema node, as a pattern and a dropped element spell it.
 *
 * @param node - The node.
 * @returns E.g. `cac:Country`.
 */
function qnameOf(node: SchemaNode): string {
  return `${node.ns}:${node.name}`;
}

/**
 * The schema index of a document kind, built on first use.
 *
 * @param kind - The document kind.
 * @returns The index.
 */
function indexOf(kind: DocumentKind): SchemaIndex {
  let index = indexes.get(kind);
  if (index === undefined) {
    const root = schemaFor(kind);
    const chains = new Map<string, readonly string[]>([['', [qnameOf(root)]]]);
    const locations: Location[] = [];
    const visit = (parent: SchemaNode, chain: readonly string[], key: string): void => {
      for (const node of parent.children ?? []) {
        const location = {
          chain: [...chain, qnameOf(node)],
          key: key === '' ? node.prop : `${key}.${node.prop}`,
          node,
          parent,
        };
        locations.push(location);
        chains.set(location.key, location.chain);
        visit(node, location.chain, location.key);
      }
    };
    visit(root, [qnameOf(root)], '');
    index = { chains, locations };
    indexes.set(kind, index);
  }
  return index;
}

/**
 * The XPath step of each model property below an element, by the element's qualified name, for
 * both documents. Under an element of one name, a property is the same step wherever the element
 * is, so the name is enough.
 *
 * @returns The steps, built on first use.
 */
function stepsByName(): ReadonlyMap<string, ReadonlyMap<string, Step>> {
  if (steps === undefined) {
    const byName = new Map<string, Map<string, Step>>();
    for (const { node } of KINDS.flatMap((kind) => indexOf(kind).locations)) {
      const below = byName.get(qnameOf(node)) ?? new Map<string, Step>();
      byName.set(qnameOf(node), below);
      for (const child of node.children ?? []) {
        below.set(child.prop, { element: qnameOf(child), xpath: `/${qnameOf(child)}` });
      }
      for (const attribute of node.attrs ?? []) {
        below.set(attribute.prop, { element: undefined, xpath: `/@${attribute.name}` });
      }
    }
    steps = byName;
  }
  return steps;
}

/**
 * Whether the names from the document element down to an element are selected by an
 * alternative: they end with its steps, or, anchored, are the document element and its steps.
 *
 * @param alternative - The alternative.
 * @param chain - The names, outermost first.
 * @returns `true` when the alternative selects the element.
 */
function selects(alternative: Alternative, chain: readonly string[]): boolean {
  const offset = chain.length - alternative.steps.length;
  if (alternative.anchored ? offset !== 1 : offset < 0) {
    return false;
  }
  return alternative.steps.every((name, index) => chain[offset + index] === name);
}

/**
 * Whether a list holds at least one item.
 *
 * @param items - The list.
 * @returns `true` when it is not empty.
 */
function isNonEmpty(items: readonly SchemaNode[]): items is Nodes {
  return items.length > 0;
}

/**
 * The attribute names of a text node, sorted.
 *
 * @param node - The node.
 * @returns The names, joined by a space.
 */
function attributeNamesOf(node: SchemaNode): string {
  return (node.attrs ?? [])
    .map((attribute) => attribute.name)
    .toSorted()
    .join(' ');
}

/**
 * One schema node for nodes of the same name, which a dropped element of that name is shaped
 * with: the node itself when there is one, else their union, with the children of an aggregate
 * merged by name in turn.
 *
 * @param nodes - The nodes.
 * @param refuse - How to report nodes that differ in shape.
 * @returns The merged node.
 * @throws {RangeError} When two text nodes have different attributes, or a child repeats under
 *   one node and not under another: no single model type fits both.
 */
function merge(nodes: Nodes, refuse: Refusal): SchemaNode {
  const [first] = nodes;
  const distinct = [...new Set(nodes)];
  if (distinct.length === 1) {
    return first;
  }
  const names = attributeNamesOf(first);
  if (distinct.some((node) => attributeNamesOf(node) !== names)) {
    throw refuse(
      `has no single model shape, as ${qnameOf(first)} has different attributes in different places; lengthen it`,
    );
  }
  const groups = new Map<string, [SchemaNode, ...SchemaNode[]]>();
  for (const child of distinct.flatMap((node) => node.children ?? [])) {
    const group = groups.get(qnameOf(child));
    if (group === undefined) {
      groups.set(qnameOf(child), [child]);
    } else {
      group.push(child);
    }
  }
  const children = [...groups.values()].map((group) => {
    if (new Set(group.map((child) => child.max > 1)).size > 1) {
      throw refuse(
        `has no single model shape, as ${qnameOf(group[0])} repeats in one ${qnameOf(first)} and not in another; lengthen it`,
      );
    }
    return merge(group, refuse);
  });
  const max = Math.max(...distinct.map((node) => node.max));
  return first.kind === 'text' ? { ...first, max } : { ...first, children, max };
}

/**
 * What an alternative selects in one kind of document.
 *
 * @param kind - The document kind.
 * @param alternative - The alternative.
 * @param refuse - How to report a shape it cannot give.
 * @returns The selection.
 * @throws {RangeError} When the elements it names differ in shape.
 */
function selectionIn(kind: DocumentKind, alternative: Alternative, refuse: Refusal): Selection {
  const found = indexOf(kind).locations.filter((location) => selects(alternative, location.chain));
  const nodes = found.map((location) => location.node);
  const parents = found.map((location) => location.parent);
  return {
    ...alternative,
    keys: new Set(found.map((location) => location.key)),
    parentTwin:
      alternative.steps.length > 1 && isNonEmpty(parents) ? merge(parents, refuse) : undefined,
    twin: isNonEmpty(nodes) ? merge(nodes, refuse) : undefined,
  };
}

/**
 * Compiles a pattern against the runtime schema of both documents, and returns what it selects in
 * one of them.
 *
 * @param pattern - Schematron contexts without predicates, separated by `|`.
 * @param kind - The document kind to select in.
 * @returns One selection per alternative.
 * @throws {RangeError} When an alternative names no element of either document's syntax, or the
 *   elements it names differ in shape in either document.
 */
function compilePattern(pattern: string, kind: DocumentKind): readonly Selection[] {
  return pattern.split('|').map((written) => {
    const text = written.trim();
    const anchored = text.startsWith('/');
    const alternative = { anchored, steps: (anchored ? text.slice(1) : text).split('/') };
    const refuse: Refusal = (reason) =>
      new RangeError(`Pattern \`${pattern}\`: \`${text}\` ${reason}.`);
    const own = selectionIn(kind, alternative, refuse);
    const other = selectionIn(kind === 'Invoice' ? 'CreditNote' : 'Invoice', alternative, refuse);
    if (own.keys.size === 0 && other.keys.size === 0) {
      throw refuse('names no element of the Invoice or CreditNote syntax');
    }
    return own;
  });
}

/**
 * A dropped element in the shape the model gives a held element of the same schema node: a
 * string for a text node without attributes, `{ value, ...attributes }` for one with them, and
 * an object of child properties for an aggregate, with an array, of at most `max` items, where
 * the node repeats. A child the node does not know is left out; a pattern that names it selects
 * it on its own.
 *
 * @param element - The dropped element.
 * @param twin - The schema node to shape it with.
 * @returns The model-shaped value.
 */
function shape(element: DroppedElement, twin: SchemaNode): unknown {
  if (twin.kind === 'text') {
    const text = element.text ?? '';
    if (twin.attrs === undefined) {
      return text;
    }
    const value: Record<string, string> = {};
    for (const attribute of twin.attrs) {
      const raw = element.attributes[attribute.name];
      if (raw !== undefined) {
        value[attribute.prop] = raw;
      }
    }
    return { ...value, value: text };
  }
  const target: Record<string, unknown> = {};
  for (const child of element.children) {
    const node = twin.children?.find((candidate) => qnameOf(candidate) === child.name);
    if (node === undefined) {
      continue;
    }
    if (node.max > 1) {
      const items = (target[node.prop] ??= []) as unknown[];
      if (items.length < node.max) {
        items.push(shape(child, node));
      }
    } else {
      target[node.prop] ??= shape(child, node);
    }
  }
  return target;
}

/**
 * The value at a model path, if the document has one.
 *
 * @param document - The document.
 * @param path - The path.
 * @returns The value, or `undefined`.
 */
function valueAt(document: UncheckedDocument, path: ModelPath): unknown {
  let value: unknown = document;
  for (const segment of path) {
    value = (value as Readonly<Record<number | string, unknown>> | undefined)?.[segment];
  }
  return value;
}

/**
 * The held elements the selections name, in schema order, which is document order.
 *
 * @param document - The document.
 * @param selections - What the pattern selects in it.
 * @returns The hits, with their model paths and parents.
 */
function heldHits(document: UncheckedDocument, selections: readonly Selection[]): Hit[] {
  const keys = new Set(selections.flatMap((selection) => [...selection.keys]));
  const prefixes = new Set<string>();
  for (const key of keys) {
    for (let end = key.indexOf('.'); end !== -1; end = key.indexOf('.', end + 1)) {
      prefixes.add(key.slice(0, end));
    }
    prefixes.add(key);
  }
  const hits: Hit[] = [];
  const visit = (node: SchemaNode, value: object, path: ModelPath, key: string): void => {
    for (const child of node.children ?? []) {
      const childKey = key === '' ? child.prop : `${key}.${child.prop}`;
      if (!prefixes.has(childKey)) {
        continue;
      }
      const at = (item: unknown, itemPath: ModelPath): void => {
        if (keys.has(childKey)) {
          hits.push({ node: item, parent: value, path: itemPath });
        }
        if (typeof item === 'object' && item !== null) {
          visit(child, item, itemPath, childKey);
        }
      };
      const raw = (value as Readonly<Record<string, unknown>>)[child.prop];
      if (Array.isArray(raw)) {
        raw.forEach((item: unknown, index) => {
          at(item, [...path, child.prop, index]);
        });
      } else if (raw !== undefined) {
        at(raw, [...path, child.prop]);
      }
    }
  };
  visit(schemaFor(document.kind), document, [], '');
  return hits;
}

/**
 * The dropped elements the selections name, in document order, each shaped with the schema node
 * of its alternative, at its XPath and the model path of the held element it is in.
 *
 * @param document - The document.
 * @param dropped - What the parser dropped from it.
 * @param selections - What the pattern selects in it.
 * @returns The hits.
 * @throws {RangeError} When the parent path of a dropped element is not in the schema.
 */
function droppedHits(
  document: UncheckedDocument,
  dropped: readonly DroppedRoot[],
  selections: readonly Selection[],
): Hit[] {
  const shaping = selections.filter(
    (selection): selection is Shaping => selection.twin !== undefined,
  );
  const hits: Hit[] = [];
  const names: string[] = [];
  const visit = (
    root: DroppedRoot,
    element: DroppedElement,
    parent: unknown,
    parentElement?: DroppedElement,
  ): void => {
    names.push(element.name);
    const selection = shaping.find((candidate) => selects(candidate, names));
    if (selection !== undefined) {
      const parentNode =
        parentElement === undefined || selection.parentTwin === undefined
          ? parent
          : shape(parentElement, selection.parentTwin);
      hits.push({
        node: shape(element, selection.twin),
        ...(parentNode === undefined ? {} : { parent: parentNode }),
        path: root.parentPath,
        xpath: element.xpath,
      });
    }
    for (const child of element.children) {
      visit(root, child, undefined, element);
    }
    names.pop();
  };
  const { chains } = indexOf(document.kind);
  for (const root of dropped) {
    const key = root.parentPath.filter((segment) => typeof segment === 'string').join('.');
    const chain = chains.get(key);
    if (chain === undefined) {
      throw new RangeError(
        `The parent path of the dropped element ${root.xpath} is not in the ${document.kind} schema.`,
      );
    }
    names.splice(0, names.length, ...chain);
    visit(root, root, valueAt(document, root.parentPath));
  }
  return hits;
}

/**
 * The elements a pattern selects: the held ones, in document order, then the dropped ones, in
 * document order.
 *
 * @param document - The document.
 * @param dropped - What the parser dropped from it.
 * @param pattern - The pattern.
 * @returns The hits.
 * @throws {RangeError} When the pattern cannot be served (see {@link compilePattern}), or the
 *   parent path of a dropped element is not in the schema.
 * @example
 * ```ts
 * matchPattern(parsed.document, parsed.dropped, 'cac:Country/cbc:IdentificationCode');
 * ```
 */
export function matchPattern(
  document: UncheckedDocument,
  dropped: readonly DroppedRoot[],
  pattern: string,
): Hit[] {
  const selections = compilePattern(pattern, document.kind);
  return [...heldHits(document, selections), ...droppedHits(document, dropped, selections)];
}

/**
 * The XPath of model steps below a dropped element, rendered the way the syntax names them under
 * an element of that name.
 *
 * @param xpath - The XPath of the dropped element.
 * @param below - The model steps below it.
 * @returns The XPath.
 * @throws {RangeError} When a step is neither a child nor an attribute of an element of that name
 *   in either syntax, or follows an attribute or `value`.
 * @example
 * ```ts
 * droppedXPath('/ubl:Invoice/cac:Signature/cac:X', ['taxSubtotal', 0, 'taxAmount', 'currencyId']);
 * // '/ubl:Invoice/cac:Signature/cac:X/cac:TaxSubtotal[1]/cbc:TaxAmount/@currencyID'
 * ```
 */
export function droppedXPath(xpath: string, below: ModelPath): string {
  let element: string | undefined = xpath.slice(xpath.lastIndexOf('/') + 1).replace(POSITION, '');
  let result = xpath;
  for (const segment of below) {
    if (element === undefined) {
      throw new RangeError(`Nothing follows an attribute or \`value\` in ${result}.`);
    }
    if (typeof segment === 'number') {
      result += `[${String(segment + 1)}]`;
      continue;
    }
    if (segment === 'value') {
      element = undefined;
      continue;
    }
    const step: Step | undefined = stepsByName().get(element)?.get(segment);
    if (step === undefined) {
      throw new RangeError(
        `\`${segment}\` is neither a child nor an attribute of ${element} in the syntax.`,
      );
    }
    result += step.xpath;
    element = step.element;
  }
  return result;
}
