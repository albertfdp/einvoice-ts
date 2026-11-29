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

/** The first line of the base invoice: 7 DAY at 400, net amount 2800. */
const LINE = 'invoiceLine[0]';

/**
 * The base invoice with allowances and charges on its first line.
 *
 * @param charges - `[chargeIndicator, amount]` pairs.
 * @returns The invoice.
 */
const withLineCharges = (charges: readonly (readonly [string, string])[]): UncheckedDocument =>
  patch(
    invoice,
    `${LINE}.allowanceCharge`,
    charges.map(([chargeIndicator, amount]) => ({ amount: eur(amount), chargeIndicator })),
  );

/**
 * A document with a document level and a first line invoice period.
 *
 * @param document - The document.
 * @param line - The line's `cac:InvoiceLine`/`cac:CreditNoteLine` property.
 * @param documentPeriod - The document period.
 * @param linePeriod - The line period.
 * @returns The patched copy.
 */
function withPeriods<T extends object>(
  document: T,
  line: string,
  documentPeriod: Readonly<Record<string, string>>,
  linePeriod: Readonly<Record<string, string>>,
): T {
  return patch(
    patch(document, 'invoicePeriod', documentPeriod),
    `${line}.invoicePeriod`,
    linePeriod,
  );
}

const NOVEMBER = { endDate: '2017-11-30', startDate: '2017-11-01' };

const r100r101: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R100'), pass('PEPPOL-EN16931-R101')],
    name: 'R100/R101: no invoiced object',
  },
  {
    document: patch(invoice, `${LINE}.documentReference`, { documentTypeCode: '130' }),
    expectations: [pass('PEPPOL-EN16931-R100'), pass('PEPPOL-EN16931-R101')],
    name: 'R100/R101: one invoiced object',
  },
  {
    document: patch(invoice, `${LINE}.documentReference`, [
      { documentTypeCode: '130' },
      { documentTypeCode: '130' },
    ]),
    expectations: [fail('PEPPOL-EN16931-R100', { at: LINE }), pass('PEPPOL-EN16931-R101')],
    name: 'R100: two invoiced objects on a line (a repeated reference)',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].documentReference', {
      documentTypeCode: '122',
    }),
    expectations: [fail('PEPPOL-EN16931-R101', { at: 'creditNoteLine[1].documentReference' })],
    name: 'R101: a document reference that is not an invoiced object',
  },
  {
    document: patch(invoice, `${LINE}.documentReference`, { id: { value: 'ABC' } }),
    expectations: [fail('PEPPOL-EN16931-R101', { at: `${LINE}.documentReference` })],
    name: 'R101: a document reference without a type code',
  },
  {
    document: patch(invoice, `${LINE}.documentReference`, [
      { documentTypeCode: '122' },
      { documentTypeCode: '130' },
    ]),
    expectations: [pass('PEPPOL-EN16931-R101')],
    name: 'R101: one of the repeated references is an invoiced object',
  },
];

const r110r111: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R110'), pass('PEPPOL-EN16931-R111')],
    name: 'R110/R111: no periods',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, NOVEMBER),
    expectations: [pass('PEPPOL-EN16931-R110'), pass('PEPPOL-EN16931-R111')],
    name: 'R110/R111: the line period is the invoice period',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, {
      endDate: '2017-11-30',
      startDate: '2017-10-31',
    }),
    expectations: [
      fail('PEPPOL-EN16931-R110', { at: `${LINE}.invoicePeriod.startDate` }),
      pass('PEPPOL-EN16931-R111'),
    ],
    name: 'R110: a line period starting before the invoice period',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, {
      endDate: '2017-12-01',
      startDate: '2017-11-01',
    }),
    expectations: [
      pass('PEPPOL-EN16931-R110'),
      fail('PEPPOL-EN16931-R111', { at: `${LINE}.invoicePeriod.endDate` }),
    ],
    name: 'R111: a line period ending after the invoice period',
  },
  {
    document: withPeriods(invoice, LINE, { endDate: '2017-11-30' }, { startDate: '2017-10-01' }),
    expectations: [pass('PEPPOL-EN16931-R110')],
    name: 'R110: no invoice period start date, no context',
  },
  {
    document: withPeriods(invoice, LINE, { startDate: '2017-11-01' }, { endDate: '2017-12-31' }),
    expectations: [pass('PEPPOL-EN16931-R111')],
    name: 'R111: no invoice period end date, no context',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, { startDate: '2017-11-01+01:00' }),
    expectations: [fail('PEPPOL-EN16931-R110', { at: `${LINE}.invoicePeriod.startDate` })],
    name: 'R110: dates compare by their starting instant',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, {
      endDate: '2017-12-32',
      startDate: '2017-10-32',
    }),
    expectations: [pass('PEPPOL-EN16931-R110'), pass('PEPPOL-EN16931-R111')],
    name: 'R110/R111: a date the cast rejects is left to the format rule',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, { startDate: '' }),
    expectations: [fail('PEPPOL-EN16931-R110', { at: `${LINE}.invoicePeriod.startDate` })],
    name: 'R110: an empty start date is an empty sequence, so the comparison fails',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, { startDate: ' ' }),
    expectations: [pass('PEPPOL-EN16931-R110')],
    name: 'R110: a whitespace-only start date is a cast error, left to the format rule',
  },
  {
    document: withPeriods(creditNote, 'creditNoteLine[0]', NOVEMBER, { endDate: '' }),
    expectations: [fail('PEPPOL-EN16931-R111', { at: 'creditNoteLine[0].invoicePeriod.endDate' })],
    name: 'R111: an empty end date is an empty sequence, so the comparison fails',
  },
  {
    document: withPeriods(invoice, LINE, NOVEMBER, { endDate: '\n' }),
    expectations: [pass('PEPPOL-EN16931-R111')],
    name: 'R111: a whitespace-only end date is a cast error, left to the format rule',
  },
  {
    document: withPeriods(creditNote, 'creditNoteLine[1]', NOVEMBER, {
      endDate: '2017-12-01',
      startDate: '2017-10-31',
    }),
    expectations: [
      fail('PEPPOL-EN16931-R110', { at: 'creditNoteLine[1].invoicePeriod.startDate' }),
      fail('PEPPOL-EN16931-R111', { at: 'creditNoteLine[1].invoicePeriod.endDate' }),
    ],
    name: 'R110/R111: a credit note line',
  },
];

