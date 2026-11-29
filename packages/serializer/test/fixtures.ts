/**
 * Hand-written canonical documents used across the serializer tests.
 *
 * `fullInvoice` and `fullCreditNote` deliberately carry every element and every attribute of the
 * runtime schema at least once (`coverage.test.ts` proves it by walking the schema), so the XSD
 * conformance test exercises the whole syntax rather than a happy path. The amounts are
 * internally consistent so the documents also make sense to a human reader, but nothing here
 * depends on that: the serializer never computes anything.
 */
import type {
  AccountingCustomerParty,
  AccountingSupplierParty,
  AllowanceCharge,
  Amount,
  CreditNote,
  Delivery,
  Invoice,
  InvoiceLine,
  LegalMonetaryTotal,
  PayeeParty,
  PaymentTerms,
  TaxRepresentativeParty,
  TaxTotal,
} from '@einvoice-ts/core';

import {
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_PROFILE_ID,
} from '@einvoice-ts/core';

const eur = (value: string): Amount => ({ currencyId: 'EUR', value });

const accountingSupplierParty: AccountingSupplierParty = {
  party: {
    contact: {
      electronicMail: 'antonio@supplier.example.org',
      name: 'Antonio Salvador',
      telephone: '+44 1234 5678',
    },
    endpointId: { schemeId: '0088', value: '7300010000001' },
    partyIdentification: [
      { id: { schemeId: '0088', value: '7300010000001' } },
      { id: { value: '99887766' } },
    ],
    partyLegalEntity: {
      companyId: { schemeId: '0183', value: 'GB983294' },
      companyLegalForm: '123:UK:Private Limited Company',
      registrationName: 'SupplierOfficialName Ltd & Co',
    },
    partyName: { name: 'SupplierTradingName Ltd.' },
    partyTaxScheme: [
      { companyId: 'GB1232434', taxScheme: { id: 'VAT' } },
      { companyId: 'GB1232435', taxScheme: { id: 'TAX' } },
    ],
    postalAddress: {
      additionalStreetName: 'Postbox 123',
      addressLine: { line: 'Building 4, entrance C' },
      cityName: 'London',
      country: { identificationCode: 'GB' },
      countrySubentity: 'Greater London',
      postalZone: 'GB 123 EW',
      streetName: 'Main street 1',
    },
  },
};

const accountingCustomerParty: AccountingCustomerParty = {
  party: {
    contact: {
      electronicMail: 'lisa@buyer.example.org',
      name: 'Lisa Johnson',
      telephone: '+33 1 23 45 67 89',
    },
    endpointId: { schemeId: '0002', value: 'FR23342' },
    partyIdentification: { id: { schemeId: '0002', value: 'FR23342' } },
    partyLegalEntity: {
      companyId: { schemeId: '0002', value: 'FR23342' },
      registrationName: 'Buyer Official Name',
    },
    partyName: { name: 'BuyerTradingName AS' },
    partyTaxScheme: { companyId: 'FR23342', taxScheme: { id: 'VAT' } },
    postalAddress: {
      additionalStreetName: 'Po box 123',
      addressLine: { line: 'Third floor' },
      cityName: 'Paris',
      country: { identificationCode: 'FR' },
      countrySubentity: 'Île-de-France',
      postalZone: '75001',
      streetName: 'Hovedgatan 32',
    },
  },
};

const payeeParty: PayeeParty = {
  partyIdentification: { id: { schemeId: '0088', value: '7300010000002' } },
  partyLegalEntity: { companyId: { schemeId: '0183', value: 'GB983295' } },
  partyName: { name: 'Payee party' },
};

const taxRepresentativeParty: TaxRepresentativeParty = {
  partyName: { name: 'Tax Representative Ltd' },
  partyTaxScheme: { companyId: 'FR90524', taxScheme: { id: 'VAT' } },
  postalAddress: {
    additionalStreetName: 'Second floor',
    addressLine: { line: 'Wing B' },
    cityName: 'Lyon',
    country: { identificationCode: 'FR' },
    countrySubentity: 'Auvergne-Rhône-Alpes',
    postalZone: '69001',
    streetName: 'Rue de la Paix 5',
  },
};

const delivery: Delivery = {
  actualDeliveryDate: '2026-01-14',
  deliveryLocation: {
    address: {
      additionalStreetName: 'Gate 7',
      addressLine: { line: 'Dock 3' },
      cityName: 'Rotterdam',
      country: { identificationCode: 'NL' },
      countrySubentity: 'Zuid-Holland',
      postalZone: '3011',
      streetName: 'Havenstraat 9',
    },
    id: { schemeId: '0088', value: '9483759475923478' },
  },
  deliveryParty: { partyName: { name: 'Deliver to party' } },
};

const paymentTerms: PaymentTerms = { note: 'Payment within 30 days' };

