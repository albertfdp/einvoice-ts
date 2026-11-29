import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region document-level
const allowanceCharge: InvoiceInput['allowanceCharge'] = [
  {
    chargeIndicator: 'false', // an allowance
    allowanceChargeReasonCode: '95', // UNCL5189: discount
    allowanceChargeReason: 'Loyalty discount',
    amount: 100,
    taxCategory: { id: 'S', percent: 25 },
  },
  {
    chargeIndicator: 'true', // a charge
    allowanceChargeReasonCode: 'FC', // UNCL7161: freight service
    allowanceChargeReason: 'Freight',
    multiplierFactorNumeric: 2.5, // 2.5 % ...
    baseAmount: 2800, // ... of 2800.00: the builder computes amount = 70.00
    taxCategory: { id: 'S', percent: 25 },
  },
];
// #endregion document-level

// #region line-level
const [line] = baseInvoice.invoiceLine;
if (line === undefined) {
  throw new Error('baseInvoice has a line');
}

const invoiceLine: InvoiceInput['invoiceLine'] = [
  {
    ...line,
    allowanceCharge: [
      {
        chargeIndicator: 'false',
        allowanceChargeReasonCode: '95',
        allowanceChargeReason: 'Volume discount',
        amount: 300,
      },
    ],
  },
];
// lineExtensionAmount: 7 × 400.00 − 300.00 = 2500.00
// #endregion line-level

// #region totals
const invoice = createInvoice({ ...baseInvoice, allowanceCharge, invoiceLine });

const totals = invoice.legalMonetaryTotal;
// lineExtensionAmount   2500.00  Σ line net amounts (BT-106)
// allowanceTotalAmount   100.00  Σ document allowances (BT-107)
// chargeTotalAmount       70.00  Σ document charges (BT-108)
// taxExclusiveAmount    2470.00  2500.00 − 100.00 + 70.00 (BT-109)
// taxInclusiveAmount    3087.50  plus 25 % VAT on 2470.00 (BT-112)
// payableAmount         3087.50  (BT-115)
// #endregion totals

export { invoice, totals };
