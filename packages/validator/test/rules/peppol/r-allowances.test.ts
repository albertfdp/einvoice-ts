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
import { PEPPOL } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const eur = (value: string) => ({ currencyId: 'EUR', value });

/**
 * The base invoice with one document level allowance or charge.
 *
 * @param fields - The allowance's elements; an allowance by default.
 * @returns The invoice.
 */
const withDocCharge = (fields: Readonly<Record<string, unknown>>): UncheckedDocument =>
  patch(invoice, 'allowanceCharge', [{ chargeIndicator: 'false', ...fields }]);

/**
 * The base invoice with one allowance or charge on its first line.
 *
 * @param fields - The allowance's elements; an allowance by default.
 * @returns The invoice.
 */
const withLineCharge = (fields: Readonly<Record<string, unknown>>): UncheckedDocument =>
  patch(invoice, 'invoiceLine[0].allowanceCharge', [{ chargeIndicator: 'false', ...fields }]);

/**
 * The base invoice with a price allowance on its first line (price 400).
 *
 * @param fields - The allowance's elements.
 * @returns The invoice.
 */
const withPriceAllowance = (fields: Readonly<Record<string, unknown>>): UncheckedDocument =>
  patch(invoice, 'invoiceLine[0].price.allowanceCharge', fields);

const percentage = { baseAmount: eur('250'), multiplierFactorNumeric: '10' };

const r040: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: no percentage',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25') }),
    expectations: [
      pass('PEPPOL-EN16931-R040'),
      pass('PEPPOL-EN16931-R041'),
      pass('PEPPOL-EN16931-R042'),
    ],
    name: 'R040: amount = base amount * percentage / 100',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25.02') }),
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: a difference of 0.02 is tolerated (above)',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('24.98') }),
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: a difference of 0.02 is tolerated (below)',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25.03') }),
    expectations: [fail('PEPPOL-EN16931-R040', { at: 'allowanceCharge[0].amount' })],
    name: 'R040: a difference of 0.03 is not',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('24.97') }),
    expectations: [fail('PEPPOL-EN16931-R040', { at: 'allowanceCharge[0].amount' })],
    name: 'R040: a difference of -0.03 is not',
  },
  {
    document: withDocCharge(percentage),
    expectations: [fail('PEPPOL-EN16931-R040', { at: 'allowanceCharge[0].amount' })],
    name: 'R040: a missing amount counts as zero',
  },
  {
    document: withDocCharge({ baseAmount: eur('250'), multiplierFactorNumeric: '0' }),
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: a zero percentage and no amount',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25'), baseAmount: eur('abc') }),
    expectations: [pass('PEPPOL-EN16931-R040'), fail('EINV-XSD-LEXICAL')],
    name: 'R040: a base amount that is not a decimal is left to the lexical pre-pass',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25'), multiplierFactorNumeric: 'ten' }),
    expectations: [pass('PEPPOL-EN16931-R040'), fail('EINV-XSD-LEXICAL')],
    name: 'R040: a percentage that is not a decimal is left to the lexical pre-pass',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('x') }),
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: an amount that is not a decimal is left to the datatype rules',
  },
  {
    document: withLineCharge({
      amount: eur('50.03'),
      baseAmount: eur('100'),
      multiplierFactorNumeric: '50',
    }),
    expectations: [fail('PEPPOL-EN16931-R040', { at: 'invoiceLine[0].allowanceCharge[0].amount' })],
    name: 'R040: a line allowance',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].allowanceCharge', [
      {
        amount: eur('1'),
        baseAmount: eur('100'),
        chargeIndicator: 'true',
        multiplierFactorNumeric: '2',
      },
    ]),
    expectations: [
      fail('PEPPOL-EN16931-R040', { at: 'creditNoteLine[1].allowanceCharge[0].amount' }),
    ],
    name: 'R040: a credit note line charge',
  },
  {
    document: withPriceAllowance({
      amount: eur('1'),
      baseAmount: eur('500'),
      chargeIndicator: 'false',
      multiplierFactorNumeric: '10',
    }),
    expectations: [pass('PEPPOL-EN16931-R040')],
    name: 'R040: price allowances are not in the context',
  },
];

const r041r042: readonly Case[] = [
  {
    document: withDocCharge({ amount: eur('25'), multiplierFactorNumeric: '10' }),
    expectations: [fail('PEPPOL-EN16931-R041', { at: 'allowanceCharge[0]' })],
    name: 'R041: a percentage without a base amount',
  },
  {
    document: withLineCharge({ amount: eur('25'), multiplierFactorNumeric: '10' }),
    expectations: [fail('PEPPOL-EN16931-R041', { at: 'invoiceLine[0].allowanceCharge[0]' })],
    name: 'R041: a line percentage without a base amount',
  },
  {
    document: withDocCharge({ amount: eur('25'), baseAmount: eur('250') }),
    expectations: [
      pass('PEPPOL-EN16931-R041'),
      fail('PEPPOL-EN16931-R042', { at: 'allowanceCharge[0]' }),
    ],
    name: 'R042: a base amount without a percentage',
  },
  {
    document: withDocCharge({ amount: eur('25') }),
    expectations: [pass('PEPPOL-EN16931-R041'), pass('PEPPOL-EN16931-R042')],
    name: 'R041/R042: neither a percentage nor a base amount',
  },
];

