// #region define
import {
  createInvoice,
  defineRuleset,
  en16931Ruleset,
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_PROFILE_ID,
  peppolRuleset,
  registerRuleset,
  rule,
  validate,
} from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

export const acme = defineRuleset({
  id: 'acme',
  version: '1.0.0',
  requires: [peppolRuleset],
  rules: [
    rule.custom('ACME-R-001', {
      severity: 'fatal',
      message: 'An ACME invoice must carry the purchase order reference (BT-13).',
      bt: ['BT-13'],
      at: 'document',
      test: (document, ctx) =>
        ctx.normSpace(document.orderReference?.id) !== '' || { at: ['orderReference'] },
    }),
  ],
  // ACME-R-001 already asks for more than PEPPOL-EN16931-R003 (buyer reference OR order reference).
  disable: ['PEPPOL-EN16931-R003'],
  // A supporting document without an id is tolerated, but still reported.
  override: { 'BR-52': { severity: 'warning' } },
  // Older ACME exports leave out the profile id: default it before the rules run.
  normalize: (document) =>
    document.profileId === undefined
      ? { ...document, profileId: PEPPOL_BIS_BILLING_3_PROFILE_ID }
      : document,
});
// #endregion define

// #region compose
const input = { ...baseInvoice, orderReference: { id: 'PO-4711' } };

const explicit = validate(createInvoice(input), {
  ruleset: [en16931Ruleset, peppolRuleset, acme],
});
// #endregion compose

// #region register
const ACME_CUSTOMIZATION_ID = `${PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID}#conformant#urn:acme.example:cius:1.0`;

registerRuleset({
  customizationId: ACME_CUSTOMIZATION_ID,
  ruleset: [en16931Ruleset, peppolRuleset, acme],
});

const acmeInvoice = createInvoice({ ...input, customizationId: ACME_CUSTOMIZATION_ID });
const resolved = validate(acmeInvoice).ruleset.ids; // ['en16931', 'peppol', 'acme']

const withoutOrder = createInvoice({ ...baseInvoice, customizationId: ACME_CUSTOMIZATION_ID });
const failing = validate(withoutOrder).fatal.map((issue) => issue.id); // ['ACME-R-001']
// #endregion register

export { acmeInvoice, explicit, failing, resolved };
