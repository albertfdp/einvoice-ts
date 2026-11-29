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
  pass('BR-AF-01'),
  pass('BR-AF-02'),
  pass('BR-AF-03'),
  pass('BR-AF-04'),
  pass('BR-AF-05'),
  pass('BR-AF-06'),
  pass('BR-AF-07'),
  pass('BR-AF-08'),
  pass('BR-AF-09'),
  pass('BR-AF-10'),
];

const igic = () => invoiceOf('L', { percent: '7' });
const noSupplierId = patch(igic(), 'accountingSupplierParty.party.partyTaxScheme', undefined);

describe('BR-AF (Canary Islands general indirect tax)', () => {
  it.each([
    ['an IGIC invoice', igic(), ALL_PASS],
    ['an IGIC credit note', creditNoteOf('L', { percent: '7' }), ALL_PASS],
    [
      'BR-AF-01: L lines without an L breakdown',
      patch(igic(), `${BREAKDOWN}.taxCategory.id`, 'S'),
      [fail('BR-AF-01')],
    ],
    [
      'BR-AF-01: the breakdown is matched by its plain cbc:ID, so whitespace breaks it',
      patch(igic(), `${BREAKDOWN}.taxCategory.id`, ' L '),
      [fail('BR-AF-01')],
    ],
    [
      'BR-AF-01: ... but under any tax scheme',
      patch(igic(), `${BREAKDOWN}.taxCategory.taxScheme.id`, 'IGIC'),
      [pass('BR-AF-01')],
    ],
    [
      'BR-AF-01: an L breakdown without any L source',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, 'L'),
      [fail('BR-AF-01')],
    ],
    [
      'BR-AF-01: two L breakdowns are fine',
      patch(igic(), 'taxTotal[0].taxSubtotal[1]', igic().taxTotal![0]!.taxSubtotal![0]),
      [pass('BR-AF-01')],
    ],
    [
      'BR-AF-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-AF-02'), fail('BR-AF-04'), pass('BR-AF-03')],
    ],
    [
      'BR-AF-03: an L allowance without a seller identifier',
      patch(noSupplierId, 'allowanceCharge[1]', allowanceCharge('false', '10', category('L', '7'))),
      [fail('BR-AF-03')],
    ],
    [
      'BR-AF-04: a charge whose plain cbc:ID is not L satisfies the else branch',
      patch(noSupplierId, 'allowanceCharge[0].taxCategory.id', ' L '),
      [pass('BR-AF-04')],
    ],
    [
      'BR-AF-05: a negative line rate',
      patch(igic(), `${LINE_CATEGORY}.percent`, '-1'),
      [fail('BR-AF-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-AF-05: a zero line rate is fine',
      patch(igic(), `${LINE_CATEGORY}.percent`, '0'),
      [pass('BR-AF-05')],
    ],
    [
      'BR-AF-05: a missing line rate',
      patch(igic(), `${LINE_CATEGORY}.percent`, undefined),
      [fail('BR-AF-05', { at: LINE_CATEGORY })],
    ],
    [
      'BR-AF-06: a negative allowance rate',
      patch(igic(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('L', '-7'))),
      [fail('BR-AF-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-AF-07: a negative charge rate',
      patch(igic(), 'allowanceCharge[0].taxCategory.percent', '-7'),
      [fail('BR-AF-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-AF-08: the taxable amount is within one of the sum at the rate',
      patch(igic(), `${BREAKDOWN}.taxableAmount.value`, '1325.5'),
      [pass('BR-AF-08')],
    ],
    [
      'BR-AF-08: exactly one off fails',
      patch(igic(), `${BREAKDOWN}.taxableAmount.value`, '1324'),
      [fail('BR-AF-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AF-08: a breakdown rate nothing carries compares with zero',
      patch(
        patch(igic(), `${BREAKDOWN}.taxCategory.percent`, '3'),
        `${BREAKDOWN}.taxableAmount.value`,
        '0.5',
      ),
      [pass('BR-AF-08')],
    ],
    [
      'BR-AF-08: a document without lines never satisfies the rule',
      patch(igic(), 'invoiceLine', undefined),
      [fail('BR-AF-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AF-08: a breakdown without a rate is vacuously fine',
      patch(igic(), `${BREAKDOWN}.taxCategory.percent`, undefined),
      [pass('BR-AF-08'), fail('BR-AF-09')],
    ],
    [
      'BR-AF-08: a missing taxable amount',
      patch(igic(), `${BREAKDOWN}.taxableAmount`, undefined),
      [fail('BR-AF-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AF-09: the tax amount is within one of taxable times rate (1325 × 7% = 92.75)',
      patch(igic(), `${BREAKDOWN}.taxAmount.value`, '93.74'),
      [pass('BR-AF-09')],
    ],
    [
      'BR-AF-09: exactly one off fails',
      patch(igic(), `${BREAKDOWN}.taxAmount.value`, '91.75'),
      [fail('BR-AF-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AF-10: an exemption reason',
      patch(igic(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, 'why'),
      [fail('BR-AF-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReason` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
