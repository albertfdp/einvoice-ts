/**
 * The mutation suite's corpus: the official Peppol examples, each mutated in many small ways, so
 * that the oracle compares the library and the Schematron on documents that break rules one or
 * two at a time, not only on the specification's own tests.
 *
 * Every mutation is a text splice on the original document, so everything it does not touch stays
 * byte-identical. The operators:
 *
 * - on decimal values: `plus-cent` and `minus-cent` (±0.01), `sign-flip`, `third-decimal`;
 * - on any value: `empty-value`; on a code (a `Code` leaf): `code-xx`;
 * - on elements: `remove-element` (any element below the document element) and
 *   `insert-optional` (a minimal instance of an optional element the schema allows and the
 *   document lacks, at its place in schema order);
 * - on attributes: `drop-attribute` and `alter-attribute` (value `XX`);
 * - `pairwise`: two of the above, on disjoint parts of one document.
 *
 * The candidates are enumerated in document order and sampled with a seeded generator, so the
 * corpus is the same on every run and every machine; the SVRL cache is keyed by document sha256,
 * so nightly runs only pay Saxon for documents the cache has not seen.
 */
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { Decimal } from '@einvoice-ts/core';
import { childByQName, schemaFor } from '@einvoice-ts/core/schema';
import { parseXml, XmlElement, XmlText } from '@rgrove/parse-xml';

import type { Corpus, CorpusDocument } from './corpus.ts';

import { listSpecFiles, readSpecFile } from '../../scripts/lib/spec-files.ts';
import { NAMESPACE_PREFIXES } from './compare.ts';
import { sha256 } from './lock.ts';

/** A replacement of the text between two offsets. */
export interface Splice {
  /** End offset, exclusive. */
  readonly end: number;
  /** Start offset. */
  readonly start: number;
  /** The new text. */
  readonly text: string;
}

/** One single mutation of a document. */
export interface Mutation {
  /** A readable description: the operator and where. */
  readonly label: string;
  /** The operator. */
  readonly operator: MutationOperator;
  /** The edit. */
  readonly splice: Splice;
}

/** The single-mutation operators. */
export type MutationOperator =
  | 'alter-attribute'
  | 'code-xx'
  | 'drop-attribute'
  | 'empty-value'
  | 'insert-optional'
  | 'minus-cent'
  | 'plus-cent'
  | 'remove-element'
  | 'sign-flip'
  | 'third-decimal';

const CAC = 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2';
const CBC = 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2';
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const ONE_CENT = Decimal.from('0.01');

/** The value an inserted leaf gets, by schema type. */
const VALUES: Readonly<Record<string, string>> = {
  Amount: '1.00',
  Binary: 'aGVsbG8=',
  Boolean: 'true',
  Code: '1',
  Date: '2017-11-13',
  Identifier: 'X1',
  Numeric: '1',
  Percent: '25',
  Quantity: '1',
  Text: 'text',
};

/** The value an inserted required attribute gets, by name. */
const ATTRIBUTE_VALUES: Readonly<Record<string, string>> = {
  currencyID: 'EUR',
  filename: 'attachment.csv',
  listID: 'STI',
  mimeCode: 'text/csv',
  schemeID: '0088',
  unitCode: 'C62',
};

/**
 * A deterministic pseudo-random generator (mulberry32).
 *
 * @param seed - The seed.
 * @returns A function returning numbers in [0, 1).
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Applies splices that do not overlap.
 *
 * @param xml - The document.
 * @param splices - The edits.
 * @returns The edited document.
 * @throws {Error} When two splices overlap.
 */
export function applySplices(xml: string, splices: readonly Splice[]): string {
  const ordered = [...splices].sort((a, b) => b.start - a.start);
  let result = xml;
  let limit = Number.POSITIVE_INFINITY;
  for (const splice of ordered) {
    if (splice.end > limit) {
      throw new Error('Overlapping splices.');
    }
    result = result.slice(0, splice.start) + splice.text + result.slice(splice.end);
    limit = splice.start;
  }
  return result;
}

/**
 * Whether two splices touch disjoint text (an insertion at the other's boundary counts as touching).
 *
 * @param a - One splice.
 * @param b - The other.
 * @returns `true` when both can be applied.
 */
export function disjoint(a: Splice, b: Splice): boolean {
  return a.end < b.start || b.end < a.start;
}

/** The namespace bindings in scope. */
type Scope = ReadonlyMap<string, string>;

/**
 * The scope below an element.
 *
 * @param element - The element.
 * @param parent - Its parent's scope.
 * @returns Its scope.
 */
function scopeOf(element: XmlElement, parent: Scope): Scope {
  const scope = new Map(parent);
  for (const [name, uri] of Object.entries(element.attributes)) {
    if (name === 'xmlns' || name.startsWith('xmlns:')) {
      scope.set(name === 'xmlns' ? '' : name.slice('xmlns:'.length), uri);
    }
  }
  return scope;
}

