import { describe, expect, it } from 'vitest';

import type { SaxonUnicode } from '../../tools/oracle/saxon-unicode.ts';

import {
  checkPinnedPatterns,
  patternCategories,
  pinnedRegexCategories,
  pinnedRegexPatterns,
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
          `<if test="matches(cbc:Note, '[^\\d]*'[true()]) and matches(a[1], '&#x3C;|&#60;')"/>`,
      ),
    ).toEqual(['^\\d+$', 'a"b', "it's", '\\s', '[^\\d]*', '<|<']);
  });

  it('rejects a pattern that is not a literal, and finds none in a call of one argument', () => {
    expect(() => regexPatterns(`<assert test="matches(cbc:ID, $pattern)"/>`)).toThrow(
      /not a string literal \(\$pattern\)/u,
    );
    expect(() => regexPatterns(`matches(cbc:ID)`)).toThrow(/not a string literal \(\)/u);
    expect(regexPatterns('<rule context="cbc:Note"/>')).toEqual([]);
    expect(regexPatterns('&unknown; matches(a, "b")')).toEqual(['b']);
  });

  it('reads a Schematron variable whose value is a string literal', () => {
    expect(
      regexPatterns(
        `<let name="PHONE" value="'.*([0-9].*){3,}.*'"/><let name="other" value="cbc:ID"/>` +
          `<assert test="matches(cbc:Telephone, $PHONE)"/>`,
      ),
    ).toEqual(['.*([0-9].*){3,}.*']);
    expect(() =>
      regexPatterns(`<let name="other" value="cbc:ID"/><assert test="matches(a, $other)"/>`),
    ).toThrow(/not a string literal \(cbc:ID\)/u);
    expect(() => regexPatterns(`<assert test="matches(a, $unknown)"/>`)).toThrow(
      /not a string literal \(\$unknown\)/u,
    );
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

describe('pinnedRegexPatterns', () => {
  it('reads every pinned Schematron the evaluator runs or is to run', () => {
    const read: string[] = [];
    const patterns = pinnedRegexPatterns((source, path) => {
      read.push(`${source}:${path}`);
      return path.endsWith('.sch') ? "matches(a, '\\p{Lu}')" : "matches(a, '\\d')";
    });
    expect(read).toEqual([
      'peppol-bis:rules/sch/CEN-EN16931-UBL.sch',
      'peppol-bis:rules/sch/PEPPOL-EN16931-UBL.sch',
      'oioubl:Stylesheets/OIOUBL_CreditNote_Schematron.xsl',
      'oioubl:Stylesheets/OIOUBL_Invoice_Schematron.xsl',
    ]);
    expect(patterns[1]).toEqual({ path: 'rules/sch/PEPPOL-EN16931-UBL.sch', pattern: '\\p{Lu}' });
    expect(pinnedRegexCategories(patterns)).toEqual(['Lu', 'Nd']);
  });
});

describe('checkPinnedPatterns', () => {
  it('passes what the evaluator compiles', () => {
    expect(() => {
      checkPinnedPatterns([{ path: 'a.sch', pattern: '^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$' }]);
    }).not.toThrow();
  });

  it('fails on a pattern outside the subset, naming its file and the construct', () => {
    expect(() => {
      checkPinnedPatterns([
        { path: 'a.sch', pattern: '\\d' },
        { path: 'b.sch', pattern: 'a*^' },
        { path: 'c.xsl', pattern: '(x' },
      ]);
    }).toThrow(
      /regular expressions of the pinned Schematrons:\nb\.sch: Invalid regular expression "a\*\^": \^ after "a\*", which can match a character, is outside the subset\.\nc\.xsl: .*a group is not closed/u,
    );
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
