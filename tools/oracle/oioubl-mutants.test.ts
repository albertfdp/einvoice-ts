/**
 * The OIOUBL mutation runner's parts that need no Java: the bases, the mutants of each kind, the
 * reading of Saxon's errors and the comparison. The command itself, which runs Saxon, is opt-in
 * (`pnpm exec tsx tools/oracle/oioubl-mutants.ts`).
 */
import { describe, expect, it } from 'vitest';

import { oioublRules, runOioublRules } from './oioubl-evaluator.ts';
import {
  compareMutants,
  MUTANT_KINDS,
  oioublMutantBases,
  oioublMutants,
  saxonFailures,
} from './oioubl-mutants.ts';

const bases = oioublMutantBases();
const rules = oioublRules();

/** A small invoice to mutate: a numeric leaf in a block, a text leaf, attributes, an empty element. */
const SMALL = {
  name: 'small',
  xml: '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID>A1</cbc:ID><cac:TaxTotal><cbc:TaxAmount currencyID="DKK">1.50</cbc:TaxAmount></cac:TaxTotal><cbc:Note/></Invoice>',
};

describe('oioublMutantBases', () => {
  it('adds an enriched invoice to the examples, with more for the rules to check', () => {
    expect(bases.map((base) => base.name)).toContain('Enriched invoice');
    const plain = bases.find((base) => base.name.endsWith('OIOUBL_Invoice_v2p2.xml'));
    const enriched = runOioublRules(rules.Invoice, bases.at(-1)?.xml ?? '');
    expect(enriched.errors).toEqual([]);
    expect(enriched.checks).toBeGreaterThan(runOioublRules(rules.Invoice, plain?.xml ?? '').checks);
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
  const run = runOioublRules(rules.CreditNote, xml);
  const broken = { name: 'broken', xml: xml.replace(/(<cbc:PayableAmount[^>]*>)[^<]*/u, '$1abc') };
  const errors = runOioublRules(rules.CreditNote, broken.xml).errors;
  const assert = { flag: 'fatal', id: 'F-X1', location: '/CreditNote[1]' } as const;

  it('finds no difference where Saxon reports what the evaluator finds, or stops where it stops', () => {
    expect(errors[0]?.code).toBe('FORG0001');
    expect(
      compareMutants(
        [{ name: 'same', xml }, broken],
        [{ asserts: run.asserts }, { code: 'FORG0001', message: '' }],
      ),
    ).toEqual({ differences: [], stopped: 1 });
  });

  it('names each kind of difference', () => {
    const { differences } = compareMutants(
      [
        { name: 'more', xml },
        { name: 'reports', xml },
        broken,
        broken,
        { name: 'refused', xml: `<!DOCTYPE CreditNote []>${xml}` },
      ],
      [
        { asserts: [assert] },
        { code: 'FORG0001', message: '' },
        { code: 'XPTY0004', message: '' },
        { asserts: [] },
        { asserts: [] },
      ],
    );
    expect(differences.map((difference) => difference.signature)).toEqual([
      "asserts differ: the evaluator's only [], Saxon's only [F-X1]",
      'Saxon stops (FORG0001), the evaluator reports',
      'error codes differ: Saxon XPTY0004, the evaluator FORG0001',
      `the evaluator stops (FORG0001 in ${errors[0]?.id ?? ''}), Saxon reports`,
      'the evaluator refuses the document',
    ]);
  });
});
