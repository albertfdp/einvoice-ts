/**
 * Saxon's character tables without Java: the stylesheet that asks Saxon and the reading of its
 * answer, and what the committed answers prove of the evaluator: its tables decode to Saxon's
 * characters, and its `upper-case()` gives Saxon's result wherever either result is ASCII, which
 * is all the CEN Schematron compares upper-cased values with.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { SaxonUnicode } from './saxon-unicode.ts';

import { FN_NAMESPACE, FUNCTIONS } from '../../packages/validator/src/xpath/functions.ts';
import { decodeRanges } from '../../packages/validator/src/xpath/regex.ts';
import { CATEGORY_RANGES } from '../../packages/validator/src/xpath/unicode.generated.ts';
import { string } from '../../packages/validator/src/xpath/values.ts';
import {
  askSaxon,
  encodeRanges,
  parseUnicodeOutput,
  SAXON_UNICODE_PATH,
  unicodeFile,
  unicodeStylesheet,
} from './saxon-unicode.ts';

const committed = JSON.parse(readFileSync(SAXON_UNICODE_PATH, 'utf8')) as SaxonUnicode;

describe('the stylesheet that asks Saxon', () => {
  it('asks for each category and for upper-case() of every character past ASCII', () => {
    const stylesheet = unicodeStylesheet(['Nd', 'Lu']);
    expect(stylesheet).toContain("select=\"('Nd', 'Lu')\"");
    expect(stylesheet).toContain("'^\\p{' || . || '}$'");
    expect(stylesheet).toContain('$chars[. ge 128]');
  });

  it("reads Saxon's answer", () => {
    expect(
      parseUnicodeOutput(
        'category Nd 48-57 1632-1641\ncategory Lt\nupper 223 83 83\n',
        'Saxon-HE 12.10',
      ),
    ).toEqual({
      categories: { Lt: '', Nd: '1c.9,17q.9' },
      saxon: 'Saxon-HE 12.10',
      upperCaseToAscii: { 223: 'SS' },
    });
    expect(() => parseUnicodeOutput('something else\n', 'Saxon-HE 12.10')).toThrow(
      /Unexpected line/u,
    );
  });

  it('runs the stylesheet in Saxon and reads what it writes', () => {
    const calls: string[][] = [];
    expect(() =>
      askSaxon(
        ['Nd'],
        { classpath: 'saxon.jar', java: 'java' },
        'Saxon-HE 12.10',
        (command, args) => {
          calls.push([command, ...args]);
          return { status: 1, stderr: 'no Java here' };
        },
      ),
    ).toThrow(/no Java here/u);
    expect(calls[0]).toEqual(expect.arrayContaining(['java', '-cp', 'saxon.jar', '-it']));
  });

  it('writes the answers as the committed file holds them', () => {
    expect(unicodeFile(committed)).toBe(readFileSync(SAXON_UNICODE_PATH, 'utf8'));
  });
});

describe('ranges as the evaluator reads them', () => {
  it('encode and decode back', () => {
    const ranges = [
      [48, 57],
      [1632, 1641],
      [120_782, 120_831],
    ] as const;
    expect(encodeRanges(ranges)).toMatch(/^1c\.9,17q\.9,[\da-z]+\.1d$/u);
    expect(decodeRanges(encodeRanges(ranges))).toEqual(ranges.map((range) => [...range]));
  });

  it("are Saxon's in the generated tables", () => {
    for (const [name, table] of Object.entries(CATEGORY_RANGES)) {
      expect(table).toBe(committed.categories[name]);
    }
    const digits = decodeRanges(committed.categories['Nd'] ?? '');
    expect(digits.reduce((count, [first, last]) => count + last - first + 1, 0)).toBe(460);
  });
});

describe('upper-case() against Saxon', () => {
  const upperCase = FUNCTIONS.get(`Q{${FN_NAMESPACE}}upper-case`);
  const upper = (char: string): string => {
    const [result] =
      upperCase?.call([[string(char)]], {
        current: string(''),
        item: string(''),
        position: 1,
        size: 1,
      }) ?? [];
    return result !== undefined && 'value' in result && typeof result.value === 'string'
      ? result.value
      : '';
  };
  const ascii = (text: string): boolean =>
    Array.from({ length: text.length }, (_, index) => text.charCodeAt(index)).every(
      (unit) => unit < 0x80,
    );

  it('maps every character Saxon maps to ASCII as Saxon does', () => {
    for (const [code, text] of Object.entries(committed.upperCaseToAscii)) {
      expect(upper(String.fromCodePoint(Number(code)))).toBe(text);
    }
    expect(Object.keys(committed.upperCaseToAscii)).toHaveLength(10);
  });

  it("maps no other character past ASCII to ASCII, so a comparison with ASCII text is Saxon's", () => {
    const toAscii: number[] = [];
    for (let code = 128; code <= 0x10_ff_ff; code += 1) {
      if ((code < 0xd8_00 || code > 0xdf_ff) && committed.upperCaseToAscii[code] === undefined) {
        if (ascii(upper(String.fromCodePoint(code)))) {
          toAscii.push(code);
        }
      }
    }
    expect(toAscii).toEqual([]);
  });
});
