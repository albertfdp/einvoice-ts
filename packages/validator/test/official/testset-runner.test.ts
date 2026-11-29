import { describe, expect, it } from 'vitest';

import type { Ruleset } from '../../src/index.ts';

import * as validator from '../../src/index.ts';
import { defineRuleset, en16931Ruleset, rule } from '../../src/index.ts';
import { EN16931, PEPPOL, PEPPOL_NATIONAL } from '../fixtures/rulesets.ts';
import { knownIssue } from './known-test-issues.ts';
import {
  checkTestCase,
  implementedIds,
  loadOfficialTestSets,
  NATIONAL,
  parseTestSet,
  rulesetFor,
} from './testset-runner.ts';

const INVOICE_NS =
  'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"';

const INLINE = `<?xml version="1.0"?>
<testSet xmlns="http://difi.no/xsd/vefa/validator/1.0" configuration="tc434-ubl">
  <assert><description>BR-01 and a rule that is not implemented</description><scope>BR-01</scope><scope>BR-99</scope></assert>
  <test>
    <assert><description>present</description><success>BR-01</success><success>BR-99</success></assert>
    <Invoice ${INVOICE_NS}><cbc:CustomizationID>x</cbc:CustomizationID></Invoice>
  </test>
  <test>
    <assert><error>BR-01</error><warning>BR-99</warning></assert>
    <Invoice ${INVOICE_NS}><cbc:ID>1</cbc:ID></Invoice>
  </test>
  <test>
    <assert><error number="2">BR-01</error><fatal>BR-99</fatal><bogus>BR-01</bogus></assert>
    <Invoice ${INVOICE_NS}/>
  </test>
  <test>
    <Invoice ${INVOICE_NS}/>
  </test>
  <test>
    <assert><success>BR-01</success></assert>
    <Order xmlns="urn:oasis:names:specification:ubl:schema:xsd:Order-2"/>
  </test>
</testSet>`;

describe('parseTestSet', () => {
  const set = parseTestSet(INLINE, 'inline');

  it('reads the configuration, the scope and each test with its expectations and document', () => {
    expect(set.configuration).toBe('tc434-ubl');
    expect(set.name).toBe('inline');
    expect(set.scope).toEqual(['BR-01', 'BR-99']);
    expect(set.tests.map((test) => test.index)).toEqual([1, 2, 3, 4, 5]);
    expect(set.tests[0]).toEqual({
      description: 'present',
      diagnostics: [],
      document: { customizationId: 'x', kind: 'Invoice' },
      expectations: [
        { id: 'BR-01', number: undefined, outcome: 'success' },
        { id: 'BR-99', number: undefined, outcome: 'success' },
      ],
      index: 1,
      root: 'Invoice',
    });
    expect(set.tests[1]?.expectations).toEqual([
      { id: 'BR-01', number: undefined, outcome: 'fatal' },
      { id: 'BR-99', number: undefined, outcome: 'warning' },
    ]);
    expect(set.tests[2]?.expectations).toEqual([
      { id: 'BR-01', number: 2, outcome: 'fatal' },
      { id: 'BR-99', number: undefined, outcome: 'fatal' },
    ]);
    expect(set.tests[3]).toEqual({
      description: undefined,
      diagnostics: [expect.objectContaining({ id: 'EINV-XML-EMPTY', xpath: '/ubl:Invoice' })],
      document: { kind: 'Invoice' },
      expectations: [],
      index: 4,
      root: 'Invoice',
    });
  });

  it('keeps a fragment whose root is not modelled, without a document', () => {
    expect(set.tests[4]).toMatchObject({ document: undefined, index: 5, root: 'Order' });
    expect(checkTestCase(set.tests[4]!, EN16931, new Set(['BR-01']))).toEqual([
      'root <Order> is not an invoice or credit note',
    ]);
  });

  it('rejects files that are not testSets or tests without a document', () => {
    expect(() => parseTestSet('<foo/>', 'x')).toThrow('x: not a testSet (root is <foo>).');
    expect(() => parseTestSet('<testSet><test><assert/></test></testSet>', 'y')).toThrow(
      'y: test #1 has no document.',
    );
    expect(parseTestSet('<testSet><test><Order/></test></testSet>', 'z').configuration).toBe('');
  });
});

