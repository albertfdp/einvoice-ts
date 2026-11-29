import type {
  AllowanceChargeInput,
  Amount,
  InvoiceInput,
  InvoiceLineInput,
  LineAllowanceChargeInput,
} from '@einvoice-ts/core';

import { createCreditNote, createInvoice, Decimal } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { creditNoteInput, invoiceInput } from './fixtures';

const EUR = (value: string): Amount => ({ currencyId: 'EUR', value });

// A line that needs nothing but a quantity, a price and a VAT category.
function line(
  id: string,
  quantity: number | string,
  price: number | string,
  category: InvoiceLineInput['item']['classifiedTaxCategory'],
  parts: Partial<InvoiceLineInput> = {},
): InvoiceLineInput {
  return {
    id,
    invoicedQuantity: { unitCode: 'C62', value: quantity },
    item: { classifiedTaxCategory: category, name: 'item name' },
    price: { priceAmount: price },
    ...parts,
  };
}

const S25 = { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } } as const;

describe('createInvoice', () => {
  it('reproduces the totals of the official Allowance-example', () => {
    // spec/vendor/peppol-bis/rules/examples/Allowance-example.xml, with every computed amount
    // left out: three lines, line-level and document-level allowances and charges, two VAT
    // categories, a prepaid amount and a second TaxTotal in the tax currency.
    const invoice = createInvoice(
      invoiceInput({
        allowanceCharge: [
          {
            allowanceChargeReason: 'Cleaning',
            allowanceChargeReasonCode: 'CG',
            amount: 200,
            baseAmount: 1000,
            chargeIndicator: 'true',
            multiplierFactorNumeric: 20,
            taxCategory: { id: 'S', percent: 25 },
          },
          {
            allowanceChargeReason: 'Discount',
            allowanceChargeReasonCode: '95',
            amount: 200,
            chargeIndicator: 'false',
            taxCategory: { id: 'S', percent: 25 },
          },
        ],
        documentCurrencyCode: 'EUR',
        invoiceLine: [
          line('1', 10, 410, S25, {
            allowanceCharge: [
              {
                amount: 1,
                baseAmount: 100,
                chargeIndicator: 'true',
                multiplierFactorNumeric: 1,
              },
              { amount: 101, chargeIndicator: 'false' },
            ],
            price: {
              allowanceCharge: { amount: 40, baseAmount: 450 },
              baseQuantity: { unitCode: 'C62', value: 1 },
              priceAmount: 410,
            },
          }),
          line(
            '2',
            10,
            200,
            { id: 'E', percent: '0.0' },
            {
              price: { baseQuantity: { unitCode: 'C62', value: 2 }, priceAmount: 200 },
            },
          ),
          line('3', 10, 100, S25, {
            allowanceCharge: [
              { amount: 1, baseAmount: 100, chargeIndicator: 'true', multiplierFactorNumeric: 1 },
              { amount: 101, chargeIndicator: 'false' },
            ],
          }),
        ],
        legalMonetaryTotal: { prepaidAmount: 1000 },
        taxCurrencyCode: 'SEK',
        taxTotal: [{}, { taxAmount: '9324.00' }],
      }),
    );

    expect(invoice.invoiceLine.map((it) => it.lineExtensionAmount)).toEqual([
      EUR('4000.00'),
      EUR('1000.00'),
      EUR('900.00'),
    ]);
    expect(invoice.taxTotal).toEqual([
      {
        taxAmount: EUR('1225.00'),
        taxSubtotal: [
          {
            taxableAmount: EUR('4900.00'),
            taxAmount: EUR('1225.00'),
            taxCategory: { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } },
          },
          {
            taxableAmount: EUR('1000.00'),
            taxAmount: EUR('0.00'),
            taxCategory: { id: 'E', percent: '0.0', taxScheme: { id: 'VAT' } },
          },
        ],
      },
      { taxAmount: { currencyId: 'SEK', value: '9324.00' } },
    ]);
    expect(invoice.legalMonetaryTotal).toEqual({
      allowanceTotalAmount: EUR('200.00'),
      chargeTotalAmount: EUR('200.00'),
      lineExtensionAmount: EUR('5900.00'),
      payableAmount: EUR('6125.00'),
      prepaidAmount: EUR('1000'),
      taxExclusiveAmount: EUR('5900.00'),
      taxInclusiveAmount: EUR('7125.00'),
    });
  });

  it('reproduces the totals of the official base-example, negative line included', () => {
    // spec/vendor/peppol-bis/rules/examples/base-example.xml: 7 x 400 and -3 x 500, plus a
    // document charge of 25. No allowances, so BT-107 stays out of the document.
    const invoice = createInvoice(
      invoiceInput({
        allowanceCharge: [
          {
            allowanceChargeReason: 'Insurance',
            amount: 25,
            chargeIndicator: 'true',
            taxCategory: { id: 'S', percent: '25.0' },
          },
        ],
        invoiceLine: [line('1', 7, 400, S25), line('2', -3, 500, S25)],
      }),
    );

    expect(invoice.invoiceLine.map((it) => it.lineExtensionAmount)).toEqual([
      EUR('2800.00'),
      EUR('-1500.00'),
    ]);
    expect(invoice.taxTotal[0]?.taxSubtotal).toEqual([
      {
        taxableAmount: EUR('1325.00'),
        taxAmount: EUR('331.25'),
        taxCategory: { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } },
      },
    ]);
    expect(invoice.legalMonetaryTotal).toEqual({
      chargeTotalAmount: EUR('25.00'),
      lineExtensionAmount: EUR('1300.00'),
      payableAmount: EUR('1656.25'),
      taxExclusiveAmount: EUR('1325.00'),
      taxInclusiveAmount: EUR('1656.25'),
    });
  });

  it('reproduces the totals of the official vat-category-O example', () => {
    // spec/vendor/peppol-bis/rules/examples/vat-category-O.xml: a category without a rate.
    const invoice = createInvoice(
      invoiceInput({
        documentCurrencyCode: 'SEK',
        invoiceLine: [line('1', 1, '3200.00', { id: 'O' })],
      }),
    );

    expect(invoice.taxTotal).toEqual([
      {
        taxAmount: { currencyId: 'SEK', value: '0.00' },
        taxSubtotal: [
          {
            taxableAmount: { currencyId: 'SEK', value: '3200.00' },
            taxAmount: { currencyId: 'SEK', value: '0.00' },
            taxCategory: { id: 'O', taxScheme: { id: 'VAT' } },
          },
        ],
      },
    ]);
    expect(invoice.legalMonetaryTotal.payableAmount).toEqual({
      currencyId: 'SEK',
      value: '3200.00',
    });
  });

  it('keeps every document-level note, in order, and invents none', () => {
    const invoiceLine = [line('1', 1, 100, S25)];

    expect(createInvoice(invoiceInput({ invoiceLine, note: ['First', 'Second'] })).note).toEqual([
      'First',
      'Second',
    ]);
    expect(createInvoice(invoiceInput({ invoiceLine })).note).toBeUndefined();
  });

  it('divides the price by its base quantity and rounds each line to two decimals', () => {
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [
          line('1', 3, '1', S25, { price: { baseQuantity: { value: 7 }, priceAmount: '1' } }),
          line('2', '2.5', '0.335', S25),
        ],
      }),
    );

    // 3 x (1/7) = 0.428571... and 2.5 x 0.335 = 0.8375, whose half goes up.
    expect(invoice.invoiceLine.map((it) => it.lineExtensionAmount)).toEqual([
      EUR('0.43'),
      EUR('0.84'),
    ]);
    expect(invoice.legalMonetaryTotal.lineExtensionAmount).toEqual(EUR('1.27'));
  });

  it('treats a chargeIndicator of "1" as a charge', () => {
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [
          line('1', 1, 100, S25, { allowanceCharge: [{ amount: 10, chargeIndicator: '1' }] }),
        ],
      }),
    );

    expect(invoice.invoiceLine[0]?.lineExtensionAmount).toEqual(EUR('110.00'));
  });

  // cbc:ChargeIndicator is an xs:boolean, whose whitespace collapses, and the Schematron reads it
  // that way.
  it.each([' true ', 'true\n', '\ttrue\r\n', ' 1 '])(
    'treats a chargeIndicator of %j as a charge',
    (chargeIndicator) => {
      const invoice = createInvoice(
        invoiceInput({
          allowanceCharge: [{ amount: 10, chargeIndicator, taxCategory: { id: 'S', percent: 25 } }],
          invoiceLine: [
            line('1', 1, 100, S25, { allowanceCharge: [{ amount: 5, chargeIndicator }] }),
          ],
        }),
      );

      expect(invoice.invoiceLine[0]?.lineExtensionAmount).toEqual(EUR('105.00'));
      expect(invoice.legalMonetaryTotal.chargeTotalAmount).toEqual(EUR('10.00'));
      expect(invoice.legalMonetaryTotal.allowanceTotalAmount).toBeUndefined();
      expect(invoice.legalMonetaryTotal.taxExclusiveAmount).toEqual(EUR('115.00'));
    },
  );

  it('computes an allowance or charge amount from its multiplier and base amount', () => {
    const charge: AllowanceChargeInput = {
      baseAmount: 1000,
      chargeIndicator: 'true',
      multiplierFactorNumeric: 20,
      taxCategory: { id: 'S', percent: 25 },
    };
    const lineAllowance: LineAllowanceChargeInput = {
      baseAmount: 100,
      chargeIndicator: 'false',
      multiplierFactorNumeric: 10,
    };

    const invoice = createInvoice(
      invoiceInput({
        allowanceCharge: [charge],
        invoiceLine: [line('1', 1, 100, S25, { allowanceCharge: [lineAllowance] })],
      }),
    );

    expect(invoice.invoiceLine[0]?.allowanceCharge?.[0]?.amount).toEqual(EUR('10.00'));
    expect(invoice.invoiceLine[0]?.lineExtensionAmount).toEqual(EUR('90.00'));
    expect(invoice.allowanceCharge?.[0]?.amount).toEqual(EUR('200.00'));
    expect(invoice.legalMonetaryTotal.chargeTotalAmount).toEqual(EUR('200.00'));
  });

  it('rounds a computed allowance or charge amount to two decimals', () => {
    // 3 x 12.5 / 100 = 0.375, whose half goes up.
    const lineCharge: LineAllowanceChargeInput = {
      baseAmount: 3,
      chargeIndicator: 'true',
      multiplierFactorNumeric: 12.5,
    };

    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [line('1', 1, 100, S25, { allowanceCharge: [lineCharge] })],
      }),
    );

    expect(invoice.invoiceLine[0]?.allowanceCharge?.[0]?.amount).toEqual(EUR('0.38'));
    expect(invoice.invoiceLine[0]?.lineExtensionAmount).toEqual(EUR('100.38'));
  });

  it('refuses a document allowance with no amount and nothing to compute one from', () => {
    const allowance: AllowanceChargeInput = {
      chargeIndicator: 'false',
      taxCategory: { id: 'S', percent: 25 },
    };

    expect(() =>
      createInvoice(
        invoiceInput({
          allowanceCharge: [
            { amount: 5, chargeIndicator: 'true', taxCategory: { id: 'S', percent: 25 } },
            allowance,
          ],
          invoiceLine: [line('1', 1, 100, S25)],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Allowance or charge 2 of the document has no amount and none can be computed: state amount, or both multiplierFactorNumeric and baseAmount.',
      ),
    );
  });

  it('refuses a line allowance with a base amount but no multiplier', () => {
    const lineAllowance: LineAllowanceChargeInput = { baseAmount: 100, chargeIndicator: 'false' };

    expect(() =>
      createInvoice(
        invoiceInput({
          invoiceLine: [line('4', 1, 100, S25, { allowanceCharge: [lineAllowance] })],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Allowance or charge 1 of line "4" has no amount and none can be computed: state amount, or both multiplierFactorNumeric and baseAmount.',
      ),
    );
  });

  it('refuses a document charge with a multiplier but no base amount', () => {
    const charge: AllowanceChargeInput = {
      chargeIndicator: 'true',
      multiplierFactorNumeric: 10,
      taxCategory: { id: 'S', percent: 25 },
    };

    expect(() =>
      createInvoice(
        invoiceInput({ allowanceCharge: [charge], invoiceLine: [line('1', 1, 100, S25)] }),
      ),
    ).toThrow(
      new TypeError(
        'Allowance or charge 1 of the document has no amount and none can be computed: state amount, or both multiplierFactorNumeric and baseAmount.',
      ),
    );
  });

  it('groups VAT subtotals by category and rate, whatever the rate is written like', () => {
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [
          line('1', 1, 100, { id: 'S', percent: '25' }),
          line('2', 1, 100, { id: 'S', percent: '25.00' }),
          line('3', 1, 100, { id: 'S', percent: 12.5 }),
          line('4', 1, 100, { id: 'Z', percent: 0 }),
          line('5', 1, 100, { id: 'O' }),
        ],
      }),
    );

    expect(
      invoice.taxTotal[0]?.taxSubtotal?.map((subtotal) => [
        subtotal.taxCategory.id,
        subtotal.taxCategory.percent,
        subtotal.taxableAmount.value,
        subtotal.taxAmount.value,
      ]),
    ).toEqual([
      ['S', '25', '200.00', '50.00'],
      ['S', '12.5', '100.00', '12.50'],
      ['Z', '0', '100.00', '0.00'],
      ['O', undefined, '100.00', '0.00'],
    ]);
    expect(invoice.taxTotal[0]?.taxAmount).toEqual(EUR('62.50'));
  });

  it('keeps every total the caller supplied, however wrong', () => {
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [line('1', 1, 100, S25, { lineExtensionAmount: '99.00' })],
        legalMonetaryTotal: {
          allowanceTotalAmount: '4.00',
          chargeTotalAmount: '5.00',
          lineExtensionAmount: '1.00',
          payableAmount: '6.00',
          taxExclusiveAmount: '2.00',
          taxInclusiveAmount: '3.00',
        },
        taxTotal: [
          {
            taxAmount: '7.00',
            taxSubtotal: [
              { taxableAmount: '9.00', taxAmount: '8.00', taxCategory: { id: 'S', percent: 25 } },
            ],
          },
        ],
      }),
    );

    expect(invoice.invoiceLine[0]?.lineExtensionAmount).toEqual(EUR('99.00'));
    expect(invoice.taxTotal).toEqual([
      {
        taxAmount: EUR('7.00'),
        taxSubtotal: [
          {
            taxableAmount: EUR('9.00'),
            taxAmount: EUR('8.00'),
            taxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
          },
        ],
      },
    ]);
    expect(invoice.legalMonetaryTotal).toEqual({
      allowanceTotalAmount: EUR('4.00'),
      chargeTotalAmount: EUR('5.00'),
      lineExtensionAmount: EUR('1.00'),
      payableAmount: EUR('6.00'),
      taxExclusiveAmount: EUR('2.00'),
      taxInclusiveAmount: EUR('3.00'),
    });
  });

  it('fills the amounts of the VAT subtotals the caller shaped', () => {
    // The way to state an exemption reason: give the categories, let the builder do the sums.
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [line('1', 1, '1000.00', { id: 'E', percent: 0 })],
        taxTotal: [
          {
            taxSubtotal: [
              {
                taxCategory: {
                  id: 'E',
                  percent: 0,
                  taxExemptionReason: 'Reason for tax exempt',
                },
              },
              { taxCategory: { id: 'S', percent: 25 } },
            ],
          },
        ],
      }),
    );

    expect(invoice.taxTotal[0]).toEqual({
      taxAmount: EUR('0.00'),
      taxSubtotal: [
        {
          taxableAmount: EUR('1000.00'),
          taxAmount: EUR('0.00'),
          taxCategory: {
            id: 'E',
            percent: '0',
            taxExemptionReason: 'Reason for tax exempt',
            taxScheme: { id: 'VAT' },
          },
        },
        {
          taxableAmount: EUR('0.00'),
          taxAmount: EUR('0.00'),
          taxCategory: { id: 'S', percent: '25', taxScheme: { id: 'VAT' } },
        },
      ],
    });
  });

  it('derives the categories the VAT breakdown of the caller leaves out', () => {
    // Shaping one subtotal to carry an exemption reason must not lose the standard rated one.
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [
          line('1', 1, '1000.00', { id: 'E', percent: 0 }),
          line('2', 1, '400.00', S25),
        ],
        taxTotal: [
          {
            taxSubtotal: [
              {
                taxCategory: {
                  id: 'E',
                  percent: 0,
                  taxExemptionReason: 'Exempt from VAT',
                  taxExemptionReasonCode: 'VATEX-EU-132',
                },
              },
            ],
          },
        ],
      }),
    );

    expect(invoice.taxTotal[0]).toEqual({
      taxAmount: EUR('100.00'),
      taxSubtotal: [
        {
          taxableAmount: EUR('1000.00'),
          taxAmount: EUR('0.00'),
          taxCategory: {
            id: 'E',
            percent: '0',
            taxExemptionReason: 'Exempt from VAT',
            taxExemptionReasonCode: 'VATEX-EU-132',
            taxScheme: { id: 'VAT' },
          },
        },
        {
          taxableAmount: EUR('400.00'),
          taxAmount: EUR('100.00'),
          taxCategory: { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } },
        },
      ],
    });
    expect(invoice.legalMonetaryTotal.taxInclusiveAmount).toEqual(EUR('1500.00'));
  });

  it('refuses to divide a price by a base quantity of zero', () => {
    expect(() =>
      createInvoice(
        invoiceInput({
          invoiceLine: [line('7', 1, 100, S25, { price: { baseQuantity: 0, priceAmount: 100 } })],
        }),
      ),
    ).toThrow(
      new RangeError(
        'Line "7" states a price base quantity (BT-149) of 0: a price cannot be divided by zero.',
      ),
    );
  });

  it('keeps a second tax total that states all its amounts', () => {
    // Structurally complete but not Peppol-valid: PEPPOL-EN16931-R054 forbids subtotals in the tax-currency total.
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [line('1', 1, 100, S25)],
        taxCurrencyCode: 'SEK',
        taxTotal: [
          {},
          {
            taxAmount: { currencyId: 'SEK', value: '275.00' },
            taxSubtotal: [
              {
                taxableAmount: { currencyId: 'SEK', value: '1100.00' },
                taxAmount: { currencyId: 'SEK', value: '275.00' },
                taxCategory: S25,
              },
            ],
          },
        ],
      }),
    );

    expect(invoice.taxTotal).toEqual([
      {
        taxAmount: EUR('25.00'),
        taxSubtotal: [
          {
            taxableAmount: EUR('100.00'),
            taxAmount: EUR('25.00'),
            taxCategory: { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } },
          },
        ],
      },
      {
        taxAmount: { currencyId: 'SEK', value: '275.00' },
        taxSubtotal: [
          {
            taxableAmount: { currencyId: 'SEK', value: '1100.00' },
            taxAmount: { currencyId: 'SEK', value: '275.00' },
            taxCategory: { id: 'S', percent: '25.0', taxScheme: { id: 'VAT' } },
          },
        ],
      },
    ]);
  });

  it('refuses a second tax total with no tax amount', () => {
    expect(() =>
      createInvoice(
        invoiceInput({
          invoiceLine: [line('1', 1, 100, S25)],
          taxCurrencyCode: 'SEK',
          taxTotal: [{}, {}],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Tax total 2 has no taxAmount and none can be computed: the builder computes only the first tax total (the VAT total in the document currency, BT-110), so state taxAmount.',
      ),
    );
  });

  it('refuses a tax subtotal of a later tax total with no taxable amount', () => {
    expect(() =>
      createInvoice(
        invoiceInput({
          invoiceLine: [line('1', 1, 100, S25)],
          taxTotal: [
            {},
            {
              taxAmount: '25.00',
              taxSubtotal: [
                { taxableAmount: '100.00', taxAmount: '25.00', taxCategory: S25 },
                { taxAmount: '0.00', taxCategory: { id: 'Z', percent: 0 } },
              ],
            },
          ],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Tax subtotal 2 of tax total 2 has no taxableAmount and none can be computed: the builder computes only the first tax total (the VAT total in the document currency, BT-110), so state taxableAmount.',
      ),
    );
  });

  it('refuses a tax subtotal of a third tax total with no tax amount', () => {
    expect(() =>
      createInvoice(
        invoiceInput({
          invoiceLine: [line('1', 1, 100, S25)],
          taxTotal: [
            {},
            { taxAmount: '25.00' },
            {
              taxAmount: '25.00',
              taxSubtotal: [{ taxableAmount: '100.00', taxCategory: S25 }],
            },
          ],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Tax subtotal 1 of tax total 3 has no taxAmount and none can be computed: the builder computes only the first tax total (the VAT total in the document currency, BT-110), so state taxAmount.',
      ),
    );
  });

  it('computes the VAT total when the caller supplies an empty taxTotal array', () => {
    const invoice = createInvoice(
      invoiceInput({ invoiceLine: [line('1', 1, 100, S25)], taxTotal: [] }),
    );

    expect(invoice.taxTotal).toHaveLength(1);
    expect(invoice.taxTotal[0]?.taxAmount).toEqual(EUR('25.00'));
  });

  it('subtracts the prepaid amount and adds the rounding amount', () => {
    const invoice = createInvoice(
      invoiceInput({
        invoiceLine: [line('1', 1, '100.00', S25)],
        legalMonetaryTotal: { payableRoundingAmount: '0.02', prepaidAmount: '25.00' },
      }),
    );

    expect(invoice.legalMonetaryTotal.taxInclusiveAmount).toEqual(EUR('125.00'));
    expect(invoice.legalMonetaryTotal.payableAmount).toEqual(EUR('100.02'));
  });

  it('never touches the input', () => {
    const input = invoiceInput({ invoiceLine: [line('1', 1, 100, S25)] });
    const before = structuredClone(input);

    createInvoice(input);

    expect(input).toEqual(before);
  });
});

describe('createCreditNote', () => {
  it('reproduces the totals of the official base-creditnote-correction example', () => {
    // spec/vendor/peppol-bis/rules/examples/base-creditnote-correction.xml, the base example
    // as a credit note: credited quantities, one of them negative.
    const creditNote = createCreditNote(
      creditNoteInput({
        allowanceCharge: [
          { amount: 25, chargeIndicator: 'true', taxCategory: { id: 'S', percent: '25.0' } },
        ],
        creditNoteLine: [
          {
            creditedQuantity: { unitCode: 'DAY', value: 7 },
            id: '1',
            item: { classifiedTaxCategory: S25, name: 'item name' },
            price: { priceAmount: 400 },
          },
          {
            creditedQuantity: { unitCode: 'DAY', value: -3 },
            id: '2',
            item: { classifiedTaxCategory: S25, name: 'item name' },
            price: { priceAmount: 500 },
          },
        ],
      }),
    );

    expect(creditNote.kind).toBe('CreditNote');
    expect(creditNote.creditNoteLine.map((it) => it.lineExtensionAmount)).toEqual([
      EUR('2800.00'),
      EUR('-1500.00'),
    ]);
    expect(creditNote.taxTotal[0]?.taxAmount).toEqual(EUR('331.25'));
    expect(creditNote.legalMonetaryTotal).toEqual({
      chargeTotalAmount: EUR('25.00'),
      lineExtensionAmount: EUR('1300.00'),
      payableAmount: EUR('1656.25'),
      taxExclusiveAmount: EUR('1325.00'),
      taxInclusiveAmount: EUR('1656.25'),
    });
  });

  it('computes the amount of a credit note line allowance', () => {
    const lineCharge: LineAllowanceChargeInput = {
      baseAmount: '80.00',
      chargeIndicator: 'true',
      multiplierFactorNumeric: '12.5',
    };

    const creditNote = createCreditNote(
      creditNoteInput({
        creditNoteLine: [
          {
            allowanceCharge: [lineCharge],
            creditedQuantity: { unitCode: 'C62', value: 1 },
            id: '1',
            item: { classifiedTaxCategory: S25, name: 'item name' },
            price: { priceAmount: 80 },
          },
        ],
      }),
    );

    expect(creditNote.creditNoteLine[0]?.allowanceCharge?.[0]?.amount).toEqual(EUR('10.00'));
    expect(creditNote.creditNoteLine[0]?.lineExtensionAmount).toEqual(EUR('90.00'));
  });

  it('refuses a second tax total of a credit note with no tax amount', () => {
    expect(() =>
      createCreditNote(
        creditNoteInput({
          creditNoteLine: [
            {
              creditedQuantity: { unitCode: 'C62', value: 1 },
              id: '1',
              item: { classifiedTaxCategory: S25, name: 'item name' },
              price: { priceAmount: 80 },
            },
          ],
          taxCurrencyCode: 'SEK',
          taxTotal: [{ taxAmount: '20.00' }, {}],
        }),
      ),
    ).toThrow(
      new TypeError(
        'Tax total 2 has no taxAmount and none can be computed: the builder computes only the first tax total (the VAT total in the document currency, BT-110), so state taxAmount.',
      ),
    );
  });
});

describe('the built document satisfies BR-CO-10 to BR-CO-16', () => {
  // A reproducible pseudo random generator: a 32 bit linear congruential one.
  function random(seed: number): () => number {
    let state = seed;
    return () => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return state / 2147483648;
    };
  }

  const percents = ['25', '12.5', '0', undefined];

  // Builds an invoice out of pseudo random lines, allowances and charges.
  function randomInput(next: () => number): InvoiceInput {
    const lines = Array.from({ length: 1 + Math.floor(next() * 4) }, (_, index) => {
      const percent = percents[Math.floor(next() * percents.length)];
      const category = {
        id: percent === undefined ? ('O' as const) : ('S' as const),
        ...(percent === undefined ? {} : { percent }),
      };
      return line(
        String(index + 1),
        (next() * 20 - 5).toFixed(3),
        (next() * 500).toFixed(2),
        category,
        {
          allowanceCharge: [
            {
              amount: (next() * 10).toFixed(2),
              chargeIndicator: next() < 0.5 ? 'true' : 'false',
            },
          ],
          price: {
            baseQuantity: { value: 1 + Math.floor(next() * 3) },
            priceAmount: (next() * 500).toFixed(2),
          },
        },
      );
    });
    return invoiceInput({
      allowanceCharge: Array.from({ length: Math.floor(next() * 3) }, () => ({
        amount: (next() * 100).toFixed(2),
        chargeIndicator: next() < 0.5 ? 'true' : 'false',
        taxCategory: { id: 'S', percent: '25' },
      })),
      invoiceLine: lines,
      legalMonetaryTotal: { prepaidAmount: (next() * 50).toFixed(2) },
    });
  }

  it.each(Array.from({ length: 50 }, (_, index) => index + 1))('for seed %i', (seed) => {
    const next = random(seed);
    const invoice = createInvoice(randomInput(next));
    const total = invoice.legalMonetaryTotal;
    const value = (amount: Amount | undefined): Decimal =>
      amount === undefined ? Decimal.ZERO : Decimal.from(amount.value);
    const sum = (amounts: (Amount | undefined)[]): Decimal =>
      amounts.reduce<Decimal>((carry, amount) => carry.add(value(amount)), Decimal.ZERO);
    const documentAllowances = invoice.allowanceCharge ?? [];
    const of = (charge: boolean) =>
      documentAllowances.filter((it) => (it.chargeIndicator === 'true') === charge);

    // BR-CO-10 and BR-CO-11/12: the document totals are the sums of their parts.
    expect(value(total.lineExtensionAmount).toFixed(2)).toBe(
      sum(invoice.invoiceLine.map((it) => it.lineExtensionAmount)).toFixed(2),
    );
    expect(value(total.allowanceTotalAmount).toFixed(2)).toBe(
      sum(of(false).map((it) => it.amount)).toFixed(2),
    );
    expect(value(total.chargeTotalAmount).toFixed(2)).toBe(
      sum(of(true).map((it) => it.amount)).toFixed(2),
    );
    // BR-CO-13.
    expect(value(total.taxExclusiveAmount).toFixed(2)).toBe(
      value(total.lineExtensionAmount)
        .sub(value(total.allowanceTotalAmount))
        .add(value(total.chargeTotalAmount))
        .toFixed(2),
    );
    // BR-CO-14.
    expect(value(invoice.taxTotal[0]?.taxAmount).toFixed(2)).toBe(
      sum(invoice.taxTotal[0]?.taxSubtotal?.map((it) => it.taxAmount) ?? []).toFixed(2),
    );
    // BR-CO-15.
    expect(value(total.taxInclusiveAmount).toFixed(2)).toBe(
      value(total.taxExclusiveAmount).add(value(invoice.taxTotal[0]?.taxAmount)).toFixed(2),
    );
    // BR-CO-16.
    expect(value(total.payableAmount).toFixed(2)).toBe(
      value(total.taxInclusiveAmount)
        .sub(value(total.prepaidAmount))
        .add(value(total.payableRoundingAmount))
        .toFixed(2),
    );
    // BR-S-08: the taxable amount of a category is what the lines and the document level of
    // that category add up to.
    for (const subtotal of invoice.taxTotal[0]?.taxSubtotal ?? []) {
      const inCategory = (percent: string | undefined) =>
        percent === subtotal.taxCategory.percent && subtotal.taxCategory.id !== 'O';
      const lineNet = sum(
        invoice.invoiceLine
          .filter((it) => inCategory(it.item.classifiedTaxCategory.percent))
          .map((it) => it.lineExtensionAmount),
      );
      const charges = sum(
        of(true)
          .filter((it) => inCategory(it.taxCategory.percent))
          .map((it) => it.amount),
      );
      const allowances = sum(
        of(false)
          .filter((it) => inCategory(it.taxCategory.percent))
          .map((it) => it.amount),
      );
      const expected =
        subtotal.taxCategory.id === 'O'
          ? sum(
              invoice.invoiceLine
                .filter((it) => it.item.classifiedTaxCategory.id === 'O')
                .map((it) => it.lineExtensionAmount),
            )
          : lineNet.add(charges).sub(allowances);
      expect(subtotal.taxableAmount.value).toBe(expected.toFixed(2));
      expect(subtotal.taxAmount.value).toBe(
        subtotal.taxCategory.percent === undefined
          ? '0.00'
          : expected
              .mul(Decimal.from(subtotal.taxCategory.percent))
              .div(Decimal.from(100))
              .round(2)
              .toFixed(2),
      );
    }
  });
});
