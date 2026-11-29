import type { UncheckedCreditNote, UncheckedInvoice } from '@einvoice-ts/core';

const eur = (value: string) => ({ currencyId: 'EUR', value });

/** Base64 content of the embedded attachment; the PDF view must never carry it. */
export const EMBEDDED_ATTACHMENT_CONTENT = 'JVBERi0xLjcKc2FtcGxlIHRpbWVzaGVldA==';

/**
 * An invoice that fills every field a PDF theme can show: references, payee, tax representative,
 * delivery, BIC, allowances and charges, line periods, notes, identifiers and classifications, an
 * exemption reason and two attachments. Amounts are plausible, not validated.
 */
export const richInvoice: UncheckedInvoice = {
  accountingCost: 'CC-4020',
  accountingCustomerParty: {
    party: {
      contact: {
        electronicMail: 'ap@atelier.example',
        name: 'Anne Peeters',
        telephone: '+32 2 555 01 01',
      },
      endpointId: { schemeId: '0208', value: '0123456749' },
      partyLegalEntity: {
        companyId: { value: '0123456749' },
        registrationName: 'Atelier Brabant SRL',
      },
      partyTaxScheme: { companyId: 'BE0123456749', taxScheme: { id: 'VAT' } },
      postalAddress: {
        cityName: 'Brussels',
        country: { identificationCode: 'BE' },
        postalZone: '1000',
        streetName: 'Rue de la Loi 42',
      },
    },
  },
  accountingSupplierParty: {
    party: {
      contact: { electronicMail: 'billing@lumenlabs.example' },
      endpointId: { schemeId: '0106', value: '12345678' },
      partyLegalEntity: { companyId: { value: '12345678' }, registrationName: 'Lumen Labs BV' },
      partyTaxScheme: [{ companyId: 'NL123456789B01', taxScheme: { id: 'VAT' } }],
      postalAddress: {
        additionalStreetName: 'Unit 4',
        cityName: 'Amsterdam',
        country: { identificationCode: 'NL' },
        postalZone: '1017 AB',
        streetName: 'Keizersgracht 123',
      },
    },
  },
  additionalDocumentReference: [
    {
      attachment: {
        embeddedDocumentBinaryObject: {
          filename: 'timesheet-august.pdf',
          mimeCode: 'application/pdf',
          value: EMBEDDED_ATTACHMENT_CONTENT,
        },
      },
      documentDescription: 'Timesheet August',
      id: { value: 'ATT-1' },
    },
    {
      attachment: { externalReference: { uri: 'https://lumenlabs.example/sow-7' } },
      id: { value: 'ATT-2' },
    },
  ],
  allowanceCharge: [
    {
      allowanceChargeReason: 'Loyalty discount',
      amount: eur('50.00'),
      chargeIndicator: 'false',
      taxCategory: { id: 'S', percent: '21' },
    },
    {
      allowanceChargeReasonCode: 'FC',
      amount: eur('25.00'),
      chargeIndicator: 'true',
      taxCategory: { id: 'S', percent: '21' },
    },
  ],
  billingReference: [
    { invoiceDocumentReference: { id: 'INV-2026-0031', issueDate: '2026-08-01' } },
  ],
  buyerReference: 'PROJ-7731',
  contractDocumentReference: { id: 'CON-2026-12' },
  customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
  delivery: {
    actualDeliveryDate: '2026-08-28',
    deliveryLocation: {
      address: {
        cityName: 'Antwerp',
        country: { identificationCode: 'BE' },
        postalZone: '2000',
        streetName: 'Kaai 7',
      },
      id: { schemeId: '0088', value: '5790000435951' },
    },
    deliveryParty: { partyName: { name: 'Brabant Warehouse' } },
  },
  despatchDocumentReference: { id: 'DESP-88' },
  documentCurrencyCode: 'EUR',
  dueDate: '2026-10-01',
  id: 'INV-2026-0042',
  invoiceLine: [
    {
      allowanceCharge: [
        {
          allowanceChargeReason: 'Volume discount',
          amount: eur('100.00'),
          chargeIndicator: 'false',
        },
      ],
      id: '1',
      invoicedQuantity: { unitCode: 'DAY', value: '3' },
      invoicePeriod: { endDate: '2026-08-15', startDate: '2026-08-01' },
      item: {
        buyersItemIdentification: { id: 'BUY-551' },
        classifiedTaxCategory: { id: 'S', percent: '21' },
        commodityClassification: [{ itemClassificationCode: { listId: 'STI', value: '72222000' } }],
        description: 'Senior consultant, on site',
        name: 'Design sprint',
        sellersItemIdentification: { id: 'SKU-1' },
        standardItemIdentification: { id: { schemeId: '0160', value: '05400000000011' } },
      },
      lineExtensionAmount: eur('2750.00'),
      note: 'Includes the discovery workshop',
      orderLineReference: { lineId: '10' },
      price: { priceAmount: eur('950.00') },
    },
    {
      id: '2',
      invoicedQuantity: { unitCode: 'H87', value: '1' },
      item: { classifiedTaxCategory: { id: 'E', percent: '0' }, name: 'Training voucher' },
      lineExtensionAmount: eur('400.00'),
      price: { priceAmount: eur('400.00') },
    },
  ],
  invoicePeriod: { endDate: '2026-08-31', startDate: '2026-08-01' },
  invoiceTypeCode: '380',
  issueDate: '2026-09-01',
  kind: 'Invoice',
  legalMonetaryTotal: {
    allowanceTotalAmount: eur('50.00'),
    chargeTotalAmount: eur('25.00'),
    lineExtensionAmount: eur('3150.00'),
    payableAmount: eur('3703.25'),
    prepaidAmount: eur('0.00'),
    taxExclusiveAmount: eur('3125.00'),
    taxInclusiveAmount: eur('3703.25'),
  },
  note: ['Thank you for your business.', 'Work performed on site in Antwerp.'],
  orderReference: { id: 'PO-4711', salesOrderId: 'SO-9001' },
  originatorDocumentReference: { id: 'TENDER-3' },
  payeeParty: {
    partyIdentification: { id: { value: 'FACT-77' } },
    partyLegalEntity: { companyId: { value: '87654321' } },
    partyName: { name: 'Factoring Partners NV' },
  },
  paymentMeans: [
    {
      payeeFinancialAccount: {
        financialInstitutionBranch: { id: 'ABNANL2A' },
        id: 'NL91ABNA0417164300',
        name: 'Lumen Labs BV',
      },
      paymentId: 'RF18539007547034',
      paymentMeansCode: { value: '58' },
    },
  ],
  paymentTerms: { note: 'Payment within 30 days of the invoice date.' },
  projectReference: { id: 'PRJ-ALPHA' },
  receiptDocumentReference: { id: 'REC-12' },
  // Not the invoice period's end date, so each date is findable on its own in the rendered text.
  taxPointDate: '2026-08-30',
  taxRepresentativeParty: {
    partyName: { name: 'Fiscal Rep Benelux BV' },
    partyTaxScheme: { companyId: 'NL999999999B01', taxScheme: { id: 'VAT' } },
    postalAddress: {
      cityName: 'Rotterdam',
      country: { identificationCode: 'NL' },
      streetName: 'Coolsingel 1',
    },
  },
  taxTotal: [
    {
      taxAmount: eur('578.25'),
      taxSubtotal: [
        {
          taxableAmount: eur('2725.00'),
          taxAmount: eur('578.25'),
          taxCategory: { id: 'S', percent: '21' },
        },
        {
          taxableAmount: eur('400.00'),
          taxAmount: eur('0.00'),
          taxCategory: {
            id: 'E',
            percent: '0',
            taxExemptionReason: 'Exempt under Article 135(1)(i)',
          },
        },
      ],
    },
  ],
};

/** A small credit note: credited quantities, a due date on the payment means, a preceding invoice. */
export const sampleCreditNote: UncheckedCreditNote = {
  accountingCustomerParty: {
    party: { partyLegalEntity: { registrationName: 'Atelier Brabant SRL' } },
  },
  accountingSupplierParty: { party: { partyLegalEntity: { registrationName: 'Lumen Labs BV' } } },
  billingReference: [{ invoiceDocumentReference: { id: 'INV-2026-0042' } }],
  creditNoteLine: [
    {
      creditedQuantity: { unitCode: 'HUR', value: '2' },
      id: '1',
      item: { classifiedTaxCategory: { id: 'Z', percent: '0' }, name: 'Refund' },
      lineExtensionAmount: { currencyId: 'SEK', value: '-100.00' },
    },
  ],
  creditNoteTypeCode: '381',
  documentCurrencyCode: 'SEK',
  id: 'CN-7',
  issueDate: '2026-09-10',
  kind: 'CreditNote',
  legalMonetaryTotal: { payableAmount: { currencyId: 'SEK', value: '-100.00' } },
  paymentMeans: [{ paymentDueDate: '2026-09-30', paymentMeansCode: { value: '30' } }],
};
