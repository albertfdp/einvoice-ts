/**
 * The OIOUBL mutation runner's parts that need no Java: the bases, the mutants of each kind, the
 * reading of Saxon's errors and the comparison. The command itself, which runs Saxon, is opt-in
 * (`pnpm exec tsx tools/oracle/oioubl-mutants.ts`).
 */
import { describe, expect, it } from 'vitest';

import { parse } from '../../packages/parser/src/oioubl/index.ts';
import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import { runRuleTable } from '../../packages/validator/src/oioubl/run.ts';
import { runOioublValidate } from './oioubl-evaluator.ts';
import {
  compareMutants,
  MUTANT_KINDS,
  oioublMutantBases,
  oioublMutants,
  outsideUbl,
  saxonFailures,
} from './oioubl-mutants.ts';

const bases = oioublMutantBases();

/** A small invoice to mutate: a numeric leaf in a block, a text leaf, attributes, an empty element. */
const SMALL = {
  name: 'small',
  xml: '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID>A1</cbc:ID><cac:TaxTotal><cbc:TaxAmount currencyID="DKK">1.50</cbc:TaxAmount></cac:TaxTotal><cbc:Note/></Invoice>',
};

describe('oioublMutantBases', () => {
  it('adds an enriched invoice to the examples, with more for the rules to check', () => {
    expect(bases.map((base) => base.name)).toContain('Enriched invoice');
    const plain = bases.find((base) => base.name.endsWith('OIOUBL_Invoice_v2p2.xml'));
    const checks = (xml: string) => runRuleTable(OIOUBL_RULES, 'Invoice', parse(xml).tree).checks;
    const enriched = bases.at(-1)?.xml ?? '';
    expect(runOioublValidate(enriched).errors).toEqual([]);
    expect(checks(enriched)).toBeGreaterThan(checks(plain?.xml ?? ''));
  });
});

describe('oioublMutants', () => {
  it.each(MUTANT_KINDS)('makes %s mutants, each new and named', (kind) => {
    const mutants = oioublMutants(kind, SMALL);
    expect(mutants.length).toBeGreaterThan(0);
    expect(new Set(mutants.map((mutant) => mutant.xml)).size).toBe(mutants.length);
    expect(
      mutants.every((mutant) => mutant.xml !== SMALL.xml && mutant.name.startsWith('small :: ')),
    ).toBe(true);
  });

  it('mutates numeric values, text, structure and attributes', () => {
    const names = MUTANT_KINDS.flatMap((kind) =>
      oioublMutants(kind, SMALL).map((mutant) => mutant.name),
    );
    expect(names).toEqual(
      expect.arrayContaining([
        'small :: Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1] := "-0.00"',
        'small :: Invoice[1]/cbc:ID[1] := "a1"',
        'small :: Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1] + following copy "abc"',
        'small :: copy of Invoice[1]/cac:TaxTotal[1] with Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1] := "abc", before it',
        'small :: delete Invoice[1]/cbc:Note[1]',
        'small :: Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1]/@currencyID := "XXX"',
        'small :: remove Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1]/@currencyID',
      ]),
    );
    expect(names.some((name) => name.includes('cbc:Note[1] :='))).toBe(false);
  });

  it('copies no enclosing block longer than 6,000 characters', () => {
    const long = {
      name: 'long',
      xml: SMALL.xml.replace(
        '<cac:TaxTotal>',
        `<cac:TaxTotal><cbc:Note>${'x'.repeat(6000)}</cbc:Note>`,
      ),
    };
    expect(
      oioublMutants('dupgarbage', long).some((mutant) => mutant.name.includes('copy of')),
    ).toBe(false);
  });
});

describe('saxonFailures', () => {
  it('takes each failed document’s last coded line', () => {
    const stderr = [
      'Error at char 12 in expression in xsl:if/@test on line 24989',
      '  XPTY0004  A sequence of more than one item is not allowed',
      '  FORG0001  Cannot convert string "abc" to double',
      'While processing 0a1b.xml',
      'While processing 2c3d.xml',
    ].join('\n');
    expect([...saxonFailures(stderr)]).toEqual([
      ['0a1b', { code: 'FORG0001', message: 'Cannot convert string "abc" to double' }],
      ['2c3d', { code: '?', message: '' }],
    ]);
  });
});

