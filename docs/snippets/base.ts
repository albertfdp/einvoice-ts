import type { InvoiceInput } from '@albertfdp/einvoice';

// #region base
export const baseInvoice: InvoiceInput = {
  id: 'Snippet1',
  issueDate: '2017-11-13',
  dueDate: '2017-12-01',
  invoiceTypeCode: '380',
  documentCurrencyCode: 'EUR',
  buyerReference: '0150abc',
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0088', value: '7300010000001' },
      postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
      partyTaxScheme: [{ companyId: 'GB1232434' }],
      partyLegalEntity: { registrationName: 'SupplierOfficialName Ltd' },
    },
  },
  accountingCustomerParty: {
    party: {
      endpointId: { schemeId: '0002', value: '4598375937' },
      postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
      partyLegalEntity: { registrationName: 'Buyer Official Name' },
    },
  },
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { value: 7, unitCode: 'DAY' },
      item: { name: 'Consulting', classifiedTaxCategory: { id: 'S', percent: 25 } },
      price: { priceAmount: 400 },
    },
  ],
};
// #endregion base