describe('rulesetFor', () => {
  it('maps configurations and national folders to the compositions', () => {
    expect(rulesetFor('tc434-ubl')).toBe(EN16931);
    expect(rulesetFor('tc434-ubl', 'en16931/test/Invoice-unit-UBL/BR-01.xml')).toBe(EN16931);
    expect(rulesetFor('peppolbis-en16931-base-3.0-ubl')).toBe(PEPPOL);
    expect(rulesetFor('peppolbis-en16931-01-3.0-ubl-invoice')).toBe(PEPPOL);
    expect(
      rulesetFor('peppolbis-en16931-base-3.0-ubl', 'peppol-bis/rules/unit-UBL-PEPPOL/R001.xml'),
    ).toBe(PEPPOL);
    expect(
      rulesetFor('peppolbis-en16931-base-3.0-ubl', 'peppol-bis/rules/unit-UBL-DK/DK-R-002.xml'),
    ).toBe(PEPPOL_NATIONAL);
    // A national folder whose ruleset is not implemented yet runs the generic composition.
    expect(
      rulesetFor('peppolbis-en16931-base-3.0-ubl', 'peppol-bis/rules/unit-UBL-SE/SE-R-001.xml'),
    ).toBe(PEPPOL);
    expect(() => rulesetFor('other')).toThrow('Unknown testSet configuration `other`.');
  });

  it('lists the ids a composition implements', () => {
    expect(implementedIds(EN16931).has('BR-01')).toBe(true);
    expect(implementedIds(EN16931).has('PEPPOL-EN16931-R001')).toBe(false);
    expect(implementedIds(PEPPOL).has('BR-01')).toBe(true);
    expect(implementedIds(PEPPOL).has('PEPPOL-EN16931-R001')).toBe(true);
    expect(implementedIds(PEPPOL).has('DK-R-002')).toBe(false);
    expect(implementedIds(PEPPOL_NATIONAL).has('DK-R-002')).toBe(true);
  });

  it('has a NATIONAL entry for every unit-UBL-<CC> folder an exported national constant implements', () => {
    // The national constants are the `xxRuleset` exports other than the two generic ones.
    const national = Object.entries(validator)
      .filter(([name]) => /^[a-z]{2}Ruleset$/.test(name))
      .map(([, constant]) => constant as Ruleset);
    const implemented = new Set(national.flatMap((constant) => constant.rules.map((r) => r.id)));
    const folders = new Map<string, Set<string>>();
    for (const set of loadOfficialTestSets()) {
      const country = /\/unit-UBL-([A-Z]{2})\//.exec(set.name)?.[1];
      if (country !== undefined) {
        const scope = folders.get(country) ?? new Set<string>();
        for (const id of set.scope) {
          scope.add(id);
        }
        folders.set(country, scope);
      }
    }
    const covered = [...folders]
      .filter(([, scope]) => [...scope].some((id) => implemented.has(id)))
      .map(([country]) => country)
      .sort();

    expect(national.map((constant) => constant.id)).toEqual(['dk']);
    expect(covered).toEqual(['DK']);
    expect(Object.keys(NATIONAL).sort()).toEqual(covered);
    for (const country of covered) {
      expect(NATIONAL[country]).toBe(PEPPOL_NATIONAL);
      expect(PEPPOL_NATIONAL).toEqual(expect.arrayContaining(national));
    }
  });
});

describe('checkTestCase', () => {
  const set = parseTestSet(INLINE, 'inline');
  const implemented = implementedIds(EN16931);

  it('passes when implemented rules behave as expected and ignores the others', () => {
    expect(checkTestCase(set.tests[0]!, EN16931, implemented)).toEqual([]);
    expect(checkTestCase(set.tests[1]!, EN16931, implemented)).toEqual([]);
    expect(checkTestCase(set.tests[3]!, EN16931, implemented)).toEqual([]);
  });

  it('explains a wrong count, a wrong severity, an unexpected report and a rule that threw', () => {
    expect(checkTestCase(set.tests[2]!, EN16931, implemented)).toEqual([
      'BR-01 expected 2 fatal(s), reported 1',
    ]);
    expect(checkTestCase(set.tests[1]!, EN16931, new Set(['BR-01', 'BR-99']))).toEqual([
      'BR-99 expected at least 1 warning(s), reported 0',
    ]);
    expect(
      checkTestCase(
        set.tests[0]!,
        [
          defineRuleset({
            id: 'always',
            rules: [
              rule.custom('BR-99', {
                at: 'document',
                message: 'm',
                severity: 'fatal',
                test: () => false,
              }),
            ],
            version: '1',
          }),
        ],
        new Set(['BR-99']),
      ),
    ).toEqual(['BR-99 expected to pass, reported 1 time(s) at /ubl:Invoice']);

    const softened = defineRuleset({
      id: 'soft',
      override: { 'BR-01': { severity: 'warning' } },
      requires: [en16931Ruleset],
      version: '1',
    });
    expect(checkTestCase(set.tests[1]!, [en16931Ruleset, softened], implemented)).toEqual([
      'BR-01 expected as fatal, reported as warning',
    ]);

    const throwing = defineRuleset({
      id: 'throwing',
      rules: [
        rule.custom('T-1', {
          at: 'document',
          message: 'm',
          severity: 'fatal',
          test: () => {
            throw new Error('boom');
          },
        }),
      ],
      version: '1',
    });
    expect(checkTestCase(set.tests[0]!, [throwing], new Set())).toEqual([
      'Rule T-1 could not be evaluated: boom',
    ]);
  });

  it('counts the parser diagnostics of an id both packages report, as validateXml() does', () => {
    const vat =
      '<cac:PartyTaxScheme><cbc:CompanyID>1</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>';
    const shared = parseTestSet(
      `<?xml version="1.0"?>
<testSet xmlns="http://difi.no/xsd/vefa/validator/1.0" configuration="tc434-ubl">
  <assert><description>two seller VAT identifiers</description><scope>UBL-SR-12</scope></assert>
  <test>
    <assert><error number="1">UBL-SR-12</error></assert>
    <Invoice ${INVOICE_NS} xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"><cac:AccountingSupplierParty><cac:Party>${vat}${vat}</cac:Party></cac:AccountingSupplierParty></Invoice>
  </test>
</testSet>`,
      'shared',
    );

    // The parser reports it, and the validator stands down: the one report still counts.
    expect(shared.tests[0]!.diagnostics.map((issue) => issue.id)).toEqual(['UBL-SR-12']);
    expect(checkTestCase(shared.tests[0]!, EN16931, implemented)).toEqual([]);
  });
});

describe('known test issues', () => {
  it('is empty for the engine skeleton and looks up by file or by test', () => {
    expect(
      knownIssue('peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-R001.xml', 1),
    ).toBeUndefined();
  });
});