const r120: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: quantity * price, also for a negative quantity',
  },
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: credit note lines',
  },
  {
    document: patch(invoice, `${LINE}.lineExtensionAmount.value`, '2800.02'),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: a difference of 0.02 is tolerated',
  },
  {
    document: patch(invoice, `${LINE}.lineExtensionAmount.value`, '2800.03'),
    expectations: [fail('PEPPOL-EN16931-R120', { at: `${LINE}.lineExtensionAmount` })],
    name: 'R120: a difference of 0.03 is not',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].lineExtensionAmount.value', '-1499.97'),
    expectations: [fail('PEPPOL-EN16931-R120', { at: 'creditNoteLine[1].lineExtensionAmount' })],
    name: 'R120: a credit note line',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'DAY', value: '2' }),
    expectations: [fail('PEPPOL-EN16931-R120', { at: `${LINE}.lineExtensionAmount` })],
    name: 'R120: the price is per base quantity',
  },
  {
    document: patch(
      patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'DAY', value: '2' }),
      `${LINE}.lineExtensionAmount.value`,
      '1400',
    ),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: quantity * (price / base quantity)',
  },
  {
    document: patch(
      patch(
        patch(invoice, `${LINE}.price.baseQuantity`, { value: '3' }),
        `${LINE}.price.priceAmount.value`,
        '10',
      ),
      `${LINE}.lineExtensionAmount.value`,
      // Multiplying first gives 70 / 3 = 23.333333333333333333, exactly 0.02 away: a pass.
      '23.353333333333333333',
    ),
    expectations: [fail('PEPPOL-EN16931-R120', { at: `${LINE}.lineExtensionAmount` })],
    name: 'R120: the division comes first (7 * 3.333333333333333333 = 23.333333333333333331)',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { value: '0' }),
    expectations: [pass('PEPPOL-EN16931-R120'), fail('PEPPOL-EN16931-R121')],
    name: 'R120: a zero base quantity counts as one',
  },
  {
    document: patch(
      withLineCharges([
        ['false', '100'],
        ['true', '50'],
      ]),
      `${LINE}.lineExtensionAmount.value`,
      '2750',
    ),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: plus charges, minus allowances',
  },
  {
    document: patch(
      withLineCharges([['false', '0.025']]),
      `${LINE}.lineExtensionAmount.value`,
      '2799.95',
    ),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: allowances are rounded to two decimals, halves up (0.025 -> 0.03)',
  },
  {
    document: withLineCharges([['true', '-0.025']]),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: charges are rounded toward positive infinity on a half (-0.025 -> -0.02)',
  },
  {
    document: patch(withLineCharges([['1', '100']]), `${LINE}.lineExtensionAmount.value`, '2900'),
    expectations: [fail('PEPPOL-EN16931-R120', { at: `${LINE}.lineExtensionAmount` })],
    name: 'R120: an indicator that is not a literal selects neither',
  },
  {
    document: patch(invoice, `${LINE}.allowanceCharge`, [{ chargeIndicator: 'false' }]),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: an allowance without an amount contributes nothing',
  },
  {
    document: patch(
      patch(invoice, `${LINE}.invoicedQuantity`, undefined),
      `${LINE}.lineExtensionAmount.value`,
      '400',
    ),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: a missing quantity counts as one',
  },
  {
    document: patch(
      patch(invoice, `${LINE}.price`, undefined),
      `${LINE}.lineExtensionAmount.value`,
      '0',
    ),
    expectations: [pass('PEPPOL-EN16931-R120')],
    name: 'R120: a missing price counts as zero',
  },
  {
    document: patch(invoice, `${LINE}.lineExtensionAmount`, undefined),
    expectations: [fail('PEPPOL-EN16931-R120', { at: `${LINE}.lineExtensionAmount` })],
    name: 'R120: a missing net amount counts as zero',
  },
  {
    document: patch(invoice, `${LINE}.price.priceAmount.value`, 'abc'),
    expectations: [
      pass('PEPPOL-EN16931-R120'),
      fail('EINV-XSD-LEXICAL', { at: `${LINE}.price.priceAmount` }),
    ],
    name: 'R120: a price that is not a decimal is left to the lexical pre-pass',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { value: 'one' }),
    expectations: [
      pass('PEPPOL-EN16931-R120'),
      pass('PEPPOL-EN16931-R121'),
      fail('EINV-XSD-LEXICAL', { at: `${LINE}.price.baseQuantity` }),
    ],
    name: 'R120/R121: a base quantity that is not a decimal is left to the lexical pre-pass',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'DAY' }),
    expectations: [pass('PEPPOL-EN16931-R120'), pass('PEPPOL-EN16931-R121')],
    name: 'R120/R121: a base quantity without a value counts as absent',
  },
  {
    document: withLineCharges([['false', '1,00']]),
    expectations: [pass('PEPPOL-EN16931-R120'), fail('EINV-XSD-LEXICAL')],
    name: 'R120: an allowance amount that is not a decimal is left to the lexical pre-pass',
  },
];

