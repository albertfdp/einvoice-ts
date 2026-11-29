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
  pass('BR-IC-01'),
  pass('BR-IC-02'),
  pass('BR-IC-03'),
  pass('BR-IC-04'),
  pass('BR-IC-05'),
  pass('BR-IC-06'),
  pass('BR-IC-07'),
  pass('BR-IC-08'),
  pass('BR-IC-09'),
  pass('BR-IC-10'),
  pass('BR-IC-11'),
  pass('BR-IC-12'),
];

const intra = () => invoiceOf('K', { percent: '0', reason: 'Intra-community supply' });
const noSupplierId = patch(intra(), 'accountingSupplierParty.party.partyTaxScheme', undefined);
const noDeliveryDate = patch(intra(), 'delivery.actualDeliveryDate', undefined);

describe('BR-IC (intra-community supply)', () => {
  it.each([
    ['an intra-community invoice', intra(), ALL_PASS],
    [
      'an intra-community credit note',
      creditNoteOf('K', { percent: '0', reason: 'Intra-community supply' }),
      ALL_PASS,
    ],
    [
      'BR-IC-01: two K breakdowns',
      patch(intra(), 'taxTotal[0].taxSubtotal[1]', intra().taxTotal![0]!.taxSubtotal![0]),
      [fail('BR-IC-01')],
    ],
    [
      'BR-IC-01: K lines without a K breakdown',
      patch(intra(), `${BREAKDOWN}.taxCategory.id`, 'E'),
      [fail('BR-IC-01')],
    ],
    [
      'BR-IC-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-IC-02'), fail('BR-IC-04'), pass('BR-IC-03')],
    ],
    [
      'BR-IC-02/04: a seller identifier under another scheme is not a VAT identifier',
      patch(intra(), 'accountingSupplierParty.party.partyTaxScheme[0].taxScheme.id', 'GST'),
      [fail('BR-IC-02'), fail('BR-IC-04')],
    ],
    [
      'BR-IC-02/04: no buyer VAT identifier',
      patch(intra(), 'accountingCustomerParty.party.partyTaxScheme', undefined),
      [fail('BR-IC-02'), fail('BR-IC-04')],
    ],
    [
      'BR-IC-02/04: a buyer VAT identifier under another scheme is not one',
      patch(intra(), 'accountingCustomerParty.party.partyTaxScheme.taxScheme.id', 'GST'),
      [fail('BR-IC-02'), fail('BR-IC-04')],
    ],
    [
      'BR-IC-02/04: the tax representative VAT identifier stands in for the seller one',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'FR123', taxScheme: { id: 'VAT' } },
      }),
      [pass('BR-IC-02'), pass('BR-IC-04')],
    ],
    [
      'BR-IC-03: a K allowance without a seller identifier',
      patch(noSupplierId, 'allowanceCharge[1]', allowanceCharge('false', '10', category('K', '0'))),
      [fail('BR-IC-03')],
    ],
    [
      'BR-IC-05: a non-zero line rate',
      patch(intra(), `${LINE_CATEGORY}.percent`, '20'),
      [fail('BR-IC-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-IC-06: a non-zero allowance rate',
      patch(intra(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('K', '5'))),
      [fail('BR-IC-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-IC-07: a non-zero charge rate',
      patch(intra(), 'allowanceCharge[0].taxCategory.percent', '5'),
      [fail('BR-IC-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-IC-08: the taxable amount must match exactly',
      patch(intra(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-IC-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-IC-09: a non-zero tax amount',
      patch(intra(), `${BREAKDOWN}.taxAmount.value`, '1'),
      [fail('BR-IC-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-IC-10: no exemption reason',
      patch(intra(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
      [fail('BR-IC-10', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-IC-11: no delivery date and no invoicing period',
      noDeliveryDate,
      [fail('BR-IC-11'), pass('BR-IC-12')],
    ],
    [
      'BR-IC-11: an invoicing period with a child stands in for the delivery date',
      patch(noDeliveryDate, 'invoicePeriod', { startDate: '2017-10-01' }),
      [pass('BR-IC-11')],
    ],
    [
      'BR-IC-11: an empty invoicing period does not',
      patch(noDeliveryDate, 'invoicePeriod', {}),
      [fail('BR-IC-11')],
    ],
    [
      'BR-IC-11: a one-character delivery date is too short',
      patch(intra(), 'delivery.actualDeliveryDate', 'x'),
      [fail('BR-IC-11')],
    ],
    [
      'BR-IC-11/12: no delivery at all',
      patch(intra(), 'delivery', undefined),
      [fail('BR-IC-11'), fail('BR-IC-12')],
    ],
    [
      'BR-IC-12: no deliver-to country',
      patch(intra(), 'delivery.deliveryLocation.address.country', undefined),
      [fail('BR-IC-12'), pass('BR-IC-11')],
    ],
    [
      'BR-IC-12: a one-character country code is too short',
      patch(intra(), 'delivery.deliveryLocation.address.country.identificationCode', 'S'),
      [fail('BR-IC-12')],
    ],
    [
      'BR-IC-11/12: nothing is required without a K breakdown',
      patch(baseInvoice(), 'delivery', undefined),
      [pass('BR-IC-11'), pass('BR-IC-12')],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
