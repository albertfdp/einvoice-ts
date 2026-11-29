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
import { EN16931 } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const LINE_IDS = [
  'BR-21',
  'BR-22',
  'BR-23',
  'BR-24',
  'BR-25',
  'BR-26',
  'BR-27',
  'BR-28',
  'BR-30',
  'BR-54',
  'BR-64',
  'BR-65',
];

/** Every optional line part the line rules look at, valid. */
const detailed = patch(
  patch(
    patch(invoice, 'invoiceLine[0].invoicePeriod', {
      endDate: '2017-11-30',
      startDate: '2017-11-01',
    }),
    'invoiceLine[0].price.allowanceCharge',
    {
      amount: { currencyId: 'EUR', value: '10' },
      baseAmount: { currencyId: 'EUR', value: '410' },
      chargeIndicator: 'false',
    },
  ),
  'invoiceLine[0].item.additionalItemProperty',
  [{ name: 'Colour', value: 'Black' }],
);

/**
 * The base invoice with one price amount replaced.
 *
 * @param value - The amount's text.
 * @returns The invoice.
 */
const withPrice = (value: string): UncheckedDocument =>
  patch(invoice, 'invoiceLine[0].price.priceAmount.value', value);

/**
 * The detailed invoice with one price base amount replaced.
 *
 * @param value - The amount's text.
 * @returns The invoice.
 */
