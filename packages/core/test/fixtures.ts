// Shared builder inputs: the parties every document needs, so the tests can show only the
// numbers they are about. Values come from the official examples in
// `spec/vendor/peppol-bis/rules/examples/`.
import type {
  AccountingCustomerPartyInput,
  AccountingSupplierPartyInput,
  CreditNoteInput,
  InvoiceInput,
} from '@einvoice-ts/core';

export const supplier: AccountingSupplierPartyInput = {
  party: {
    endpointId: { schemeId: '0088', value: '7300010000001' },
    partyLegalEntity: { registrationName: 'SupplierOfficialName Ltd' },
    partyTaxScheme: [{ companyId: 'GB1232434' }],
    postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
  },
};

export const customer: AccountingCustomerPartyInput = {
  party: {
    endpointId: { schemeId: '0002', value: '4598375937' },
    partyLegalEntity: { registrationName: 'Buyer Official Name' },
    postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
  },
};

export function invoiceInput(parts: Partial<InvoiceInput> & Pick<InvoiceInput, 'invoiceLine'>) {
  return {
    accountingCustomerParty: customer,
    accountingSupplierParty: supplier,
    documentCurrencyCode: 'EUR',
    id: 'Snippet1',
    invoiceTypeCode: '380',
    issueDate: '2017-11-13',
    ...parts,
  } satisfies InvoiceInput;
}

export function creditNoteInput(
  parts: Partial<CreditNoteInput> & Pick<CreditNoteInput, 'creditNoteLine'>,
) {
  return {
    accountingCustomerParty: customer,
    accountingSupplierParty: supplier,
    creditNoteTypeCode: '381',
    documentCurrencyCode: 'EUR',
    id: 'Snippet1',
    issueDate: '2017-11-13',
    ...parts,
  } satisfies CreditNoteInput;
}
