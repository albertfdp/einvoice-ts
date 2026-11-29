/**
 * Peppol profile rules, from the "Restricted code lists and formatting" pattern: the document
 * type codes (`cbc:InvoiceTypeCode`: `PEPPOL-EN16931-P0100`, `P0112`; `cbc:CreditNoteTypeCode`:
 * `P0101`) and the VAT exemption reason code bindings
 * (`cac:TaxCategory[upper-case(cbc:TaxExemptionReasonCode)='VATEX-EU-X']`: `P0104`..`P0111`).
 *
 * `P0100`/`P0101` hold vacuously unless `$profile` is `01` or `02`. `P0112` allows its codes when
 * both parties are German by address, and `384` also when both are Slovak by `$supplierCountry`
 * and `$customerCountry` (VAT prefix first, then address). `cac:TaxCategory` is the document level allowance or charge
 * category and the VAT breakdown category (`cac:ClassifiedTaxCategory` is another element); the
 * exemption reason code of the context is upper-cased but not whitespace-normalized.
 */
import type { DocumentKind } from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';
import type { SpecRuleId } from '../../generated/spec-messages.generated';

import { rule } from '../../engine/rule';

/** A `cac:TaxCategory`, as far as the exemption bindings read it. */
interface ExemptionCategory {
  readonly id?: string | undefined;
  readonly taxExemptionReasonCode?: string | undefined;
}

/** The rule, the exemption reason code of its context and the category code its test requires. */
const EXEMPTIONS = [
  ['PEPPOL-EN16931-P0104', 'VATEX-EU-G', 'G'],
  ['PEPPOL-EN16931-P0105', 'VATEX-EU-O', 'O'],
  ['PEPPOL-EN16931-P0106', 'VATEX-EU-IC', 'K'],
  ['PEPPOL-EN16931-P0107', 'VATEX-EU-AE', 'AE'],
  ['PEPPOL-EN16931-P0108', 'VATEX-EU-D', 'E'],
  ['PEPPOL-EN16931-P0109', 'VATEX-EU-F', 'E'],
  ['PEPPOL-EN16931-P0110', 'VATEX-EU-I', 'E'],
  ['PEPPOL-EN16931-P0111', 'VATEX-EU-J', 'E'],
] as const satisfies readonly (readonly [SpecRuleId, string, string])[];

/**
 * `cbc:InvoiceTypeCode` or `cbc:CreditNoteTypeCode`, when the document is of that kind and has
 * one.
 *
 * @param view - The document view.
 * @param kind - The document kind whose type code is the context.
 * @returns The type code.
 */
function typeCode(view: DocumentView, kind: DocumentKind): Hit<string>[] {
  const code = view.typeCode();
  return view.kind !== kind || code === undefined
    ? []
    : [{ node: code, path: [kind === 'Invoice' ? 'invoiceTypeCode' : 'creditNoteTypeCode'] }];
}

/**
 * Every `cac:TaxCategory`, in document order.
 *
 * @param view - The document view.
 * @returns The categories.
 */
function taxCategories(view: DocumentView): readonly Hit<ExemptionCategory>[] {
  return [
    ...view.select('allowanceCharge[].taxCategory'),
    ...view.select('taxTotal[].taxSubtotal[].taxCategory'),
  ] as readonly Hit<ExemptionCategory>[];
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // not($profile = ('01','02')) or (some $code in tokenize('71 80 ... 877', '\s')
  //   satisfies normalize-space(text()) = $code)
  rule('PEPPOL-EN16931-P0100', {
    context: (view) => typeCode(view, 'Invoice'),
    test: (code, ctx) =>
      ctx.profile === 'Unknown' ||
      ctx.codes.has('PEPPOL-EN16931-P0100', ctx.normSpace(code)) ||
      ctx.fail(),
  }),
  // not($profile = ('01','02')) or (some $code in tokenize('381 396 81 83 532', '\s')
  //   satisfies normalize-space(text()) = $code)
  rule('PEPPOL-EN16931-P0101', {
    context: (view) => typeCode(view, 'CreditNote'),
    test: (code, ctx) =>
      ctx.profile === 'Unknown' ||
      ctx.codes.has('PEPPOL-EN16931-P0101', ctx.normSpace(code)) ||
      ctx.fail(),
  }),
  // not(normalize-space(.) = '326' or normalize-space(.) = '384' or normalize-space(.) = '389')
  //   or ($supplierCountryIsDE and $customerCountryIsDE)
  //   or (normalize-space(.) = '384' and $supplierCountry = 'SK' and $customerCountry = 'SK')
  rule('PEPPOL-EN16931-P0112', {
    context: (view) => typeCode(view, 'Invoice'),
    test: (code, ctx) => {
      const normalized = ctx.normSpace(code);
      return (
        !ctx.codes.has('PEPPOL-EN16931-P0112', normalized) ||
        (ctx.country.supplierAddress === 'DE' && ctx.country.customerAddress === 'DE') ||
        (normalized === '384' && ctx.country.supplier === 'SK' && ctx.country.customer === 'SK') ||
        ctx.fail()
      );
    },
  }),
  // context cac:TaxCategory[upper-case(cbc:TaxExemptionReasonCode)='VATEX-EU-X']: normalize-space(cbc:ID)='Y'
  ...EXEMPTIONS.map(([id, reason, category]) =>
    rule(id, {
      context: (view) =>
        taxCategories(view).filter(
          ({ node }) => node.taxExemptionReasonCode?.toUpperCase() === reason,
        ),
      test: (taxCategory, ctx) =>
        ctx.normSpace(taxCategory.id) === category || ctx.fail({ at: ['id'] }),
    }),
  ),
];
