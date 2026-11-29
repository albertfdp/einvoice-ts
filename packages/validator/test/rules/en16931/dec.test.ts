import type { UncheckedDocument } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';

/**
 * Applies several patches in turn.
 *
 * @param document - The document; not mutated.
 * @param entries - `[path, value]` pairs; `undefined` deletes.
 * @returns The patched copy.
 */
function patched<T extends UncheckedDocument>(
  document: T,
  entries: readonly (readonly [string, unknown])[],
): T {
  return entries.reduce((doc, [path, value]) => patch(doc, path, value), document);
}

/**
 * The mismatches between what the rules did with a document and what they should have done.
 *
 * @param document - The document.
 * @param expectations - What the rules should do.
 * @returns The mismatches; empty when every expectation holds.
 */
function judge(document: UncheckedDocument, expectations: readonly Expectation[]): string[] {
  return mismatches(validate(document), expectations);
}

const eur = (value: string) => ({ currencyId: 'EUR', value });

/**
 * The base invoice with a document level allowance and a line allowance and charge.
 *
 * @returns The invoice.
 */
const withAllowances = (): ReturnType<typeof baseInvoice> =>
  patched(baseInvoice(), [
    ['allowanceCharge[1]', { amount: eur('10'), baseAmount: eur('100'), chargeIndicator: 'false' }],
    [
      'invoiceLine[0].allowanceCharge[0]',
      { amount: eur('1'), baseAmount: eur('10'), chargeIndicator: 'false' },
    ],
    [
      'invoiceLine[0].allowanceCharge[1]',
      { amount: eur('1'), baseAmount: eur('10'), chargeIndicator: 'true' },
    ],
  ]);

