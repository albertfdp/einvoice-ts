/**
 * The nesting limit, checked before `@rgrove/parse-xml` sees the text.
 *
 * `@rgrove/parse-xml` descends one call per element, so a document nested a few thousand levels
 * deep overflows the call stack with a `RangeError`, at a depth that depends on the engine and on
 * how deep the caller's stack already is. A loop over the raw text counts the open elements first
 * and rejects the start tag that goes past the limit, deterministically and with its position.
 *
 * The scan follows the XML parser's own reading of the markup: comments, CDATA sections and
 * processing instructions run to their terminator, a document type declaration's internal subset
 * to the first `]` followed by `>`, and a start tag to the first `>` outside a quoted attribute
 * value. Where the XML parser would throw, the scan stops: the XML parser never reads past that
 * point, so whatever follows cannot nest it any deeper, and it reports the error itself.
 */
import { XmlError } from '@rgrove/parse-xml';

/**
 * How deep elements may nest, the document element counting as the first level and an empty
 * element counting at its own level.
 *
 * A UBL invoice nests fewer than 20 levels, and `@rgrove/parse-xml` overflows the call stack of
 * Node 24 between 5,000 and 8,000.
 */
export const MAX_DEPTH = 1000;

/** The end of a document type declaration's internal subset, as `@rgrove/parse-xml` finds it. */
const SUBSET_END = /\][\t\n\r ]*>/g;

/**
 * The offset just past the next occurrence of a terminator.
 *
 * @param xml - The source text.
 * @param terminator - What ends the construct.
 * @param from - Where to start looking.
 * @returns The offset after the terminator, or `-1` when there is none.
 */
function after(xml: string, terminator: string, from: number): number {
  const at = xml.indexOf(terminator, from);
  return at === -1 ? -1 : at + terminator.length;
}

/**
 * The `>` that closes a tag or a document type declaration, skipping quoted values.
 *
 * @param xml - The source text.
 * @param from - The offset just past the tag's opening.
 * @param subset - Whether a `[` opens an internal subset, as in a document type declaration.
 * @returns The offset of the `>`, or `-1` when the markup is not closed.
 */
function closingBracket(xml: string, from: number, subset: boolean): number {
  for (let index = from; index < xml.length; index += 1) {
    const char = xml[index];
    if (char === '>') {
      return index;
    }
    if (char === '"' || char === "'") {
      index = xml.indexOf(char, index + 1);
      if (index === -1) {
        return -1;
      }
    } else if (subset && char === '[') {
      SUBSET_END.lastIndex = index;
      return SUBSET_END.exec(xml) === null ? -1 : SUBSET_END.lastIndex - 1;
    }
  }
  return -1;
}

/**
 * Rejects a document whose elements nest deeper than {@link MAX_DEPTH}, in one pass over the
 * text and without recursion.
 *
 * @param xml - The source text, without its byte order mark.
 * @throws {XmlError} When a start tag opens an element deeper than {@link MAX_DEPTH}; the error
 *   points at that tag.
 */
export function checkDepth(xml: string): void {
  let depth = 0;
  let index = xml.indexOf('<');
  while (index !== -1) {
    let end: number;
    if (xml.startsWith('<!--', index)) {
      end = after(xml, '-->', index + 4);
    } else if (xml.startsWith('<![CDATA[', index)) {
      end = after(xml, ']]>', index + 9);
    } else if (xml.startsWith('<?', index)) {
      end = after(xml, '?>', index + 2);
    } else if (xml.startsWith('<!DOCTYPE', index)) {
      const close = closingBracket(xml, index + 9, true);
      end = close === -1 ? -1 : close + 1;
    } else if (xml.startsWith('<!', index)) {
      // No other declaration is allowed outside a document type declaration.
      return;
    } else if (xml.startsWith('</', index)) {
      depth -= 1;
      end = after(xml, '>', index + 2);
    } else {
      const close = closingBracket(xml, index + 1, false);
      if (close === -1) {
        return;
      }
      // An empty element counts at its own level too, but leaves nothing open.
      if (depth + 1 > MAX_DEPTH) {
        throw new XmlError(
          `Elements are nested deeper than the maximum depth of ${String(MAX_DEPTH)}`,
          index,
          xml,
        );
      }
      if (xml[close - 1] !== '/') {
        depth += 1;
      }
      end = close + 1;
    }
    if (end === -1) {
      return;
    }
    index = xml.indexOf('<', end);
  }
}
