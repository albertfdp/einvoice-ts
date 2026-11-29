/**
 * The worked extension example of the documentation (`docs/guide/rulesets.md`): a company CIUS
 * written as one ruleset constant, composed after Peppol and registered for a suffixed
 * customization id, so that documents declaring that id resolve to it without a `ruleset` option.
 *
 * Every part of the extension API appears once: `requires`, a `rule.custom` rule, a `disable`, a
 * severity `override`, a `normalize` default and `registerRuleset`.
 */
import type { UncheckedInvoice } from '@einvoice-ts/core';

import {
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_PROFILE_ID,
  RulesetError,
} from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import {
  compileRulesets,
  defineRuleset,
  en16931Ruleset,
  peppolRuleset,
  registerRuleset,
  rule,
  validate,
} from '../src/index.ts';
import { baseInvoice, patch } from './fixtures/builders.ts';

/** The company CIUS: the Peppol id plus ACME's own suffix. */
const ACME_CUSTOMIZATION_ID = `${PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID}#conformant#urn:acme.example:cius:1.0`;

const acme = defineRuleset({
  disable: ['PEPPOL-EN16931-R003'],
  id: 'acme',
  normalize: (document) =>
    document.profileId === undefined
      ? { ...document, profileId: PEPPOL_BIS_BILLING_3_PROFILE_ID }
      : document,
  override: { 'BR-52': { severity: 'warning' } },
  requires: [peppolRuleset],
  rules: [
    rule.custom('ACME-R-001', {
      at: 'document',
      bt: ['BT-13'],
      message: 'An ACME invoice must carry the purchase order reference (BT-13).',
      severity: 'fatal',
      test: (document, ctx) =>
        ctx.normSpace(document.orderReference?.id) !== '' || { at: ['orderReference'] },
    }),
  ],
  version: '1.0.0',
});

registerRuleset({
  customizationId: ACME_CUSTOMIZATION_ID,
  ruleset: [en16931Ruleset, peppolRuleset, acme],
});

/**
 * The official base invoice, declaring the ACME customization id and carrying a purchase order
 * reference: valid for ACME.
 *
 * @returns The invoice.
 */
function acmeInvoice(): UncheckedInvoice {
  return {
    ...baseInvoice(),
    customizationId: ACME_CUSTOMIZATION_ID,
    orderReference: { id: 'PO-4711' },
  };
}

/**
 * The ids a result reports, with their severity.
 *
 * @param document - The document to validate without a `ruleset` option.
 * @returns `id severity` strings, in report order.
 */
function reported(document: UncheckedInvoice): string[] {
  return validate(document).issues.map((issue) => `${issue.id} ${issue.severity}`);
}

describe('worked extension example: the ACME company CIUS', () => {
  it('resolves documents with the ACME customization id to the registered composition', () => {
    const result = validate(acmeInvoice());

    expect(result.ruleset.ids).toEqual(['en16931', 'peppol', 'acme']);
    expect(result.ruleset.id).toBe('en16931+peppol+acme');
    expect(result.fatal).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('leaves plain Peppol documents on EN 16931 plus Peppol', () => {
    expect(validate(baseInvoice()).ruleset.ids).toEqual(['en16931', 'peppol']);
  });

  it('reports the custom rule, defined by the company constant, at the missing element', () => {
    const [issue, ...others] = validate(patch(acmeInvoice(), 'orderReference', undefined)).issues;

    expect(others).toEqual([]);
    expect(issue).toMatchObject({
      bt: ['BT-13'],
      definedBy: 'acme',
      family: 'custom',
      id: 'ACME-R-001',
      pathString: 'orderReference',
      severity: 'fatal',
    });
  });

  it('disables PEPPOL-EN16931-R003, which the purchase order rule makes redundant', () => {
    const withoutReferences = patch(
      patch(acmeInvoice(), 'buyerReference', undefined),
      'orderReference',
      undefined,
    );

    expect(reported(withoutReferences)).toEqual(['ACME-R-001 fatal']);
    expect(
      reported({ ...withoutReferences, customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID }),
    ).toEqual(['PEPPOL-EN16931-R003 fatal']);
  });

  it('reports BR-52 as a warning, so the document stays valid', () => {
    const unnamedAttachment = patch(acmeInvoice(), 'additionalDocumentReference', [
      { documentDescription: 'Timesheet' },
    ]);
    const result = validate(unnamedAttachment);

    expect(reported(unnamedAttachment)).toEqual(['BR-52 warning']);
    expect(result.ok).toBe(true);
    expect(
      reported({ ...unnamedAttachment, customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID }),
    ).toEqual(['BR-52 fatal']);
  });

  it('fills in the profile id before validating, so PEPPOL-EN16931-R001 passes', () => {
    const withoutProfile = patch(acmeInvoice(), 'profileId', undefined);
    const result = validate(withoutProfile);

    expect(reported(withoutProfile)).toEqual([]);
    expect(result.document?.profileId).toBe(PEPPOL_BIS_BILLING_3_PROFILE_ID);
    expect(
      reported({ ...withoutProfile, customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID }),
    ).toContain('PEPPOL-EN16931-R001 fatal');
  });

  it('must come after Peppol, and cannot bring back the rule it disabled', () => {
    const lenient = defineRuleset({
      id: 'acme-lenient',
      override: { 'PEPPOL-EN16931-R003': { severity: 'warning' } },
      version: '1.0.0',
    });

    expect(() => compileRulesets([en16931Ruleset, acme, peppolRuleset])).toThrow(
      new RulesetError('Ruleset `acme` must come after `peppol`.', 'acme'),
    );
    expect(() => compileRulesets([en16931Ruleset, peppolRuleset, acme, lenient])).toThrow(
      /`override` names `PEPPOL-EN16931-R003`, which is not a rule earlier in the composition/,
    );
    expect(() => {
      registerRuleset({
        customizationId: ACME_CUSTOMIZATION_ID,
        ruleset: [en16931Ruleset, peppolRuleset, acme],
      });
    }).toThrow(RulesetError);
  });
});
