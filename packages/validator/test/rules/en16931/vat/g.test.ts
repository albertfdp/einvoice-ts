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
  pass('BR-G-01'),
  pass('BR-G-02'),
  pass('BR-G-03'),
  pass('BR-G-04'),
  pass('BR-G-05'),
  pass('BR-G-06'),
  pass('BR-G-07'),
  pass('BR-G-08'),
  pass('BR-G-09'),
  pass('BR-G-10'),
];

const exportInvoice = () => invoiceOf('G', { percent: '0', reason: 'Export' });
const noSupplierId = patch(
  exportInvoice(),
  'accountingSupplierParty.party.partyTaxScheme',
  undefined,
);

describe('BR-G (export outside the EU)', () => {
  it.each([
    ['an export invoice', exportInvoice(), ALL_PASS],
    ['an export credit note', creditNoteOf('G', { percent: '0', reason: 'Export' }), ALL_PASS],
    [
      'BR-G-01: two G breakdowns',
      patch(
        exportInvoice(),
        'taxTotal[0].taxSubtotal[1]',
        exportInvoice().taxTotal![0]!.taxSubtotal![0],
      ),
      [fail('BR-G-01')],
    ],
    [
      'BR-G-01: G lines without a G breakdown',
      patch(exportInvoice(), `${BREAKDOWN}.taxCategory.id`, 'E'),
      [fail('BR-G-01')],
    ],
    [
      'BR-G-02/04: no seller identifier',
      noSupplierId,
      [fail('BR-G-02'), fail('BR-G-04'), pass('BR-G-03')],
    ],
    [
      'BR-G-02/04: a seller identifier under another scheme is not a VAT identifier',
      patch(exportInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0].taxScheme.id', 'GST'),
      [fail('BR-G-02'), fail('BR-G-04')],
    ],
    [
      'BR-G-02/04: the tax representative VAT identifier stands in for the seller one',
      patch(noSupplierId, 'taxRepresentativeParty', {
        partyTaxScheme: { companyId: 'FR123', taxScheme: { id: 'VAT' } },
      }),
      [pass('BR-G-02'), pass('BR-G-04')],
    ],
    [
      'BR-G-03: a G allowance without a seller VAT identifier',
      patch(noSupplierId, 'allowanceCharge[1]', allowanceCharge('false', '10', category('G', '0'))),
      [fail('BR-G-03')],
    ],
    [
      'BR-G-03/04: a G allowance or charge under another scheme is not required to have one',
      patch(
        patch(
          noSupplierId,
          'allowanceCharge[1]',
          allowanceCharge('false', '10', category('G', '0', 'GST')),
        ),
        'allowanceCharge[0].taxCategory.taxScheme.id',
        'GST',
      ),
      [pass('BR-G-03'), pass('BR-G-04')],
    ],
    [
      'BR-G-05: a non-zero line rate',
      patch(exportInvoice(), `${LINE_CATEGORY}.percent`, '20'),
      [fail('BR-G-05', { at: `${LINE_CATEGORY}.percent` })],
    ],
    [
      'BR-G-06: a non-zero allowance rate',
      patch(
        exportInvoice(),
        'allowanceCharge[1]',
        allowanceCharge('false', '10', category('G', '5')),
      ),
      [fail('BR-G-06', { at: 'allowanceCharge[1].taxCategory.percent' })],
    ],
    [
      'BR-G-07: a non-zero charge rate',
      patch(exportInvoice(), 'allowanceCharge[0].taxCategory.percent', '5'),
      [fail('BR-G-07', { at: 'allowanceCharge[0].taxCategory.percent' })],
    ],
    [
      'BR-G-08: the taxable amount must match exactly',
      patch(exportInvoice(), `${BREAKDOWN}.taxableAmount.value`, '1326'),
      [fail('BR-G-08', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-G-09: a non-zero tax amount',
      patch(exportInvoice(), `${BREAKDOWN}.taxAmount.value`, '1'),
      [fail('BR-G-09', { at: `${BREAKDOWN}.taxCategory` })],
    ],
    [
      'BR-G-10: no exemption reason',
      patch(exportInvoice(), `${BREAKDOWN}.taxCategory.taxExemptionReason`, undefined),
      [fail('BR-G-10', { at: `${BREAKDOWN}.taxCategory` })],
    ],
  ])('%s', (_name, document, expectations) => {
    expect(mismatches(validate(document), expectations)).toEqual([]);
  });
});
