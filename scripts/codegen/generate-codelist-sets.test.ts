import { describe, expect, it } from 'vitest';

import {
  codeListRules,
  collectCodeLists,
  extractCodeLists,
  leftOperand,
  renderCodeListSets,
} from './generate-codelist-sets.ts';
import { parseSchematron, readSchematron, SCH_SOURCES } from './lib/sch.ts';

/**
 * Parses Schematron body markup into a document.
 *
 * @param body - The markup that goes inside `<schema>`.
 * @returns The parsed document.
 */
const document = (body: string): ReturnType<typeof parseSchematron> =>
  parseSchematron(
    `<schema xmlns="http://purl.oclc.org/dsdl/schematron">${body}</schema>`,
    'inline.sch',
  );

describe('extractCodeLists', () => {
  it('reads the space-delimited membership idiom', () => {
    expect(
      extractCodeLists(
        "((not(contains(normalize-space(.), ' ')) and contains(' 3 35 432 ', concat(' ', normalize-space(.), ' '))))",
      ),
    ).toEqual([['3', '35', '432']]);
  });

  it('reads a two-code membership list, which is still a list', () => {
    expect(extractCodeLists("contains( ' 380 381 ',concat(' ',normalize-space(.),' ') )")).toEqual([
      ['380', '381'],
    ]);
  });

  it('reads a tokenized string once, not also as a sequence of two arguments', () => {
    expect(extractCodeLists("tokenize('3 35 432', '\\s')")).toEqual([['3', '35', '432']]);
  });

  it('reads a sequence literal of three or more codes', () => {
    expect(extractCodeLists("('S', 'Z', 'E', 'AE')")).toEqual([['S', 'Z', 'E', 'AE']]);
  });

  it('ignores a two-member sequence, which is a comparison rather than a list', () => {
    expect(
      extractCodeLists("not($profile = ('01','02')) or (some $code in tokenize('81 83', '\\s'))"),
    ).toEqual([['81', '83']]);
  });

  it('reads a chain of equalities on one left-hand side', () => {
    expect(
      extractCodeLists(
        "(@mimeCode = 'application/pdf' or @mimeCode = 'image/png' or @mimeCode = 'text/csv')",
      ),
    ).toEqual([['application/pdf', 'image/png', 'text/csv']]);
  });

  it('reads a chain whose left-hand side is a function call', () => {
    // NL-R-008 and DK-R-008 in the pinned Peppol file.
    expect(
      extractCodeLists(
        "normalize-space(cbc:PaymentMeansCode) = '30' or normalize-space(cbc:PaymentMeansCode) = '48' or normalize-space(cbc:PaymentMeansCode) = '49'",
      ),
    ).toEqual([['30', '48', '49']]);
    expect(
      extractCodeLists(
        "((substring(cbc:PaymentID, 1, 3) = '01#') or (substring(cbc:PaymentID, 1, 3) = '04#') or (substring(cbc:PaymentID, 1, 3) = '15#'))",
      ),
    ).toEqual([['01#', '04#', '15#']]);
  });

  it('keeps two differently spelled left-hand sides apart', () => {
    expect(
      extractCodeLists(
        "cbc:ID = '1' or cbc:ID = '2' or normalize-space(cbc:ID) = '3' or normalize-space(cbc:ID) = '4'",
      ),
    ).toEqual([]);
  });

  it('ignores a value repeated in several places and an inequality', () => {
    expect(
      extractCodeLists(
        "cac:TaxScheme/cbc:ID = 'VAT' and ../cac:TaxScheme/cbc:ID = 'VAT' and cbc:ID != 'S'",
      ),
    ).toEqual([]);
  });

  it('keeps several lists of one test in document order and de-duplicates repeats', () => {
    expect(
      extractCodeLists(
        "(contains(' 71 80 ', .)) or (contains(' 81 83 ', .)) or (contains(' 71 80 ', .))",
      ),
    ).toEqual([
      ['71', '80'],
      ['81', '83'],
    ]);
  });

  it('finds nothing in an expression without a literal list', () => {
    expect(extractCodeLists('exists(cbc:ID) and string-length(normalize-space(.)) = 12')).toEqual(
      [],
    );
  });
});

