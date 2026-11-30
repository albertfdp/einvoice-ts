import type {
  DroppedAttribute,
  Invoice,
  UncheckedCreditNote,
  UncheckedInvoice,
} from '@einvoice-ts/core';
import type {
  UblAddress,
  UblAllowanceCharge,
  UblAmount,
  UblCreditNote,
  UblDocument,
  UblInvoice,
  UblInvoiceLine,
  UblPaymentMeans,
  UblPaymentTerms,
  UblSource,
  UblTaxTotal,
} from '@einvoice-ts/core/ubl';

import { readUbl } from '@einvoice-ts/core/ubl';
import { describe, expectTypeOf, it } from 'vitest';

declare const invoice: UblSource<UncheckedInvoice>;
declare const creditNote: UblSource<UncheckedCreditNote>;
declare const either: UblSource;

describe('the UBL view', () => {
  it('is typed by the kind of the document read', () => {
    expectTypeOf(readUbl(invoice)).toEqualTypeOf<UblInvoice>();
    expectTypeOf(readUbl(creditNote)).toEqualTypeOf<UblCreditNote>();
    expectTypeOf(readUbl(either)).toEqualTypeOf<UblDocument>();
    expectTypeOf<UblDocument['kind']>().toEqualTypeOf<'CreditNote' | 'Invoice'>();
  });

  it('has the children UBL 2.1 gives each document, and no others', () => {
    expectTypeOf<UblInvoice>().toHaveProperty('dueDate');
    expectTypeOf<UblCreditNote>().not.toHaveProperty('dueDate');
    expectTypeOf<UblDocument>().not.toHaveProperty('invoiceLine');
    expectTypeOf<UblInvoice['invoiceLine']>().toEqualTypeOf<UblInvoiceLine[] | undefined>();
  });

  it('makes a property a list exactly where UBL 2.1 lets the element repeat', () => {
    expectTypeOf<UblInvoiceLine['taxTotal']>().toEqualTypeOf<UblTaxTotal[] | undefined>();
    expectTypeOf<UblAllowanceCharge['taxTotal']>().toEqualTypeOf<UblTaxTotal | undefined>();
    expectTypeOf<UblInvoice['paymentTerms']>().toEqualTypeOf<UblPaymentTerms[] | undefined>();
    expectTypeOf<UblPaymentMeans['paymentDueDate']>().toEqualTypeOf<string | undefined>();
  });

  it('reads a text term as a string and a valued term as { value, ...attributes }', () => {
    expectTypeOf<UblAddress['buildingNumber']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<UblTaxTotal['taxAmount']>().toEqualTypeOf<UblAmount | undefined>();
    expectTypeOf<UblAmount>().toEqualTypeOf<{
      currencyCodeListVersionId?: string;
      currencyId?: string;
      value: string;
    }>();
  });

  it('takes a built document, and never a document without its dropped elements', () => {
    expectTypeOf(readUbl<Invoice>)
      .parameter(0)
      .toEqualTypeOf<UblSource<Invoice>>();
    // @ts-expect-error -- a document travels with the dropped elements of its own parse
    readUbl({ document: invoice.document });
  });

  it('takes the dropped attributes of a parse, which a built document has none of', () => {
    expectTypeOf<UblSource['droppedAttributes']>().toEqualTypeOf<
      readonly DroppedAttribute[] | undefined
    >();
  });
});
