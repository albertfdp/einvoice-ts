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

const PAYMENT_IDS = ['BR-49', 'BR-50', 'BR-51', 'BR-61'];

/**
 * The base invoice with one payment means replaced.
 *
 * @param means - The payment means.
 * @returns The invoice.
 */
const withMeans = (means: object): UncheckedDocument => patch(invoice, 'paymentMeans', [means]);

/**
 * The base invoice paid by card, with a given primary account number.
 *
 * @param pan - The primary account number.
 * @returns The invoice.
 */
const withCard = (pan: string): UncheckedDocument =>
  withMeans({
    cardAccount: { networkId: 'VISA', primaryAccountNumberId: pan },
    paymentMeansCode: { value: '48' },
  });

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: PAYMENT_IDS.map((id) => pass(id)),
    name: 'the base invoice passes every payment rule',
  },
  {
    document: creditNote,
    expectations: PAYMENT_IDS.map((id) => pass(id)),
    name: 'the base credit note passes every payment rule',
  },
  {
    document: patch(invoice, 'paymentMeans[0].paymentMeansCode', undefined),
    expectations: [fail('BR-49', { at: 'paymentMeans[0].paymentMeansCode' }), pass('BR-61')],
    name: 'BR-49: no payment means type code (and BR-61 does not apply)',
  },
  {
    document: patch(creditNote, 'paymentMeans[0].payeeFinancialAccount.id', ' '),
    expectations: [
      fail('BR-50', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
      pass('BR-61'),
    ],
    name: 'BR-50: a blank payment account identifier for a credit transfer',
  },
  {
    document: withMeans({
      payeeFinancialAccount: { name: 'Account' },
      paymentMeansCode: { value: '58' },
    }),
    expectations: [
      fail('BR-50', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
      fail('BR-61', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
    ],
    name: 'BR-50, BR-61: a SEPA credit transfer account without an identifier',
  },
  {
    document: withMeans({
      payeeFinancialAccount: { name: 'Account' },
      paymentMeansCode: { value: ' 30 ' },
    }),
    expectations: [
      pass('BR-50'),
      fail('BR-61', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
    ],
    name: 'BR-50 compares the code exactly, BR-61 after normalize-space',
  },
  {
    document: withMeans({ paymentMeansCode: { value: '58' } }),
    expectations: [
      pass('BR-50'),
      fail('BR-61', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
    ],
    name: 'BR-61: a credit transfer without a payee account',
  },
  {
    document: withMeans({ payeeFinancialAccount: {}, paymentMeansCode: { value: '49' } }),
    expectations: [pass('BR-50'), pass('BR-61')],
    name: 'BR-50, BR-61: other payment means need no account identifier',
  },
  {
    document: patch(creditNote, 'paymentMeans[1]', {
      payeeFinancialAccount: {},
      paymentMeansCode: { value: '30' },
    }),
    expectations: [
      fail('BR-50', { at: 'paymentMeans[1].payeeFinancialAccount.id' }),
      fail('BR-61', { at: 'paymentMeans[1].payeeFinancialAccount.id' }),
    ],
    name: 'BR-50, BR-61: the second payment means of a credit note',
  },
  {
    document: withCard('1234567890'),
    expectations: [pass('BR-51')],
    name: 'BR-51: ten characters of a card number',
  },
  {
    document: withCard('  1234567890 \n'),
    expectations: [pass('BR-51')],
    name: 'BR-51: surrounding whitespace does not count',
  },
  {
    document: withCard(
      '\u{1D7CF}\u{1D7D0}\u{1D7D1}\u{1D7D2}\u{1D7D3}\u{1D7D4}\u{1D7D5}\u{1D7D6}\u{1D7D7}\u{1D7CE}',
    ),
    expectations: [pass('BR-51')],
    name: 'BR-51: characters are counted as code points',
  },
  {
    document: withCard('12345678901'),
    expectations: [fail('BR-51', { at: 'paymentMeans[0].cardAccount.primaryAccountNumberId' })],
    name: 'BR-51: a full card number',
  },
  {
    document: withCard('123456\t\t7890'),
    expectations: [fail('BR-51', { at: 'paymentMeans[0].cardAccount.primaryAccountNumberId' })],
    name: 'BR-51: inner whitespace counts once normalized',
  },
  {
    document: withMeans({ cardAccount: { networkId: 'VISA' }, paymentMeansCode: { value: '48' } }),
    expectations: [pass('BR-51')],
    name: 'BR-51: no card number, so no context',
  },
];

describe('EN 16931 core rules: payment', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: EN16931 }), expectations)).toEqual([]);
  });
});
