import type {
  DocumentPath,
  DocumentPaths,
  UncheckedAddress,
  UncheckedCreditNote,
  UncheckedCreditNoteLine,
  UncheckedCreditNotePaymentMeans,
  UncheckedInvoice,
  UncheckedInvoiceLine,
  UncheckedInvoicePaymentMeans,
  UncheckedLineAllowanceCharge,
  UncheckedTaxSubtotal,
} from '@einvoice-ts/core';

import { describe, expectTypeOf, it } from 'vitest';

describe('DocumentPaths', () => {
  it('maps path patterns to the unchecked node types', () => {
    expectTypeOf<DocumentPaths['document']>().toEqualTypeOf<
      UncheckedCreditNote | UncheckedInvoice
    >();
    expectTypeOf<DocumentPaths['invoiceLine[]']>().toEqualTypeOf<UncheckedInvoiceLine>();
    expectTypeOf<DocumentPaths['creditNoteLine[]']>().toEqualTypeOf<UncheckedCreditNoteLine>();
    expectTypeOf<
      DocumentPaths['invoiceLine[].allowanceCharge[]']
    >().toEqualTypeOf<UncheckedLineAllowanceCharge>();
    expectTypeOf<DocumentPaths['taxTotal[].taxSubtotal[]']>().toEqualTypeOf<UncheckedTaxSubtotal>();
    expectTypeOf<
      DocumentPaths['accountingSupplierParty.party.postalAddress']
    >().toEqualTypeOf<UncheckedAddress>();
    expectTypeOf<
      DocumentPaths['delivery.deliveryLocation.address']
    >().toEqualTypeOf<UncheckedAddress>();
  });

  it('unions the node types where the two documents differ', () => {
    expectTypeOf<DocumentPaths['paymentMeans[]']>().toEqualTypeOf<
      UncheckedCreditNotePaymentMeans | UncheckedInvoicePaymentMeans
    >();
  });

  it('exposes the patterns as a union of literals', () => {
    expectTypeOf<'invoiceLine[].item'>().toExtend<DocumentPath>();
    expectTypeOf<'legalMonetaryTotal'>().toExtend<DocumentPath>();
    expectTypeOf<'invoiceLine[].id'>().not.toExtend<DocumentPath>();
    expectTypeOf<'invoiceLine'>().not.toExtend<DocumentPath>();
  });
});
