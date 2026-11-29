import type { UncheckedDocument } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { validate } from '../../../src/index.ts';
import { occurrences } from '../../../src/rules/peppol/r-document.ts';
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

const PEPPOL_ID = 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0';
const SUPPLIER_COUNTRY = 'accountingSupplierParty.party.postalAddress.country.identificationCode';
const CUSTOMER_COUNTRY = 'accountingCustomerParty.party.postalAddress.country.identificationCode';

/**
 * A document whose parties have the given address country codes.
 *
 * @param document - The document.
 * @param supplier - The supplier's address country code.
 * @param customer - The customer's address country code.
 * @returns The patched copy.
 */
function located<T extends object>(document: T, supplier: string, customer: string): T {
  return patch(patch(document, SUPPLIER_COUNTRY, supplier), CUSTOMER_COUNTRY, customer);
}

const twoNotes = patch(invoice, 'note', ['First note', 'Second note']);
const twoCreditNoteNotes = patch(creditNote, 'note', ['First note', 'Second note']);

const r002: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R002')],
    name: 'R002: no note',
  },
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-R002')],
    name: 'R002: one note',
  },
  {
    document: twoNotes,
    expectations: [fail('PEPPOL-EN16931-R002', { at: 'note[1]' })],
    name: 'R002: two notes',
  },
  {
    document: located(twoNotes, 'DE', 'DE'),
    expectations: [pass('PEPPOL-EN16931-R002')],
    name: 'R002: two notes between German parties',
  },
  {
    document: located(twoNotes, ' de\n', 'De'),
    expectations: [pass('PEPPOL-EN16931-R002')],
    name: 'R002: the address codes are normalized and upper-cased',
  },
  {
    document: located(twoNotes, 'DE', 'SE'),
    expectations: [fail('PEPPOL-EN16931-R002', { at: 'note[1]' })],
    name: 'R002: two notes with only the supplier in Germany',
  },
  {
    document: located(twoNotes, 'SE', 'DE'),
    expectations: [fail('PEPPOL-EN16931-R002', { at: 'note[1]' })],
    name: 'R002: two notes with only the customer in Germany',
  },
  {
    document: located(twoCreditNoteNotes, 'DE', 'DE'),
    expectations: [pass('PEPPOL-EN16931-R002')],
    name: 'R002: a credit note with two notes between German parties',
  },
  {
    document: located(twoCreditNoteNotes, 'GB', 'SE'),
    expectations: [fail('PEPPOL-EN16931-R002', { at: 'note[1]' })],
    name: 'R002: a credit note with two notes between non-German parties',
  },
  {
    document: patch(
      patch(twoNotes, 'accountingSupplierParty.party.partyTaxScheme[0].companyId', 'DE123456789'),
      'accountingCustomerParty.party.partyTaxScheme.companyId',
      'DE987654321',
    ),
    expectations: [fail('PEPPOL-EN16931-R002', { at: 'note[1]' })],
    name: 'R002: German VAT identifiers do not make German parties (address only)',
  },
];

const r003: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R003')],
    name: 'R003: a buyer reference',
  },
  {
    document: patch(invoice, 'buyerReference', undefined),
    expectations: [fail('PEPPOL-EN16931-R003', { at: 'buyerReference' })],
    name: 'R003: neither a buyer reference nor an order reference',
  },
  {
    document: patch(patch(creditNote, 'buyerReference', undefined), 'orderReference', {
      id: 'PO-1',
    }),
    expectations: [pass('PEPPOL-EN16931-R003')],
    name: 'R003: an order reference instead',
  },
  {
    document: patch(patch(invoice, 'buyerReference', undefined), 'orderReference', {
      salesOrderId: 'SO-1',
    }),
    expectations: [fail('PEPPOL-EN16931-R003', { at: 'buyerReference' })],
    name: 'R003: an order reference without an identifier',
  },
  {
    document: patch(invoice, 'buyerReference', ''),
    expectations: [pass('PEPPOL-EN16931-R003')],
    name: 'R003: an empty buyer reference exists',
  },
];

const r004: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R004')],
    name: 'R004: the Peppol specification identifier',
  },
  {
    document: patch(invoice, 'customizationId', `${PEPPOL_ID}#conformant#urn:fdc:example.com:acme`),
    expectations: [pass('PEPPOL-EN16931-R004')],
    name: 'R004: an extension of the Peppol identifier',
  },
  {
    document: patch(creditNote, 'customizationId', `  ${PEPPOL_ID}\n`),
    expectations: [pass('PEPPOL-EN16931-R004')],
    name: 'R004: surrounding whitespace is normalized',
  },
  {
    document: patch(invoice, 'customizationId', 'urn:cen.eu:en16931:2017'),
    expectations: [fail('PEPPOL-EN16931-R004', { at: 'customizationId' })],
    name: 'R004: the bare EN 16931 identifier',
  },
  {
    document: patch(invoice, 'customizationId', `${PEPPOL_ID}::extension`),
    expectations: [fail('PEPPOL-EN16931-R004', { at: 'customizationId' })],
    name: 'R004: an identifier with an empty segment',
  },
  {
    document: patch(invoice, 'customizationId', undefined),
    expectations: [fail('PEPPOL-EN16931-R004', { at: 'customizationId' })],
    name: 'R004: no specification identifier',
  },
];

