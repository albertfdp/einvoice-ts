/**
 * Turning the character offsets `@rgrove/parse-xml` records into the line and column a
 * diagnostic points at.
 *
 * Documents are big and most of them produce no diagnostic at all, so the line index is built on
 * the first lookup rather than while parsing. The same goes for finding an element by its XPath:
 * the walk only records each element's parent, step and start, and the index is built on the
 * first lookup.
 */
import type { IssueLocation } from '@einvoice-ts/core';

/**
 * Resolves a character offset in the source XML into a position.
 *
 * @example
 * ```ts
 * import { createLocator } from '@einvoice-ts/parser';
 *
 * const locate: Locator = createLocator('<a>\n  <b/>\n</a>');
 * locate(6); // { column: 3, line: 2, offset: 6 }
 * ```
 */
export type Locator = (offset: number) => IssueLocation;

/** Line feed. */
const LF = 10;

/** Carriage return. */
const CR = 13;

/**
 * The offsets every line of the source starts at.
 *
 * `\r\n`, a lone `\r` and a lone `\n` all end a line, which is how the XML specification defines
 * a line break.
 *
 * @param xml - The source text.
 * @returns The start offset of each line, first line first.
 */
function lineStarts(xml: string): number[] {
  const starts = [0];
  for (let index = 0; index < xml.length; index += 1) {
    const code = xml.charCodeAt(index);
    if (code === CR && xml.charCodeAt(index + 1) === LF) {
      index += 1;
    } else if (code !== CR && code !== LF) {
      continue;
    }
    starts.push(index + 1);
  }
  return starts;
}

/**
 * The line an offset falls on and where that line starts, by binary search over the index.
 *
 * The last line whose start is at or before the offset is the one it falls on; an offset past the
 * end of the input therefore lands on the last line.
 *
 * @param starts - The line start offsets, ascending; never empty.
 * @param offset - The character offset, never negative.
 * @returns The 1-based line number and the offset it starts at.
 */
