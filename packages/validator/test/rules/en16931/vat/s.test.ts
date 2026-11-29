import { describe, expect, it } from 'vitest';

import { validate } from '../../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../../fixtures/builders.ts';
import { allowanceCharge, BREAKDOWN, category, LINE_CATEGORY } from './fixtures.ts';

const ALL_PASS = [
  pass('BR-S-01'),
  pass('BR-S-02'),
  pass('BR-S-03'),
  pass('BR-S-04'),
  pass('BR-S-05'),
  pass('BR-S-06'),
  pass('BR-S-07'),
  pass('BR-S-08'),
  pass('BR-S-09'),
  pass('BR-S-10'),
];

const noSupplierId = patch(
  baseInvoice(),
  'accountingSupplierParty.party.partyTaxScheme',
  undefined,
);

describe('BR-S (standard rated)', () => {
  it.each([
    ['the base invoice', baseInvoice(), ALL_PASS],
    ['the base credit note', baseCreditNote(), ALL_PASS],
    [
      'BR-S-01: lines are S but the breakdown is not',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, 'Z'),
      [fail('BR-S-01')],
    ],
    [
      'BR-S-01: the breakdown is S but nothing else is',
      patch(
        patch(
          patch(baseInvoice(), `${LINE_CATEGORY}.id`, 'Z'),
          'invoiceLine[1].item.classifiedTaxCategory.id',
          'Z',
        ),
        'allowanceCharge[0].taxCategory.id',
        'Z',
      ),
      [fail('BR-S-01')],
    ],
    [
      'BR-S-01: matches normalize-space(cbc:ID) under any tax scheme',
      patch(
        patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, ' S '),
        `${BREAKDOWN}.taxCategory.taxScheme.id`,
        'GST',
      ),
      [pass('BR-S-01')],
    ],
    [
      'BR-S-01: a charge with an unreadable indicator still counts as a source',
      patch(
        patch(baseInvoice(), 'allowanceCharge[0].chargeIndicator', 'maybe'),
        `${BREAKDOWN}.taxCategory.id`,
        'Z',
      ),
      [fail('BR-S-01')],
    ],
    [
      'BR-S-02/04: the seller has no VAT identifier',
      noSupplierId,
      [fail('BR-S-02'), fail('BR-S-04'), pass('BR-S-03')],
    ],
    [
      'BR-S-02: a seller tax registration identifier under another scheme is enough',
      patch(baseInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0].taxScheme.id', 'GST'),
      [pass('BR-S-02'), pass('BR-S-04')],
    ],
    [
      'BR-S-02: a seller tax scheme without an identifier is not',
      patch(baseInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0].companyId', undefined),
      [fail('BR-S-02'), fail('BR-S-04')],
    ],
    [
      'BR-S-02: the tax representative VAT identifier is enough',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyName: { name: 'Rep' },
        partyTaxScheme: { companyId: 'SE123', taxScheme: { id: ' vat ' } },
      }),
      [pass('BR-S-02'), pass('BR-S-04')],
    ],
    [
      'BR-S-02: a tax representative identifier under another scheme is not',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'SE123', taxScheme: { id: 'GST' } },
      }),
      [fail('BR-S-02')],
    ],
    [
      'BR-S-02: a tax representative scheme without an identifier is not',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { taxScheme: { id: 'VAT' } },
      }),
      [fail('BR-S-02')],
    ],
    [
      'BR-S-02: S lines under another tax scheme fail whatever the seller has (the else branch ignores the scheme)',
      patch(
        patch(baseInvoice(), `${LINE_CATEGORY}.taxScheme.id`, 'GST'),
        'invoiceLine[1].item.classifiedTaxCategory.taxScheme.id',
        'GST',
      ),
      [fail('BR-S-02')],
    ],
    [
      'BR-S-03: an S allowance without a seller VAT identifier',
      patch(
        noSupplierId,
        'allowanceCharge[1]',
        allowanceCharge('false', '10', category('S', '25')),
      ),
      [fail('BR-S-03')],
    ],
    [
      'BR-S-05: a zero line rate',
      patch(baseInvoice(), `${LINE_CATEGORY}.percent`, '0'),
      [fail('BR-S-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-S-05: a missing line rate',
      patch(baseInvoice(), `${LINE_CATEGORY}.percent`, undefined),
      [fail('BR-S-05', { at: LINE_CATEGORY })],
    ],
    [
      'BR-S-05: a rate that is not a number is left to the lexical pre-pass',
      patch(baseInvoice(), `${LINE_CATEGORY}.percent`, 'x'),
      [pass('BR-S-05'), fail('EINV-XSD-LEXICAL', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-S-08: a document charge without a rate is at no rate, so its amount is left out',
      patch(baseInvoice(), 'allowanceCharge[0].taxCategory.percent', undefined),
      [fail('BR-S-08'), fail('BR-S-07', { at: 'allowanceCharge[0].taxCategory' })],
    ],
    [
      'BR-S-06: a zero allowance rate',
      patch(baseInvoice(), 'allowanceCharge[1]', allowanceCharge('0', '10', category('S', '0'))),
      [fail('BR-S-06', { at: 'allowanceCharge[1].taxCategory.percent' }), pass('BR-S-07')],
    ],
    [
      'BR-S-07: a negative charge rate',
      patch(baseInvoice(), 'allowanceCharge[0].taxCategory.percent', '-1'),
      [fail('BR-S-07', { at: 'allowanceCharge[0].taxCategory.percent' }), pass('BR-S-06')],
    ],
    [
      'BR-S-08: the taxable amount is within one of the sum',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount.value`, '1325.99'),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: exactly one off fails (the comparison is strict)',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      // Reproduction for the Schematron oracle: Saxon computes `100.10 - 1` as the double 99.0999...,
      // which is below the sum 99.10, so the Schematron passes this document; the exact decimal
      // comparison here is strict and fails it.
      'BR-S-08: a fractional exactly-one difference fails here (taxable 100.10 vs sum 99.10; Saxon passes it)',
      patch(
        patch(
          patch(baseInvoice(), 'invoiceLine[0].lineExtensionAmount.value', '74.10'),
          'invoiceLine[1].lineExtensionAmount.value',
          '0',
        ),
        `${BREAKDOWN}.taxableAmount.value`,
        '100.10',
      ),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-08: one off in the other direction fails too',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount.value`, '1324.00'),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-08: a missing taxable amount',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount`, undefined),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-08: a breakdown without a rate is vacuously fine',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.percent`, undefined),
      [pass('BR-S-08'), fail('BR-S-09')],
    ],
    [
      'BR-S-08: a breakdown rate no line or allowance has',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.percent`, '10'),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-08: rates compare as decimals and lines match by normalize-space(cbc:ID) under any scheme',
      patch(
        patch(baseInvoice(), `${LINE_CATEGORY}.percent`, '25.00'),
        'invoiceLine[1].item.classifiedTaxCategory',
        category(' S ', '25', 'GST'),
      ),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: a line with an unreadable rate is left out of the sum',
      patch(
        patch(baseInvoice(), 'invoiceLine[1].item.classifiedTaxCategory.percent', 'x'),
        `${BREAKDOWN}.taxableAmount.value`,
        '2825',
      ),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: a charge with an unreadable rate is neither a source nor part of the sum',
      patch(
        patch(baseInvoice(), 'allowanceCharge[0].taxCategory.percent', 'x'),
        `${BREAKDOWN}.taxableAmount.value`,
        '1300',
      ),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: allowances are subtracted and charges added per rate',
      patch(
        patch(
          baseInvoice(),
          'allowanceCharge[1]',
          allowanceCharge('false', '100', category('S', '25.0')),
        ),
        `${BREAKDOWN}.taxableAmount.value`,
        '1225',
      ),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: a charge at the rate satisfies the credit-note branch even for an invoice (as the Schematron is written)',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount.value`, '25'),
      [pass('BR-S-08')],
    ],
    [
      'BR-S-08: the credit note reads its own lines',
      patch(baseCreditNote(), `${BREAKDOWN}.taxableAmount.value`, '1300'),
      [fail('BR-S-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-09: the tax amount is within one of taxable times rate',
      patch(baseInvoice(), `${BREAKDOWN}.taxAmount.value`, '332.24'),
      [pass('BR-S-09')],
    ],
    [
      'BR-S-09: exactly one off fails',
      patch(baseInvoice(), `${BREAKDOWN}.taxAmount.value`, '332.25'),
      [fail('BR-S-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-09: absolute values are compared',
      patch(baseInvoice(), `${BREAKDOWN}.taxAmount.value`, '-331.25'),
      [pass('BR-S-09')],
    ],
    [
      'BR-S-09: a missing tax amount',
      patch(baseInvoice(), `${BREAKDOWN}.taxAmount`, undefined),
      [fail('BR-S-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-09: a missing taxable amount',
      patch(baseInvoice(), `${BREAKDOWN}.taxableAmount`, undefined),
      [fail('BR-S-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-09: the expected amount rounds halves up (1325 × 12.3% = 162.975 → 162.98, so 163.975 is within one)',
      patch(
        patch(baseInvoice(), `${BREAKDOWN}.taxCategory.percent`, '12.3'),
        `${BREAKDOWN}.taxAmount.value`,
        '163.975',
      ),
      [pass('BR-S-09')],
    ],
    [
      'BR-S-09: ... and 161.98 is exactly one below 162.98',
      patch(
        patch(baseInvoice(), `${BREAKDOWN}.taxCategory.percent`, '12.3'),
        `${BREAKDOWN}.taxAmount.value`,
        '161.98',
      ),
      [fail('BR-S-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-S-10: an exemption reason on a standard rated breakdown',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, 'why'),
      [fail('BR-S-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReason` })],
    ],
    [
      'BR-S-10: an exemption reason code on a standard rated breakdown',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.taxExemptionReasonCode`, 'VATEX-EU-G'),
      [fail('BR-S-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReasonCode` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
