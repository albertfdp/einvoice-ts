// #region read
import { parseInvoice } from 'einvoice-ts';
import { readUbl } from 'einvoice-ts/ubl';

import { xml } from './invoice.ts';

const parsed = parseInvoice(xml);
const ubl = readUbl(parsed);

const dueDate = ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01'
const buildingNumber = ubl.accountingSupplierParty?.party?.postalAddress?.buildingNumber; // '11'
const lineVat = ubl.invoiceLine?.[0]?.taxTotal?.[0]?.taxAmount; // { value: '1250.00', currencyId: 'DKK' }
const chargeVat = ubl.allowanceCharge?.[0]?.taxTotal?.taxAmount; // { value: '12.50', currencyId: 'DKK' }
const terms = ubl.paymentTerms?.map((paymentTerms) => paymentTerms.note?.[0]);
// ['Netto 30 dage', 'Rykkergebyr 100 DKK']
// #endregion read

// #region attributes
const vatNumber = ubl.accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId;
// { value: 'DK16356706' }, without a schemeId
const reported = parsed.diagnostics.some((issue) => issue.id === 'UBL-CR-652'); // true
// #endregion attributes

// #region fik
const fik = ubl.paymentMeans?.find((means) => means.paymentChannelCode?.value === 'DK:FIK');
const fikLine = [
  fik?.paymentId?.[0]?.value, // '71', the FIK card type
  fik?.instructionId?.value, // '000000000095678', the payment reference
  fik?.creditAccount?.accountId?.value, // '87654321', the creditor number
];
// #endregion fik

// #region verdict
const ok = parsed.ok; // false
const fatal = parsed.diagnostics
  .filter((issue) => issue.severity === 'fatal')
  .map((issue) => issue.id); // ['EINV-XML-CARDINALITY', 'UBL-SR-05', 'UBL-SR-48']
// #endregion verdict

// #region meaning
// OIOUBL 2.0x states the VAT total here. Peppol reads it as the total without VAT.
const taxExclusive = ubl.legalMonetaryTotal?.taxExclusiveAmount?.value; // '1262.50'
// #endregion meaning

export {
  buildingNumber,
  chargeVat,
  dueDate,
  fatal,
  fikLine,
  lineVat,
  ok,
  reported,
  taxExclusive,
  terms,
  vatNumber,
};