describe('leftOperand', () => {
  it('reads a path, an attribute, a variable and a nested function call', () => {
    const at = (expression: string): string | undefined =>
      leftOperand(expression, expression.indexOf('='));

    expect(at("cbc:PaymentMeansCode = '50'")).toBe('cbc:PaymentMeansCode');
    expect(at("@mimeCode = 'image/png'")).toBe('@mimeCode');
    expect(at("$profile = '01'")).toBe('$profile');
    expect(at("substring(cbc:PaymentID, 1, 3) = '01#'")).toBe('substring(cbc:PaymentID, 1, 3)');
    expect(at("upper-case(normalize-space(cbc:ID)) = 'S'")).toBe(
      'upper-case(normalize-space(cbc:ID))',
    );
    expect(at("= 'orphan'")).toBeUndefined();
  });
});

describe('collectCodeLists', () => {
  const lists = collectCodeLists([
    document(
      `<let name="UNCL2005" value="tokenize('3 35 432', '\\s')" />
       <pattern>
         <rule context="cbc:InvoiceTypeCode">
           <assert id="BR-CL-01" flag="fatal" test="contains(' 71 80 ', .) or contains(' 81 83 ', .)">[BR-CL-01]-Type.</assert>
           <assert id="IS-R-001" flag="fatal" test="contains(' 380 381 ', .) or contains(' 380 381 ', .)">[IS-R-001]-Type.</assert>
           <!-- <assert id="BR-CL-99" flag="fatal" test="contains(' 1 2 3 ', .)">[BR-CL-99]-Gone.</assert> -->
         </rule>
       </pattern>`,
    ),
  ]);

  it('keys a single list by its rule id or variable name', () => {
    expect(lists.map((list) => list.key)).toEqual([
      'BR-CL-01-1',
      'BR-CL-01-2',
      'IS-R-001',
      'UNCL2005',
    ]);
  });

  it('numbers the lists of a rule that spells out more than one', () => {
    expect(lists.find((list) => list.key === 'BR-CL-01-1')?.codes).toEqual(['71', '80']);
    expect(lists.find((list) => list.key === 'BR-CL-01-2')?.codes).toEqual(['81', '83']);
  });

  it('collapses a list a rule repeats, and skips commented-out rules', () => {
    expect(lists.find((list) => list.key === 'IS-R-001')?.codes).toEqual(['380', '381']);
    expect(lists.some((list) => list.key.startsWith('BR-CL-99'))).toBe(false);
  });

  it('refuses two different lists under the same key', () => {
    expect(() =>
      collectCodeLists([
        document(`<let name="X" value="tokenize('1 2 3', '\\s')" />`),
        document(`<let name="X" value="tokenize('4 5 6', '\\s')" />`),
      ]),
    ).toThrow('Two different code lists are keyed `X`');
  });

  it('accepts the same list declared twice under one key', () => {
    expect(
      collectCodeLists([
        document(`<let name="X" value="tokenize('1 2 3', '\\s')" />`),
        document(`<let name="X" value="tokenize('1 2 3', '\\s')" />`),
      ]),
    ).toEqual([{ codes: ['1', '2', '3'], key: 'X' }]);
  });
});

describe('codeListRules', () => {
  it('maps a rule to the code-list variables its test reads', () => {
    const parsed = document(
      `<let name="MIMECODE" value="tokenize('image/png text/csv application/pdf', '\\s')" />
       <pattern>
         <rule context="cbc:EmbeddedDocumentBinaryObject">
           <assert id="PEPPOL-EN16931-CL001" test="some $code in $MIMECODE satisfies @mimeCode = $code" flag="fatal">[PEPPOL-EN16931-CL001]-Mime.</assert>
           <assert id="PEPPOL-EN16931-R001" test="$profile != 'Unknown'" flag="fatal">[PEPPOL-EN16931-R001]-Profile.</assert>
         </rule>
       </pattern>`,
    );

    expect(codeListRules([parsed], new Set(['MIMECODE']))).toEqual({
      'PEPPOL-EN16931-CL001': ['MIMECODE'],
    });
  });
});

