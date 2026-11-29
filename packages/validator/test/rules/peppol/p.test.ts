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

const UNKNOWN_PROFILE = 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0#fr';
const SUPPLIER_COUNTRY = 'accountingSupplierParty.party.postalAddress.country.identificationCode';
const CUSTOMER_COUNTRY = 'accountingCustomerParty.party.postalAddress.country.identificationCode';
const SUPPLIER_VAT = 'accountingSupplierParty.party.partyTaxScheme[0].companyId';
const CUSTOMER_VAT = 'accountingCustomerParty.party.partyTaxScheme.companyId';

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

const typeCodes: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-P0100'), pass('PEPPOL-EN16931-P0112')],
    name: 'P0100: a commercial invoice',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', ' 380\n'),
    expectations: [pass('PEPPOL-EN16931-P0100')],
    name: 'P0100: the code is normalized',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', '381'),
    expectations: [fail('PEPPOL-EN16931-P0100', { at: 'invoiceTypeCode' })],
    name: 'P0100: a credit note code on an invoice',
  },
  {
    document: patch(patch(invoice, 'invoiceTypeCode', '381'), 'profileId', UNKNOWN_PROFILE),
    expectations: [pass('PEPPOL-EN16931-P0100')],
    name: 'P0100: vacuous for an unknown profile',
  },
  {
    document: patch(
      patch(invoice, 'invoiceTypeCode', '71'),
      'profileId',
      'urn:peppol:bis:billing_with_response',
    ),
    expectations: [pass('PEPPOL-EN16931-P0100')],
    name: 'P0100: billing with response',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', undefined),
    expectations: [pass('PEPPOL-EN16931-P0100'), pass('PEPPOL-EN16931-P0112')],
    name: 'P0100/P0112: no type code, no context',
  },
  {
    document: creditNote,
    expectations: [pass('PEPPOL-EN16931-P0101'), pass('PEPPOL-EN16931-P0100')],
    name: 'P0101: a credit note',
  },
  {
    document: patch(creditNote, 'creditNoteTypeCode', '380'),
    expectations: [fail('PEPPOL-EN16931-P0101', { at: 'creditNoteTypeCode' })],
    name: 'P0101: an invoice code on a credit note',
  },
  {
    document: patch(patch(creditNote, 'creditNoteTypeCode', '380'), 'profileId', UNKNOWN_PROFILE),
    expectations: [pass('PEPPOL-EN16931-P0101')],
    name: 'P0101: vacuous for an unknown profile',
  },
  {
    document: patch(creditNote, 'creditNoteTypeCode', undefined),
    expectations: [pass('PEPPOL-EN16931-P0101')],
    name: 'P0101: no type code, no context',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', '326'),
    expectations: [fail('PEPPOL-EN16931-P0112', { at: 'invoiceTypeCode' })],
    name: 'P0112: a partial invoice outside Germany',
  },
  {
    document: located(patch(invoice, 'invoiceTypeCode', '326'), 'DE', 'DE'),
    expectations: [pass('PEPPOL-EN16931-P0112')],
    name: 'P0112: a partial invoice between German parties',
  },
  {
    document: located(patch(invoice, 'invoiceTypeCode', ' 384 '), ' de', 'DE'),
    expectations: [pass('PEPPOL-EN16931-P0112')],
    name: 'P0112: a corrected invoice between German parties (normalized)',
  },
  {
    document: located(patch(invoice, 'invoiceTypeCode', '384'), 'DE', 'AT'),
    expectations: [fail('PEPPOL-EN16931-P0112', { at: 'invoiceTypeCode' })],
    name: 'P0112: a corrected invoice to a buyer outside Germany',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', '389'),
    expectations: [fail('PEPPOL-EN16931-P0112', { at: 'invoiceTypeCode' })],
    name: 'P0112: a self-billed invoice outside Germany',
  },
  {
    document: located(patch(invoice, 'invoiceTypeCode', '389'), 'DE', 'DE'),
    expectations: [pass('PEPPOL-EN16931-P0112')],
    name: 'P0112: a self-billed invoice between German parties',
  },
  {
    document: patch(
      patch(located(patch(invoice, 'invoiceTypeCode', '384'), 'AT', 'AT'), SUPPLIER_VAT, 'SK2020'),
      CUSTOMER_VAT,
      'sk2021',
    ),
    expectations: [pass('PEPPOL-EN16931-P0112')],
    name: 'P0112: a corrected invoice between Slovak parties, by VAT prefix first',
  },
  {
    document: patch(
      patch(located(patch(invoice, 'invoiceTypeCode', '384'), 'SK', 'SK'), SUPPLIER_VAT, 'SK2020'),
      CUSTOMER_VAT,
      'AT2021',
    ),
    expectations: [fail('PEPPOL-EN16931-P0112', { at: 'invoiceTypeCode' })],
    name: 'P0112: a corrected invoice from a Slovak seller to a buyer with another VAT prefix',
  },
  {
    document: patch(
      patch(located(patch(invoice, 'invoiceTypeCode', '326'), 'SK', 'SK'), SUPPLIER_VAT, 'SK2020'),
      CUSTOMER_VAT,
      'SK2021',
    ),
    expectations: [fail('PEPPOL-EN16931-P0112', { at: 'invoiceTypeCode' })],
    name: 'P0112: a partial invoice between Slovak parties',
  },
];

