import type { InvoiceInput, InvoiceLineInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region helper
// The base invoice with its one line moved to another VAT category, plus whatever else the
// category needs (`rest`).
const [baseLine] = baseInvoice.invoiceLine;
if (baseLine === undefined) {
  throw new Error('baseInvoice has a line');
}
const line: InvoiceLineInput = baseLine;

function inCategory(
  classifiedTaxCategory: InvoiceLineInput['item']['classifiedTaxCategory'],
  rest: Partial<InvoiceInput> = {},
) {
  return createInvoice({
    ...baseInvoice,
    ...rest,
    invoiceLine: [{ ...line, item: { ...line.item, classifiedTaxCategory } }],
  });
}

// Reverse charge and intra-community supplies also need the buyer's VAT identifier.
const buyerWithVat: InvoiceInput['accountingCustomerParty'] = {
  party: {
    ...baseInvoice.accountingCustomerParty.party,
    partyTaxScheme: { companyId: 'SE4598375937' },
  },
};
// #endregion helper

// #region zero-exempt
const zeroRated = inCategory({ id: 'Z', percent: 0 });

const exempt = inCategory(
  { id: 'E', percent: 0 },
  {
    // Say why in the VAT breakdown line; the builder still computes its amounts.
    taxTotal: [
      {
        taxSubtotal: [
          {
            taxCategory: {
              id: 'E',
              percent: 0,
              taxExemptionReasonCode: 'VATEX-EU-132',
              taxExemptionReason: 'Exempt: medical care',
            },
          },
        ],
      },
    ],
  },
);
// #endregion zero-exempt

// #region reverse-charge
const reverseCharge = inCategory(
  { id: 'AE', percent: 0 },
  {
    accountingCustomerParty: buyerWithVat, // both VAT ids are required
    taxTotal: [
      {
        taxSubtotal: [
          {
            taxCategory: {
              id: 'AE',
              percent: 0,
              taxExemptionReasonCode: 'VATEX-EU-AE',
              taxExemptionReason: 'Reverse charge',
            },
          },
        ],
      },
    ],
  },
);
// #endregion reverse-charge

// #region intra-community
const intraCommunity = inCategory(
  { id: 'K', percent: 0 },
  {
    accountingCustomerParty: buyerWithVat,
    delivery: {
      actualDeliveryDate: '2017-11-01',
      deliveryLocation: {
        address: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
      },
    },
    taxTotal: [
      {
        taxSubtotal: [
          {
            taxCategory: {
              id: 'K',
              percent: 0,
              taxExemptionReasonCode: 'VATEX-EU-IC',
              taxExemptionReason: 'Intra-community supply',
            },
          },
        ],
      },
    ],
  },
);
// #endregion intra-community

// #region export
const exported = inCategory(
  { id: 'G', percent: 0 },
  {
    taxTotal: [
      {
        taxSubtotal: [
          {
            taxCategory: {
              id: 'G',
              percent: 0,
              taxExemptionReasonCode: 'VATEX-EU-G',
              taxExemptionReason: 'Export outside the EU',
            },
          },
        ],
      },
    ],
  },
);
// #endregion export

// #region outside-scope
const outsideScope = inCategory(
  { id: 'O' }, // no rate
  {
    // A seller outside the scope of VAT states no VAT identifier, so identify it by its registration.
    accountingSupplierParty: {
      party: {
        endpointId: { schemeId: '0088', value: '7300010000001' },
        postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
        partyLegalEntity: { registrationName: 'SupplierOfficialName Ltd', companyId: 'GB983294' },
      },
    },
    taxTotal: [
      {
        taxSubtotal: [
          {
            taxCategory: {
              id: 'O',
              taxExemptionReasonCode: 'VATEX-EU-O',
              taxExemptionReason: 'Not subject to VAT',
            },
          },
        ],
      },
    ],
  },
);
// #endregion outside-scope

// #region canary-ceuta
const canaryIslands = inCategory({ id: 'L', percent: 7 }); // IGIC
const ceutaMelilla = inCategory({ id: 'M', percent: 4 }); // IPSI
// #endregion canary-ceuta

// #region own-breakdown
const statedBreakdown = createInvoice({
  ...baseInvoice,
  taxTotal: [
    {
      taxAmount: 700,
      taxSubtotal: [{ taxableAmount: 2800, taxAmount: 700, taxCategory: { id: 'S', percent: 25 } }],
    },
  ],
});
// #endregion own-breakdown

// #region tax-currency
const withTaxCurrency = createInvoice({
  ...baseInvoice,
  taxCurrencyCode: 'SEK',
  taxTotal: [
    {}, // computed, in EUR
    { taxAmount: { value: 7350, currencyId: 'SEK' } }, // BT-111: stated, in SEK
  ],
});
// #endregion tax-currency

export {
  canaryIslands,
  ceutaMelilla,
  exempt,
  exported,
  intraCommunity,
  outsideScope,
  reverseCharge,
  statedBreakdown,
  withTaxCurrency,
  zeroRated,
};
