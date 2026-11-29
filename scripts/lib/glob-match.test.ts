import { describe, expect, it } from 'vitest';

import { matchesAnyGlob, matchesGlob } from './glob-match.ts';

describe('matchesGlob', () => {
  it('matches a literal path and rejects every other one', () => {
    expect(
      matchesGlob('structure/syntax/ubl-invoice.xml', 'structure/syntax/ubl-invoice.xml'),
    ).toBe(true);
    expect(
      matchesGlob('structure/syntax/ubl-creditnote.xml', 'structure/syntax/ubl-invoice.xml'),
    ).toBe(false);
  });

  it('treats `*` as "anything inside one segment"', () => {
    expect(matchesGlob('structure/codelist/eas.xml', 'structure/codelist/*.xml')).toBe(true);
    expect(matchesGlob('structure/codelist/UNCL5305.xml', 'structure/codelist/*.xml')).toBe(true);
    expect(matchesGlob('structure/codelist/nested/eas.xml', 'structure/codelist/*.xml')).toBe(
      false,
    );
    expect(matchesGlob('structure/codelist/eas.json', 'structure/codelist/*.xml')).toBe(false);
  });

  it('matches `*` in the middle of a segment', () => {
    expect(matchesGlob('rules/unit-UBL-PEPPOL/BR-01.xml', 'rules/unit-UBL-*/*.xml')).toBe(true);
    expect(matchesGlob('rules/unit-CII-PEPPOL/BR-01.xml', 'rules/unit-UBL-*/*.xml')).toBe(false);
    expect(matchesGlob('rules/unit-UBL-PEPPOL/nested/BR-01.xml', 'rules/unit-UBL-*/*.xml')).toBe(
      false,
    );
  });

  it('treats `**/` as zero or more segments', () => {
    expect(matchesGlob('rules/national-examples/x.xml', 'rules/national-examples/**/*.xml')).toBe(
      true,
    );
    expect(
      matchesGlob('rules/national-examples/NO/x.xml', 'rules/national-examples/**/*.xml'),
    ).toBe(true);
    expect(
      matchesGlob('rules/national-examples/NO/deep/x.xml', 'rules/national-examples/**/*.xml'),
    ).toBe(true);
    expect(
      matchesGlob('rules/national-examples/NO/x.adoc', 'rules/national-examples/**/*.xml'),
    ).toBe(false);
  });

  it('treats a trailing `**` as "everything below"', () => {
    expect(matchesGlob('test/testfiles/a/b/c.xml', 'test/**')).toBe(true);
    expect(matchesGlob('test/testfiles', 'test/**')).toBe(true);
    expect(matchesGlob('rules/testfiles/a.xml', 'test/**')).toBe(false);
  });

  it('escapes regular-expression metacharacters in literal parts', () => {
    expect(matchesGlob('structure/codelist/ISO3166-1_Alpha2.xml', 'structure/codelist/*.xml')).toBe(
      true,
    );
    expect(matchesGlob('a+b.xml', 'a+b.xml')).toBe(true);
    expect(matchesGlob('axb.xml', 'a+b.xml')).toBe(false);
    expect(matchesGlob('a.b', 'a?b')).toBe(false);
  });
});

describe('matchesAnyGlob', () => {
  const patterns = ['structure/codelist/*.xml', 'rules/sch/PEPPOL-EN16931-UBL.sch'];

  it('is true as soon as one pattern matches', () => {
    expect(matchesAnyGlob('structure/codelist/eas.xml', patterns)).toBe(true);
    expect(matchesAnyGlob('rules/sch/PEPPOL-EN16931-UBL.sch', patterns)).toBe(true);
  });

  it('is false when no pattern matches, including for an empty pattern list', () => {
    expect(matchesAnyGlob('guide/bis/index.adoc', patterns)).toBe(false);
    expect(matchesAnyGlob('structure/codelist/eas.xml', [])).toBe(false);
  });
});
