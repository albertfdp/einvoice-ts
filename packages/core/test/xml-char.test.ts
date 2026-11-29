import { nonXmlChar } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

describe('nonXmlChar()', () => {
  it.each([
    ['', 'the empty string'],
    ['Tools & more <1kg> "quoted" \'single\' ]]>', 'markup characters'],
    ['\t\n\r\r\n', 'tab, line feed and carriage return'],
    ['\u0020\uD7FF\uE000\uFFFD', 'the edges of the basic multilingual plane ranges'],
    ['\u{10000}\u{1F600}\u{10FFFF}', 'surrogate pairs, up to the last code point'],
    ['\u00C6r\u00F8sk\u00F8bing \u6771\u4EAC \u20AC', 'non-ASCII text'],
  ])('finds nothing in %j (%s)', (value) => {
    expect(nonXmlChar(value)).toBeUndefined();
  });

  it.each([
    ['\u0000', 0x0],
    ['\u0001', 0x1],
    ['\u0008', 0x8],
    ['\u000B', 0xb],
    ['\u000C', 0xc],
    ['\u000E', 0xe],
    ['\u001F', 0x1f],
    ['\uFFFE', 0xfffe],
    ['\uFFFF', 0xffff],
    ['\uD800', 0xd800],
    ['\uDBFF', 0xdbff],
    ['\uDC00', 0xdc00],
    ['\uDFFF', 0xdfff],
  ])('returns the code point of %j', (value, expected) => {
    expect(nonXmlChar(value)).toBe(expected);
  });

  it('returns the first offending code point, after valid text and surrogate pairs', () => {
    expect(nonXmlChar('ok \u{1F600} \u000C then \u0000')).toBe(0xc);
  });

  it('treats a surrogate without its other half as offending, wherever it is', () => {
    expect(nonXmlChar('end \uD83D')).toBe(0xd83d);
    expect(nonXmlChar('\uDE00 start')).toBe(0xde00);
    expect(nonXmlChar('\uDE00\uD83D')).toBe(0xde00);
  });
});
