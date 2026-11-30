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

/** The declarations in scope where the cases stand: `p` is declared, as `xml` always is. */
const SCOPE = {
  get: (prefix: string): string | undefined =>
    ({ p: 'urn:p', xml: 'http://www.w3.org/XML/1998/namespace' })[prefix],
};

describe('inLexicalSpace', () => {
  it.each(Object.entries(LEXICAL_CASES))('judges %s values as xmllint does', (type, cases) => {
    expect({
      invalid: cases.invalid.filter((value) => inLexicalSpace(type, value, SCOPE)),
      valid: cases.valid.filter((value) => !inLexicalSpace(type, value, SCOPE)),
    }).toEqual({ invalid: [], valid: [] });
  });

  it('takes a QName with a prefix only where the prefix is declared', () => {
    expect(inLexicalSpace('QName', 'a')).toBe(true);
    expect(inLexicalSpace('QName', 'p:a')).toBe(false);
  });

  it('takes any text for a string type', () => {
    expect(inLexicalSpace('string', ' x ')).toBe(true);
    expect(inLexicalSpace('normalizedString', '\tx\n')).toBe(true);
    expect(inLexicalSpace('token', ' a  b\u00a0')).toBe(true);
    expect(inLexicalSpace('anySimpleType', '')).toBe(true);
    expect(inLexicalSpace('constructor', '')).toBe(true);
  });

  // Past 4.27 MiB of base64, one regular expression over the value overflowed V8's stack; past
  // 0.9 MB of URI or 2 MB of language tag, JavaScriptCore gave up and rejected the value.
  it('reads a value of megabytes without overflowing the stack', { timeout: 60_000 }, () => {
    const base64 = 'QUJD'.repeat(1_250_000);

    expect(inLexicalSpace('base64Binary', base64)).toBe(true);
    expect(inLexicalSpace('base64Binary', `${base64}QQ==`)).toBe(true);
    expect(inLexicalSpace('base64Binary', `${base64}QR==`)).toBe(false);
    expect(inLexicalSpace('base64Binary', `${base64.replaceAll('QUJD', 'QUJD\n')}QUI=`)).toBe(true);
    expect(inLexicalSpace('anyURI', 'a'.repeat(1_000_000))).toBe(true);
    expect(inLexicalSpace('anyURI', `data:application/pdf;base64,${base64}`)).toBe(true);
    expect(inLexicalSpace('anyURI', `urn:${'x'.repeat(1_000_000)}%`)).toBe(false);
    expect(inLexicalSpace('language', `a${'-a'.repeat(1_100_000)}`)).toBe(true);
    expect(inLexicalSpace('decimal', '1'.repeat(1_000_000))).toBe(true);
    expect(inLexicalSpace('time', `10:00:00.${'5'.repeat(1_000_000)}`)).toBe(true);
    expect(inLexicalSpace('integer', '9'.repeat(1_000_000))).toBe(true);
    expect(inLexicalSpace('byte', `-${'0'.repeat(1_000_000)}128`)).toBe(true);
    expect(inLexicalSpace('double', `${'1'.repeat(1_000_000)}e${'1'.repeat(1_000_000)}`)).toBe(
      true,
    );
    expect(inLexicalSpace('duration', `P${'9'.repeat(1_000_000)}Y`)).toBe(false);
    expect(inLexicalSpace('duration', `PT1.${'9'.repeat(1_000_000)}S`)).toBe(true);
    expect(inLexicalSpace('hexBinary', '0f'.repeat(1_000_000))).toBe(true);
    expect(inLexicalSpace('Name', 'a\u00e9:'.repeat(1_000_000))).toBe(true);
    expect(inLexicalSpace('NMTOKENS', 'a '.repeat(1_000_000))).toBe(true);
  });

  it.each([
    ['decimal', '1', '1'],
    ['boolean', 'true', 'x'],
    ['language', 'en', 'x'],
    ['date', '2020-01-01', 'x'],
    ['time', '10:00:00', 'x'],
    ['anyURI', 'a', '%'],
    ['integer', '1', 'x'],
    ['double', '1', 'x'],
    ['dateTime', '2020-01-01T10:00:00Z', 'x'],
    ['duration', 'P1Y', 'x'],
    ['gMonthDay', '--01-01', 'x'],
    ['hexBinary', '00', 'x'],
    ['QName', 'p:a', 'x'],
    ['NMTOKENS', 'a', '\u00a0'],
    ['IDREFS', 'a', '1'],
    ['ENTITIES', '', 'a'],
  ])('reads a %s with a run of whitespace inside in linear time', (type, before, after) => {
    const value = `${before}${' '.repeat(400_000)}${after}`;

    expect(timed(() => inLexicalSpace(type, value))).toBeLessThan(500);
    expect(inLexicalSpace(type, value)).toBe(false);
  });
});
