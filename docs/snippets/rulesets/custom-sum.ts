// #region sum
import {
  createInvoice,
  Decimal,
  defineRuleset,
  en16931Ruleset,
  peppolRuleset,
  rule,
  validate,
} from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

const chargeCap = rule.custom('ACME-R-002', {
  severity: 'warning',
  message: 'Document level charges should not exceed 100.00 (BT-99).',
  bt: ['BT-99'],
  at: 'document',
  test: (_document, ctx) => {
    // `throw`: a cbc:ChargeIndicator that is not a boolean skips this test (it is already reported
    // as EINV-XSD-LEXICAL) instead of silently leaving a charge out of the sum.
    const charges = ctx.view.docCharges('cen', { unreadable: 'throw' });
    const total = ctx.sum(charges.map((charge) => charge.node.amount));
    return total.le(Decimal.from(100)) || { data: { total: total.toString() } };
  },
});

export const ruleset = [
  en16931Ruleset,
  peppolRuleset,
  defineRuleset({
    id: 'acme-charges',
    version: '1.0.0',
    requires: [peppolRuleset],
    rules: [chargeCap],
  }),
];
// #endregion sum

export const withCharges = createInvoice({
  ...baseInvoice,
  allowanceCharge: [
    {
      chargeIndicator: 'true',
      allowanceChargeReason: 'Express delivery',
      amount: 150,
      taxCategory: { id: 'S', percent: 25 },
    },
  ],
});

export const warnings = validate(withCharges, { ruleset }).warnings.map((issue) => issue.id); // ['ACME-R-002']
