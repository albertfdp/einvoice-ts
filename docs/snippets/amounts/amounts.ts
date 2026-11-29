import { createInvoice, Decimal, validate } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region input
const [first] = baseInvoice.invoiceLine;
if (first === undefined) {
  throw new Error('baseInvoice has a line');
}

const invoice = createInvoice({
  ...baseInvoice,
  invoiceLine: [
    { ...first, id: '1', price: { priceAmount: 19.99 } }, // a number ...
    { ...first, id: '2', price: { priceAmount: '19.990' } }, // ... or a string; precision is kept
  ],
});

const prices = invoice.invoiceLine.map((line) => line.price.priceAmount.value); // ['19.99', '19.990']
const net = invoice.invoiceLine.map((line) => line.lineExtensionAmount.value); // ['139.93', '139.93']
// #endregion input

// #region stated
const invalidStated = createInvoice({
  ...baseInvoice,
  invoiceLine: [{ ...first, lineExtensionAmount: 2799 }], // wrong on purpose: 7 × 400 is 2800
});

const kept = invalidStated.invoiceLine[0]?.lineExtensionAmount.value; // '2799': never corrected
const reported = validate(invalidStated).fatal.map((issue) => issue.id); // ['PEPPOL-EN16931-R120']
// #endregion stated

// #region decimal
const sum = Decimal.from('0.1').add(Decimal.from('0.2')).toString(); // '0.3', not 0.30000000000000004
const halfUp = Decimal.from('2.675').round(2).toString(); // '2.68'
const negativeHalf = Decimal.from('-2.5').round().toString(); // '-2': halves round towards +∞, as XPath does
const notDecimal = Decimal.parse('1e3'); // null: not an XSD decimal
// #endregion decimal

export { halfUp, invoice, kept, negativeHalf, net, notDecimal, prices, reported, sum };
