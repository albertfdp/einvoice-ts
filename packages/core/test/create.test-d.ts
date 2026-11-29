import type { Amount, CreditNote, Invoice, Quantity } from '@einvoice-ts/core';

import { createCreditNote, createInvoice } from '@einvoice-ts/core';
import { describe, expectTypeOf, it } from 'vitest';

import { creditNoteInput, invoiceInput } from './fixtures';

const numbers = invoiceInput({
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { unitCode: 'C62', value: 2.5 },
      item: { classifiedTaxCategory: { id: 'S', percent: 25 }, name: 'item name' },
      price: { priceAmount: 100.5 },
    },
  ],
});

describe('createInvoice', () => {
  it('turns an input written with numbers into an invoice written with strings', () => {
    const invoice = createInvoice(numbers);

    expectTypeOf(invoice).toEqualTypeOf<Invoice>();
    expectTypeOf(invoice.kind).toEqualTypeOf<'Invoice'>();
    expectTypeOf(invoice.invoiceLine[0]?.invoicedQuantity).toEqualTypeOf<Quantity | undefined>();
    expectTypeOf(invoice.invoiceLine[0]?.lineExtensionAmount.value).toEqualTypeOf<
      string | undefined
    >();
    expectTypeOf(invoice.legalMonetaryTotal.payableAmount).toEqualTypeOf<Amount>();
    expectTypeOf(invoice.taxTotal[0]?.taxAmount.value).toEqualTypeOf<string | undefined>();
  });

  it('does not accept a credit note input', () => {
    // @ts-expect-error a credit note has credit note lines and a credit note type code.
    const invoice = createInvoice(creditNoteInput({ creditNoteLine: [] }));

    expectTypeOf(invoice).toEqualTypeOf<Invoice>();
  });
});

describe('createCreditNote', () => {
  it('builds a credit note', () => {
    const creditNote = createCreditNote(creditNoteInput({ creditNoteLine: [] }));

    expectTypeOf(creditNote).toEqualTypeOf<CreditNote>();
    expectTypeOf(creditNote.kind).toEqualTypeOf<'CreditNote'>();
  });

  it('does not accept an invoice input', () => {
    // @ts-expect-error an invoice has invoice lines and an invoice type code.
    const creditNote = createCreditNote(numbers);

    expectTypeOf(creditNote).toEqualTypeOf<CreditNote>();
  });
});
