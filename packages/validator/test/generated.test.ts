import { ruleDocsUrl } from '@einvoice-ts/core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { SPEC_CODE_LIST_RULES, SPEC_CODE_LISTS } from '../src/generated/codelists.generated.ts';
import { SPEC_DISABLED_RULE_IDS, SPEC_RULES } from '../src/generated/spec-messages.generated.ts';
import { STRUCTURAL_RULES } from '../src/generated/structural-messages.generated.ts';

/** What `spec-index.generated.json` records for one rule. */
interface SpecIndexEntry {
  /** The Schematron rule context. */
  readonly context: string;
  /** Rule family. */
  readonly family: string;
  /** Severity, from the Schematron `flag`. */
  readonly flag: string;
  /** The message, without its `[id]` prefix. */
  readonly message: string;
  /** Which Schematron file the rule comes from. */
  readonly source: string;
  /** Whether the rule is live upstream. */
  readonly status: string;
  /** The XPath test. */
  readonly test: string;
}

const specIndex = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../src/generated/spec-index.generated.json', import.meta.url)),
    'utf8',
  ),
) as Record<string, SpecIndexEntry>;

describe('spec-index.generated.json', () => {
  it('indexes all 1145 asserts of the two pinned Schematron files', () => {
    const entries = Object.entries(specIndex);
    expect(entries).toHaveLength(1145);
    expect(entries.filter(([, entry]) => entry.source === 'cen')).toHaveLength(979);
    expect(entries.filter(([, entry]) => entry.source === 'peppol')).toHaveLength(166);
  });

  it('records PEPPOL-COMMON-R048 as disabled, the rule commented out in 3.0.21', () => {
    expect(
      Object.entries(specIndex)
        .filter(([, entry]) => entry.status === 'disabled')
        .map(([id]) => id),
    ).toEqual(['PEPPOL-COMMON-R048']);
    expect(specIndex['PEPPOL-COMMON-R048']).toMatchObject({
      context: "cbc:EndpointID[@schemeID = '9906']",
      family: 'PEPPOL-COMMON',
      flag: 'warning',
      message: 'Italian VAT Code (Partita Iva) must be stated in the correct format',
      test: 'u:checkPIVAseIT(normalize-space())',
    });
  });

  it('keeps the context and test of every rule, for the coverage gate and the oracle', () => {
    const incomplete = Object.entries(specIndex).filter(
      ([, entry]) => entry.context === '' || entry.test === '' || entry.message.startsWith('['),
    );

    expect(incomplete).toEqual([]);
  });
});

describe('SPEC_RULES', () => {
  it('holds the 403 rules in force that the validator implements', () => {
    expect(Object.keys(SPEC_RULES)).toHaveLength(403);
    expect(SPEC_DISABLED_RULE_IDS).toEqual(['PEPPOL-COMMON-R048']);
    expect(Object.keys(SPEC_RULES)).not.toContain('PEPPOL-COMMON-R048');
  });

  it('keeps the bespoke UBL rules the validator implements, and only those', () => {
    expect(Object.keys(SPEC_RULES).filter((id) => id.startsWith('UBL-SR-'))).toEqual([
      'UBL-SR-04',
      'UBL-SR-07',
      'UBL-SR-12',
      'UBL-SR-13',
      'UBL-SR-19',
      'UBL-SR-20',
      'UBL-SR-21',
      'UBL-SR-29',
      'UBL-SR-43',
      'UBL-SR-44',
      'UBL-SR-47',
      'UBL-SR-53',
    ]);
    expect(Object.keys(SPEC_RULES).filter((id) => id.startsWith('UBL-DT-'))).toEqual([
      'UBL-DT-01',
      'UBL-DT-06',
      'UBL-DT-07',
    ]);
    expect(Object.keys(SPEC_RULES).some((id) => id.startsWith('UBL-CR-'))).toBe(false);
  });

  it('carries the verbatim message, severity, family and business terms of a rule', () => {
    expect(SPEC_RULES['BR-CO-10']).toEqual({
      bt: ['BT-106', 'BT-131'],
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/',
      family: 'BR-CO',
      message: 'Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131).',
      severity: 'fatal',
    });
    expect(SPEC_RULES['UBL-SR-19'].severity).toBe('fatal');
    expect(SPEC_RULES['DK-R-005'].family).toBe('national:DK');
    // `[UBL-SR-53]- CompanyID ...` upstream: the whole separator goes, not one character of it.
    expect(SPEC_RULES['UBL-SR-53'].message.startsWith('CompanyID')).toBe(true);
  });

  it('agrees with the index and with `ruleDocsUrl` of @einvoice-ts/core', () => {
    const disagreeing = [...Object.entries(SPEC_RULES), ...Object.entries(STRUCTURAL_RULES)].filter(
      ([id, rule]) => {
        const entry = specIndex[id];
        return (
          rule.message !== entry?.message ||
          rule.severity !== entry.flag ||
          rule.family !== entry.family ||
          rule.docsUrl !== ruleDocsUrl(id)
        );
      },
    );

    expect(disagreeing).toEqual([]);
  });

  it('counts the rules of each rule family', () => {
    const families = Object.values(SPEC_RULES).reduce<Record<string, number>>((counts, rule) => {
      counts[rule.family] = (counts[rule.family] ?? 0) + 1;
      return counts;
    }, {});

    expect(families['UBL-CR']).toBeUndefined();
    expect(families['UBL-SR']).toBe(12);
    expect(families['UBL-DT']).toBe(3);
    expect(families['PEPPOL-EN16931-R']).toBe(28);
    expect(families['PEPPOL-COMMON']).toBe(17);
    expect(families['national:DE']).toBe(31);
  });
});

