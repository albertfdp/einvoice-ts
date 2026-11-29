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
import { PEPPOL } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-F001')],
    name: 'F001: issue, due and delivery dates of an invoice',
  },
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-F001')],
    name: 'F001: dates of a credit note',
  },
  {
    document: patch(invoice, 'issueDate', '2017-11-1'),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'issueDate' })],
    name: 'F001: a single digit day',
  },
  {
    document: patch(invoice, 'issueDate', '2017-11-13Z'),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'issueDate' })],
    name: 'F001: a date with a timezone is castable but longer than ten characters',
  },
  {
    document: patch(invoice, 'dueDate', '2017-02-29'),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'dueDate' })],
    name: 'F001: a day that does not exist',
  },
  {
    document: patch(invoice, 'dueDate', '2016-02-29'),
    expectations: [pass('PEPPOL-EN16931-F001')],
    name: 'F001: a leap day',
  },
  {
    document: patch(invoice, 'taxPointDate', ' 2017-11-1'),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'taxPointDate' })],
    name: 'F001: ten characters with whitespace',
  },
  {
    document: patch(creditNote, 'delivery.actualDeliveryDate', '13.11.2017'),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'delivery.actualDeliveryDate' })],
    name: 'F001: a day-first date',
  },
  {
    document: patch(invoice, 'invoicePeriod', { endDate: '20171130', startDate: '2017-11-01' }),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'invoicePeriod.endDate' })],
    name: 'F001: an invoice period end date without separators',
  },
  {
    document: patch(invoice, 'invoiceLine[1].invoicePeriod', { startDate: '' }),
    expectations: [fail('PEPPOL-EN16931-F001', { at: 'invoiceLine[1].invoicePeriod.startDate' })],
    name: 'F001: an empty line period start date',
  },
  {
    document: patch(
      creditNote,
      'billingReference[0].invoiceDocumentReference.issueDate',
      '2017/11/13',
    ),
    expectations: [
      fail('PEPPOL-EN16931-F001', { at: 'billingReference[0].invoiceDocumentReference.issueDate' }),
    ],
    name: 'F001: a preceding invoice issue date',
  },
  {
    document: patch(creditNote, 'paymentMeans[0].paymentDueDate', 'soon'),
    expectations: [pass('PEPPOL-EN16931-F001')],
    name: 'F001: cbc:PaymentDueDate is not in the context',
  },
];

describe('Peppol format rules', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
  });
});
