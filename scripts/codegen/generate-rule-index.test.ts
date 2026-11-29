import { describe, expect, it } from 'vitest';

import type { SpecIndex } from './generate-rule-index.ts';

import {
  buildSpecIndex,
  businessTerms,
  renderSpecMessages,
  renderStructuralMessages,
  ruleFamily,
  specRuleDocsUrl,
  stripRuleIdPrefix,
} from './generate-rule-index.ts';
import { isStructuralTableRule } from './generate-structural.ts';
import { parseSchematron, readSchematron, SCH_SOURCES } from './lib/sch.ts';

/**
 * Builds a one-rule Schematron document from asserts.
 *
 * @param asserts - The `<assert>` elements, as markup.
 * @param context - The rule context.
 * @returns The parsed document.
 */
const document = (asserts: string, context = '/ubl:Invoice'): ReturnType<typeof parseSchematron> =>
  parseSchematron(
    `<schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern><rule context="${context}">${asserts}</rule></pattern></schema>`,
    'inline.sch',
  );

describe('ruleFamily', () => {
  it.each([
    ['BR-01', 'BR'],
    ['BR-65', 'BR'],
    ['BR-CL-25', 'BR-CL'],
    ['BR-CO-10', 'BR-CO'],
    ['BR-DEC-01', 'BR-DEC'],
    ['BR-S-08', 'BR-S'],
    ['BR-AE-01', 'BR-AE'],
    ['BR-IC-12', 'BR-IC'],
    ['UBL-CR-001', 'UBL-CR'],
    ['UBL-SR-53', 'UBL-SR'],
    ['UBL-DT-18', 'UBL-DT'],
    ['PEPPOL-EN16931-R001', 'PEPPOL-EN16931-R'],
    ['PEPPOL-EN16931-CL001', 'PEPPOL-EN16931-CL'],
    ['PEPPOL-EN16931-P0100', 'PEPPOL-EN16931-P'],
    ['PEPPOL-EN16931-F001', 'PEPPOL-EN16931-F'],
    ['PEPPOL-COMMON-R056-1', 'PEPPOL-COMMON'],
    ['DE-R-T02', 'national:DE'],
    ['DK-R-005', 'national:DK'],
    ['GR-R-001-1', 'national:GR'],
    ['GR-S-008-1', 'national:GR'],
    ['IS-R-010', 'national:IS'],
    ['IT-R-004', 'national:IT'],
    ['NL-R-009', 'national:NL'],
    ['NO-R-002', 'national:NO'],
    ['SE-R-013', 'national:SE'],
    ['SK-R-001', 'national:SK'],
  ])('classifies %s as %s', (id, family) => {
    expect(ruleFamily(id)).toBe(family);
  });

  it('refuses an id it does not recognise, so a new family gets reviewed', () => {
    expect(() => ruleFamily('FR-R-001')).toThrow('Rule `FR-R-001` belongs to no known family.');
    expect(() => ruleFamily('BR')).toThrow('belongs to no known family');
  });
});

describe('stripRuleIdPrefix', () => {
  it('drops the `[id]-` prefix the CEN rules use', () => {
    expect(
      stripRuleIdPrefix('BR-01', '[BR-01]-An Invoice shall have a Specification identifier.'),
    ).toBe('An Invoice shall have a Specification identifier.');
  });

  it('drops the `[id] ` prefix the Dutch and Italian rules use', () => {
    expect(stripRuleIdPrefix('NL-R-001', '[NL-R-001] For suppliers in the Netherlands.')).toBe(
      'For suppliers in the Netherlands.',
    );
  });

  it('drops the whole separator, not one character of it', () => {
    // `[UBL-SR-53]- CompanyID ...`, `[GR-R-001-1]- When the Supplier is Greek ...`
    expect(stripRuleIdPrefix('UBL-SR-53', '[UBL-SR-53]- CompanyID must be stated.')).toBe(
      'CompanyID must be stated.',
    );
    expect(stripRuleIdPrefix('GR-R-001-1', '[GR-R-001-1]-  When the Supplier is Greek.')).toBe(
      'When the Supplier is Greek.',
    );
  });

  it('keeps a message that does not repeat its id, and keeps upstream typos verbatim', () => {
    expect(stripRuleIdPrefix('BR-01', 'An Invoice shall have.')).toBe('An Invoice shall have.');
    expect(stripRuleIdPrefix('IT-R-004', '[IT-R-004]-">[IT-R-004] BT-38 (Seller post code).')).toBe(
      '">[IT-R-004] BT-38 (Seller post code).',
    );
  });
});

