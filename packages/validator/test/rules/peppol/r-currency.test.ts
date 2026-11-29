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

/**
 * The base invoice with a VAT accounting currency and a second tax total in it.
 *
 * @param taxAmount - The VAT total in accounting currency (BT-111), in SEK.
 * @param code - The `cbc:TaxCurrencyCode`.
 * @returns The invoice.
 */
const withAccountingTotal = (taxAmount: string, code = 'SEK'): UncheckedDocument =>
  patch(patch(invoice, 'taxCurrencyCode', code), 'taxTotal[1]', {
    taxAmount: { currencyId: 'SEK', value: taxAmount },
  });

const r051: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R051')],
    name: 'R051: every amount in the document currency',
  },
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-R051')],
    name: 'R051: every credit note amount in the document currency',
  },
  {
    document: patch(invoice, 'legalMonetaryTotal.payableAmount.currencyId', 'NOK'),
    expectations: [
      fail('PEPPOL-EN16931-R051', { at: 'legalMonetaryTotal.payableAmount.currencyId' }),
    ],
    name: 'R051: a payable amount in another currency',
  },
  {
    document: patch(invoice, 'taxTotal[0].taxAmount.currencyId', 'NOK'),
    expectations: [fail('PEPPOL-EN16931-R051', { at: 'taxTotal[0].taxAmount.currencyId' })],
    name: 'R051: the VAT total with the breakdown in another currency',
  },
  {
    document: patch(invoice, 'taxTotal[0].taxSubtotal[0].taxAmount.currencyId', 'NOK'),
    expectations: [
      fail('PEPPOL-EN16931-R051', { at: 'taxTotal[0].taxSubtotal[0].taxAmount.currencyId' }),
    ],
    name: 'R051: a VAT category tax amount in another currency',
  },
  {
    document: withAccountingTotal('3500'),
    expectations: [pass('PEPPOL-EN16931-R051')],
    name: 'R051: the VAT total in accounting currency (BT-111) is exempt',
  },
  {
    document: patch(invoice, 'invoiceLine[0].price.priceAmount.currencyId', undefined),
    expectations: [
      fail('PEPPOL-EN16931-R051', { at: 'invoiceLine[0].price.priceAmount.currencyId' }),
    ],
    name: 'R051: an amount without a currency',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.currencyId', ' EUR'),
    expectations: [
      fail('PEPPOL-EN16931-R051', { at: 'legalMonetaryTotal.payableAmount.currencyId' }),
    ],
    name: 'R051: the currency is compared exactly',
  },
  {
    document: patch(invoice, 'documentCurrencyCode', undefined),
    expectations: [
      fail('PEPPOL-EN16931-R051', { at: 'legalMonetaryTotal.payableAmount.currencyId' }),
    ],
    name: 'R051: no document currency',
  },
];

const r053r054: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R053'), pass('PEPPOL-EN16931-R054')],
    name: 'R053/R054: one tax total with a breakdown',
  },
  {
    document: patch(invoice, 'taxTotal', undefined),
    expectations: [fail('PEPPOL-EN16931-R053'), pass('PEPPOL-EN16931-R054')],
    name: 'R053: no tax total',
  },
  {
    document: patch(invoice, 'taxTotal[1]', invoice.taxTotal?.[0]),
    expectations: [fail('PEPPOL-EN16931-R053')],
    name: 'R053: two tax totals with a breakdown',
  },
  {
    document: patch(creditNote, 'taxTotal[0].taxSubtotal', undefined),
    expectations: [fail('PEPPOL-EN16931-R053'), fail('PEPPOL-EN16931-R054')],
    name: 'R053/R054: a tax total without a breakdown and no VAT accounting currency',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', 'SEK'),
    expectations: [fail('PEPPOL-EN16931-R054')],
    name: 'R054: a VAT accounting currency without its tax total',
  },
  {
    document: withAccountingTotal('3500'),
    expectations: [pass('PEPPOL-EN16931-R053'), pass('PEPPOL-EN16931-R054')],
    name: 'R054: a VAT accounting currency with its tax total',
  },
  {
    document: patch(withAccountingTotal('3500'), 'taxTotal[2]', {
      taxAmount: { currencyId: 'SEK', value: '3500' },
    }),
    expectations: [fail('PEPPOL-EN16931-R054')],
    name: 'R054: two tax totals without a breakdown',
  },
];

const r055: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R055')],
    name: 'R055: no VAT accounting currency',
  },
  {
    document: withAccountingTotal('3500'),
    expectations: [pass('PEPPOL-EN16931-R055')],
    name: 'R055: both totals positive',
  },
  {
    document: withAccountingTotal('-3500'),
    expectations: [fail('PEPPOL-EN16931-R055')],
    name: 'R055: totals of opposite signs',
  },
  {
    document: patch(withAccountingTotal('-3500'), 'taxTotal[0].taxAmount.value', '-331.25'),
    expectations: [pass('PEPPOL-EN16931-R055')],
    name: 'R055: both totals negative',
  },
  {
    document: withAccountingTotal('0'),
    expectations: [pass('PEPPOL-EN16931-R055')],
    name: 'R055: zero has both signs',
  },
  {
    document: withAccountingTotal('-3500', ' SEK\n'),
    expectations: [fail('PEPPOL-EN16931-R055')],
    name: 'R055: the tax currency code is normalized',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', 'SEK'),
    expectations: [fail('PEPPOL-EN16931-R055')],
    name: 'R055: no total in the VAT accounting currency',
  },
  {
    document: withAccountingTotal('abc'),
    expectations: [
      pass('PEPPOL-EN16931-R055'),
      fail('EINV-XSD-LEXICAL', { at: 'taxTotal[1].taxAmount' }),
    ],
    name: 'R055: a total that is not a decimal is left to the lexical pre-pass',
  },
  {
    document: withAccountingTotal('-1E3'),
    expectations: [
      pass('PEPPOL-EN16931-R055'),
      fail('EINV-XSD-LEXICAL', { at: 'taxTotal[1].taxAmount' }),
    ],
    name: 'R055: an xs:double that is not an xs:decimal is rejected by the XSD step first',
  },
  {
    document: patch(patch(invoice, 'taxCurrencyCode', 'SEK'), 'taxTotal[1]', {
      taxAmount: { currencyId: 'SEK' },
    }),
    expectations: [fail('PEPPOL-EN16931-R055')],
    name: 'R055: a total without a value takes no part in the comparison',
  },
];

describe('Peppol tax total and currency rules', () => {
  it.each([...r051, ...r053r054, ...r055])('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
  });
});
