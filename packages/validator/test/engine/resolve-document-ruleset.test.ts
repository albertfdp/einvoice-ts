import { PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { resolveDocumentRuleset, validate } from '../../src/index.ts';
import { EN16931, PEPPOL, PEPPOL_DK } from '../fixtures/rulesets.ts';

describe('resolveDocumentRuleset()', () => {
  it('returns the ruleset option as given', () => {
    expect(
      resolveDocumentRuleset(
        { customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID, kind: 'Invoice' },
        { ruleset: PEPPOL_DK },
      ),
    ).toBe(PEPPOL_DK);
  });

  it('resolves the normalized customization id otherwise, as validate() does', () => {
    const suffixed = {
      customizationId: `  ${PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID}#ext `,
      kind: 'Invoice',
    } as const;

    expect(resolveDocumentRuleset(suffixed)).toEqual(PEPPOL);
    expect(validate(suffixed).ruleset.ids).toEqual(['en16931', 'peppol']);
    expect(resolveDocumentRuleset({ customizationId: '   ', kind: 'Invoice' })).toEqual(EN16931);
    expect(resolveDocumentRuleset({ kind: 'CreditNote' })).toEqual(EN16931);
  });
});