describe('businessTerms', () => {
  it('collects parenthesised and inline mentions once, in document order', () => {
    expect(businessTerms('Sum (BT-106) = Σ line amount (BT-131), see (BT-106).')).toEqual([
      'BT-106',
      'BT-131',
    ]);
    expect(businessTerms('BT-32 (Seller tax registration identifier) - minimum length 11')).toEqual(
      ['BT-32'],
    );
    expect(businessTerms('An Invoice shall be free of empty elements.')).toEqual([]);
  });
});

describe('specRuleDocsUrl', () => {
  it('routes CEN and UBL rules to ubl-tc434 and Peppol and national rules to ubl-peppol', () => {
    expect(specRuleDocsUrl('BR-01')).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/',
    );
    expect(specRuleDocsUrl('UBL-CR-001')).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-001/',
    );
    expect(specRuleDocsUrl('GR-S-008-1')).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/GR-S-008-1/',
    );
    expect(() => specRuleDocsUrl('EINV-XML-01')).toThrow('has no documentation URL');
  });
});

describe('buildSpecIndex', () => {
  const index = buildSpecIndex([
    {
      document: document(
        `<assert id="BR-02" flag="fatal" test="normalize-space(cbc:ID) != ''">[BR-02]-An Invoice shall have an Invoice number (BT-1).</assert>
         <!-- <assert id="BR-03" flag="warning" test="false()">[BR-03]-Withdrawn.</assert> -->`,
      ),
      source: 'cen',
    },
    {
      document: document(
        `<assert id="NL-R-001" test="cbc:ID" flag="fatal">[NL-R-001] For suppliers in the Netherlands.</assert>`,
        'cac:Item',
      ),
      source: 'peppol',
    },
  ]);

  it('indexes every assert by id, ordered naturally', () => {
    expect(Object.keys(index)).toEqual(['BR-02', 'BR-03', 'NL-R-001']);
  });

  it('records context, family, flag, message, source and test', () => {
    expect(index['BR-02']).toEqual({
      context: '/ubl:Invoice',
      family: 'BR',
      flag: 'fatal',
      message: 'An Invoice shall have an Invoice number (BT-1).',
      source: 'cen',
      status: 'active',
      test: "normalize-space(cbc:ID) != ''",
    });
    expect(index['NL-R-001']).toMatchObject({
      context: 'cac:Item',
      family: 'national:NL',
      message: 'For suppliers in the Netherlands.',
      source: 'peppol',
    });
  });

  it('marks commented-out asserts as disabled', () => {
    expect(index['BR-03']?.status).toBe('disabled');
  });

  it('refuses a duplicate id and an unknown flag', () => {
    const duplicate = document('<assert id="BR-02" flag="fatal" test="." />');
    expect(() =>
      buildSpecIndex([
        { document: duplicate, source: 'cen' },
        { document: duplicate, source: 'peppol' },
      ]),
    ).toThrow('Rule `BR-02` is declared twice');

    expect(() =>
      buildSpecIndex([
        { document: document('<assert id="BR-02" flag="info" test="." />'), source: 'cen' },
      ]),
    ).toThrow('has flag `info`, which is neither fatal nor warning');
  });
});

