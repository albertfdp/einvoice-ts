import { describe, expect, it } from 'vitest';

import type { SaxonUnicode } from '../../tools/oracle/saxon-unicode.ts';

import {
  patternCategories,
  pinnedRegexCategories,
  regexPatterns,
  renderUnicode,
} from './generate-unicode.ts';

const unicode: SaxonUnicode = {
  categories: { Nd: '1c.9' },
  saxon: 'Saxon-HE 12.10',
  upperCaseToAscii: { 223: 'SS' },
};

describe('regexPatterns', () => {
  it('reads the literal second argument of matches(), replace() and tokenize()', () => {
    expect(
      regexPatterns(
        `<assert test="matches(normalize-space(cbc:ID), '^\\d+$') and matches(f(a, b), &quot;a&quot;&quot;b&quot;)"/>` +
          `<value-of select="replace(., 'it''s', '') , tokenize(x, '\\s')"/>` +
          `<if test="matches(cbc:InstructionID, '[^\\d]+'[.]) and matches(a[1], '&#x3C;|&#60;')"/>`,
      ),
    ).toEqual(['^\\d+$', 'a"b', "it's", '\\s', '[^\\d]+', '<|<']);
  });

  it('rejects a pattern that is not a literal, and finds none in a call of one argument', () => {
    expect(() => regexPatterns(`<assert test="matches(cbc:ID, $pattern)"/>`)).toThrow(
      /not a string literal \(\$pattern\)/u,
    );
    expect(() => regexPatterns(`matches(cbc:ID)`)).toThrow(/not a string literal \(\)/u);
    expect(regexPatterns('<rule context="cbc:Note"/>')).toEqual([]);
    expect(regexPatterns('&unknown; matches(a, "b")')).toEqual(['b']);
  });
});

describe('patternCategories', () => {
  it('names the two-letter categories the escapes reach', () => {
    expect(patternCategories('[^\\d]+')).toEqual(['Nd']);
    expect(patternCategories('\\D\\\\d')).toEqual(['Nd']);
    expect(patternCategories('\\p{Lu}\\P{N}x')).toEqual(['Lu', 'Nd', 'Nl', 'No']);
    expect(patternCategories('\\w')).toEqual([
      'Pc',
      'Pd',
      'Pe',
      'Pf',
      'Pi',
      'Po',
      'Ps',
      'Zl',
      'Zp',
      'Zs',
      'Cc',
      'Cf',
      'Cn',
      'Co',
    ]);
    expect(patternCategories('\\s\\.a')).toEqual([]);
  });

  it('rejects the escapes no table serves', () => {
    expect(() => patternCategories('\\i\\c*')).toThrow(/\\i, which no table serves/u);
    expect(() => patternCategories('\\p{IsBasicLatin}')).toThrow(/block escape/u);
  });
});

describe('pinnedRegexCategories', () => {
  it('reads every pinned Schematron the evaluator runs', () => {
    const read: string[] = [];
    expect(
      pinnedRegexCategories((source, path) => {
        read.push(`${source}:${path}`);
        return path.endsWith('.sch') ? "matches(a, '\\p{Lu}')" : "matches(a, '\\d')";
      }),
    ).toEqual(['Lu', 'Nd']);
    expect(read).toEqual([
      'peppol-bis:rules/sch/CEN-EN16931-UBL.sch',
      'oioubl:Stylesheets/OIOUBL_CreditNote_Schematron.xsl',
      'oioubl:Stylesheets/OIOUBL_Invoice_Schematron.xsl',
    ]);
  });
});

describe('renderUnicode', () => {
  it("writes Saxon's table of each category", () => {
    const source = renderUnicode(['Nd'], unicode, 'the pins');
    expect(source).toContain(
      '// AUTO-GENERATED from tools/oracle/saxon-unicode.json (Saxon-HE 12.10)',
    );
    expect(source).toContain("  Nd: '1c.9',");
  });

  it('fails when Saxon has given no table for a category a pinned Schematron reaches', () => {
    expect(() => renderUnicode(['Nd', 'Lu', 'Ll'], unicode, 'the pins')).toThrow(
      /reach \\p\{Lu\}, \\p\{Ll\}, which tools\/oracle\/saxon-unicode.json has no table/u,
    );
  });
});