const allowanceCharge: AllowanceCharge[] = [
  {
    allowanceChargeReason: 'Loyalty discount',
    allowanceChargeReasonCode: '95',
    amount: eur('100.00'),
    baseAmount: eur('2000.00'),
    chargeIndicator: 'false',
    multiplierFactorNumeric: '5',
    taxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
  },
  {
    allowanceChargeReason: 'Packing',
    allowanceChargeReasonCode: 'PC',
    amount: eur('40.00'),
    chargeIndicator: 'true',
    taxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
  },
];

const taxTotal: TaxTotal[] = [
  {
    taxAmount: eur('485.00'),
    taxSubtotal: [
      {
        taxableAmount: eur('1940.00'),
        taxAmount: eur('485.00'),
        taxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
      },
      {
        taxableAmount: eur('0.00'),
        taxAmount: eur('0.00'),
        taxCategory: {
          id: 'E',
          percent: '0',
          taxExemptionReason: 'Exempt based on article 79',
          taxExemptionReasonCode: 'VATEX-EU-79-C',
          taxScheme: { id: 'VAT' },
        },
      },
    ],
  },
  { taxAmount: { currencyId: 'NOK', value: '5626.00' } },
];

const legalMonetaryTotal: LegalMonetaryTotal = {
  allowanceTotalAmount: eur('100.00'),
  chargeTotalAmount: eur('40.00'),
  lineExtensionAmount: eur('2000.00'),
  payableAmount: eur('2400.00'),
  payableRoundingAmount: eur('0.00'),
  prepaidAmount: eur('25.00'),
  taxExclusiveAmount: eur('1940.00'),
  taxInclusiveAmount: eur('2425.00'),
};

const firstLineBody: Omit<InvoiceLine, 'invoicedQuantity'> = {
  accountingCost: '4025:123:4343',
  allowanceCharge: [
    {
      allowanceChargeReason: 'Damage',
      allowanceChargeReasonCode: '95',
      amount: eur('12.00'),
      baseAmount: eur('120.00'),
      chargeIndicator: 'false',
      multiplierFactorNumeric: '10',
    },
    {
      allowanceChargeReason: 'Handling',
      allowanceChargeReasonCode: 'ABL',
      amount: eur('7.00'),
      chargeIndicator: 'true',
    },
  ],
  documentReference: { documentTypeCode: '130', id: { schemeId: 'AAY', value: 'OBJ-1' } },
  id: '1',
  invoicePeriod: { endDate: '2026-01-31', startDate: '2026-01-01' },
  item: {
    additionalItemProperty: [
      { name: 'Colour', value: 'Red' },
      { name: 'Size', value: 'XL' },
    ],
    buyersItemIdentification: { id: 'BUY-11' },
    classifiedTaxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
    commodityClassification: [
      { itemClassificationCode: { listId: 'STI', value: '9873242' } },
      { itemClassificationCode: { listId: 'MP', listVersionId: '2.1', value: '65434568' } },
    ],
    description: 'Printing paper, A4, 80 g/m² — "premium" & recycled',
    name: 'Copy paper <A4>',
    originCountry: { identificationCode: 'DE' },
    sellersItemIdentification: { id: 'SELL-11' },
    standardItemIdentification: { id: { schemeId: '0160', value: '1234567890123' } },
  },
  lineExtensionAmount: eur('1995.00'),
  note: 'Line note',
  orderLineReference: { lineId: '10' },
  price: {
    allowanceCharge: {
      amount: eur('5.00'),
      baseAmount: eur('105.00'),
      chargeIndicator: 'false',
    },
    baseQuantity: { unitCode: 'C62', value: '1' },
    priceAmount: eur('100.00'),
  },
};

const secondLineBody: Omit<InvoiceLine, 'invoicedQuantity'> = {
  id: '2',
  item: {
    classifiedTaxCategory: { id: 'E', percent: '0', taxScheme: { id: 'VAT' } },
    name: 'Consultancy',
  },
  lineExtensionAmount: eur('5.00'),
  price: { baseQuantity: { value: '1' }, priceAmount: eur('5.00') },
};

