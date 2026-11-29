/**
 * The characters an XML 1.0 document may contain: the `Char` production of XML 1.0 §2.2.
 *
 * @module
 */

/**
 * Any code point outside `Char`: `#x9 | #xA | #xD | [#x20-#xD7FF] | [#xE000-#xFFFD] |
 * [#x10000-#x10FFFF]`. With the `u` flag a surrogate pair is one code point in the last range,
 * and a surrogate without its other half is a code point of its own, outside every range.
 */
const NON_XML_CHAR = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u;

/**
 * The first code point of a string that XML 1.0 does not allow in a document, in element text
 * and attribute values alike: a C0 control other than tab, line feed and carriage return,
 * `U+FFFE`, `U+FFFF`, or a surrogate that is not half of a pair. No escape can write such a
 * character, not even a character reference, so a value that holds one cannot be serialized.
 *
 * @param value - The text.
 * @returns The offending code point, or `undefined` when every character is allowed.
 * @example
 * ```ts
 * import { nonXmlChar } from '@einvoice-ts/core';
 *
 * nonXmlChar('Tab\tand line feed\n'); // undefined
 * nonXmlChar('Pasted from a PDF\u000C'); // 0x0c, a form feed
 * nonXmlChar('\uD83D'); // 0xd83d, half of a surrogate pair
 * ```
 */
export function nonXmlChar(value: string): number | undefined {
  return NON_XML_CHAR.exec(value)?.[0].codePointAt(0);
}
