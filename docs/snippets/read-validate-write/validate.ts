// #region validate
import type { Invoice } from 'einvoice-ts';

import { assertValid, parseInvoice, validate } from 'einvoice-ts';

import { xml } from '../first-invoice/create.ts';
import { diagnostics, document, dropped } from './parse.ts';

const result = validate(document, { diagnostics, dropped });

if (result.ok) {
  // result.document is a canonical Invoice | CreditNote from here on
  console.log(result.document.legalMonetaryTotal.payableAmount.value);
} else {
  for (const issue of result.fatal) {
    console.error(`${issue.id} at ${issue.xpath}: ${issue.message}`);
  }
}
// #endregion validate

// #region assert
function readInvoice(text: string): Invoice {
  return assertValid(parseInvoice(text).document); // throws a ValidationError when not valid
}
// #endregion assert

export const asserted = readInvoice(xml);
export { result };