describe('BR-DEC rules', () => {
  it('pass on the official base examples and on two-decimal amounts', () => {
    const expectations = [
      pass('BR-DEC-01'),
      pass('BR-DEC-02'),
      pass('BR-DEC-05'),
      pass('BR-DEC-06'),
      pass('BR-DEC-09'),
      pass('BR-DEC-10'),
      pass('BR-DEC-11'),
      pass('BR-DEC-12'),
      pass('BR-DEC-13'),
      pass('BR-DEC-14'),
      pass('BR-DEC-15'),
      pass('BR-DEC-16'),
      pass('BR-DEC-17'),
      pass('BR-DEC-18'),
      pass('BR-DEC-19'),
      pass('BR-DEC-20'),
      pass('BR-DEC-23'),
      pass('BR-DEC-24'),
      pass('BR-DEC-25'),
      pass('BR-DEC-27'),
      pass('BR-DEC-28'),
    ];

    expect(judge(baseInvoice(), expectations)).toEqual([]);
    expect(judge(baseCreditNote(), expectations)).toEqual([]);
    expect(judge(withAllowances(), expectations)).toEqual([]);
  });

  it('count fraction digits on the raw text: trailing zeros and whitespace count, empty text does not', () => {
    const cta = 'legalMonetaryTotal.chargeTotalAmount';

    expect(
      judge(patch(baseInvoice(), `${cta}.value`, '25.500'), [fail('BR-DEC-11', { at: cta })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), `${cta}.value`, '25.50'), [pass('BR-DEC-11')])).toEqual([]);
    expect(judge(patch(baseInvoice(), `${cta}.value`, '25.50 '), [fail('BR-DEC-11')])).toEqual([]);
    expect(judge(patch(baseInvoice(), `${cta}.value`, ''), [pass('BR-DEC-11')])).toEqual([]);
    expect(judge(patch(baseInvoice(), cta, {}), [pass('BR-DEC-11')])).toEqual([]);
  });

  it('BR-DEC-01/02/05/06: document level allowance and charge amounts', () => {
    expect(
      judge(
        patched(withAllowances(), [
          ['allowanceCharge[1].amount.value', '10.500'],
          ['allowanceCharge[1].baseAmount.value', '100.000'],
          ['allowanceCharge[0].amount.value', '25.001'],
          ['allowanceCharge[0].baseAmount', eur('1.123')],
        ]),
        [
          fail('BR-DEC-01', { at: 'allowanceCharge[1].amount' }),
          fail('BR-DEC-02', { at: 'allowanceCharge[1].baseAmount' }),
          fail('BR-DEC-05', { at: 'allowanceCharge[0].amount' }),
          fail('BR-DEC-06', { at: 'allowanceCharge[0].baseAmount' }),
        ],
      ),
    ).toEqual([]);
  });

  it('BR-DEC-09..18 (but 13 and 15): document totals', () => {
    const total = 'legalMonetaryTotal';

    expect(
      judge(
        patched(baseInvoice(), [
          [`${total}.lineExtensionAmount.value`, '1300.000'],
          [`${total}.allowanceTotalAmount`, eur('0.001')],
          [`${total}.chargeTotalAmount.value`, '25.000'],
          [`${total}.taxExclusiveAmount.value`, '1325.0000'],
          [`${total}.taxInclusiveAmount.value`, '1656.250'],
          [`${total}.prepaidAmount`, eur('0.000')],
          [`${total}.payableRoundingAmount`, eur('0.001')],
          [`${total}.payableAmount.value`, '1656.250'],
        ]),
        [
          fail('BR-DEC-09', { at: `${total}.lineExtensionAmount` }),
          fail('BR-DEC-10', { at: `${total}.allowanceTotalAmount` }),
          fail('BR-DEC-11', { at: `${total}.chargeTotalAmount` }),
          fail('BR-DEC-12', { at: `${total}.taxExclusiveAmount` }),
          fail('BR-DEC-14', { at: `${total}.taxInclusiveAmount` }),
          fail('BR-DEC-16', { at: `${total}.prepaidAmount` }),
          fail('BR-DEC-17', { at: `${total}.payableRoundingAmount` }),
          fail('BR-DEC-18', { at: `${total}.payableAmount` }),
        ],
      ),
    ).toEqual([]);
  });

  it('BR-DEC-13/15: never fail, because their predicate looks for the currency code under cbc:TaxAmount', () => {
    const document = patched(baseInvoice(), [
      ['taxCurrencyCode', 'SEK'],
      ['taxTotal[0].taxAmount.value', '331.250'],
      ['taxTotal[1]', { taxAmount: { currencyId: 'SEK', value: '3000.123' } }],
    ]);

    expect(judge(document, [pass('BR-DEC-13'), pass('BR-DEC-15')])).toEqual([]);
  });

  it('BR-DEC-19/20: VAT breakdown amounts', () => {
    expect(
      judge(
        patched(baseInvoice(), [
          ['taxTotal[0].taxSubtotal[0].taxableAmount.value', '1325.001'],
          ['taxTotal[0].taxSubtotal[0].taxAmount.value', '331.250'],
        ]),
        [
          fail('BR-DEC-19', { at: 'taxTotal[0].taxSubtotal[0].taxableAmount' }),
          fail('BR-DEC-20', { at: 'taxTotal[0].taxSubtotal[0].taxAmount' }),
        ],
      ),
    ).toEqual([]);
  });

  it('BR-DEC-23..28: line net amounts and line allowance and charge amounts', () => {
    const line = 'invoiceLine[0]';

    expect(
      judge(
        patched(withAllowances(), [
          [`${line}.lineExtensionAmount.value`, '2800.001'],
          [`${line}.allowanceCharge[0].amount.value`, '1.000'],
          [`${line}.allowanceCharge[0].baseAmount.value`, '10.000'],
          [`${line}.allowanceCharge[1].amount.value`, '1.000'],
          [`${line}.allowanceCharge[1].baseAmount.value`, '10.000'],
        ]),
        [
          fail('BR-DEC-23', { at: `${line}.lineExtensionAmount` }),
          fail('BR-DEC-24', { at: `${line}.allowanceCharge[0].amount` }),
          fail('BR-DEC-25', { at: `${line}.allowanceCharge[0].baseAmount` }),
          fail('BR-DEC-27', { at: `${line}.allowanceCharge[1].amount` }),
          fail('BR-DEC-28', { at: `${line}.allowanceCharge[1].baseAmount` }),
        ],
      ),
    ).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'creditNoteLine[1].lineExtensionAmount.value', '-1500.000'), [
        fail('BR-DEC-23', { at: 'creditNoteLine[1].lineExtensionAmount' }),
      ]),
    ).toEqual([]);
  });
});
