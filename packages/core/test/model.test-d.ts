import type {
  Address,
  AllowanceCharge,
  AllowanceChargeInput,
  Amount,
  AmountInput,
  BaseQuantity,
  CreditNote,
  CreditNoteInput,
  CreditNoteLine,
  CreditNotePaymentMeans,
  Document,
  DocumentInput,
  DocumentKind,
  Identifier,
  Invoice,
  InvoiceInput,
  InvoiceLine,
  InvoicePaymentMeans,
  LineAllowanceCharge,
  LineAllowanceChargeInput,
  Price,
  PriceAllowanceChargeInput,
  Quantity,
  SupplierParty,
  TaxScheme,
  TaxSchemeInput,
  UncheckedAllowanceCharge,
  UncheckedAmount,
  UncheckedCreditNote,
  UncheckedDocument,
  UncheckedInvoice,
  UncheckedInvoiceLine,
  UncheckedLineAllowanceCharge,
} from '@einvoice-ts/core';
import type { InvoiceTypeCode, TaxCategoryCode } from '@einvoice-ts/core/codelists';

import { describe, expectTypeOf, it } from 'vitest';

const amount = (value: string): Amount => ({ currencyId: 'EUR', value });

const invoice: Invoice = {
  accountingCustomerParty: {
    party: {
      endpointId: { schemeId: '0088', value: '7300010000002' },
      partyLegalEntity: { registrationName: 'Buyer SA' },
      postalAddress: { country: { identificationCode: 'ES' } },
    },
  },
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0088', value: '7300010000001' },
      partyLegalEntity: { registrationName: 'Seller SL' },
      postalAddress: { country: { identificationCode: 'ES' } },
    },
  },
  customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
  documentCurrencyCode: 'EUR',
  id: 'INV-1',
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { unitCode: 'C62', value: '1' },
      item: {
        classifiedTaxCategory: { id: 'S', percent: '21', taxScheme: { id: 'VAT' } },
        name: 'Thing',
      },
      lineExtensionAmount: amount('100.00'),
      price: { priceAmount: amount('100.00') },
    },
  ],
  invoiceTypeCode: '380',
  issueDate: '2026-09-10',
  kind: 'Invoice',
  legalMonetaryTotal: {
    lineExtensionAmount: amount('100.00'),
    payableAmount: amount('121.00'),
    taxExclusiveAmount: amount('100.00'),
    taxInclusiveAmount: amount('121.00'),
  },
  profileId: 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0',
  taxTotal: [{ taxAmount: amount('21.00') }],
};

describe('Invoice (canonical)', () => {
  it('accepts a complete, valid invoice literal', () => {
    expectTypeOf(invoice).toEqualTypeOf<Invoice>();
    expectTypeOf<Invoice['kind']>().toEqualTypeOf<'Invoice'>();
  });

  it('requires accountingSupplierParty', () => {
    const { accountingSupplierParty, ...rest } = invoice;

    expectTypeOf(accountingSupplierParty).toEqualTypeOf<Invoice['accountingSupplierParty']>();
    // @ts-expect-error -- accountingSupplierParty is 1..1
    const missing: Invoice = rest;
    expectTypeOf(missing).toEqualTypeOf<Invoice>();
  });

  it('types invoiceLine as an array of InvoiceLine', () => {
    expectTypeOf<Invoice['invoiceLine']>().toEqualTypeOf<InvoiceLine[]>();

    const line: InvoiceLine = invoice.invoiceLine[0] ?? {
      id: '',
      invoicedQuantity: { unitCode: 'C62', value: '0' },
      item: { classifiedTaxCategory: { id: 'S', taxScheme: { id: 'VAT' } }, name: '' },
      lineExtensionAmount: amount('0'),
      price: { priceAmount: amount('0') },
    };
    // @ts-expect-error -- a single line is not an array
    const single: Invoice = { ...invoice, invoiceLine: line };
    expectTypeOf(single).toEqualTypeOf<Invoice>();
  });

  it('types small code lists as literal unions and decimals as strings', () => {
    expectTypeOf<Invoice['invoiceTypeCode']>().toEqualTypeOf<InvoiceTypeCode>();
    expectTypeOf<
      InvoiceLine['item']['classifiedTaxCategory']['id']
    >().toEqualTypeOf<TaxCategoryCode>();
    expectTypeOf<Invoice['documentCurrencyCode']>().toEqualTypeOf<string>();
    expectTypeOf<Amount>().toEqualTypeOf<{ currencyId: string; value: string }>();
    expectTypeOf<Quantity>().toEqualTypeOf<{ unitCode: string; value: string }>();
    expectTypeOf<BaseQuantity>().toEqualTypeOf<{ unitCode?: string; value: string }>();
    expectTypeOf<Price['baseQuantity']>().toEqualTypeOf<BaseQuantity | undefined>();
    expectTypeOf<Identifier>().toEqualTypeOf<{ schemeId?: string; value: string }>();
    expectTypeOf<TaxScheme>().toEqualTypeOf<{ id: string }>();
    expectTypeOf<Invoice['dueDate']>().toEqualTypeOf<string | undefined>();
  });

  it('shares structurally identical elements under one interface', () => {
    expectTypeOf<SupplierParty['postalAddress']>().toEqualTypeOf<Address>();
    expectTypeOf<NonNullable<Invoice['delivery']>>().toHaveProperty('deliveryLocation');
    expectTypeOf<
      NonNullable<NonNullable<Invoice['delivery']>['deliveryLocation']>['address']
    >().toEqualTypeOf<Address | undefined>();
    expectTypeOf<Invoice['paymentMeans']>().toEqualTypeOf<InvoicePaymentMeans[] | undefined>();
  });
});

