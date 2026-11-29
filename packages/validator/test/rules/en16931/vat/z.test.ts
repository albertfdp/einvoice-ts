import { describe, expect, it } from 'vitest';

import { validate } from '../../../../src/index.ts';
import { baseInvoice, fail, mismatches, pass, patch } from '../../../fixtures/builders.ts';
import {
  allowanceCharge,
  BREAKDOWN,
  category,
  creditNoteOf,
  invoiceOf,
  LINE_CATEGORY,
} from './fixtures.ts';

const ALL_PASS = [
  pass('BR-Z-01'),
  pass('BR-Z-02'),
  pass('BR-Z-03'),
  pass('BR-Z-04'),
  pass('BR-Z-05'),
  pass('BR-Z-06'),
  pass('BR-Z-07'),
  pass('BR-Z-08'),
  pass('BR-Z-09'),
  pass('BR-Z-10'),
];

const zero = () => invoiceOf('Z', { percent: '0' });
const noSupplierId = patch(zero(), 'accountingSupplierParty.party.partyTaxScheme', undefined);

describe('BR-Z (zero rated)', () => {
  it.each([
    ['a zero rated invoice', zero(), ALL_PASS],
    ['a zero rated credit note', creditNoteOf('Z', { percent: '0' }), ALL_PASS],
    [
      'BR-Z-01: two Z breakdowns',
      patch(zero(), 'taxTotal[0].taxSubtotal[1]', zero().taxTotal![0]!.taxSubtotal![0]),
      [fail('BR-Z-01')],
    ],
    [
      'BR-Z-01: Z lines without a Z breakdown',
      patch(zero(), `${BREAKDOWN}.taxCategory.id`, 'E'),
      [fail('BR-Z-01')],
    ],
    [
      'BR-Z-01: a lone Z breakdown passes, being itself the one //cac:TaxCategory the assert counts',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, 'Z'),
      [pass('BR-Z-01')],
    ],
    [
      'BR-Z-01: a Z charge alone needs a breakdown',
      patch(baseInvoice(), 'allowanceCharge[0].taxCategory', category('Z', '0')),
      [fail('BR-Z-01')],
    ],
    [
      'BR-Z-01: a Z category under another scheme does not count',
      patch(baseInvoice(), LINE_CATEGORY, category('Z', '0', 'GST')),
      [pass('BR-Z-01')],
    ],
    [
      'BR-Z-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-Z-02'), fail('BR-Z-04'), pass('BR-Z-03')],
    ],
    [
      'BR-Z-03: a Z allowance without a seller identifier',
      patch(noSupplierId, 'allowanceCharge[1]', allowanceCharge('false', '10', category('Z', '0'))),
      [fail('BR-Z-03')],
    ],
    [
      'BR-Z-05: a non-zero line rate',
      patch(zero(), `${LINE_CATEGORY}.percent`, '1'),
      [fail('BR-Z-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-Z-05: a missing line rate',
      patch(zero(), `${LINE_CATEGORY}.percent`, undefined),
      [fail('BR-Z-05', { at: LINE_CATEGORY })],
    ],
    ['BR-Z-05: 0.00 is zero', patch(zero(), `${LINE_CATEGORY}.percent`, '0.00'), [pass('BR-Z-05')]],
    [
      'BR-Z-06: a non-zero allowance rate',
      patch(zero(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('Z', '5'))),
      [fail('BR-Z-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-Z-07: a non-zero charge rate',
      patch(zero(), 'allowanceCharge[0].taxCategory.percent', '5'),
      [fail('BR-Z-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-Z-08: the taxable amount must match exactly',
      patch(zero(), `${BREAKDOWN}.taxableAmount.value`, '1325.5'),
      [fail('BR-Z-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-Z-08: 1325.00 equals 1325',
      patch(zero(), `${BREAKDOWN}.taxableAmount.value`, '1325.00'),
      [pass('BR-Z-08')],
    ],
    [
      'BR-Z-08: a missing taxable amount',
      patch(zero(), `${BREAKDOWN}.taxableAmount`, undefined),
      [fail('BR-Z-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-Z-08: a document without lines never satisfies the rule',
      patch(zero(), 'invoiceLine', undefined),
      [fail('BR-Z-08'), pass('BR-Z-01')],
    ],
    [
      'BR-Z-08: an allowance is subtracted',
      patch(
        patch(zero(), 'allowanceCharge[1]', allowanceCharge('false', '100', category('Z', '0'))),
        `${BREAKDOWN}.taxableAmount.value`,
        '1225',
      ),
      [pass('BR-Z-08')],
    ],
    [
      'BR-Z-09: a non-zero tax amount',
      patch(zero(), `${BREAKDOWN}.taxAmount.value`, '0.01'),
      [fail('BR-Z-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-Z-09: a missing tax amount',
      patch(zero(), `${BREAKDOWN}.taxAmount`, undefined),
      [fail('BR-Z-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-Z-10: an exemption reason',
      patch(zero(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, 'why'),
      [fail('BR-Z-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReason` })],
    ],
    [
      'BR-Z-10: an exemption reason code',
      patch(zero(), `${BREAKDOWN}.taxCategory.taxExemptionReasonCode`, 'VATEX-EU-G'),
      [fail('BR-Z-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReasonCode` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
