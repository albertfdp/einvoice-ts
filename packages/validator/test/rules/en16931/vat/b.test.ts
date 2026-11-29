import { describe, expect, it } from 'vitest';

import { validate } from '../../../../src/index.ts';
import { baseInvoice, fail, mismatches, pass, patch } from '../../../fixtures/builders.ts';
import { allowanceCharge, BREAKDOWN, category, invoiceOf, LINE_CATEGORY } from './fixtures.ts';

const COUNTRY_CODES = [
  'accountingSupplierParty.party.postalAddress.country.identificationCode',
  'accountingCustomerParty.party.postalAddress.country.identificationCode',
  'delivery.deliveryLocation.address.country.identificationCode',
  'invoiceLine[0].item.originCountry.identificationCode',
  'invoiceLine[1].item.originCountry.identificationCode',
];

// The base invoice with every VAT category `B` (and 22% tax).
const split = () => invoiceOf('B', { percent: '22' });

// An Italian split payment invoice: every country code is `IT`.
const italian = () =>
  COUNTRY_CODES.reduce((document, path) => patch(document, path, 'IT'), split());

describe('BR-B (Italian split payment)', () => {
  it.each([
    ['the base invoice', baseInvoice(), [pass('BR-B-01'), pass('BR-B-02')]],
    ['an Italian split payment invoice', italian(), [pass('BR-B-01'), pass('BR-B-02')]],
    [
      'BR-B-01: a B line with a non-Italian country code',
      patch(baseInvoice(), LINE_CATEGORY, category('B', '22')),
      [
        fail('BR-B-01', {
          at: 'accountingSupplierParty.party.postalAddress.country.identificationCode',
        }),
        fail('BR-B-02'),
      ],
    ],
    [
      'BR-B-01: the first non-Italian code is the origin country of a line',
      patch(italian(), 'invoiceLine[1].item.originCountry.identificationCode', 'NO'),
      [fail('BR-B-01', { at: 'invoiceLine[1].item.originCountry.identificationCode' })],
    ],
    [
      'BR-B-01: a B breakdown alone triggers the rule',
      patch(baseInvoice(), `${BREAKDOWN}.taxCategory.id`, 'B'),
      [fail('BR-B-01')],
    ],
    [
      'BR-B-01: a B allowance with an unreadable indicator triggers the rule',
      patch(
        baseInvoice(),
        'allowanceCharge[1]',
        allowanceCharge('maybe', '1', category('B', '22')),
      ),
      [fail('BR-B-01')],
    ],
    [
      'BR-B-01: the category is matched by its plain cbc:ID',
      patch(baseInvoice(), LINE_CATEGORY, category(' B ', '22')),
      [pass('BR-B-01'), pass('BR-B-02')],
    ],
    [
      'BR-B-01: a document without country codes is fine',
      COUNTRY_CODES.reduce((document, path) => patch(document, path, undefined), split()),
      [pass('BR-B-01')],
    ],
    [
      'BR-B-02: B and S lines mixed',
      patch(italian(), 'invoiceLine[1].item.classifiedTaxCategory', category('S', '22')),
      [fail('BR-B-02')],
    ],
    [
      'BR-B-02: a B line with an S charge',
      patch(italian(), 'allowanceCharge[0].taxCategory', category('S', '22')),
      [fail('BR-B-02')],
    ],
    [
      'BR-B-02: an S breakdown does not count (the assert looks for a cbc:ID the breakdown never has)',
      patch(italian(), `${BREAKDOWN}.taxCategory.id`, 'S'),
      [pass('BR-B-02')],
    ],
    [
      'BR-B-02: S under another scheme still counts',
      patch(italian(), 'invoiceLine[1].item.classifiedTaxCategory', category('S', '22', 'GST')),
      [fail('BR-B-02')],
    ],
    [
      'lines without an item or a category, allowances and breakdowns without a category are skipped',
      patch(
        patch(
          patch(patch(italian(), 'invoiceLine[1].item', undefined), 'invoiceLine[2]', {
            id: '3',
            item: { name: 'no category' },
          }),
          'allowanceCharge[1]',
          allowanceCharge('false', '1'),
        ),
        'taxTotal[0].taxSubtotal[1]',
        { taxableAmount: { currencyId: 'EUR', value: '0' } },
      ),
      [pass('BR-B-01'), pass('BR-B-02')],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