describe('InvoiceInput (builder input)', () => {
  it('accepts decimals as numbers, plain amounts, and omits the defaultable elements', () => {
    const input: InvoiceInput = {
      accountingCustomerParty: {
        party: {
          endpointId: { schemeId: '0088', value: '7300010000002' },
          partyLegalEntity: { registrationName: 'Buyer SA' },
          postalAddress: { country: { identificationCode: 'ES' } },
        },
      },
      accountingSupplierParty: {
        party: {
          endpointId: { schemeId: '0088', value: '7300010000001' },
          partyLegalEntity: { registrationName: 'Seller SL' },
          postalAddress: { country: { identificationCode: 'ES' } },
        },
      },
      documentCurrencyCode: 'EUR',
      id: 'INV-1',
      invoiceLine: [
        {
          id: '1',
          invoicedQuantity: { unitCode: 'C62', value: 1 },
          item: { classifiedTaxCategory: { id: 'S', percent: 21 }, name: 'Thing' },
          lineExtensionAmount: 100,
          price: { priceAmount: 10 },
        },
      ],
      invoiceTypeCode: '380',
      issueDate: '2026-09-10',
      legalMonetaryTotal: {
        lineExtensionAmount: 100,
        payableAmount: { currencyId: 'EUR', value: '121.00' },
        taxExclusiveAmount: '100.00',
        taxInclusiveAmount: { value: 121 },
      },
      taxTotal: [{ taxAmount: 21 }],
    };

    expectTypeOf(input).toEqualTypeOf<InvoiceInput>();
    expectTypeOf<InvoiceInput>().not.toHaveProperty('kind');
    expectTypeOf<InvoiceInput['customizationId']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<TaxSchemeInput['id']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<AmountInput>().toEqualTypeOf<{ currencyId?: string; value: number | string }>();
  });

  it('lets the builder compute line net amounts, VAT totals and document totals', () => {
    const party = {
      endpointId: { schemeId: '0088', value: '7300010000001' },
      partyLegalEntity: { registrationName: 'Party' },
      postalAddress: { country: { identificationCode: 'ES' } },
    };
    const invoiceInput: InvoiceInput = {
      accountingCustomerParty: { party },
      accountingSupplierParty: { party },
      documentCurrencyCode: 'EUR',
      id: 'INV-2',
      invoiceLine: [
        {
          id: '1',
          invoicedQuantity: { unitCode: 'C62', value: 2 },
          item: { classifiedTaxCategory: { id: 'S', percent: 21 }, name: 'Thing' },
          price: { allowanceCharge: { amount: 1 }, priceAmount: 10 },
        },
      ],
      invoiceTypeCode: '380',
      issueDate: '2026-09-10',
    };
    const creditNoteInput: CreditNoteInput = {
      accountingCustomerParty: { party },
      accountingSupplierParty: { party },
      creditNoteLine: [
        {
          creditedQuantity: { unitCode: 'C62', value: 1 },
          id: '1',
          item: { classifiedTaxCategory: { id: 'S', percent: 21 }, name: 'Thing' },
          price: { priceAmount: 10 },
        },
      ],
      creditNoteTypeCode: '381',
      documentCurrencyCode: 'EUR',
      id: 'CN-1',
      issueDate: '2026-09-10',
    };

    expectTypeOf(invoiceInput).toEqualTypeOf<InvoiceInput>();
    expectTypeOf(creditNoteInput).toEqualTypeOf<CreditNoteInput>();
    expectTypeOf<PriceAllowanceChargeInput['chargeIndicator']>().toEqualTypeOf<
      string | undefined
    >();
    expectTypeOf<
      InvoiceInput['invoiceLine'][number]['invoicedQuantity']['unitCode']
    >().toEqualTypeOf<string>();
  });

  it('lets the builder compute an allowance or charge amount from its percentage and base', () => {
    const charge: AllowanceChargeInput = {
      baseAmount: 1000,
      chargeIndicator: 'true',
      multiplierFactorNumeric: 20,
      taxCategory: { id: 'S', percent: 25 },
    };
    const lineAllowance: LineAllowanceChargeInput = {
      baseAmount: '100.00',
      chargeIndicator: 'false',
      multiplierFactorNumeric: '10',
    };

    expectTypeOf(charge).toEqualTypeOf<AllowanceChargeInput>();
    expectTypeOf(lineAllowance).toEqualTypeOf<LineAllowanceChargeInput>();
    expectTypeOf<AllowanceChargeInput['amount']>().toEqualTypeOf<
      AmountInput | number | string | undefined
    >();
    expectTypeOf<LineAllowanceChargeInput['amount']>().toEqualTypeOf<
      AmountInput | number | string | undefined
    >();
    // The builder never derives a price discount (BT-147), so its amount stays required.
    expectTypeOf<PriceAllowanceChargeInput['amount']>().toEqualTypeOf<
      AmountInput | number | string
    >();
    // @ts-expect-error -- BT-147 is 1..1 and the builder does not compute it
    const discount: PriceAllowanceChargeInput = { baseAmount: 450 };
    expectTypeOf(discount).toEqualTypeOf<PriceAllowanceChargeInput>();
    // The canonical and unchecked families are unchanged.
    expectTypeOf<AllowanceCharge['amount']>().toEqualTypeOf<Amount>();
    expectTypeOf<LineAllowanceCharge['amount']>().toEqualTypeOf<Amount>();
    expectTypeOf<UncheckedAllowanceCharge['amount']>().toEqualTypeOf<UncheckedAmount | undefined>();
    expectTypeOf<UncheckedLineAllowanceCharge['amount']>().toEqualTypeOf<
      UncheckedAmount | undefined
    >();
  });

  it('still requires an object where an attribute is mandatory', () => {
    const party: InvoiceInput['accountingSupplierParty']['party'] = {
      // @ts-expect-error -- EndpointID needs its schemeID, so a plain string is not enough
      endpointId: '7300010000001',
      partyLegalEntity: { registrationName: 'Seller SL' },
      postalAddress: { country: { identificationCode: 'ES' } },
    };
    expectTypeOf(party).toEqualTypeOf<InvoiceInput['accountingSupplierParty']['party']>();
  });
});