const r043: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R043')],
    name: 'R043: true',
  },
  {
    document: withDocCharge({ amount: eur('25'), chargeIndicator: '0' }),
    expectations: [fail('PEPPOL-EN16931-R043', { at: 'allowanceCharge[0].chargeIndicator' })],
    name: 'R043: 0 is a boolean but not a Peppol indicator',
  },
  {
    document: withDocCharge({ amount: eur('25'), chargeIndicator: ' false\n' }),
    expectations: [pass('PEPPOL-EN16931-R043')],
    name: 'R043: the indicator is normalized',
  },
  {
    document: withDocCharge({ amount: eur('25'), chargeIndicator: undefined }),
    expectations: [fail('PEPPOL-EN16931-R043', { at: 'allowanceCharge[0].chargeIndicator' })],
    name: 'R043: no indicator',
  },
  {
    document: withLineCharge({ amount: eur('25'), chargeIndicator: 'TRUE' }),
    expectations: [
      fail('PEPPOL-EN16931-R043', { at: 'invoiceLine[0].allowanceCharge[0].chargeIndicator' }),
      fail('EINV-XSD-LEXICAL', { at: 'invoiceLine[0].allowanceCharge[0].chargeIndicator' }),
      pass('PEPPOL-EN16931-R120'),
    ],
    name: 'R043: a line indicator is case sensitive, and reads the text the XSD rejects',
  },
  {
    document: withDocCharge({ ...percentage, amount: eur('25'), chargeIndicator: '1' }),
    expectations: [fail('PEPPOL-EN16931-R043', { at: 'allowanceCharge[0].chargeIndicator' })],
    name: 'R043: with a percentage and a base amount',
  },
  {
    document: withDocCharge({
      amount: eur('25'),
      chargeIndicator: '0',
      multiplierFactorNumeric: '10',
    }),
    expectations: [pass('PEPPOL-EN16931-R043'), fail('PEPPOL-EN16931-R041')],
    name: 'R043: not evaluated where R041 matched first in the pattern',
  },
  {
    document: withDocCharge({ amount: eur('25'), baseAmount: eur('250'), chargeIndicator: '0' }),
    expectations: [pass('PEPPOL-EN16931-R043'), fail('PEPPOL-EN16931-R042')],
    name: 'R043: not evaluated where R042 matched first in the pattern',
  },
];

const priceAllowance = { amount: eur('100'), baseAmount: eur('500'), chargeIndicator: 'false' };

const r044r046: readonly Case[] = [
  {
    document: withPriceAllowance(priceAllowance),
    expectations: [pass('PEPPOL-EN16931-R044'), pass('PEPPOL-EN16931-R046')],
    name: 'R044/R046: a price discount from the gross price',
  },
  {
    document: withPriceAllowance({ ...priceAllowance, chargeIndicator: ' false ' }),
    expectations: [pass('PEPPOL-EN16931-R044')],
    name: 'R044: the indicator is normalized',
  },
  {
    document: withPriceAllowance({ ...priceAllowance, chargeIndicator: 'true' }),
    expectations: [
      fail('PEPPOL-EN16931-R044', { at: 'invoiceLine[0].price.allowanceCharge.chargeIndicator' }),
    ],
    name: 'R044: a charge on price level',
  },
  {
    document: withPriceAllowance({ amount: eur('100'), baseAmount: eur('500') }),
    expectations: [
      fail('PEPPOL-EN16931-R044', { at: 'invoiceLine[0].price.allowanceCharge.chargeIndicator' }),
    ],
    name: 'R044: no indicator',
  },
  {
    document: withPriceAllowance({
      ...priceAllowance,
      amount: eur('100.0'),
      baseAmount: eur('500.00'),
    }),
    expectations: [pass('PEPPOL-EN16931-R046')],
    name: 'R046: decimals compare by value',
  },
  {
    document: withPriceAllowance({ ...priceAllowance, baseAmount: eur('501') }),
    expectations: [fail('PEPPOL-EN16931-R046', { at: 'invoiceLine[0].price.allowanceCharge' })],
    name: 'R046: the net price is not gross price minus discount',
  },
  {
    document: withPriceAllowance({ amount: eur('100'), chargeIndicator: 'false' }),
    expectations: [pass('PEPPOL-EN16931-R046')],
    name: 'R046: no gross price',
  },
  {
    document: withPriceAllowance({ baseAmount: eur('400'), chargeIndicator: 'false' }),
    expectations: [fail('PEPPOL-EN16931-R046', { at: 'invoiceLine[0].price.allowanceCharge' })],
    name: 'R046: a gross price without a discount amount',
  },
  {
    document: patch(
      withPriceAllowance(priceAllowance),
      'invoiceLine[0].price.priceAmount',
      undefined,
    ),
    expectations: [fail('PEPPOL-EN16931-R046', { at: 'invoiceLine[0].price.allowanceCharge' })],
    name: 'R046: a gross price without a net price',
  },
  {
    document: withPriceAllowance({ ...priceAllowance, baseAmount: eur('x') }),
    expectations: [pass('PEPPOL-EN16931-R046')],
    name: 'R046: a gross price that is not a decimal is left to the datatype rules',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].price.allowanceCharge', {
      ...priceAllowance,
      amount: eur('99'),
    }),
    expectations: [fail('PEPPOL-EN16931-R046', { at: 'creditNoteLine[0].price.allowanceCharge' })],
    name: 'R046: a credit note line',
  },
];

describe('Peppol allowance and charge rules', () => {
  it.each([...r040, ...r041r042, ...r043, ...r044r046])('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
  });
});