const r121r130: readonly Case[] = [
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'DAY', value: '1' }),
    expectations: [pass('PEPPOL-EN16931-R121'), pass('PEPPOL-EN16931-R130')],
    name: 'R121/R130: a base quantity of one day',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { value: '-1' }),
    expectations: [fail('PEPPOL-EN16931-R121', { at: `${LINE}.price.baseQuantity` })],
    name: 'R121: a negative base quantity',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'HUR', value: '1' }),
    expectations: [fail('PEPPOL-EN16931-R130', { at: `${LINE}.price.baseQuantity.unitCode` })],
    name: 'R130: a base quantity in another unit',
  },
  {
    document: patch(creditNote, 'creditNoteLine[1].price.baseQuantity', {
      unitCode: 'HUR',
      value: '1',
    }),
    expectations: [
      fail('PEPPOL-EN16931-R130', { at: 'creditNoteLine[1].price.baseQuantity.unitCode' }),
    ],
    name: 'R130: a credit note line',
  },
  {
    document: patch(
      patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'HUR', value: '1' }),
      `${LINE}.invoicedQuantity`,
      undefined,
    ),
    expectations: [pass('PEPPOL-EN16931-R130')],
    name: 'R130: no quantity to compare with',
  },
  {
    document: patch(
      patch(invoice, `${LINE}.price.baseQuantity`, { unitCode: 'DAY', value: '1' }),
      `${LINE}.invoicedQuantity.unitCode`,
      undefined,
    ),
    expectations: [fail('PEPPOL-EN16931-R130', { at: `${LINE}.price.baseQuantity.unitCode` })],
    name: 'R130: a quantity without a unit',
  },
  {
    document: patch(invoice, `${LINE}.price.baseQuantity`, { value: '1' }),
    expectations: [pass('PEPPOL-EN16931-R130')],
    name: 'R130: a base quantity without a unit is not in the context',
  },
];

describe('Peppol line rules', () => {
  it.each([...r100r101, ...r110r111, ...r120, ...r121r130])(
    '$name',
    ({ document, expectations }) => {
      expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
    },
  );

  it('R121: reports the line as the context, as the Schematron does, and the base quantity as the location', () => {
    const result = validate(
      patch(creditNote, 'creditNoteLine[0].price.baseQuantity', { value: '0' }),
      {
        ruleset: PEPPOL,
      },
    );

    expect(result.issues.find((issue) => issue.id === 'PEPPOL-EN16931-R121')).toMatchObject({
      contextPath: ['creditNoteLine', 0],
      contextXPath: '/ubl:CreditNote/cac:CreditNoteLine[1]',
      path: ['creditNoteLine', 0, 'price', 'baseQuantity'],
      xpath: '/ubl:CreditNote/cac:CreditNoteLine[1]/cac:Price/cbc:BaseQuantity',
    });
  });
});