function lineOf(starts: readonly number[], offset: number): { line: number; start: number } {
  let line = 1;
  let start = 0;
  let low = 0;
  let high = starts.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const candidate = starts[middle];
    if (candidate !== undefined && candidate <= offset) {
      line = middle + 1;
      start = candidate;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return { line, start };
}

/**
 * Builds the offset-to-position lookup of one document.
 *
 * The line index is built on the first call and kept for the rest: most documents produce no
 * diagnostic at all, so nothing is indexed until one is. An offset the parser could not determine
 * (`-1`) is reported as the start of the document.
 *
 * @param xml - The source text the offsets refer to.
 * @returns A locator for that text.
 * @example
 * ```ts
 * import { createLocator } from '@einvoice-ts/parser';
 *
 * const locate = createLocator('<Invoice>\n  <cbc:ID>1</cbc:ID>\n</Invoice>');
 * locate(12); // { column: 3, line: 2, offset: 12 }
 * ```
 */
export function createLocator(xml: string): Locator {
  let starts: number[] | undefined;

  return (offset) => {
    if (offset < 0) {
      return { column: 1, line: 1, offset: 0 };
    }
    starts ??= lineStarts(xml);
    const { line, start } = lineOf(starts, offset);
    return { column: offset - start + 1, line, offset };
  };
}

/**
 * One element the walk visited, as the XPath index needs it:
 * - `parent`, the index of its parent's record, `-1` for the document element;
 * - `name`, its canonical qualified name (`cac:InvoiceLine`), and `position`, its position among
 *   its siblings of that name, from 1, which together are the last step of its XPath;
 * - `offset`, where it starts;
 * - `held`, whether the model holds it rather than dropping it.
 *
 * A record never holds the element's whole XPath, whose length grows with its depth, so indexing a
 * document nested deep in dropped elements stays linear in its elements.
 *
 * @example
 * ```ts
 * const line: ElementStart = [0, 'cac:InvoiceLine', 2, 1432, true];
 * ```
 */
export type ElementStart = readonly [
  parent: number,
  name: string,
  position: number,
  offset: number,
  held: boolean,
];

/**
 * An element of the XPath index: the id its children are keyed under, and where the element the
 * XPath resolves to starts.
 *
 * @example
 * ```ts
 * const entry: ElementEntry = { id: '0', offset: 39 };
 * ```
 */
export interface ElementEntry {
  /** The id that starts the keys of its children, unique within the index. */
  readonly id: string;
  /** The start offset of the element the XPath resolves to. */
  offset: number;
}

/** The document node, parent of the document element: the entry a lookup starts from. */
const DOCUMENT: ElementEntry = { id: '', offset: -1 };

/** The position a first occurrence has, which the codebase leaves out of an XPath step. */
const FIRST = '[1]';

/**
 * Indexes the elements the walk recorded by parent and step, in one pass over them.
 *
 * The key of an element is its parent's id and its step, with the position left out for a first
 * occurrence (`0 cbc:DueDate`, `0 cbc:DueDate[2]`), so it stays as short as the step whatever the
 * depth. Elements that spell the same step under the same parent share an entry, and so their
 * children share keys: an element the model holds wins over a dropped one (a foreign namespace
 * can spell an element like a UBL one), and of two dropped ones the first wins. Records come
 * parent first, so a parent's entry exists when its children are indexed.
 *
 * @param starts - The elements, in the order the walk recorded them.
 * @returns The entries, by key.
 * @example
 * ```ts
 * import { indexElements } from './locations';
 *
 * const index = indexElements([[-1, 'ubl:Invoice', 1, 0, true], [0, 'cbc:ID', 1, 12, true]]);
 * index.get('0 cbc:ID')?.offset; // 12
 * ```
 */
export function indexElements(starts: readonly ElementStart[]): Map<string, ElementEntry> {
  const index = new Map<string, ElementEntry>();
  const entries: ElementEntry[] = [];
  for (const [parent, name, position, offset, held] of starts) {
    const step = position === 1 ? name : `${name}[${String(position)}]`;
    const key = `${(entries[parent] ?? DOCUMENT).id} ${step}`;
    let entry = index.get(key);
    if (entry === undefined) {
      entry = { id: String(index.size), offset };
      index.set(key, entry);
    } else if (held) {
      entry.offset = offset;
    }
    entries.push(entry);
  }
  return index;
}

/**
 * Builds the XPath-to-position lookup of one document, as `ParseResult.locate` exposes it.
 *
 * The index is built on the first call and kept for the rest, so a parse nobody asks to locate
 * anything in pays only for the records. A lookup walks the XPath one step at a time: a `[1]` is
 * the same step as none, and an attribute step at the end is located at its element.
 *
 * @param starts - The elements the walk recorded.
 * @param locate - The offset-to-position lookup of the same document.
 * @returns A lookup that gives the position of the start tag of the element an XPath names, or
 *   `undefined` when no element of the document has that XPath.
 * @example
 * ```ts
 * import { createElementLocator, createLocator } from './locations';
 *
 * const xml = '<Invoice>\n  <cbc:ID>1</cbc:ID>\n</Invoice>';
 * const starts: ElementStart[] = [[-1, 'ubl:Invoice', 1, 0, true], [0, 'cbc:ID', 1, 12, true]];
 * createElementLocator(starts, createLocator(xml))('/ubl:Invoice/cbc:ID[1]'); // { column: 3, line: 2, offset: 12 }
 * ```
 */
export function createElementLocator(
  starts: readonly ElementStart[],
  locate: Locator,
): (xpath: string) => IssueLocation | undefined {
  let index: Map<string, ElementEntry> | undefined;

  return (xpath) => {
    if (!xpath.startsWith('/')) {
      return undefined;
    }
    index ??= indexElements(starts);
    const attribute = xpath.lastIndexOf('/@');
    const path =
      attribute === -1 || xpath.includes('/', attribute + 1) ? xpath : xpath.slice(0, attribute);
    let entry = DOCUMENT;
    for (const step of path.slice(1).split('/')) {
      const child = index.get(`${entry.id} ${step.endsWith(FIRST) ? step.slice(0, -3) : step}`);
      if (child === undefined) {
        return undefined;
      }
      entry = child;
    }
    return locate(entry.offset);
  };
}