const r005: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R005')],
    name: 'R005: no VAT accounting currency',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', 'SEK'),
    expectations: [pass('PEPPOL-EN16931-R005')],
    name: 'R005: a different VAT accounting currency',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', 'EUR'),
    expectations: [fail('PEPPOL-EN16931-R005', { at: 'taxCurrencyCode' })],
    name: 'R005: the VAT accounting currency equals the document currency',
  },
  {
    document: patch(creditNote, 'taxCurrencyCode', ' EUR\n'),
    expectations: [fail('PEPPOL-EN16931-R005', { at: 'taxCurrencyCode' })],
    name: 'R005: the comparison normalizes whitespace',
  },
  {
    document: patch(patch(invoice, 'taxCurrencyCode', ''), 'documentCurrencyCode', undefined),
    expectations: [fail('PEPPOL-EN16931-R005', { at: 'taxCurrencyCode' })],
    name: 'R005: an empty code equals an absent document currency',
  },
  {
    document: patch(invoice, 'taxCurrencyCode', ''),
    expectations: [pass('PEPPOL-EN16931-R005')],
    name: 'R005: an empty code differs from the document currency',
  },
];

const r007: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R007')],
    name: 'R007: the billing profile',
  },
  {
    document: patch(creditNote, 'profileId', 'urn:peppol:bis:billing_with_response'),
    expectations: [pass('PEPPOL-EN16931-R007')],
    name: 'R007: the billing with response profile',
  },
  {
    document: patch(invoice, 'profileId', ' urn:fdc:peppol.eu:2017:poacc:billing:01:1.0\n'),
    expectations: [pass('PEPPOL-EN16931-R007')],
    name: 'R007: the profile is normalized',
  },
  {
    document: patch(invoice, 'profileId', 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0#fr'),
    expectations: [fail('PEPPOL-EN16931-R007', { at: 'profileId' })],
    name: 'R007: an unknown profile',
  },
  {
    document: patch(invoice, 'profileId', undefined),
    expectations: [fail('PEPPOL-EN16931-R007', { at: 'profileId' })],
    name: 'R007: no profile',
  },
];

const r061: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R061')],
    name: 'R061: a credit transfer',
  },
  {
    document: patch(invoice, 'paymentMeans[0].paymentMeansCode.value', '59'),
    expectations: [fail('PEPPOL-EN16931-R061', { at: 'paymentMeans[0].paymentMandate' })],
    name: 'R061: a SEPA direct debit without a mandate',
  },
  {
    document: patch(
      patch(invoice, 'paymentMeans[0].paymentMeansCode.value', ' 49 '),
      'paymentMeans[0].paymentMandate',
      { id: 'MANDATE-1' },
    ),
    expectations: [pass('PEPPOL-EN16931-R061')],
    name: 'R061: a direct debit with a mandate reference (code normalized)',
  },
  {
    document: patch(
      patch(invoice, 'paymentMeans[0].paymentMeansCode.value', '49'),
      'paymentMeans[0].paymentMandate',
      { payerFinancialAccount: { id: 'NO1234' } },
    ),
    expectations: [fail('PEPPOL-EN16931-R061', { at: 'paymentMeans[0].paymentMandate' })],
    name: 'R061: a mandate without a reference',
  },
  {
    document: patch(invoice, 'paymentMeans[0].paymentMeansCode.value', '58'),
    expectations: [pass('PEPPOL-EN16931-R061')],
    name: 'R061: a SEPA credit transfer needs no mandate',
  },
  {
    document: patch(creditNote, 'paymentMeans[0].paymentMeansCode.value', '59'),
    expectations: [fail('PEPPOL-EN16931-R061', { at: 'paymentMeans[0].paymentMandate' })],
    name: 'R061: a credit note refunded by direct debit',
  },
];

const project = (code: string) => ({ documentTypeCode: code, id: { value: `ref-${code}` } });

const r080: readonly Case[] = [
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-R080')],
    name: 'R080: no project reference',
  },
  {
    document: patch(creditNote, 'additionalDocumentReference', [project('50'), project('50')]),
    expectations: [fail('PEPPOL-EN16931-R080', { at: 'additionalDocumentReference[1]' })],
    name: 'R080: two project references on a credit note',
  },
  {
    document: patch(creditNote, 'additionalDocumentReference', [project('50'), project('130')]),
    expectations: [pass('PEPPOL-EN16931-R080')],
    name: 'R080: one project reference and an invoiced object',
  },
  {
    document: patch(creditNote, 'additionalDocumentReference', [project('50'), project(' 50')]),
    expectations: [pass('PEPPOL-EN16931-R080')],
    name: 'R080: the type code is compared exactly',
  },
  {
    document: patch(invoice, 'additionalDocumentReference', [project('50'), project('50')]),
    expectations: [pass('PEPPOL-EN16931-R080')],
    name: 'R080: the rule is about credit notes only',
  },
];

describe('Peppol document rules', () => {
  it.each([...r002, ...r003, ...r004, ...r005, ...r007, ...r061, ...r080])(
    '$name',
    ({ document, expectations }) => {
      expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
    },
  );

  it('counts the occurrences of an element, one or repeated', () => {
    expect(occurrences(undefined)).toEqual([]);
    expect(occurrences('note')).toEqual(['note']);
    expect(occurrences(['a', 'b'])).toEqual(['a', 'b']);
  });
});