const withBaseAmount = (value: string): UncheckedDocument =>
  patch(detailed, 'invoiceLine[0].price.allowanceCharge.baseAmount.value', value);

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: LINE_IDS.map((id) => pass(id)),
    name: 'the base invoice passes every line rule',
  },
  {
    document: creditNote,
    expectations: LINE_IDS.map((id) => pass(id)),
    name: 'the base credit note passes every line rule',
  },
  {
    document: detailed,
    expectations: LINE_IDS.map((id) => pass(id)),
    name: 'a line with a period, a price allowance and item attributes passes',
  },
  {
    document: patch(invoice, 'invoiceLine[1].id', ' '),
    expectations: [fail('BR-21', { at: 'invoiceLine[1].id' })],
    name: 'BR-21: a blank invoice line identifier',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].id', undefined),
    expectations: [fail('BR-21', { at: 'creditNoteLine[0].id' })],
    name: 'BR-21: no credit note line identifier',
  },
  {
    document: patch(invoice, 'invoiceLine[0].invoicedQuantity', undefined),
    expectations: [
      fail('BR-22', { at: 'invoiceLine[0].invoicedQuantity' }),
      fail('BR-23', { at: 'invoiceLine[0].invoicedQuantity.unitCode' }),
    ],
    name: 'BR-22, BR-23: no invoiced quantity',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].creditedQuantity', undefined),
    expectations: [
      fail('BR-22', { at: 'creditNoteLine[1].creditedQuantity' }),
      fail('BR-23', { at: 'creditNoteLine[1].creditedQuantity.unitCode' }),
    ],
    name: 'BR-22, BR-23: no credited quantity',
  },
  {
    document: patch(invoice, 'invoiceLine[0].invoicedQuantity', { value: '7' }),
    expectations: [
      pass('BR-22'),
      fail('BR-23', { at: 'invoiceLine[0].invoicedQuantity.unitCode' }),
    ],
    name: 'BR-23: an invoiced quantity without a unit',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].creditedQuantity.unitCode', ''),
    expectations: [pass('BR-23')],
    name: 'BR-23: an empty unit code attribute still exists',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].lineExtensionAmount', undefined),
    expectations: [fail('BR-24', { at: 'creditNoteLine[0].lineExtensionAmount' })],
    name: 'BR-24: no line net amount',
  },
  {
    document: patch(invoice, 'invoiceLine[1].item.name', '\n'),
    expectations: [fail('BR-25', { at: 'invoiceLine[1].item.name' })],
    name: 'BR-25: a blank item name',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].item', undefined),
    expectations: [fail('BR-25', { at: 'creditNoteLine[0].item.name' })],
    name: 'BR-25: no item',
  },
  {
    document: patch(invoice, 'invoiceLine[0].price', undefined),
    expectations: [
      fail('BR-26', { at: 'invoiceLine[0].price.priceAmount' }),
      fail('BR-27', { at: 'invoiceLine[0].price.priceAmount' }),
      pass('BR-28'),
    ],
    name: 'BR-26, BR-27: no price, so the comparison with zero is false',
  },
  {
    document: withPrice('-1'),
    expectations: [pass('BR-26'), fail('BR-27', { at: 'invoiceLine[0].price.priceAmount' })],
    name: 'BR-27: a negative item net price',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].price.priceAmount.value', '-0.01'),
    expectations: [fail('BR-27', { at: 'creditNoteLine[1].price.priceAmount' })],
    name: 'BR-27: a negative credit note item net price',
  },
  {
    document: withPrice('0.00'),
    expectations: [pass('BR-27')],
    name: 'BR-27: a zero item net price',
  },
  {
    document: withPrice(' 5 '),
    expectations: [pass('BR-27')],
    name: 'BR-27: surrounding whitespace is collapsed by the cast',
  },
  {
    document: withPrice('abc'),
    expectations: [
      pass('BR-27'),
      fail('EINV-XSD-LEXICAL', { at: 'invoiceLine[0].price.priceAmount' }),
    ],
    name: 'BR-27: a price that is not a number is left to the lexical pre-pass',
  },
  {
    document: withBaseAmount('-1'),
    expectations: [fail('BR-28', { at: 'invoiceLine[0].price.allowanceCharge.baseAmount' })],
    name: 'BR-28: a negative item gross price',
  },
  {
    document: withBaseAmount('0'),
    expectations: [pass('BR-28')],
    name: 'BR-28: a zero item gross price',
  },
  {
    document: withBaseAmount('-'),
    expectations: [
      pass('BR-28'),
      fail('EINV-XSD-LEXICAL', { at: 'invoiceLine[0].price.allowanceCharge.baseAmount' }),
    ],
    name: 'BR-28: a gross price that is not a number is left to the lexical pre-pass',
  },
  {
    document: patch(detailed, 'invoiceLine[0].price.allowanceCharge.baseAmount', undefined),
    expectations: [pass('BR-28')],
    name: 'BR-28: a price allowance without a gross price',
  },
  {
    document: patch(detailed, 'invoiceLine[0].invoicePeriod.endDate', '2017-10-31'),
    expectations: [fail('BR-30', { at: 'invoiceLine[0].invoicePeriod.endDate' }), pass('BR-29')],
    name: 'BR-30: a line period ending before it starts (BR-29 is the document period only)',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].invoicePeriod', {
      endDate: '2017-11-01',
      startDate: '2017-11-02+00:00',
    }),
    expectations: [fail('BR-30', { at: 'creditNoteLine[1].invoicePeriod.endDate' })],
    name: 'BR-30: a credit note line period ending before it starts',
  },
  {
    document: patch(invoice, 'invoiceLine[1].invoicePeriod', { endDate: '2017-10-01' }),
    expectations: [pass('BR-30')],
    name: 'BR-30: a line period with an end date only',
  },
  {
    document: patch(invoice, 'invoicePeriod', { endDate: '2017-10-01', startDate: '2017-11-01' }),
    expectations: [pass('BR-30'), fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-30: the document period is not a line period',
  },
  {
    document: patch(detailed, 'invoiceLine[0].item.additionalItemProperty[1]', { name: 'Size' }),
    expectations: [fail('BR-54', { at: 'invoiceLine[0].item.additionalItemProperty[1].value' })],
    name: 'BR-54: an item attribute without a value',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].item.additionalItemProperty', [
      { name: '', value: '' },
      { value: 'Black' },
    ]),
    expectations: [fail('BR-54', { at: 'creditNoteLine[1].item.additionalItemProperty[1].name' })],
    name: 'BR-54: an item attribute without a name (empty ones exist)',
  },
  {
    document: patch(invoice, 'invoiceLine[1].item.standardItemIdentification.id', { value: '1' }),
    expectations: [
      fail('BR-64', { at: 'invoiceLine[1].item.standardItemIdentification.id.schemeId' }),
    ],
    name: 'BR-64: an item standard identifier without a scheme',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].item.standardItemIdentification', {}),
    expectations: [pass('BR-64')],
    name: 'BR-64: no item standard identifier, so no context',
  },
  {
    document: patch(
      creditNote,
      'creditNoteLine[0].item.commodityClassification[1].itemClassificationCode',
      { value: '09348023' },
    ),
    expectations: [
      fail('BR-65', {
        at: 'creditNoteLine[0].item.commodityClassification[1].itemClassificationCode.listId',
      }),
    ],
    name: 'BR-65: an item classification without a scheme',
  },
  {
    document: patch(invoice, 'invoiceLine[0].item.commodityClassification', [{}]),
    expectations: [pass('BR-65')],
    name: 'BR-65: a classification without a code, so no context',
  },
];

describe('EN 16931 core rules: lines', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: EN16931 }), expectations)).toEqual([]);
  });
});
