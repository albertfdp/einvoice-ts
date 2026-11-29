import type { UncheckedDocument } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { EN16931 } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const DOCUMENT_IDS = [
  'BR-01',
  'BR-02',
  'BR-03',
  'BR-04',
  'BR-05',
  'BR-06',
  'BR-07',
  'BR-08',
  'BR-10',
  'BR-12',
  'BR-13',
  'BR-14',
  'BR-15',
  'BR-16',
  'BR-29',
  'BR-45',
  'BR-46',
  'BR-47',
  'BR-48',
  'BR-52',
  'BR-53',
  'BR-55',
];

const SUBTOTAL = 'taxTotal[0].taxSubtotal[0]';

/**
 * The base invoice with a document level invoice period.
 *
 * @param period - The period's dates.
 * @returns The invoice.
 */
const withPeriod = (period: Readonly<Record<string, string>>): UncheckedDocument =>
  patch(invoice, 'invoicePeriod', period);

const periodCases: readonly Case[] = [
  {
    document: withPeriod({ endDate: '2017-11-01', startDate: '2017-11-01' }),
    expectations: [pass('BR-29')],
    name: 'BR-29: an end date equal to the start date',
  },
  {
    document: withPeriod({ endDate: '2017-11-01', startDate: '2017-11-02' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: an end date before the start date',
  },
  {
    document: withPeriod({ startDate: '2017-11-02' }),
    expectations: [pass('BR-29')],
    name: 'BR-29: a start date only',
  },
  {
    document: withPeriod({ endDate: '2017-11-01' }),
    expectations: [pass('BR-29')],
    name: 'BR-29: an end date only',
  },
  {
    document: withPeriod({ endDate: '2017-11-12Z', startDate: '2017-11-13+02:00' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: dates compare by their starting instant (positive offset)',
  },
  {
    document: withPeriod({ endDate: '2017-11-13', startDate: '2017-11-13-01:00' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: a date without timezone is taken as UTC',
  },
  {
    document: withPeriod({ endDate: '2017-11-12-13:59', startDate: '2017-11-13+14:00' }),
    expectations: [pass('BR-29')],
    name: 'BR-29: the extreme offsets are allowed',
  },
  {
    document: withPeriod({ endDate: '2017-11-13', startDate: ' 2017-11-14\n' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: surrounding whitespace is collapsed by the cast',
  },
  {
    document: withPeriod({ endDate: '2016-02-29', startDate: '2016-03-01' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: a leap day is a date',
  },
  {
    document: withPeriod({ endDate: '9999-12-31', startDate: '10000-01-01' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: five-digit years',
  },
  {
    document: withPeriod({ endDate: '0099-01-01', startDate: '0099-01-02' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: two-digit years are not shifted to the twentieth century',
  },
  {
    document: withPeriod({ endDate: '-0001-01-01', startDate: '-0001-01-02' }),
    expectations: [fail('BR-29', { at: 'invoicePeriod.endDate' })],
    name: 'BR-29: negative years',
  },
  ...['2017-02-29', '2017-00-10', '1 November 2017', '2017-11-01+14:01', '', '02016-01-01'].map(
    (endDate): Case => ({
      document: withPeriod({ endDate, startDate: '2017-11-02' }),
      expectations: [pass('BR-29'), fail('EINV-XSD-LEXICAL', { at: 'invoicePeriod.endDate' })],
      name: `BR-29: an end date that is not an xs:date (${JSON.stringify(endDate)}) is left to the lexical pre-pass`,
    }),
  ),
];

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: DOCUMENT_IDS.map((id) => pass(id)),
    name: 'the base invoice passes every document rule',
  },
  {
    document: creditNote,
    expectations: DOCUMENT_IDS.map((id) => pass(id)),
    name: 'the base credit note passes every document rule',
  },
  {
    document: patch(invoice, 'customizationId', undefined),
    expectations: [fail('BR-01', { at: 'customizationId' })],
    name: 'BR-01: no specification identifier',
  },
  {
    document: patch(invoice, 'id', ' \n '),
    expectations: [fail('BR-02', { at: 'id' })],
    name: 'BR-02: a blank invoice number',
  },
  {
    document: patch(creditNote, 'issueDate', undefined),
    expectations: [fail('BR-03', { at: 'issueDate' })],
    name: 'BR-03: no issue date',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', ' '),
    expectations: [fail('BR-04', { at: 'invoiceTypeCode' })],
    name: 'BR-04: a blank invoice type code',
  },
  {
    document: patch(creditNote, 'creditNoteTypeCode', undefined),
    expectations: [fail('BR-04', { at: 'creditNoteTypeCode' })],
    name: 'BR-04: no credit note type code',
  },
  {
    document: patch(invoice, 'documentCurrencyCode', ''),
    expectations: [fail('BR-05', { at: 'documentCurrencyCode' })],
    name: 'BR-05: an empty document currency code',
  },
  {
    document: patch(
      invoice,
      'accountingSupplierParty.party.partyLegalEntity.registrationName',
      ' ',
    ),
    expectations: [
      fail('BR-06', { at: 'accountingSupplierParty.party.partyLegalEntity.registrationName' }),
    ],
    name: 'BR-06: a blank seller name',
  },
  {
    document: patch(invoice, 'accountingSupplierParty', undefined),
    expectations: [
      fail('BR-06', { at: 'accountingSupplierParty.party.partyLegalEntity.registrationName' }),
      fail('BR-08', { at: 'accountingSupplierParty.party.postalAddress' }),
    ],
    name: 'BR-06, BR-08: no seller at all',
  },
  {
    document: patch(creditNote, 'accountingCustomerParty.party.partyLegalEntity', undefined),
    expectations: [
      fail('BR-07', { at: 'accountingCustomerParty.party.partyLegalEntity.registrationName' }),
    ],
    name: 'BR-07: no buyer legal entity',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.postalAddress', {}),
    expectations: [pass('BR-08')],
    name: 'BR-08: an empty seller address still exists',
  },
  {
    document: patch(invoice, 'accountingCustomerParty.party.postalAddress', undefined),
    expectations: [fail('BR-10', { at: 'accountingCustomerParty.party.postalAddress' })],
    name: 'BR-10: no buyer address',
  },
  {
    document: patch(invoice, 'legalMonetaryTotal', {}),
    expectations: [
      fail('BR-12', { at: 'legalMonetaryTotal.lineExtensionAmount' }),
      fail('BR-13', { at: 'legalMonetaryTotal.taxExclusiveAmount' }),
      fail('BR-14', { at: 'legalMonetaryTotal.taxInclusiveAmount' }),
      fail('BR-15', { at: 'legalMonetaryTotal.payableAmount' }),
    ],
    name: 'BR-12..BR-15: an empty legal monetary total',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount', { currencyId: 'EUR' }),
    expectations: [pass('BR-15')],
    name: 'BR-15: a payable amount without a value still exists',
  },
  {
    document: patch(invoice, 'legalMonetaryTotal', undefined),
    expectations: [pass('BR-12'), pass('BR-13'), pass('BR-14'), pass('BR-15')],
    name: 'BR-12..BR-15: no legal monetary total, so no context',
  },
  {
    document: patch(invoice, 'invoiceLine', []),
    expectations: [fail('BR-16', { at: 'invoiceLine' })],
    name: 'BR-16: no invoice line',
  },
  {
    document: patch(creditNote, 'creditNoteLine', undefined),
    expectations: [fail('BR-16', { at: 'creditNoteLine' })],
    name: 'BR-16: no credit note line',
  },
  ...periodCases,
  {
    document: patch(invoice, `${SUBTOTAL}.taxableAmount`, undefined),
    expectations: [fail('BR-45', { at: `${SUBTOTAL}.taxableAmount` }), pass('BR-46')],
    name: 'BR-45: no VAT category taxable amount',
  },
  {
    document: patch(creditNote, `${SUBTOTAL}.taxAmount`, undefined),
    expectations: [fail('BR-46', { at: `${SUBTOTAL}.taxAmount` }), pass('BR-45')],
    name: 'BR-46: no VAT category tax amount',
  },
  {
    document: patch(invoice, `${SUBTOTAL}.taxCategory.taxScheme.id`, 'GST'),
    expectations: [
      fail('BR-47', { at: `${SUBTOTAL}.taxCategory.id` }),
      fail('BR-48', { at: `${SUBTOTAL}.taxCategory.percent` }),
    ],
    name: 'BR-47, BR-48: a tax category that is not VAT does not count',
  },
  {
    document: patch(invoice, `${SUBTOTAL}.taxCategory.taxScheme.id`, ' vat '),
    expectations: [pass('BR-47'), pass('BR-48')],
    name: 'BR-47, BR-48: the tax scheme is compared normalized and upper-cased',
  },
  {
    document: patch(invoice, `${SUBTOTAL}.taxCategory.id`, undefined),
    expectations: [fail('BR-47', { at: `${SUBTOTAL}.taxCategory.id` }), pass('BR-48')],
    name: 'BR-47: no VAT category code',
  },
  {
    document: patch(creditNote, `${SUBTOTAL}.taxCategory`, undefined),
    expectations: [
      fail('BR-47', { at: `${SUBTOTAL}.taxCategory.id` }),
      fail('BR-48', { at: `${SUBTOTAL}.taxCategory.percent` }),
    ],
    name: 'BR-47, BR-48: no tax category',
  },
  {
    document: patch(invoice, `${SUBTOTAL}.taxCategory.percent`, undefined),
    expectations: [fail('BR-48', { at: `${SUBTOTAL}.taxCategory.percent` })],
    name: 'BR-48: no VAT category rate for a standard rated category',
  },
  {
    document: patch(
      patch(invoice, `${SUBTOTAL}.taxCategory.percent`, undefined),
      `${SUBTOTAL}.taxCategory.id`,
      ' O ',
    ),
    expectations: [pass('BR-48')],
    name: 'BR-48: no rate is needed for a normalized "O" category',
  },
  {
    document: patch(invoice, 'taxTotal', [{ taxAmount: { currencyId: 'EUR', value: '331.25' } }]),
    expectations: [pass('BR-45'), pass('BR-46'), pass('BR-47'), pass('BR-48')],
    name: 'BR-45..BR-48: no VAT breakdown, so no context',
  },
  {
    document: patch(invoice, 'additionalDocumentReference', [
      { id: { value: 'ref-1' } },
      { id: { schemeId: 'AAA', value: ' ' } },
      {},
    ]),
    expectations: [
      fail('BR-52', { at: 'additionalDocumentReference[1].id' }),
      fail('BR-52', { at: 'additionalDocumentReference[2].id' }),
    ],
    name: 'BR-52: supporting documents without a reference',
  },
  {
    document: patch(creditNote, 'additionalDocumentReference', [{ id: { value: 'ref-1' } }]),
    expectations: [pass('BR-52')],
    name: 'BR-52: a supporting document with a reference',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', 'SEK'),
    expectations: [fail('BR-53', { at: 'taxCurrencyCode' })],
    name: 'BR-53: no VAT total in the VAT accounting currency',
  },
  {
    document: patch(patch(invoice, 'taxCurrencyCode', 'SEK'), 'taxTotal[1]', {
      taxAmount: { currencyId: 'SEK', value: '3500' },
    }),
    expectations: [pass('BR-53')],
    name: 'BR-53: a VAT total in the VAT accounting currency',
  },
  {
    document: patch(creditNote, 'taxCurrencyCode', 'EUR'),
    expectations: [pass('BR-53')],
    name: 'BR-53: the VAT accounting currency equals the document currency',
  },
  {
    document: patch(patch(creditNote, 'taxCurrencyCode', 'EUR'), 'taxTotal', undefined),
    expectations: [fail('BR-53', { at: 'taxCurrencyCode' })],
    name: 'BR-53: a VAT accounting currency and no tax total',
  },
  {
    document: patch(creditNote, 'billingReference[0].invoiceDocumentReference.id', undefined),
    expectations: [fail('BR-55', { at: 'billingReference[0].invoiceDocumentReference.id' })],
    name: 'BR-55: a preceding invoice reference without an identifier',
  },
  {
    document: patch(invoice, 'billingReference', [{ invoiceDocumentReference: { id: '' } }, {}]),
    expectations: [fail('BR-55', { at: 'billingReference[1].invoiceDocumentReference.id' })],
    name: 'BR-55: an empty identifier exists, a missing reference does not',
  },
];

describe('EN 16931 core rules: document', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: EN16931 }), expectations)).toEqual([]);
  });
});
