/**
 * XML escaping for the two places a value can end up in: element content and attribute values.
 *
 * Only the characters that would otherwise change the meaning of the markup, or be rewritten by
 * a parser, are escaped; the output stays as close to the input as XML allows and round-trips
 * through any conforming parser. Everything else - apostrophes, non-ASCII characters, tabs and
 * newlines in element content - is written verbatim, because the document is UTF-8.
 *
 * @module
 */

/**
 * Escapes a string for use as element content.
 *
 * `&` is replaced first so that the ampersands introduced by the other replacements are not
 * escaped a second time. `>` is escaped even though XML only requires it inside `]]>`, so that
 * no output of this library can ever be read as the end of a CDATA section. A carriage return
 * becomes `&#13;` because an XML processor turns a literal one into a line feed on the way back
 * in (XML 1.0 §2.11), which would silently change the value.
 *
 * @param value - The text to escape.
 * @returns The text with `&`, `<` and `>` replaced by their predefined entities and `\r` by a
 *   character reference.
 * @example
 * ```ts
 * escapeText('Tools & more <1kg>'); // 'Tools &amp; more &lt;1kg&gt;'
 * ```
 */
export function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\r', '&#13;');
}

/**
 * Escapes a string for use as an attribute value delimited by double quotes.
 *
 * On top of the element content escapes this replaces the delimiting `"` and the whitespace
 * characters an XML parser would otherwise normalise to a single space (tab and line feed; the
 * carriage return is already a character reference after {@link escapeText}), so attribute
 * values survive a round trip byte for byte.
 *
 * @param value - The attribute value to escape.
 * @returns The value, safe to place between double quotes.
 * @example
 * ```ts
 * escapeAttribute('say "hi"\tnow'); // 'say &quot;hi&quot;&#9;now'
 * ```
 */
export function escapeAttribute(value: string): string {
  return escapeText(value)
    .replaceAll('"', '&quot;')
    .replaceAll('\t', '&#9;')
    .replaceAll('\n', '&#10;');
}
