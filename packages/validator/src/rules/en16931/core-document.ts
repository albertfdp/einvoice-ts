/**
 * EN 16931 core rules whose Schematron context is the document root
 * (`/ubl:Invoice | /cn:CreditNote`: `BR-01`..`BR-08`, `BR-10`, `BR-16`, `BR-53`), and those whose
 * context belongs to no other core file: the legal monetary total (`BR-12`..`BR-15`), the
 * document level invoice period (`BR-29`), the VAT breakdown (`BR-45`..`BR-48`), additional
 * supporting documents (`BR-52`) and preceding invoice references (`BR-55`).
 *
 * Each test transliterates its assert: `exists()` is presence in the model (an empty element
 * exists), `normalize-space(x) != ''` is presence with non-blank text.
 */
import type { Rule } from '../../engine/rule';

import { endNotBeforeStart } from '../../engine/dates';
import { rule } from '../../engine/rule';
import { taxSchemeIsVatNorm } from '../../engine/selectors';

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // normalize-space(cbc:CustomizationID) != ''
  rule('BR-01', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.customizationId) !== '' || ctx.fail({ at: ['customizationId'] }),
  }),
  // normalize-space(cbc:ID) != ''
  rule('BR-02', {
    at: 'document',
    test: (document, ctx) => ctx.normSpace(document.id) !== '' || ctx.fail({ at: ['id'] }),
  }),
  // normalize-space(cbc:IssueDate) != ''
  rule('BR-03', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.issueDate) !== '' || ctx.fail({ at: ['issueDate'] }),
  }),
  // normalize-space(cbc:InvoiceTypeCode) != '' or normalize-space(cbc:CreditNoteTypeCode) != ''
  rule('BR-04', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(ctx.view.typeCode()) !== '' ||
      ctx.fail({
        at: [document.kind === 'Invoice' ? 'invoiceTypeCode' : 'creditNoteTypeCode'],
      }),
  }),
  // normalize-space(cbc:DocumentCurrencyCode) != ''
  rule('BR-05', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.documentCurrencyCode) !== '' ||
      ctx.fail({ at: ['documentCurrencyCode'] }),
  }),
  // normalize-space(cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName) != ''
  rule('BR-06', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.accountingSupplierParty?.party?.partyLegalEntity?.registrationName) !==
        '' ||
      ctx.fail({
        at: ['accountingSupplierParty', 'party', 'partyLegalEntity', 'registrationName'],
      }),
  }),
  // normalize-space(cac:AccountingCustomerParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName) != ''
  rule('BR-07', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.accountingCustomerParty?.party?.partyLegalEntity?.registrationName) !==
        '' ||
      ctx.fail({
        at: ['accountingCustomerParty', 'party', 'partyLegalEntity', 'registrationName'],
      }),
  }),
  // exists(cac:AccountingSupplierParty/cac:Party/cac:PostalAddress)
  rule('BR-08', {
    at: 'document',
    test: (document, ctx) =>
      document.accountingSupplierParty?.party?.postalAddress !== undefined ||
      ctx.fail({ at: ['accountingSupplierParty', 'party', 'postalAddress'] }),
  }),
  // exists(cac:AccountingCustomerParty/cac:Party/cac:PostalAddress)
  rule('BR-10', {
    at: 'document',
    test: (document, ctx) =>
      document.accountingCustomerParty?.party?.postalAddress !== undefined ||
      ctx.fail({ at: ['accountingCustomerParty', 'party', 'postalAddress'] }),
  }),
  // cac:LegalMonetaryTotal: exists(cbc:LineExtensionAmount)
  rule('BR-12', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) =>
      total.lineExtensionAmount !== undefined || ctx.fail({ at: ['lineExtensionAmount'] }),
  }),
  // cac:LegalMonetaryTotal: exists(cbc:TaxExclusiveAmount)
  rule('BR-13', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) =>
      total.taxExclusiveAmount !== undefined || ctx.fail({ at: ['taxExclusiveAmount'] }),
  }),
  // cac:LegalMonetaryTotal: exists(cbc:TaxInclusiveAmount)
  rule('BR-14', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) =>
      total.taxInclusiveAmount !== undefined || ctx.fail({ at: ['taxInclusiveAmount'] }),
  }),
  // cac:LegalMonetaryTotal: exists(cbc:PayableAmount)
  rule('BR-15', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => total.payableAmount !== undefined || ctx.fail({ at: ['payableAmount'] }),
  }),
  // exists(cac:InvoiceLine) or exists(cac:CreditNoteLine)
  rule('BR-16', {
    at: 'document',
    test: (document, ctx) =>
      ctx.view.lines().length > 0 ||
      ctx.fail({ at: [document.kind === 'Invoice' ? 'invoiceLine' : 'creditNoteLine'] }),
  }),
  // cac:InvoicePeriod (line periods are taken by the BR-30 rule, which comes first in the
  // pattern): see endNotBeforeStart
  rule('BR-29', {
    at: 'invoicePeriod',
    test: (period, ctx) => endNotBeforeStart(period) || ctx.fail({ at: ['endDate'] }),
  }),
  // cac:TaxTotal/cac:TaxSubtotal: exists(cbc:TaxableAmount)
  rule('BR-45', {
    at: 'taxTotal[].taxSubtotal[]',
    test: (subtotal, ctx) =>
      subtotal.taxableAmount !== undefined || ctx.fail({ at: ['taxableAmount'] }),
  }),
  // cac:TaxTotal/cac:TaxSubtotal: exists(cbc:TaxAmount)
  rule('BR-46', {
    at: 'taxTotal[].taxSubtotal[]',
    test: (subtotal, ctx) => subtotal.taxAmount !== undefined || ctx.fail({ at: ['taxAmount'] }),
  }),
  // cac:TaxTotal/cac:TaxSubtotal:
  // exists(cac:TaxCategory[cac:TaxScheme/normalize-space(upper-case(cbc:ID))='VAT']/cbc:ID)
  rule('BR-47', {
    at: 'taxTotal[].taxSubtotal[]',
    test: (subtotal, ctx) =>
      (taxSchemeIsVatNorm(subtotal.taxCategory) && subtotal.taxCategory?.id !== undefined) ||
      ctx.fail({ at: ['taxCategory', 'id'] }),
  }),
  // cac:TaxTotal/cac:TaxSubtotal:
  // exists(cac:TaxCategory[<VAT>]/cbc:Percent) or (cac:TaxCategory[<VAT>]/normalize-space(cbc:ID)='O')
  rule('BR-48', {
    at: 'taxTotal[].taxSubtotal[]',
    test: (subtotal, ctx) => {
      const vat = taxSchemeIsVatNorm(subtotal.taxCategory) ? subtotal.taxCategory : undefined;
      return (
        vat?.percent !== undefined ||
        ctx.normSpace(vat?.id) === 'O' ||
        ctx.fail({ at: ['taxCategory', 'percent'] })
      );
    },
  }),
  // cac:AdditionalDocumentReference: normalize-space(cbc:ID) != ''
  rule('BR-52', {
    at: 'additionalDocumentReference[]',
    test: (reference, ctx) => ctx.normSpace(reference.id?.value) !== '' || ctx.fail({ at: ['id'] }),
  }),
  // every $taxcurrency in cbc:TaxCurrencyCode satisfies
  //   exists(//cac:TaxTotal/cbc:TaxAmount[@currencyID=$taxcurrency])
  rule('BR-53', {
    at: 'document',
    test: (document, ctx) =>
      document.taxCurrencyCode === undefined ||
      ctx.view
        .taxTotals()
        .some((total) => total.node.taxAmount?.currencyId === document.taxCurrencyCode) ||
      ctx.fail({ at: ['taxCurrencyCode'] }),
  }),
  // cac:BillingReference: exists(cac:InvoiceDocumentReference/cbc:ID)
  rule('BR-55', {
    at: 'billingReference[]',
    test: (reference, ctx) =>
      reference.invoiceDocumentReference?.id !== undefined ||
      ctx.fail({ at: ['invoiceDocumentReference', 'id'] }),
  }),
];
