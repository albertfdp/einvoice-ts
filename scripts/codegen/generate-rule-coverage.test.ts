import { describe, expect, it } from 'vitest';

import type { SpecIndex, SpecIndexEntry } from './generate-rule-index.ts';

import { buildRuleCoverage, officialTestCounts } from './generate-rule-coverage.ts';

const entry = (family: string, status: 'active' | 'disabled' = 'active'): SpecIndexEntry => ({
  context: '/ubl:Invoice',
  family,
  flag: 'fatal',
  message: 'm',
  source: 'cen',
  status,
  test: 't',
});

const index: SpecIndex = {
  'BR-01': entry('BR'),
  'BR-02': entry('BR'),
  'PEPPOL-COMMON-R048': entry('PEPPOL-COMMON', 'disabled'),
  'SE-R-001': entry('national:SE'),
  'UBL-CR-674': entry('UBL-CR'),
  'UBL-SR-12': entry('UBL-SR'),
};

const inputs = {
  exceptions: {
    intentional: { 'PEPPOL-COMMON-R048': 'disabled upstream' },
    postponed: {
      SE: { ids: ['SE-R-001'], issue: 'https://github.com/albertfdp/einvoice-ts/issues/2' },
    },
    unreachable: { 'UBL-CR-674': 'no such element' },
  },
  index,
  officialTests: { 'BR-01': 4 },
  parity: {
    corpus: { documents: 3, excluded: 0, parts: { example: 3 } },
    knownDifferences: { 'a known difference': { category: 'dropped-element', differences: 2 } },
    rules: {
      'BR-01': { documents: 2, knownDifferences: ['dropped-element'], reports: 5 },
      'UBL-SR-12': { documents: 1, knownDifferences: [], reports: 1 },
    },
  },
  parserIds: ['UBL-CR-674', 'UBL-SR-12'],
  source: 'OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
  validatorFiles: [
    { ids: ['BR-01', 'BR-02'], path: 'packages/validator/src/rules/en16931/core-document.ts' },
    { ids: ['UBL-SR-12'], path: 'packages/validator/src/rules/ubl/sr-bespoke.ts' },
  ],
};

describe('buildRuleCoverage', () => {
  const coverage = buildRuleCoverage(inputs);

  it('lists every index id in rule-id order, with the oracle corpus and the provenance', () => {
    expect(Object.keys(coverage.rules)).toEqual([
      'BR-01',
      'BR-02',
      'PEPPOL-COMMON-R048',
      'SE-R-001',
      'UBL-CR-674',
      'UBL-SR-12',
    ]);
    expect(coverage.source).toBe(inputs.source);
    expect(coverage.oracle).toEqual({
      corpus: inputs.parity.corpus,
      knownDifferences: inputs.parity.knownDifferences,
    });
  });

  it('records the implementing files, official tests and parity of implemented rules', () => {
    expect(coverage.rules['BR-01']).toEqual({
      family: 'BR',
      files: ['packages/validator/src/rules/en16931/core-document.ts'],
      implementedBy: ['validator'],
      officialTests: 4,
      parity: {
        documents: 2,
        knownDifferences: ['dropped-element'],
        reports: 5,
        status: 'exercised',
      },
      status: 'implemented',
    });
    expect(coverage.rules['BR-02']?.parity.status).toBe('not-exercised');
    expect(coverage.rules['UBL-SR-12']).toMatchObject({
      files: [
        'packages/parser/src/generated/structural.generated.ts',
        'packages/validator/src/rules/ubl/sr-bespoke.ts',
      ],
      implementedBy: ['parser', 'validator'],
    });
  });

  it('says why a rule is postponed, disabled or unreachable', () => {
    expect(coverage.rules['SE-R-001']).toMatchObject({
      implementedBy: [],
      note: 'postponed: the national pack is still to be implemented (https://github.com/albertfdp/einvoice-ts/issues/2)',
      parity: { status: 'postponed' },
      status: 'postponed',
    });
    expect(coverage.rules['PEPPOL-COMMON-R048']).toMatchObject({
      note: 'disabled upstream',
      parity: { status: 'disabled' },
      status: 'disabled',
    });
    expect(coverage.rules['UBL-CR-674']).toMatchObject({
      note: 'no such element',
      parity: { status: 'unreachable' },
      status: 'implemented',
    });
  });

  it('fails on an active id that is neither implemented nor postponed', () => {
    expect(() =>
      buildRuleCoverage({ ...inputs, index: { ...index, 'BR-99': entry('BR') } }),
    ).toThrow('BR-99 is neither implemented nor postponed');
  });
});

describe('officialTestCounts', () => {
  it('counts each test once per id its assert names, whatever the outcome', () => {
    expect(
      officialTestCounts([
        `<testSet><assert><scope>BR-01</scope></assert>
          <test><assert><description>d</description><success>BR-01</success><error>BR-02</error></assert><Invoice/></test>
          <test><assert><fatal number="2">BR-01</fatal><warning>BR-01</warning></assert><Invoice/></test>
          <other/>
        </testSet>`,
        '<testSet><test><Invoice/></test></testSet>',
      ]),
    ).toEqual({ 'BR-01': 2, 'BR-02': 1 });
  });
});
