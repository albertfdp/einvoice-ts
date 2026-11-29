import { describe, expect, it } from 'vitest';

import { validate } from '../../../../src/index.ts';
import { fail, mismatches, pass, patch } from '../../../fixtures/builders.ts';
import {
  allowanceCharge,
  BREAKDOWN,
  category,
  creditNoteOf,
  invoiceOf,
  LINE_CATEGORY,
} from './fixtures.ts';

const ALL_PASS = [
  pass('BR-E-01'),
  pass('BR-E-02'),
  pass('BR-E-03'),
  pass('BR-E-04'),
  pass('BR-E-05'),
  pass('BR-E-06'),
  pass('BR-E-07'),
  pass('BR-E-08'),
  pass('BR-E-09'),
  pass('BR-E-10'),
];

const exempt = () => invoiceOf('E', { percent: '0', reason: 'Exempt' });
const noSupplierId = patch(exempt(), 'accountingSupplierParty.party.partyTaxScheme', undefined);

describe('BR-E (exempt from VAT)', () => {
  it.each([
    ['an exempt invoice', exempt(), ALL_PASS],
    ['an exempt credit note', creditNoteOf('E', { percent: '0', reason: 'Exempt' }), ALL_PASS],
    [
      'BR-E-01: two E breakdowns',
      patch(exempt(), 'taxTotal[0].taxSubtotal[1]', exempt().taxTotal![0]!.taxSubtotal![0]),
      [fail('BR-E-01')],
    ],
    [
      'BR-E-01: E lines without an E breakdown',
      patch(exempt(), `${BREAKDOWN}.taxCategory.id`, 'Z'),
      [fail('BR-E-01')],
    ],
    [
      'BR-E-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-E-02'), fail('BR-E-04'), pass('BR-E-03')],
    ],
    [
      'BR-E-02: the tax representative VAT identifier is enough',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'IT123', taxScheme: { id: 'VAT' } },
      }),
      [pass('BR-E-02'), pass('BR-E-04')],
    ],
    [
      'BR-E-03: an E allowance without a seller identifier',
      patch(noSupplierId, 'allowanceCharge[1]', allowanceCharge('false', '10', category('E', '0'))),
      [fail('BR-E-03')],
    ],
    [
      'BR-E-05: a non-zero line rate',
      patch(exempt(), `${LINE_CATEGORY}.percent`, '20'),
      [fail('BR-E-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-E-06: a non-zero allowance rate',
      patch(exempt(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('E', '5'))),
      [fail('BR-E-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-E-07: a non-zero charge rate',
      patch(exempt(), 'allowanceCharge[0].taxCategory.percent', '5'),
      [fail('BR-E-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-E-08: the taxable amount must match exactly',
      patch(exempt(), `${BREAKDOWN}.taxableAmount.value`, '1324.99'),
      [fail('BR-E-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-E-09: a non-zero tax amount',
      patch(exempt(), `${BREAKDOWN}.taxAmount.value`, '-0.01'),
      [fail('BR-E-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-E-10: no exemption reason at all',
      patch(exempt(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
      [fail('BR-E-10', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-E-10: an exemption reason code alone is enough',
      patch(
        patch(exempt(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
        `${BREAKDOWN}.taxCategory.taxExemptionReasonCode`,
        'VATEX-EU-79-C',
      ),
      [pass('BR-E-10')],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
