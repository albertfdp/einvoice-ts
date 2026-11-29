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
  pass('BR-AG-01'),
  pass('BR-AG-02'),
  pass('BR-AG-03'),
  pass('BR-AG-04'),
  pass('BR-AG-05'),
  pass('BR-AG-06'),
  pass('BR-AG-07'),
  pass('BR-AG-08'),
  pass('BR-AG-09'),
  pass('BR-AG-10'),
];

const ipsi = () => invoiceOf('M', { percent: '10' });
const noSupplierId = patch(ipsi(), 'accountingSupplierParty.party.partyTaxScheme', undefined);

describe('BR-AG (Ceuta and Melilla tax)', () => {
  it.each([
    ['an IPSI invoice', ipsi(), ALL_PASS],
    ['an IPSI credit note', creditNoteOf('M', { percent: '10' }), ALL_PASS],
    [
      'BR-AG-01: M lines without an M breakdown',
      patch(ipsi(), `${BREAKDOWN}.taxCategory.id`, 'S'),
      [fail('BR-AG-01')],
    ],
    [
      'BR-AG-01: the breakdown is matched by its plain cbc:ID under the VAT scheme',
      patch(ipsi(), `${BREAKDOWN}.taxCategory.id`, ' M '),
      [fail('BR-AG-01')],
    ],
    [
      'BR-AG-01: ... so another scheme breaks it',
      patch(ipsi(), `${BREAKDOWN}.taxCategory.taxScheme.id`, 'IPSI'),
      [fail('BR-AG-01')],
    ],
    [
      'BR-AG-01: an M breakdown without any M source',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, 'M'),
      [fail('BR-AG-01')],
    ],
    [
      'BR-AG-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-AG-02'), fail('BR-AG-04'), pass('BR-AG-03')],
    ],
    [
      'BR-AG-03: an M allowance without a seller identifier',
      patch(
        noSupplierId,
        'allowanceCharge[1]',
        allowanceCharge('false', '10', category('M', '10')),
      ),
      [fail('BR-AG-03')],
    ],
    [
      'BR-AG-05: a negative line rate',
      patch(ipsi(), `${LINE_CATEGORY}.percent`, '-1'),
      [fail('BR-AG-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-AG-06: a negative allowance rate',
      patch(ipsi(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('M', '-10'))),
      [fail('BR-AG-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-AG-07: a negative charge rate',
      patch(ipsi(), 'allowanceCharge[0].taxCategory.percent', '-10'),
      [fail('BR-AG-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-AG-08: exactly one off fails',
      patch(ipsi(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-AG-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AG-09: exactly one off fails (1325 × 10% = 132.5)',
      patch(ipsi(), `${BREAKDOWN}.taxAmount.value`, '133.5'),
      [fail('BR-AG-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AG-10: an exemption reason code',
      patch(ipsi(), `${BREAKDOWN}.taxCategory.taxExemptionReasonCode`, 'VATEX-EU-G'),
      [fail('BR-AG-10', { at: `${BREAKDOWN}.taxCategory.taxExemptionReasonCode` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
