/**
 * The lexical spaces the UBL 2.1 structure step checks, each value judged as xmllint judges it on
 * the pinned UBL 2.1 schemas: `structure-xmllint.test.ts` runs the same table through xmllint.
 * Values of megabytes, and long runs of whitespace inside a value, are checked in one pass.
 */
import { describe, expect, it } from 'vitest';

import { inLexicalSpace } from '../src/oioubl/lexical.ts';
import { LEXICAL_CASES } from './lexical-cases.ts';

/**
 * How long a call takes, in milliseconds.
 *
 * @param call - The call.
 * @returns The time it took.
 */
function timed(call: () => unknown): number {
  const start = performance.now();
  call();
  return performance.now() - start;
}

describe('inLexicalSpace', () => {
  it.each(Object.entries(LEXICAL_CASES))('judges %s values as xmllint does', (type, cases) => {
    expect({
      invalid: cases.invalid.filter((value) => inLexicalSpace(type, value)),
      valid: cases.valid.filter((value) => !inLexicalSpace(type, value)),
    }).toEqual({ invalid: [], valid: [] });
  });

  it('takes any text for a string type', () => {
    expect(inLexicalSpace('string', ' x ')).toBe(true);
    expect(inLexicalSpace('normalizedString', '\tx\n')).toBe(true);
  });

  it('reads a value of megabytes without overflowing the stack', () => {
    const base64 = 'QUJD'.repeat(3_000_000);

    expect(inLexicalSpace('base64Binary', base64)).toBe(true);
    expect(inLexicalSpace('base64Binary', `${base64}QQ==`)).toBe(true);
    expect(inLexicalSpace('base64Binary', `${base64}QR==`)).toBe(false);
    expect(inLexicalSpace('base64Binary', `${base64.replaceAll('QUJD', 'QUJD\n')}QUI=`)).toBe(true);
    expect(inLexicalSpace('anyURI', 'a'.repeat(2_000_000))).toBe(true);
    expect(inLexicalSpace('anyURI', `data:application/pdf;base64,${base64}`)).toBe(true);
    expect(inLexicalSpace('anyURI', `http://example.com/${'a/'.repeat(1_000_000)}`)).toBe(true);
    expect(inLexicalSpace('anyURI', `urn:${'x'.repeat(2_000_000)}%`)).toBe(false);
    expect(inLexicalSpace('language', `a${'-a'.repeat(1_100_000)}`)).toBe(true);
    expect(inLexicalSpace('decimal', '1'.repeat(4_000_000))).toBe(true);
    expect(inLexicalSpace('time', `10:00:00.${'5'.repeat(4_000_000)}`)).toBe(true);
  });

  it.each([
    ['decimal', '1', '1'],
    ['boolean', 'true', 'x'],
    ['language', 'en', 'x'],
    ['date', '2020-01-01', 'x'],
    ['time', '10:00:00', 'x'],
    ['anyURI', 'a', '%'],
  ])('reads a %s with a run of whitespace inside in linear time', (type, before, after) => {
    const value = `${before}${' '.repeat(400_000)}${after}`;

    expect(timed(() => inLexicalSpace(type, value))).toBeLessThan(500);
    expect(inLexicalSpace(type, value)).toBe(false);
  });
});