describe('renderSpecMessages', () => {
  const index: SpecIndex = {
    'BR-CO-10': {
      context: 'cac:LegalMonetaryTotal',
      family: 'BR-CO',
      flag: 'fatal',
      message: 'Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131).',
      source: 'cen',
      status: 'active',
      test: 'true()',
    },
    'PEPPOL-COMMON-R048': {
      context: "cbc:EndpointID[@schemeID = '9906']",
      family: 'PEPPOL-COMMON',
      flag: 'warning',
      message: 'Italian VAT Code must be stated in the correct format',
      source: 'peppol',
      status: 'disabled',
      test: 'u:checkPIVAseIT(.)',
    },
    'UBL-CR-001': {
      context: '/ubl:Invoice | /cn:CreditNote',
      family: 'UBL-CR',
      flag: 'warning',
      message: 'Document MUST not contain empty elements.',
      source: 'cen',
      status: 'active',
      test: 'not(cbc:UBLVersionID)',
    },
    'UBL-SR-19': {
      context: 'cac:PayeeParty',
      family: 'UBL-SR',
      flag: 'warning',
      message: 'Payee name shall occur maximum once.',
      source: 'cen',
      status: 'active',
      test: 'count(cac:PartyName/cbc:Name) <= 1',
    },
  };
  const source = renderSpecMessages(
    index,
    'OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
    'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)',
  );

  it('names the Schematron files it was generated from, with the version they declare', () => {
    expect(source).toContain(
      '// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15).',
    );
  });

  it('starts with the provenance header and imports Severity from the core package', () => {
    expect(
      source.startsWith('// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)'),
    ).toBe(true);
    expect(source).toContain("import type { Severity } from '@einvoice-ts/core';");
  });

  it('emits one entry per active rule, with its business terms and documentation URL', () => {
    expect(source).toContain('"BR-CO-10": {');
    expect(source).toContain('bt: ["BT-106", "BT-131"],');
    expect(source).toContain(
      'docsUrl: "https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/",',
    );
    expect(source).toContain('severity: "fatal",');
  });

  it('keeps disabled rules out of the table and lists their ids', () => {
    expect(source).not.toContain('"PEPPOL-COMMON-R048": {');
    expect(source).toContain(
      'export const SPEC_DISABLED_RULE_IDS: readonly string[] = ["PEPPOL-COMMON-R048"];',
    );
  });

  it('derives the id union from the rules the validator implements, bespoke UBL ones included', () => {
    expect(source).toContain('export type SpecRuleId =\n  | "BR-CO-10"\n  | "UBL-SR-19"\n;');
    expect(source).toContain('"UBL-SR-19": {');
  });

  it('derives the family union from every active rule, structural families included', () => {
    expect(source).toContain(
      'export type SpecRuleFamily =\n  | "BR-CO"\n  | "UBL-CR"\n  | "UBL-SR"\n;',
    );
  });

  it('keeps the table-driven structural rules out of the runtime table and says how many', () => {
    expect(source).not.toContain('"UBL-CR-001": {');
    expect(source).toContain('The 2 rules of EN 16931 and Peppol BIS Billing 3.0 the validator');
    expect(source).toContain('(1 more are structural rules the parser reports;');
  });

  describe('renderStructuralMessages', () => {
    const structural = renderStructuralMessages(
      index,
      'OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
      'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)',
    );

    it('emits only the table-driven structural rules, in the SpecRule shape', () => {
      expect(
        structural.startsWith(
          '// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
        ),
      ).toBe(true);
      expect(structural).toContain("import type { SpecRule } from './spec-messages.generated';");
      expect(structural).toContain('export type StructuralRuleId =\n  | "UBL-CR-001"\n;');
      expect(structural).toContain('"UBL-CR-001": {');
      expect(structural).toContain(
        'docsUrl: "https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-001/",',
      );
      expect(structural).toContain('The 1 structural rules of EN 16931');
      expect(structural).not.toContain('"UBL-SR-19"');
      expect(structural).not.toContain('"BR-CO-10"');
      expect(structural).not.toContain('PEPPOL-COMMON-R048');
    });
  });
});