/**
 * The end offset of an element's start tag (just past its `>`).
 *
 * @param xml - The document.
 * @param element - The element.
 * @returns The offset.
 */
function startTagEnd(xml: string, element: XmlElement): number {
  let quote: string | undefined;
  for (let index = element.start + 1; index < element.end; index += 1) {
    const char = xml[index];
    if (quote !== undefined) {
      quote = char === quote ? undefined : quote;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return index + 1;
    }
  }
  return element.end;
}

/**
 * A start tag with the given attributes.
 *
 * @param element - The element.
 * @param attributes - The attributes to write.
 * @returns The tag.
 */
function startTag(element: XmlElement, attributes: Readonly<Record<string, string>>): string {
  const written = Object.entries(attributes)
    .map(
      ([name, value]) =>
        ` ${name}="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')}"`,
    )
    .join('');
  return `<${element.name}${written}${element.isEmpty ? '/' : ''}>`;
}

/**
 * A minimal instance of a schema node: its required attributes and required children.
 *
 * @param node - The node.
 * @param declare - Whether to declare the `cac`/`cbc` prefixes on it.
 * @returns The XML.
 */
export function minimalInstance(node: SchemaNode, declare = true): string {
  const prefix = node.ns === 'ubl' ? 'cbc' : node.ns;
  const name = `${prefix}:${node.name}`;
  const declarations = declare ? ` xmlns:cac="${CAC}" xmlns:cbc="${CBC}"` : '';
  const attributes = (node.attrs ?? [])
    .filter((attribute) => attribute.required)
    .map((attribute) => ` ${attribute.name}="${ATTRIBUTE_VALUES[attribute.name] ?? 'X'}"`)
    .join('');
  if (node.kind === 'text') {
    const value = node.fixed ?? node.default ?? VALUES[node.type ?? 'Text'] ?? 'text';
    return `<${name}${declarations}${attributes}>${value}</${name}>`;
  }
  const children = (node.children ?? [])
    .filter((child) => child.min > 0)
    .map((child) => minimalInstance(child, false))
    .join('');
  return `<${name}${declarations}${attributes}>${children}</${name}>`;
}

/**
 * Every single mutation of a document.
 *
 * @param xml - A UBL invoice or credit note that the schema describes.
 * @returns The mutations, in document order.
 */
export function singleMutations(xml: string): Mutation[] {
  const { root } = parseXml(xml, { includeOffsets: true });
  const mutations: Mutation[] = [];
  if (root === null) {
    return mutations;
  }
  const add = (operator: MutationOperator, where: string, splice: Splice) => {
    mutations.push({ label: `${operator}@${where}`, operator, splice });
  };

  const visit = (
    element: XmlElement,
    node: SchemaNode,
    scope: Scope,
    location: string,
    isRoot: boolean,
  ) => {
    if (!isRoot) {
      add('remove-element', location, { end: element.end, start: element.start, text: '' });
    }

    const attributes = Object.entries(element.attributes).filter(
      ([name]) => name !== 'xmlns' && !name.startsWith('xmlns:'),
    );
    const tag = { end: startTagEnd(xml, element), start: element.start };
    for (const [name] of attributes) {
      const without = Object.fromEntries(
        Object.entries(element.attributes).filter(([other]) => other !== name),
      );
      add('drop-attribute', `${location}/@${name}`, { ...tag, text: startTag(element, without) });
      add('alter-attribute', `${location}/@${name}`, {
        ...tag,
        text: startTag(element, { ...element.attributes, [name]: 'XX' }),
      });
    }

    const children = element.children.filter(
      (child): child is XmlElement => child instanceof XmlElement,
    );
    if (node.kind === 'text') {
      const texts = element.children.filter((child): child is XmlText => child instanceof XmlText);
      const text = texts.length === 1 && children.length === 0 ? texts[0] : undefined;
      if (text !== undefined) {
        const value = text.text;
        const range = { end: text.end, start: text.start };
        add('empty-value', location, { ...range, text: '' });
        if (node.type === 'Code') {
          add('code-xx', location, { ...range, text: 'XX' });
        }
        const trimmed = value.trim();
        const decimal = DECIMAL.test(trimmed) ? Decimal.parse(trimmed) : null;
        if (decimal !== null) {
          add('plus-cent', location, { ...range, text: decimal.add(ONE_CENT).toString() });
          add('minus-cent', location, { ...range, text: decimal.sub(ONE_CENT).toString() });
          add('sign-flip', location, {
            ...range,
            text: trimmed.startsWith('-') ? trimmed.slice(1) : `-${trimmed.replace(/^\+/, '')}`,
          });
          const [whole = '', fraction = ''] = trimmed.split('.');
          add('third-decimal', location, {
            ...range,
            text: `${whole}.${fraction.padEnd(2, '0').slice(0, 2)}1`,
          });
        }
      }
      return;
    }

    const positions = new Map<string, number>();
    const present = new Map<string, XmlElement>();
    for (const child of children) {
      const childScope = scopeOf(child, scope);
      const colon = child.name.indexOf(':');
      const uri = childScope.get(colon === -1 ? '' : child.name.slice(0, colon)) ?? '';
      const local = child.name.slice(colon + 1);
      const schemaChild = childByQName(node, uri, local);
      const position = (positions.get(child.name) ?? 0) + 1;
      positions.set(child.name, position);
      const prefix = NAMESPACE_PREFIXES[uri] ?? child.name.slice(0, Math.max(colon, 0));
      const childLocation = `${location}/${prefix}:${local}[${String(position)}]`;
      if (schemaChild === undefined) {
        continue;
      }
      if (!present.has(schemaChild.prop)) {
        present.set(schemaChild.prop, child);
      }
      visit(child, schemaChild, childScope, childLocation, false);
    }

    if (element.isEmpty) {
      return;
    }
    const closing = element.end - `</${element.name}>`.length;
    const order = node.children ?? [];
    order.forEach((schemaChild, index) => {
      if (schemaChild.min > 0 || present.has(schemaChild.prop)) {
        return;
      }
      const following = order
        .slice(index + 1)
        .map((later) => present.get(later.prop))
        .find((element) => element !== undefined);
      const at = following?.start ?? closing;
      add(
        'insert-optional',
        `${location}/${schemaChild.ns === 'ubl' ? 'cbc' : schemaChild.ns}:${schemaChild.name}`,
        {
          end: at,
          start: at,
          text: minimalInstance(schemaChild),
        },
      );
    });
  };

  const scope = scopeOf(root, new Map());
  const local = root.name.slice(root.name.indexOf(':') + 1);
  const kind = local === 'CreditNote' ? 'CreditNote' : 'Invoice';
  visit(root, schemaFor(kind), scope, `/${kind === 'CreditNote' ? 'cn' : 'ubl'}:${local}[1]`, true);
  return mutations;
}