describe('renderCodeListSets', () => {
  const source = renderCodeListSets(
    [
      { codes: ['3', '35', '432'], key: 'UNCL2005' },
      { codes: ['image/png'], key: 'BR-CL-24' },
    ],
    { 'PEPPOL-EN16931-CL006': ['UNCL2005'] },
    'OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
    'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)',
  );

  it('emits one Set per key behind a union of the keys', () => {
    expect(source.startsWith('// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@abc')).toBe(
      true,
    );
    expect(source).toContain('export type SpecCodeListId =\n  | "UNCL2005"\n  | "BR-CL-24"\n;');
    expect(source).toContain('"UNCL2005": new Set(["3", "35", "432"]),');
    expect(source).toContain('"BR-CL-24": new Set(["image/png"]),');
  });

  it('counts the lists and the codes in the documentation, and maps the rules that share a list', () => {
    expect(source).toContain('The 2 code lists (4 codes)');
    expect(source).toContain('"PEPPOL-EN16931-CL006": ["UNCL2005"],');
  });

  it('names the Schematron files it was generated from', () => {
    expect(source).toContain(
      '// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15).',
    );
  });
});

describe('the pinned Schematron files', () => {
  const documents = SCH_SOURCES.map((source) => readSchematron(source));
  const lists = collectCodeLists(documents);
  const byKey = new Map(lists.map((list) => [list.key, list.codes]));

  it('yields the 46 code lists the two files spell out', () => {
    expect(lists).toHaveLength(46);
    expect(lists.reduce((count, list) => count + list.codes.length, 0)).toBe(7189);
  });

  it('reads the national lists whose left-hand side is a function call', () => {
    expect(byKey.get('NL-R-008')).toEqual(['30', '48', '49', '57', '58', '59']);
    expect(byKey.get('DK-R-008')).toEqual(['01#', '04#', '15#']);
    expect(byKey.get('DK-R-010')).toEqual(['71#', '73#', '75#']);
  });

  it('never drops a chain of equalities silently', () => {
    // Independent of how the generator finds a left-hand side: any test that compares three or
    // more distinct literals with `=` must produce a key, unless it is one of the rules below,
    // where the literals belong to two different left-hand sides and no single list exists.
    const twoSidedComparisons = ['DK-R-009', 'DK-R-011', 'UBL-SR-43'];

    const keys = [...byKey.keys()];
    const withoutKey = documents
      .flatMap((document) => document.asserts)
      .filter((assert) => assert.status === 'active')
      .filter((assert) => {
        const literals = new Set(
          [...assert.test.matchAll(/(?<![!<>])=\s*'([^']*)'/g)].map((match) => String(match[1])),
        );
        const keyed = keys.some((key) => key === assert.id || key.startsWith(`${assert.id}-`));
        return literals.size >= 3 && !keyed;
      })
      .map((assert) => assert.id);

    expect(withoutKey.sort()).toEqual(twoSidedComparisons);
  });

  it('covers every BR-CL rule that carries a list, plus BR-CO-09', () => {
    // 23 rules, one of which (BR-CL-01) spells out an invoice and a credit note list.
    const brCl = [...byKey.keys()].filter((key) => key.startsWith('BR-CL-'));
    expect(brCl).toHaveLength(24);
    expect(byKey.get('BR-CL-23')).toHaveLength(2162);
    expect(byKey.get('BR-CL-25')).toHaveLength(104);
    expect(byKey.get('BR-CL-24')).toEqual([
      'application/pdf',
      'image/png',
      'image/jpeg',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.oasis.opendocument.spreadsheet',
    ]);
    expect(byKey.get('BR-CO-09')).toHaveLength(252);
  });

  it('covers the Peppol variables, the profile type-code whitelists and the national lists', () => {
    expect(byKey.get('eaid')).toHaveLength(83);
    expect(byKey.get('ISO3166')).toHaveLength(251);
    expect(byKey.get('ISO4217')).toHaveLength(178);
    expect(byKey.get('MIMECODE')).toHaveLength(6);
    expect(byKey.get('UNCL5305')).toEqual(['AE', 'E', 'S', 'Z', 'G', 'O', 'K', 'L', 'M', 'B']);
    expect(byKey.get('PEPPOL-EN16931-P0100')).toHaveLength(26);
    expect(byKey.get('PEPPOL-EN16931-P0112')).toEqual(['326', '384', '389']);
    expect(byKey.get('profile')).toEqual([
      'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0',
      'urn:peppol:france:billing:regulated',
      'urn:peppol:france:billing:non-regulated',
    ]);
    expect(byKey.get('PEPPOL-EN16931-P0101')).toEqual(['381', '396', '81', '83', '532']);
    expect(byKey.get('DK-R-005')).toEqual([
      '1',
      '10',
      '31',
      '42',
      '48',
      '49',
      '50',
      '58',
      '59',
      '93',
      '97',
    ]);
    expect(byKey.get('greekDocumentType')).toEqual(['1.1', '1.6', '2.1', '2.4', '5.1', '5.2']);
  });

  it('keeps the CEN and Peppol versions of a list apart, because they disagree', () => {
    // UNTDID 1001 is broad, the Peppol profile narrows it down to 26 invoice type codes.
    const uncl1001 = byKey.get('BR-CL-01-1') ?? [];
    const profile = byKey.get('PEPPOL-EN16931-P0100') ?? [];
    expect(uncl1001).toHaveLength(50);
    expect(profile.filter((code) => !uncl1001.includes(code))).toEqual([]);
    expect(uncl1001.filter((code) => !profile.includes(code))).toHaveLength(24);

    // The CEN electronic address scheme list has 21 schemes `$eaid` does not: the 14 the Peppol
    // code list withdrew in 3.0.21 among them.
    const eas = byKey.get('BR-CL-25') ?? [];
    const eaid = byKey.get('eaid') ?? [];
    expect(eas.filter((code) => !eaid.includes(code))).toEqual([
      '0037',
      '0147',
      '0154',
      '0170',
      '0177',
      '0193',
      '0194',
      '0202',
      '0203',
      '0205',
      '0212',
      '0213',
      '0215',
      '0217',
      '0219',
      '0220',
      'AN',
      'AQ',
      'AS',
      'AU',
      'EM',
    ]);
    expect(eaid.filter((code) => !eas.includes(code))).toEqual([]);
  });

  it('records how far the currency and country lists agree in this release', () => {
    // Generated separately, so a release that lets them drift apart shows up here rather than
    // silently changing what a document is judged by. Since 3.0.21 the Peppol `$ISO4217` has
    // replaced the withdrawn São Tomé dobra `STD` with `STN`, the CEN list has not.
    const only = (key: string, other: string): string[] =>
      (byKey.get(key) ?? []).filter((code) => !(byKey.get(other) ?? []).includes(code));
    expect(only('BR-CL-03', 'ISO4217')).toEqual(['STD']);
    expect(only('ISO4217', 'BR-CL-03')).toEqual(['STN']);
    const sorted = (key: string): string[] => [...(byKey.get(key) ?? [])].sort();
    expect(sorted('BR-CL-14')).toEqual(sorted('ISO3166'));
    expect(byKey.get('BR-CL-03')).not.toEqual(byKey.get('ISO4217'));
  });

  it('maps the CL rules to the variables they read', () => {
    expect(codeListRules(documents, new Set(byKey.keys()))).toEqual({
      'DE-R-016': ['supportedVATCodes'],
      'DE-R-017': ['supportedInvAndCNTypeCodes'],
      'GR-R-001-5': ['greekDocumentType'],
      'PEPPOL-EN16931-CL001': ['MIMECODE'],
      'PEPPOL-EN16931-CL002': ['UNCL5189'],
      'PEPPOL-EN16931-CL003': ['UNCL7161'],
      'PEPPOL-EN16931-CL006': ['UNCL2005'],
      'PEPPOL-EN16931-CL007': ['ISO4217'],
      'PEPPOL-EN16931-CL008': ['eaid'],
      'PEPPOL-EN16931-P0100': ['profile'],
      'PEPPOL-EN16931-P0101': ['profile'],
      'PEPPOL-EN16931-R007': ['profile'],
    });
  });
});