describe('the pinned Schematron files', () => {
  const index = buildSpecIndex(
    SCH_SOURCES.map((source) => ({ document: readSchematron(source), source })),
  );
  const ids = Object.keys(index);
  const familyCount = (family: string): number =>
    ids.filter((id) => index[id]?.family === family).length;

  it('yields 1291 rules: 979 from the CEN file and 312 from the Peppol one', () => {
    expect(ids).toHaveLength(1291);
    expect(ids.filter((id) => index[id]?.source === 'cen')).toHaveLength(979);
    expect(ids.filter((id) => index[id]?.source === 'peppol')).toHaveLength(312);
  });

  it('records PEPPOL-COMMON-R048, the rule commented out in 3.0.21, as disabled', () => {
    expect(ids.filter((id) => index[id]?.status === 'disabled')).toEqual(['PEPPOL-COMMON-R048']);
    expect(index['PEPPOL-COMMON-R048']).toMatchObject({
      family: 'PEPPOL-COMMON',
      flag: 'warning',
      message: 'Italian VAT Code (Partita Iva) must be stated in the correct format',
      source: 'peppol',
    });
  });

  it('counts the structural families the parser tables are built from', () => {
    expect(familyCount('UBL-CR')).toBe(678);
    expect(familyCount('UBL-SR')).toBe(54);
    expect(familyCount('UBL-DT')).toBe(24);
  });

  it('splits the 1290 active rules into 549 for the validator and 741 for the parser', () => {
    const active = ids.filter((id) => index[id]?.status === 'active');
    const structural = active.filter((id) => isStructuralTableRule(id));

    expect(active).toHaveLength(1290);
    expect(structural).toHaveLength(741);
    expect(structural.filter((id) => id.startsWith('UBL-CR-'))).toHaveLength(678);
    expect(structural.filter((id) => id.startsWith('UBL-SR-'))).toHaveLength(42);
    expect(structural.filter((id) => id.startsWith('UBL-DT-'))).toHaveLength(21);
    expect(structural).not.toContain('UBL-SR-19');
    expect(structural).not.toContain('UBL-DT-01');
  });

  it('counts the Peppol and national families', () => {
    expect(familyCount('PEPPOL-EN16931-R')).toBe(165);
    expect(familyCount('PEPPOL-EN16931-CL')).toBe(6);
    expect(familyCount('PEPPOL-EN16931-P')).toBe(11);
    expect(familyCount('PEPPOL-EN16931-F')).toBe(1);
    expect(familyCount('PEPPOL-COMMON')).toBe(21);
    expect(familyCount('national:DE')).toBe(31);
    expect(familyCount('national:DK')).toBe(14);
    expect(familyCount('national:GR')).toBe(18);
    expect(familyCount('national:IS')).toBe(10);
    expect(familyCount('national:IT')).toBe(4);
    expect(familyCount('national:NL')).toBe(9);
    expect(familyCount('national:NO')).toBe(2);
    expect(familyCount('national:SE')).toBe(13);
    expect(familyCount('national:SK')).toBe(7);
  });

  it('gives every rule a family, a severity, a message and a documentation URL', () => {
    const bad = Object.entries(index).filter(
      ([id, entry]) =>
        entry.family === '' ||
        !['fatal', 'warning'].includes(entry.flag) ||
        entry.message.startsWith('[') ||
        !specRuleDocsUrl(id).endsWith(`/${id}/`),
    );

    expect(bad).toEqual([]);
  });

  it('leaves no message starting with whitespace, whatever separator the id prefix used', () => {
    const padded = Object.entries(index).filter(([, entry]) => /^\s/.test(entry.message));

    expect(padded).toEqual([]);
    expect(index['UBL-SR-53']?.message.startsWith('CompanyID')).toBe(true);
    expect(index['GR-R-001-1']?.message.startsWith('When the Supplier is Greek')).toBe(true);
    expect(index['GR-R-004-1']?.message.startsWith('When Supplier is Greek')).toBe(true);
  });
});
