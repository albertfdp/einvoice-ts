/**
 * Reading XML text, the one place the parser calls `@rgrove/parse-xml`: what it may expand and
 * fetch, how deep it may nest, and how its failure becomes this library's error.
 */
import type { XmlDocument } from '@rgrove/parse-xml';

import { XmlSyntaxError } from '@einvoice-ts/core';
import { parseXml, XmlError } from '@rgrove/parse-xml';

/** The byte order mark a document may start with. */
const BOM = '\uFEFF';

/**
 * How deep elements may nest, the document element counting as the first level and an empty
 * element counting at its own level.
 *
 * A UBL invoice nests fewer than 20 levels, and `@rgrove/parse-xml` overflows the call stack of
 * Node 24 between 5,000 and 8,000.
 */
const MAX_DEPTH = 1000;

/**
 * Drops the byte order mark a document may start with. Offsets into the result are what the
 * parser's locations count.
 *
 * @param xml - The document, as text.
 * @returns The text without a leading byte order mark.
 * @example
 * ```ts
 * withoutBom('\uFEFF<a/>'); // '<a/>'
 * ```
 */
export function withoutBom(xml: string): string {
  return xml.startsWith(BOM) ? xml.slice(BOM.length) : xml;
}

/**
 * Parses XML text, translating the underlying parser's failure into this library's error.
 *
 * `@rgrove/parse-xml` never expands an entity and never fetches an external one: a document type
 * declaration is discarded, and a reference to an entity it defines is a syntax error rather than
 * a door into the file system. It recurses once per element and stops at `MAX_DEPTH` levels rather
 * than its default of 256, so a deeper document is a syntax error, never a stack overflow.
 *
 * @param source - The text, without its byte order mark.
 * @param options - What to keep besides elements, attributes and text.
 * @param options.preserveCdata - Keep CDATA sections as nodes of their own instead of merging them
 *   into the text around them (XML Schema counts one as text even where it is whitespace).
 * @param options.preserveComments - Keep comments as nodes (the model ignores them, an XPath
 *   `comment()` test sees them).
 * @returns The parsed document, with the offset of every node.
 * @throws {XmlSyntaxError} When the text is not well-formed, or its elements nest deeper than
 *   `MAX_DEPTH` levels.
 * @example
 * ```ts
 * readXml('<a><!--c--></a>', { preserveComments: true }).root?.children.length; // 1
 * ```
 */
export function readXml(
  source: string,
  options: { preserveCdata?: boolean; preserveComments?: boolean } = {},
): XmlDocument {
  try {
    return parseXml(source, {
      includeOffsets: true,
      maxElementDepth: MAX_DEPTH,
      preserveCdata: options.preserveCdata === true,
      preserveComments: options.preserveComments === true,
    });
  } catch (error) {
    /* v8 ignore next 3 -- @preserve: parseXml throws nothing but XmlError; rethrow anything else. */
    if (!(error instanceof XmlError)) {
      throw error;
    }
    throw new XmlSyntaxError(
      error.message,
      { column: error.column, excerpt: error.excerpt, line: error.line },
      { cause: error },
    );
  }
}