/** The exemption reason codes and the category each binds, per rule. */
const BINDINGS = [
  ['PEPPOL-EN16931-P0104', 'VATEX-EU-G', 'G'],
  ['PEPPOL-EN16931-P0105', 'VATEX-EU-O', 'O'],
  ['PEPPOL-EN16931-P0106', 'VATEX-EU-IC', 'K'],
  ['PEPPOL-EN16931-P0107', 'VATEX-EU-AE', 'AE'],
  ['PEPPOL-EN16931-P0108', 'VATEX-EU-D', 'E'],
  ['PEPPOL-EN16931-P0109', 'VATEX-EU-F', 'E'],
  ['PEPPOL-EN16931-P0110', 'VATEX-EU-I', 'E'],
  ['PEPPOL-EN16931-P0111', 'VATEX-EU-J', 'E'],
] as const;

const SUBTOTAL_CATEGORY = 'taxTotal[0].taxSubtotal[0].taxCategory';

/**
 * The base invoice with an exemption reason code on its VAT breakdown category.
 *
 * @param code - The exemption reason code.
 * @param category - The category code.
 * @returns The invoice.
 */
const exempt = (code: string, category: string): UncheckedDocument =>
  patch(
    patch(invoice, `${SUBTOTAL_CATEGORY}.taxExemptionReasonCode`, code),
    `${SUBTOTAL_CATEGORY}.id`,
    category,
  );

const exemptions: readonly Case[] = BINDINGS.flatMap(([id, code, category]) => [
  {
    document: exempt(code, category),
    expectations: [pass(id)],
    name: `${id}: ${code} with category ${category}`,
  },
  {
    document: exempt(code.toLowerCase(), ` ${category}\n`),
    expectations: [pass(id)],
    name: `${id}: the reason code is upper-cased and the category normalized`,
  },
  {
    document: exempt(code, 'S'),
    expectations: [fail(id, { at: `${SUBTOTAL_CATEGORY}.id` })],
    name: `${id}: ${code} with category S`,
  },
  {
    document: patch(invoice, 'allowanceCharge[0].taxCategory.taxExemptionReasonCode', code),
    expectations: [fail(id, { at: 'allowanceCharge[0].taxCategory.id' })],
    name: `${id}: a document level allowance or charge category`,
  },
]);

const exemptionContext: readonly Case[] = [
  {
    document: exempt(' VATEX-EU-G', 'S'),
    expectations: [pass('PEPPOL-EN16931-P0104')],
    name: 'P0104: the reason code of the context is not normalized',
  },
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-P0104')],
    name: 'P0104: no reason code, no context',
  },
];

describe('Peppol profile rules', () => {
  it.each([...typeCodes, ...exemptions, ...exemptionContext])(
    '$name',
    ({ document, expectations }) => {
      expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
    },
  );
});
