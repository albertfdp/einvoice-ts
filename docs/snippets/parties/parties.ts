import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region seller
const seller: InvoiceInput['accountingSupplierParty'] = {
  party: {
    endpointId: { schemeId: '0088', value: '7300010000001' },
    partyIdentification: [{ id: '99887766' }],
    partyName: { name: 'SupplierTradingName Ltd.' },
    postalAddress: {
      streetName: 'Main street 1',
      additionalStreetName: 'Postbox 123',
      cityName: 'London',
      postalZone: 'GB 123 EW',
      country: { identificationCode: 'GB' },
    },
    partyTaxScheme: [{ companyId: 'GB1232434' }],
    partyLegalEntity: {
      registrationName: 'SupplierOfficialName Ltd',
      companyId: 'GB983294',
      companyLegalForm: 'Share capital 100000 GBP',
    },
    contact: {
      name: 'John Smith',
      telephone: '+44 20 7946 0000',
      electronicMail: 'ar@supplier.example',
    },
  },
};
// #endregion seller

// #region buyer
const buyer: InvoiceInput['accountingCustomerParty'] = {
  party: {
    endpointId: { schemeId: '0002', value: '4598375937' },
    partyIdentification: { id: { schemeId: '0002', value: 'FR23342' } },
    partyName: { name: 'BuyerTradingName AS' },
    postalAddress: {
      streetName: 'Hovedgatan 32',
      cityName: 'Stockholm',
      postalZone: '456 34',
      country: { identificationCode: 'SE' },
    },
    partyTaxScheme: { companyId: 'SE4598375937' },
    partyLegalEntity: {
      registrationName: 'Buyer Official Name',
      companyId: { schemeId: '0183', value: '39937423947' },
    },
    contact: { name: 'Lisa Johnson', telephone: '23434234', electronicMail: 'lj@buyer.se' },
  },
};
// #endregion buyer

// #region payee
const payeeParty: InvoiceInput['payeeParty'] = {
  partyIdentification: { id: { schemeId: '0088', value: '7300010000001' } },
  partyName: { name: 'Payee Factoring AB' },
  partyLegalEntity: { companyId: '5560360793' },
};
// #endregion payee

// #region tax-representative
const taxRepresentativeParty: InvoiceInput['taxRepresentativeParty'] = {
  partyName: { name: 'Tax Representative Ltd' },
  postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
  partyTaxScheme: { companyId: 'SE556036079301' },
};
// #endregion tax-representative

export const withSeller = createInvoice({ ...baseInvoice, accountingSupplierParty: seller });
export const withBuyer = createInvoice({ ...baseInvoice, accountingCustomerParty: buyer });
export const withPayee = createInvoice({ ...baseInvoice, payeeParty });
export const withTaxRepresentative = createInvoice({ ...baseInvoice, taxRepresentativeParty });