/** A complete invoice: every element and attribute of the invoice schema, used at least once. */
export const fullInvoice: Invoice = {
  kind: 'Invoice',

  accountingCost: '4025:123:4343',
  accountingCustomerParty,
  accountingSupplierParty,
  additionalDocumentReference: [
    {
      attachment: {
        embeddedDocumentBinaryObject: {
          filename: 'timesheet.csv',
          mimeCode: 'text/csv',
          value: 'aGVsbG8sIHdvcmxk',
        },
      },
      documentDescription: 'Timesheet',
      documentTypeCode: '130',
      id: { schemeId: 'AV', value: 'DOC-1' },
    },
    {
      attachment: { externalReference: { uri: 'https://example.org/invoices/1?a=1&b=2' } },
      id: { value: 'DOC-2' },
    },
  ],
  allowanceCharge,
  billingReference: [
    { invoiceDocumentReference: { id: 'INV-2025-0999', issueDate: '2025-12-01' } },
    { invoiceDocumentReference: { id: 'INV-2025-1000' } },
  ],
  buyerReference: '0150abc',
  contractDocumentReference: { id: 'CTR-1' },
  customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  delivery,
  despatchDocumentReference: { id: 'DESP-1' },
  documentCurrencyCode: 'EUR',
  dueDate: '2026-02-14',
  id: 'INV-2026-0001',
  invoiceLine: [
    { ...firstLineBody, invoicedQuantity: { unitCode: 'C62', value: '20' } },
    { ...secondLineBody, invoicedQuantity: { unitCode: 'HUR', value: '1' } },
  ],
  invoicePeriod: { descriptionCode: '35', endDate: '2026-01-31', startDate: '2026-01-01' },
  invoiceTypeCode: '380',
  issueDate: '2026-01-15',
  legalMonetaryTotal,
  note: ['Ordered by "R&D" <purchasing> — see terms & conditions', 'A second document note'],
  orderReference: { id: 'PO-98765', salesOrderId: 'SO-12345' },
  originatorDocumentReference: { id: 'ORIG-1' },
  payeeParty,
  paymentMeans: [
    {
      cardAccount: {
        holderName: 'John Doe',
        networkId: 'VISA',
        primaryAccountNumberId: '1234',
      },
      paymentId: 'Payref1',
      paymentMeansCode: { name: 'Credit card', value: '54' },
    },
    {
      payeeFinancialAccount: {
        financialInstitutionBranch: { id: 'BIC-1' },
        id: 'NO9386011117947',
        name: 'Payee account',
      },
      paymentMandate: {
        id: 'MANDATE-1',
        payerFinancialAccount: { id: 'FR7630006000011234567890189' },
      },
      paymentMeansCode: { value: '58' },
    },
  ],
  paymentTerms,
  profileId: PEPPOL_BIS_BILLING_3_PROFILE_ID,
  projectReference: { id: 'PRJ-1' },
  receiptDocumentReference: { id: 'RCPT-1' },
  taxCurrencyCode: 'NOK',
  taxPointDate: '2026-01-15',
  taxRepresentativeParty,
  taxTotal,
};

/** A complete credit note: every element and attribute of the credit note schema, at least once. */
export const fullCreditNote: CreditNote = {
  kind: 'CreditNote',

  accountingCost: '4025:123:4343',
  accountingCustomerParty,
  accountingSupplierParty,
  additionalDocumentReference: [
    {
      attachment: {
        embeddedDocumentBinaryObject: {
          filename: 'credit.pdf',
          mimeCode: 'application/pdf',
          value: 'aGVsbG8sIHdvcmxk',
        },
      },
      documentDescription: 'Credit note attachment',
      documentTypeCode: '130',
      id: { schemeId: 'AV', value: 'DOC-3' },
    },
    {
      attachment: { externalReference: { uri: 'https://example.org/credit-notes/1?a=1&b=2' } },
      id: { value: 'DOC-4' },
    },
  ],
  allowanceCharge,
  billingReference: [
    { invoiceDocumentReference: { id: 'INV-2026-0001', issueDate: '2026-01-15' } },
    { invoiceDocumentReference: { id: 'INV-2026-0002' } },
  ],
  buyerReference: '0150abc',
  contractDocumentReference: { id: 'CTR-2' },
  creditNoteLine: [
    { ...firstLineBody, creditedQuantity: { unitCode: 'C62', value: '20' } },
    { ...secondLineBody, creditedQuantity: { unitCode: 'HUR', value: '1' } },
  ],
  creditNoteTypeCode: '381',
  customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  delivery,
  despatchDocumentReference: { id: 'DESP-2' },
  documentCurrencyCode: 'EUR',
  id: 'CN-2026-0001',
  invoicePeriod: { descriptionCode: '3', endDate: '2026-01-31', startDate: '2026-01-01' },
  issueDate: '2026-01-20',
  legalMonetaryTotal,
  note: ['Credited because of a "return" & damage <goods>'],
  orderReference: { id: 'PO-98765', salesOrderId: 'SO-12345' },
  originatorDocumentReference: { id: 'ORIG-2' },
  payeeParty,
  paymentMeans: [
    {
      cardAccount: {
        holderName: 'John Doe',
        networkId: 'VISA',
        primaryAccountNumberId: '1234',
      },
      paymentDueDate: '2026-02-19',
      paymentId: 'Payref1',
      paymentMeansCode: { name: 'Credit card', value: '54' },
    },
    {
      payeeFinancialAccount: {
        financialInstitutionBranch: { id: 'BIC-2' },
        id: 'NO9386011117947',
        name: 'Payee account',
      },
      paymentMandate: {
        id: 'MANDATE-2',
        payerFinancialAccount: { id: 'FR7630006000011234567890189' },
      },
      paymentMeansCode: { value: '58' },
    },
  ],
  paymentTerms,
  profileId: PEPPOL_BIS_BILLING_3_PROFILE_ID,
  receiptDocumentReference: { id: 'RCPT-2' },
  taxCurrencyCode: 'NOK',
  taxPointDate: '2026-01-20',
  taxRepresentativeParty,
  taxTotal,
};