describe('STRUCTURAL_RULES', () => {
  it('holds the 741 table-driven UBL rules the parser reports, disjoint from SPEC_RULES', () => {
    const ids = Object.keys(STRUCTURAL_RULES);

    expect(ids).toHaveLength(741);
    expect(ids.filter((id) => id.startsWith('UBL-CR-'))).toHaveLength(678);
    expect(ids.filter((id) => id.startsWith('UBL-SR-'))).toHaveLength(42);
    expect(ids.filter((id) => id.startsWith('UBL-DT-'))).toHaveLength(21);
    expect(ids.filter((id) => Object.hasOwn(SPEC_RULES, id))).toEqual([]);
    expect(ids.length + Object.keys(SPEC_RULES).length).toBe(1144);
  });

  it('carries the same verbatim metadata as the validator table', () => {
    expect(STRUCTURAL_RULES['UBL-CR-001']).toEqual({
      bt: [],
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-001/',
      family: 'UBL-CR',
      message: 'A UBL invoice should not include extensions',
      severity: 'warning',
    });
  });
});

describe('SPEC_CODE_LISTS', () => {
  it('holds the 46 code lists the Schematron spells out', () => {
    expect(Object.keys(SPEC_CODE_LISTS)).toHaveLength(46);
    expect(Object.values(SPEC_CODE_LISTS).reduce((count, codes) => count + codes.size, 0)).toBe(
      7189,
    );
  });

  it('holds the national lists the Schematron writes as a chain of equalities', () => {
    expect([...SPEC_CODE_LISTS['NL-R-008']]).toEqual(['30', '48', '49', '57', '58', '59']);
    expect([...SPEC_CODE_LISTS['DK-R-008']]).toEqual(['01#', '04#', '15#']);
    expect([...SPEC_CODE_LISTS['DK-R-010']]).toEqual(['71#', '73#', '75#']);
  });

  it('checks a value against the list of the rule that names it', () => {
    expect(SPEC_CODE_LISTS['BR-CL-24'].has('image/png')).toBe(true);
    expect(SPEC_CODE_LISTS['BR-CL-24'].has('image/gif')).toBe(false);
    expect(SPEC_CODE_LISTS['BR-CL-23'].size).toBe(2162);
    expect(SPEC_CODE_LISTS['DK-R-005'].has('93')).toBe(true);
  });

  it('keeps the narrow Peppol profile list apart from the broad UNTDID one', () => {
    expect(SPEC_CODE_LISTS['BR-CL-01-1'].has('935')).toBe(true);
    expect(SPEC_CODE_LISTS['PEPPOL-EN16931-P0100'].has('935')).toBe(false);
    expect(SPEC_CODE_LISTS['BR-CL-25'].has('0219')).toBe(true);
    expect(SPEC_CODE_LISTS.eaid.has('0219')).toBe(false);
  });

  it('names the list every code-list rule reads through a variable', () => {
    expect(SPEC_CODE_LIST_RULES['PEPPOL-EN16931-CL001']).toEqual(['MIMECODE']);

    const dangling = Object.entries(SPEC_CODE_LIST_RULES).filter(
      ([id, lists]) =>
        !Object.hasOwn(SPEC_RULES, id) ||
        lists.some((list) => !(SPEC_CODE_LISTS[list] instanceof Set)),
    );

    expect(dangling).toEqual([]);
  });
});