describe('UncheckedInvoice (parser output)', () => {
  it('accepts a bare kind, everything else being optional', () => {
    const unchecked: UncheckedInvoice = { kind: 'Invoice' };

    expectTypeOf(unchecked).toEqualTypeOf<UncheckedInvoice>();
    expectTypeOf<UncheckedInvoice['kind']>().toEqualTypeOf<'Invoice'>();
    expectTypeOf<UncheckedInvoice['invoiceTypeCode']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<UncheckedInvoice['invoiceLine']>().toEqualTypeOf<
      UncheckedInvoiceLine[] | undefined
    >();
    expectTypeOf<UncheckedAmount>().toEqualTypeOf<{ currencyId?: string; value?: string }>();
  });

  it('requires the kind', () => {
    // @ts-expect-error -- kind is the discriminant
    const anonymous: UncheckedInvoice = {};
    expectTypeOf(anonymous).toEqualTypeOf<UncheckedInvoice>();
  });
});

describe('CreditNote', () => {
  it('has its own root and the credit-note-specific elements', () => {
    expectTypeOf<CreditNote['kind']>().toEqualTypeOf<'CreditNote'>();
    expectTypeOf<CreditNote['creditNoteLine']>().toEqualTypeOf<CreditNoteLine[]>();
    expectTypeOf<CreditNote>().not.toHaveProperty('dueDate');
    expectTypeOf<CreditNote>().not.toHaveProperty('projectReference');
    expectTypeOf<CreditNotePaymentMeans['paymentDueDate']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<InvoicePaymentMeans>().not.toHaveProperty('paymentDueDate');
    expectTypeOf<CreditNoteLine['creditedQuantity']>().toEqualTypeOf<Quantity>();
  });
});

describe('document unions', () => {
  it('types the document-level note as repeatable in every family', () => {
    expectTypeOf<Invoice['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<InvoiceInput['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<UncheckedInvoice['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<CreditNote['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<CreditNoteInput['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<UncheckedCreditNote['note']>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<InvoiceLine['note']>().toEqualTypeOf<string | undefined>();

    // @ts-expect-error a repeated element is an array, even with a single note.
    const single: UncheckedInvoice = { kind: 'Invoice', note: 'A note' };
    expectTypeOf(single).toEqualTypeOf<UncheckedInvoice>();
  });

  it('discriminate on kind', () => {
    const lines = (document: Document): CreditNoteLine[] | InvoiceLine[] =>
      document.kind === 'Invoice' ? document.invoiceLine : document.creditNoteLine;

    expectTypeOf(lines).parameter(0).toEqualTypeOf<CreditNote | Invoice>();
    expectTypeOf<DocumentKind>().toEqualTypeOf<'CreditNote' | 'Invoice'>();
    expectTypeOf<UncheckedDocument>().toEqualTypeOf<UncheckedCreditNote | UncheckedInvoice>();
    expectTypeOf<DocumentInput['documentCurrencyCode']>().toEqualTypeOf<string>();
  });
});