/** How large the suite is. */
export interface MutationOptions {
  /** How many pairwise mutations to add. */
  readonly pairs?: number;
  /** The seed. */
  readonly seed?: number;
  /** How many single mutations to sample. */
  readonly singles?: number;
}

/**
 * The mutation corpus: sampled single mutations and pairs of mutations of the official Peppol
 * examples, without duplicate documents.
 *
 * @param options - Sizes and seed.
 * @returns The documents, in a stable order.
 */
export function mutationCorpus(options: MutationOptions = {}): Corpus {
  const { pairs = 400, seed = 18, singles = 1600 } = options;
  const random = seeded(seed);
  const bases = listSpecFiles('peppol-bis', 'rules/examples/*.xml').map((path) => ({
    file: path.slice(path.lastIndexOf('/') + 1).replace(/\.xml$/, ''),
    xml: readSpecFile('peppol-bis', path),
  }));
  const candidates = bases.flatMap((base) =>
    singleMutations(base.xml).map((mutation) => ({ base, mutation })),
  );
  const pick = <T>(items: readonly T[], count: number): T[] => {
    const pool = [...items];
    const picked: T[] = [];
    while (picked.length < count && pool.length > 0) {
      picked.push(...pool.splice(Math.floor(random() * pool.length), 1));
    }
    return picked;
  };

  const documents: CorpusDocument[] = [];
  const seen = new Set<string>();
  const push = (name: string, xml: string) => {
    const key = sha256(xml);
    if (!seen.has(key)) {
      seen.add(key);
      documents.push({ name, part: 'mutation', scope: 'peppol', xml });
    }
  };

  for (const { base, mutation } of pick(candidates, singles)) {
    push(`mutation/${base.file}/${mutation.label}`, applySplices(base.xml, [mutation.splice]));
  }
  let attempts = 0;
  let made = 0;
  while (made < pairs && attempts < pairs * 20) {
    attempts += 1;
    const [first, second] = pick(candidates, 2);
    if (first === undefined || second === undefined) {
      break;
    }
    if (
      first.base !== second.base ||
      first.mutation.operator === second.mutation.operator ||
      !disjoint(first.mutation.splice, second.mutation.splice)
    ) {
      continue;
    }
    push(
      `mutation/${first.base.file}/${first.mutation.label}+${second.mutation.label}`,
      applySplices(first.base.xml, [first.mutation.splice, second.mutation.splice]),
    );
    made += 1;
  }
  return { documents, excluded: [] };
}
