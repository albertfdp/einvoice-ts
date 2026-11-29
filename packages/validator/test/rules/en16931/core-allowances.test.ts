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

const ALLOWANCE_IDS = [
  'BR-31',
  'BR-32',
  'BR-33',
  'BR-36',
  'BR-37',
  'BR-38',
  'BR-41',
  'BR-42',
  'BR-43',
  'BR-44',
];

/** The base invoice with its document level charge turned into an allowance. */
const allowance = patch(invoice, 'allowanceCharge[0].chargeIndicator', 'false');

const LINE_ALLOWANCE = {
  allowanceChargeReason: 'Discount',
  amount: { currencyId: 'EUR', value: '10' },
  chargeIndicator: 'false',
};

const lineAllowance = patch(invoice, 'invoiceLine[1].allowanceCharge', [LINE_ALLOWANCE]);

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: ALLOWANCE_IDS.map((id) => pass(id)),
    name: 'the base invoice passes every allowance and charge rule',
  },
  {
    document: creditNote,
    expectations: ALLOWANCE_IDS.map((id) => pass(id)),
    name: 'the base credit note passes every allowance and charge rule',
  },
  {
    document: allowance,
    expectations: ALLOWANCE_IDS.map((id) => pass(id)),
    name: 'a complete document level allowance passes',
  },
  {
    document: lineAllowance,
    expectations: ALLOWANCE_IDS.map((id) => pass(id)),
    name: 'a complete line level allowance passes',
  },
  {
    document: patch(allowance, 'allowanceCharge[0].amount', undefined),
    expectations: [fail('BR-31', { at: 'allowanceCharge[0].amount' }), pass('BR-36')],
    name: 'BR-31: a document level allowance without an amount',
  },
  {
    document: patch(
      patch(invoice, 'allowanceCharge[0].chargeIndicator', ' 0 '),
      'allowanceCharge[0].amount',
      undefined,
    ),
    expectations: [fail('BR-31', { at: 'allowanceCharge[0].amount' })],
    name: 'BR-31: the charge indicator is cast to xs:boolean, so " 0 " is an allowance',
  },
  {
    document: patch(
      patch(invoice, 'allowanceCharge[0].chargeIndicator', 'False'),
      'allowanceCharge[0].amount',
      undefined,
    ),
    expectations: [
      pass('BR-31'),
      pass('BR-36'),
      fail('EINV-XSD-LEXICAL', { at: 'allowanceCharge[0].chargeIndicator' }),
    ],
    name: 'BR-31, BR-36: an indicator that is not a boolean is left to the lexical pre-pass',
  },
  {
    document: patch(allowance, 'allowanceCharge[0].taxCategory.taxScheme.id', 'GST'),
    expectations: [fail('BR-32', { at: 'allowanceCharge[0].taxCategory.id' })],
    name: 'BR-32: a document level allowance outside the VAT scheme',
  },
  {
    document: patch(allowance, 'allowanceCharge[0].taxCategory.taxScheme.id', ' vat'),
    expectations: [pass('BR-32')],
    name: 'BR-32: the tax scheme is compared normalized and upper-cased',
  },
  {
    document: patch(allowance, 'allowanceCharge[0].taxCategory', undefined),
    expectations: [fail('BR-32', { at: 'allowanceCharge[0].taxCategory.id' })],
    name: 'BR-32: a document level allowance without a tax category',
  },
  {
    document: patch(allowance, 'allowanceCharge[0].allowanceChargeReason', undefined),
    expectations: [fail('BR-33', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'BR-33: a document level allowance without a reason',
  },
  {
    document: patch(
      patch(allowance, 'allowanceCharge[0].allowanceChargeReason', undefined),
      'allowanceCharge[0].allowanceChargeReasonCode',
      '95',
    ),
    expectations: [pass('BR-33')],
    name: 'BR-33: a reason code is enough',
  },
  {
    document: patch(creditNote, 'allowanceCharge[0].amount', undefined),
    expectations: [fail('BR-36', { at: 'allowanceCharge[0].amount' }), pass('BR-31')],
    name: 'BR-36: a document level charge without an amount',
  },
  {
    document: patch(
      patch(invoice, 'allowanceCharge[0].chargeIndicator', '1'),
      'allowanceCharge[0].taxCategory.id',
      undefined,
    ),
    expectations: [fail('BR-37', { at: 'allowanceCharge[0].taxCategory.id' })],
    name: 'BR-37: a document level charge ("1") without a VAT category code',
  },
  {
    document: patch(invoice, 'allowanceCharge[0].allowanceChargeReason', undefined),
    expectations: [fail('BR-38', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'BR-38: a document level charge without a reason',
  },
  {
    document: patch(
      patch(creditNote, 'allowanceCharge[0].allowanceChargeReason', undefined),
      'allowanceCharge[0].allowanceChargeReasonCode',
      'FC',
    ),
    expectations: [pass('BR-38')],
    name: 'BR-38: a reason code is enough',
  },
  {
    document: patch(lineAllowance, 'invoiceLine[1].allowanceCharge[0].amount', undefined),
    expectations: [
      fail('BR-41', { at: 'invoiceLine[1].allowanceCharge[0].amount' }),
      pass('BR-31'),
    ],
    name: 'BR-41: a line level allowance without an amount',
  },
  {
    document: patch(
      lineAllowance,
      'invoiceLine[1].allowanceCharge[0].allowanceChargeReason',
      undefined,
    ),
    expectations: [
      fail('BR-42', { at: 'invoiceLine[1].allowanceCharge[0].allowanceChargeReason' }),
    ],
    name: 'BR-42: a line level allowance without a reason',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].allowanceCharge', [
      { allowanceChargeReasonCode: '95', chargeIndicator: 'false' },
    ]),
    expectations: [
      fail('BR-41', { at: 'creditNoteLine[0].allowanceCharge[0].amount' }),
      pass('BR-42'),
    ],
    name: 'BR-41, BR-42: a credit note line allowance with a reason code and no amount',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].allowanceCharge', [
      { allowanceChargeReasonCode: 'FC', chargeIndicator: 'true' },
    ]),
    expectations: [
      fail('BR-43', { at: 'creditNoteLine[0].allowanceCharge[0].amount' }),
      pass('BR-44'),
      pass('BR-41'),
    ],
    name: 'BR-43: a line level charge without an amount',
  },
  {
    document: patch(invoice, 'invoiceLine[1].allowanceCharge', [
      LINE_ALLOWANCE,
      { amount: { currencyId: 'EUR', value: '5' }, chargeIndicator: ' true ' },
    ]),
    expectations: [
      fail('BR-44', { at: 'invoiceLine[1].allowanceCharge[1].allowanceChargeReason' }),
      pass('BR-43'),
      pass('BR-42'),
    ],
    name: 'BR-44: a line level charge without a reason',
  },
];

describe('EN 16931 core rules: allowances and charges', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: EN16931 }), expectations)).toEqual([]);
  });
});
