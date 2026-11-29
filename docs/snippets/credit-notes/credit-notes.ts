import { createCreditNote, createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region credit-note
const creditNote = createCreditNote({
  id: 'CN-1',
  issueDate: '2017-11-20',
  creditNoteTypeCode: '381', // credit note
  documentCurrencyCode: 'EUR',
  buyerReference: '0150abc',
  billingReference: [
    { invoiceDocumentReference: { id: 'Snippet1', issueDate: '2017-11-13' } }, // the invoice it credits
  ],
  accountingSupplierParty: baseInvoice.accountingSupplierParty,
  accountingCustomerParty: baseInvoice.accountingCustomerParty,
  creditNoteLine: [
    {
      id: '1',
      creditedQuantity: { value: 2, unitCode: 'DAY' },
      item: { name: 'Consulting', classifiedTaxCategory: { id: 'S', percent: 25 } },
      price: { priceAmount: 400 },
    },
  ],
});

const credited = creditNote.legalMonetaryTotal.payableAmount.value; // '1000.00'
// #endregion credit-note

// #region corrected-invoice
const german = (name: string) => ({
  endpointId: { schemeId: '0088', value: '7300010000001' },
  postalAddress: { cityName: 'Berlin', country: { identificationCode: 'DE' } },
  partyLegalEntity: { registrationName: name },
});

const corrected = createInvoice({
  ...baseInvoice,
  id: 'Snippet1-C',
  invoiceTypeCode: '384', // corrected invoice: Peppol allows it only between German parties
  billingReference: [{ invoiceDocumentReference: { id: 'Snippet1', issueDate: '2017-11-13' } }],
  accountingSupplierParty: {
    party: { ...german('Lieferant GmbH'), partyTaxScheme: [{ companyId: 'DE123456789' }] },
  },
  accountingCustomerParty: { party: german('Kunde GmbH') },
});
// #endregion corrected-invoice

export { corrected, credited, creditNote };
