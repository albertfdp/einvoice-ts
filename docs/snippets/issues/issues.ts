import type { InvoiceInput } from '@albertfdp/einvoice';

import {
  assertValid,
  createInvoice,
  parse,
  serialize,
  validate,
  validateXml,
  ValidationError,
} from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region anatomy
const withoutReferences: InvoiceInput = { ...baseInvoice };
delete withoutReferences.buyerReference; // no buyer reference, and the base has no order reference

const invalidInvoice = createInvoice(withoutReferences);

const [issue] = validate(invalidInvoice).fatal;

const anatomy = issue && {
  id: issue.id, // 'PEPPOL-EN16931-R003'
  severity: issue.severity, // 'fatal'
  message: issue.message, // 'A buyer reference or purchase order reference MUST be provided.'
  xpath: issue.xpath, // '/ubl:Invoice/cbc:BuyerReference': where the element should be
  pathString: issue.pathString, // 'buyerReference': the same place in the model
  family: issue.family, // 'PEPPOL-EN16931-R'
  definedBy: issue.definedBy, // 'peppol'
  docsUrl: issue.docsUrl, // 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R003/'
};
// #endregion anatomy

// #region by-id
const result = validate(invalidInvoice);

const fixed = result.fatal.some((found) => found.id === 'PEPPOL-EN16931-R003')
  ? createInvoice({ ...withoutReferences, buyerReference: '0150abc' })
  : invalidInvoice;
// #endregion by-id

// #region parser
const invalidXml = serialize(createInvoice(baseInvoice)).replace(
  '<cbc:DocumentCurrencyCode>',
  '<cbc:Colour>Blue</cbc:Colour>\n  <cbc:DocumentCurrencyCode>',
);

const { diagnostics } = parse(invalidXml);
const where = diagnostics.map((found) => `${found.id} line ${String(found.location?.line)}`);
// ['EINV-XML-UNKNOWN-ELEMENT line 9']
// #endregion parser

// #region lexical
const invalidDecimal = serialize(createInvoice(baseInvoice)).replace(
  '<cbc:PriceAmount currencyID="EUR">400</cbc:PriceAmount>',
  '<cbc:PriceAmount currencyID="EUR">400,00</cbc:PriceAmount>',
);

const lexical = validateXml(invalidDecimal).fatal.map(
  (found) => `${found.id} line ${String(found.location?.line)}`,
);
// ['EINV-XSD-LEXICAL line 80']
// #endregion lexical

// #region validation-error
let summary = '';
try {
  assertValid(invalidInvoice);
} catch (error) {
  if (error instanceof ValidationError) {
    summary = error.message;
    // 'Validation against en16931+peppol@1.3.15+3.0.21 failed with 1 fatal issue(s): PEPPOL-EN16931-R003.'
  }
}
// #endregion validation-error

export { anatomy, fixed, invalidDecimal, invalidInvoice, invalidXml, lexical, summary, where };
