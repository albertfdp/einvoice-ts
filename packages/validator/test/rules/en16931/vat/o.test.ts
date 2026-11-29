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
  pass('BR-O-01'),
  pass('BR-O-02'),
  pass('BR-O-03'),
  pass('BR-O-04'),
  pass('BR-O-05'),
  pass('BR-O-06'),
  pass('BR-O-07'),
  pass('BR-O-08'),
  pass('BR-O-09'),
  pass('BR-O-10'),
  pass('BR-O-11'),
  pass('BR-O-12'),
  pass('BR-O-13'),
  pass('BR-O-14'),
];

// An out-of-scope document: no party carries a VAT identifier.
const outOfScope = () =>
  patch(
    patch(
      invoiceOf('O', { reason: 'Not subject to VAT' }),
      'accountingSupplierParty.party.partyTaxScheme',
      undefined,
    ),
    'accountingCustomerParty.party.partyTaxScheme',
    undefined,
  );

const outOfScopeCreditNote = patch(
  patch(
    creditNoteOf('O', { reason: 'Not subject to VAT' }),
    'accountingSupplierParty.party.partyTaxScheme',
    undefined,
  ),
  'accountingCustomerParty.party.partyTaxScheme',
  undefined,
);

describe('BR-O (not subject to VAT)', () => {
  it.each([
    ['an out-of-scope invoice', outOfScope(), ALL_PASS],
    ['an out-of-scope credit note', outOfScopeCreditNote, ALL_PASS],
    [
      'BR-O-01: two O breakdowns',
      patch(outOfScope(), 'taxTotal[0].taxSubtotal[1]', outOfScope().taxTotal![0]!.taxSubtotal![0]),
      [fail('BR-O-01')],
    ],
    [
      'BR-O-01: O lines without an O breakdown',
      patch(outOfScope(), `${BREAKDOWN}.taxCategory.id`, 'E'),
      [fail('BR-O-01')],
    ],
    [
      'BR-O-02/04: a seller VAT identifier',
      patch(outOfScope(), 'accountingSupplierParty.party.partyTaxScheme', [
        { companyId: 'GB1', taxScheme: { id: 'VAT' } },
      ]),
      [fail('BR-O-02'), fail('BR-O-04'), pass('BR-O-03')],
    ],
    [
      'BR-O-02/04: a seller identifier under another scheme is fine',
      patch(outOfScope(), 'accountingSupplierParty.party.partyTaxScheme', [
        { companyId: 'GB1', taxScheme: { id: 'GST' } },
      ]),
      [pass('BR-O-02'), pass('BR-O-04')],
    ],
    [
      'BR-O-02/04: a buyer VAT identifier',
      patch(outOfScope(), 'accountingCustomerParty.party.partyTaxScheme', {
        companyId: 'SE1',
        taxScheme: { id: 'VAT' },
      }),
      [fail('BR-O-02'), fail('BR-O-04')],
    ],
    [
      'BR-O-02/04: a tax representative VAT identifier',
      patch(outOfScope(), 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'FR1', taxScheme: { id: 'VAT' } },
      }),
      [fail('BR-O-02'), fail('BR-O-04')],
    ],
    [
      'BR-O-03: an O allowance with a buyer VAT identifier',
      patch(
        patch(outOfScope(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('O'))),
        'accountingCustomerParty.party.partyTaxScheme',
        { companyId: 'SE1', taxScheme: { id: 'VAT' } },
      ),
      [fail('BR-O-03')],
    ],
    [
      'BR-O-05: a line rate',
      patch(outOfScope(), `${LINE_CATEGORY}.percent`, '0'),
      [fail('BR-O-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-O-06: an allowance rate',
      patch(outOfScope(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('O', '0'))),
      [fail('BR-O-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-O-07: a charge rate',
      patch(outOfScope(), 'allowanceCharge[0].taxCategory.percent', '0'),
      [fail('BR-O-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-O-08: the taxable amount must match exactly',
      patch(outOfScope(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-O-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-O-09: a non-zero tax amount',
      patch(outOfScope(), `${BREAKDOWN}.taxAmount.value`, '1'),
      [fail('BR-O-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-O-10: no exemption reason',
      patch(outOfScope(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
      [fail('BR-O-10', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-O-11: another breakdown next to the O one',
      patch(outOfScope(), 'taxTotal[0].taxSubtotal[1]', {
        taxableAmount: { currencyId: 'EUR', value: '0' },
        taxAmount: { currencyId: 'EUR', value: '0' },
        taxCategory: category('S', '25'),
      }),
      [fail('BR-O-11', { at: 'taxTotal[0].taxSubtotal[1].taxCategory' })],
    ],
    [
      'BR-O-11: a breakdown under another scheme does not count',
      patch(outOfScope(), 'taxTotal[0].taxSubtotal[1]', {
        taxCategory: category('S', '25', 'GST'),
      }),
      [pass('BR-O-11')],
    ],
    [
      'BR-O-11: a VAT breakdown without an id counts (normalize-space() of nothing is not O)',
      patch(
        patch(outOfScope(), 'taxTotal[0].taxSubtotal[1]', {
          taxCategory: category('S', '25', 'GST'),
        }),
        'taxTotal[0].taxSubtotal[2]',
        { taxCategory: { taxScheme: { id: 'VAT' } } },
      ),
      [fail('BR-O-11', { at: 'taxTotal[0].taxSubtotal[2].taxCategory' })],
    ],
    [
      'BR-O-12: a VAT line category without an id counts',
      patch(outOfScope(), 'invoiceLine[1].item.classifiedTaxCategory', {
        taxScheme: { id: 'VAT' },
      }),
      [fail('BR-O-12', { at: 'invoiceLine[1].item.classifiedTaxCategory' })],
    ],
    [
      'BR-O-13: a VAT allowance category without an id counts',
      patch(
        outOfScope(),
        'allowanceCharge[1]',
        allowanceCharge('false', '10', { taxScheme: { id: 'VAT' } }),
      ),
      [fail('BR-O-13', { at: 'allowanceCharge[1].taxCategory' }), pass('BR-O-14')],
    ],
    [
      'BR-O-14: a VAT charge category without an id counts',
      patch(outOfScope(), 'allowanceCharge[0].taxCategory', { taxScheme: { id: 'VAT' } }),
      [fail('BR-O-14', { at: 'allowanceCharge[0].taxCategory' }), pass('BR-O-13')],
    ],
    [
      'BR-O-12: a line of another category',
      patch(outOfScope(), 'invoiceLine[1].item.classifiedTaxCategory', category(' S ', '25')),
      [fail('BR-O-12', { at: 'invoiceLine[1].item.classifiedTaxCategory' })],
    ],
    [
      'BR-O-12: lines without an item or a category are skipped',
      patch(patch(outOfScope(), 'invoiceLine[1].item', undefined), 'invoiceLine[2]', {
        id: '3',
        item: { name: 'no category' },
      }),
      [pass('BR-O-12')],
    ],
    [
      'BR-O-12: a line of another category under another scheme does not count',
      patch(outOfScope(), 'invoiceLine[1].item.classifiedTaxCategory', category('S', '25', 'GST')),
      [pass('BR-O-12')],
    ],
    [
      'BR-O-13: an allowance of another category',
      patch(outOfScope(), 'allowanceCharge[1]', allowanceCharge('false', '10', category('E', '0'))),
      [fail('BR-O-13', { at: 'allowanceCharge[1].taxCategory' }), pass('BR-O-14')],
    ],
    [
      'BR-O-14: a charge of another category',
      patch(outOfScope(), 'allowanceCharge[0].taxCategory', category('Z', '0')),
      [fail('BR-O-14', { at: 'allowanceCharge[0].taxCategory' }), pass('BR-O-13')],
    ],
    [
      'BR-O-11 to 14: nothing is required without an O breakdown',
      baseInvoice(),
      [pass('BR-O-11'), pass('BR-O-12'), pass('BR-O-13'), pass('BR-O-14')],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
