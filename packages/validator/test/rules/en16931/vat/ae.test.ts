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
  pass('BR-AE-01'),
  pass('BR-AE-02'),
  pass('BR-AE-03'),
  pass('BR-AE-04'),
  pass('BR-AE-05'),
  pass('BR-AE-06'),
  pass('BR-AE-07'),
  pass('BR-AE-08'),
  pass('BR-AE-09'),
  pass('BR-AE-10'),
];

const reverse = () => invoiceOf('AE', { percent: '0', reason: 'Reverse charge' });
const noSupplierId = patch(reverse(), 'accountingSupplierParty.party.partyTaxScheme', undefined);
const noCustomerVat = patch(reverse(), 'accountingCustomerParty.party.partyTaxScheme', undefined);

describe('BR-AE (reverse charge)', () => {
  it.each([
    ['a reverse charge invoice', reverse(), ALL_PASS],
    [
      'a reverse charge credit note',
      creditNoteOf('AE', { percent: '0', reason: 'Reverse charge' }),
      ALL_PASS,
    ],
    [
      'BR-AE-01: two AE breakdowns',
      patch(reverse(), 'taxTotal[0].taxSubtotal[1]', reverse().taxTotal![0]!.taxSubtotal![0]),
      [fail('BR-AE-01')],
    ],
    [
      'BR-AE-01: AE lines without an AE breakdown',
      patch(reverse(), `${BREAKDOWN}.taxCategory.id`, 'E'),
      [fail('BR-AE-01')],
    ],
    [
      'BR-AE-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-AE-02'), fail('BR-AE-04'), pass('BR-AE-03')],
    ],
    [
      'BR-AE-02/04: a buyer legal registration identifier stands in for the buyer VAT identifier',
      noCustomerVat,
      [pass('BR-AE-02'), pass('BR-AE-04')],
    ],
    [
      'BR-AE-02/04: neither buyer identifier',
      patch(noCustomerVat, 'accountingCustomerParty.party.partyLegalEntity.companyId', undefined),
      [fail('BR-AE-02'), fail('BR-AE-04')],
    ],
    [
      'BR-AE-02/04: the tax representative VAT identifier stands in for the seller one',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'FR123', taxScheme: { id: 'VAT' } },
      }),
      [pass('BR-AE-02'), pass('BR-AE-04')],
    ],
    [
      'BR-AE-03: an AE allowance without a seller identifier',
      patch(
        noSupplierId,
        'allowanceCharge[1]',
        allowanceCharge('false', '10', category('AE', '0')),
      ),
      [fail('BR-AE-03')],
    ],
    [
      'BR-AE-05: a non-zero line rate',
      patch(reverse(), `${LINE_CATEGORY}.percent`, '20'),
      [fail('BR-AE-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-AE-06: a non-zero allowance rate',
      patch(reverse(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('AE', '5'))),
      [fail('BR-AE-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-AE-07: a non-zero charge rate',
      patch(reverse(), 'allowanceCharge[0].taxCategory.percent', '5'),
      [fail('BR-AE-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-AE-08: the taxable amount must match exactly',
      patch(reverse(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-AE-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AE-09: a non-zero tax amount',
      patch(reverse(), `${BREAKDOWN}.taxAmount.value`, '1'),
      [fail('BR-AE-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-AE-10: no exemption reason',
      patch(reverse(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
      [fail('BR-AE-10', { at: `${BREAKDOWN}.taxCategory` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
