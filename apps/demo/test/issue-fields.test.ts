import type { Issue, ModelPath } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import { sampleValues } from '@/create/form-schema';
import { issueField, issuesByField } from '@/create/issue-fields';
import { runPipeline } from '@/create/pipeline';

describe('issueField', () => {
  it.each<[string, ModelPath, string]>([
    ['PEPPOL-COMMON-R043', ['accountingCustomerParty', 'party', 'endpointId'], 'buyer.endpointId'],
    ['X', ['accountingSupplierParty', 'party', 'endpointId', 'schemeId'], 'seller.endpointScheme'],
    ['X', ['accountingSupplierParty', 'party', 'partyTaxScheme', 0, 'companyId'], 'seller.vatId'],
    [
      'X',
      ['accountingCustomerParty', 'party', 'partyLegalEntity', 'registrationName'],
      'buyer.name',
    ],
    ['X', ['accountingCustomerParty', 'party', 'partyLegalEntity', 'companyId'], 'buyer.companyId'],
    ['X', ['accountingCustomerParty', 'party', 'contact', 'electronicMail'], 'buyer.email'],
    ['X', ['accountingSupplierParty', 'party', 'postalAddress', 'streetName'], 'seller.street'],
    ['X', ['accountingSupplierParty', 'party', 'postalAddress', 'cityName'], 'seller.city'],
    ['X', ['accountingSupplierParty', 'party', 'postalAddress', 'postalZone'], 'seller.postalCode'],
    [
      'X',
      ['accountingCustomerParty', 'party', 'postalAddress', 'country', 'identificationCode'],
      'buyer.country',
    ],
    ['PEPPOL-EN16931-R003', ['buyerReference'], 'buyerReference'],
    ['X', ['documentCurrencyCode'], 'currency'],
    ['X', ['orderReference', 'id'], 'orderReference'],
    ['BR-CO-25', ['legalMonetaryTotal', 'payableAmount'], 'dueDate'],
    ['BR-S-02', [], 'seller.vatId'],
    ['BR-61', ['paymentMeans', 0, 'payeeFinancialAccount', 'id'], 'payment.iban'],
    ['X', ['paymentMeans', 0, 'payeeFinancialAccount', 'name'], 'payment.accountName'],
    ['X', ['paymentMeans', 0, 'paymentId'], 'payment.reference'],
    ['X', ['paymentMeans', 0, 'paymentMeansCode'], 'payment.meansCode'],
    ['X', ['paymentTerms', 'note'], 'payment.terms'],
    ['X', ['invoiceLine'], 'lines'],
    ['X', ['invoiceLine', 1, 'invoicedQuantity', 'unitCode'], 'lines.1.unitCode'],
    ['X', ['invoiceLine', 1, 'invoicedQuantity'], 'lines.1.quantity'],
    ['X', ['invoiceLine', 0, 'item', 'name'], 'lines.0.name'],
    ['X', ['invoiceLine', 0, 'item', 'classifiedTaxCategory', 'percent'], 'lines.0.vatRate'],
    ['BR-O-12', ['invoiceLine', 1, 'item', 'classifiedTaxCategory'], 'lines.1.vatCategory'],
    ['X', ['invoiceLine', 0, 'price', 'priceAmount'], 'lines.0.price'],
  ])('maps %s at %j to %s', (id, path, field) => {
    expect(issueField({ id, path })).toBe(field);
  });

  it.each<ModelPath>([
    ['legalMonetaryTotal', 'payableAmount'],
    ['invoiceLine', 0, 'lineExtensionAmount'],
    ['invoiceLine', 0, 'item', 'sellersItemIdentification'],
    ['accountingSupplierParty', 'party', 'partyIdentification'],
    ['paymentMeans', 0, 'cardAccount'],
    ['taxTotal', 0, 'taxAmount'],
    ['taxTotal', 0, 'taxSubtotal', 0, 'taxCategory'],
  ])('leaves %j without a field', (...path) => {
    expect(issueField({ id: 'X', path })).toBeUndefined();
  });

  it('maps a missing exemption reason to the reason field of its VAT category', () => {
    const values = structuredClone(sampleValues);
    values.lines[1].vatCategory = 'E';
    values.lines[1].vatRate = '0';
    const result = runPipeline(values);
    if (result.status !== 'ok') throw new Error(result.message);
    const issue = result.validation.issues.find(({ id }) => id === 'BR-E-10');

    expect(issue && issueField(issue, result.invoice)).toBe('exemptionReasons.E');
  });
});

describe('issuesByField', () => {
  it('groups issues by field and drops those without one', () => {
    const issue = (id: string, path: ModelPath) => ({ id, path }) as Issue;
    const first = issue('BR-S-02', []);
    const second = issue('X', ['accountingSupplierParty', 'party', 'partyTaxScheme']);

    const grouped = issuesByField([first, issue('BR-CO-15', ['legalMonetaryTotal']), second]);

    expect([...grouped]).toEqual([['seller.vatId', [first, second]]]);
  });
});