describe('compareMutants', () => {
  const [base] = bases;
  const xml = base?.xml ?? '';
  const run = runOioublValidate(xml);
  const broken = { name: 'broken', xml: xml.replace(/(<cbc:PayableAmount[^>]*>)[^<]*/u, '$1abc') };
  const errors = runOioublValidate(broken.xml).errors;
  const assert = { flag: 'fatal', id: 'F-X1', location: '/CreditNote[1]' } as const;
  const lexical = ["'abc' is not a valid value of the atomic type 'xs:decimal'."];

  it('finds no difference where the official pipeline reports what validate() finds, or stops where it stops', () => {
    expect(errors[0]?.code).toBe('FORG0001');
    expect(
      compareMutants(
        [{ name: 'same', xml }, broken],
        [{ asserts: run.asserts }, { code: 'FORG0001', message: '' }],
        [[], lexical],
      ),
    ).toEqual({ differences: [], outside: 0, stopped: 1 });
  });

  it('names each kind of difference', () => {
    const { differences } = compareMutants(
      [
        { name: 'more', xml },
        { name: 'reports', xml },
        broken,
        broken,
        { name: 'refused', xml: `<!DOCTYPE CreditNote []>${xml}` },
        { name: 'xsd', xml },
        { name: 'verdict', xml },
      ],
      [
        { asserts: [assert] },
        { code: 'FORG0001', message: '' },
        { code: 'XPTY0004', message: '' },
        { asserts: [] },
        { asserts: [] },
        { asserts: [] },
        { asserts: [assert] },
      ],
      [[], [], lexical, lexical, [], ['an error'], []],
    );
    expect(differences.map((difference) => difference.signature)).toEqual([
      'verdicts differ: the official pipeline rejects, validate() accepts',
      'verdicts differ: the official pipeline rejects, validate() accepts',
      'error codes differ: Saxon XPTY0004, validate() FORG0001',
      `validate() stops (FORG0001 in ${errors[0]?.id ?? ''}), Saxon reports`,
      'validate() refuses the document',
      'UBL 2.1 verdicts differ: xmllint rejects, the structure step accepts',
      'verdicts differ: the official pipeline rejects, validate() accepts',
    ]);
  });

  it('compares the asserts and the errors without the UBL 2.1 verdicts', () => {
    const { differences } = compareMutants(
      [{ name: 'more', xml }, { name: 'reports', xml }, broken],
      [{ asserts: [assert] }, { code: 'FORG0001', message: '' }, { asserts: [] }],
    );
    expect(differences.map((difference) => difference.signature)).toEqual([
      "asserts differ: validate()'s only [], Saxon's only [F-X1]",
      'Saxon stops (FORG0001), validate() reports',
      `validate() stops (FORG0001 in ${errors[0]?.id ?? ''}), Saxon reports`,
    ]);
  });

  it('finds the verdicts differ where validate() rejects what the official pipeline accepts', () => {
    const blank = {
      name: 'blank',
      xml: xml.replace(/<cbc:ID>[^<]*<\/cbc:ID>/u, '<cbc:ID> </cbc:ID>'),
    };
    const { differences } = compareMutants(
      [broken, blank],
      [{ code: 'FORG0001', message: '' }, { asserts: [] }],
      [[], []],
    );
    expect(runOioublValidate(blank.xml).asserts.map((entry) => entry.id)).toEqual(['F-CRN006']);
    expect(differences.map((difference) => difference.signature)).toEqual([
      'UBL 2.1 verdicts differ: xmllint accepts, the structure step rejects',
      'verdicts differ: the official pipeline accepts, validate() rejects',
    ]);
  });

  it('counts apart a mutant xmllint rejects only under the signature schemas, and still compares its rules', () => {
    const signature = [
      "Schemas validity error : Element '{http://www.w3.org/2000/09/xmldsig#}DigestValue': 'x' is not a valid value of the atomic type '{http://www.w3.org/2000/09/xmldsig#}DigestValueType'.",
    ];
    const { differences, outside } = compareMutants(
      [
        { name: 'signed', xml },
        { name: 'signed, rules differ', xml },
      ],
      [{ asserts: [] }, { asserts: [assert] }],
      [signature, signature],
    );
    expect(outside).toBe(2);
    expect(differences.map((difference) => difference.signature)).toEqual([
      "asserts differ: validate()'s only [], Saxon's only [F-X1]",
    ]);
  });
});

describe('outsideUbl', () => {
  it('holds when every schema error names an element outside the UBL namespaces', () => {
    const ds =
      "Element '{http://www.w3.org/2000/09/xmldsig#}SignedInfo': Missing child element(s).";
    const cbc =
      "Element '{urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2}IssueDate': 'x' is not a valid value.";
    expect(outsideUbl([ds])).toBe(true);
    expect(outsideUbl([ds, cbc])).toBe(false);
    expect(outsideUbl(["Element 'foo': This element is not expected."])).toBe(false);
    expect(outsideUbl([])).toBe(false);
  });
});
