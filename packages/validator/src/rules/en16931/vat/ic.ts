/**
 * EN 16931 VAT category rules for intra-community supply (`BR-IC-*`, category `K`): the ten
 * template slots (seller *VAT* identifier and buyer VAT identifier, zero rate and tax, exemption
 * reason required) plus the two delivery rules, `BR-IC-11` (delivery date or invoicing period)
 * and `BR-IC-12` (deliver-to country).
 */
import type { UncheckedDocument } from '@einvoice-ts/core';

import type { Rule } from '../../../engine/rule';
import type { DocumentView } from '../../../engine/view';

import { rule } from '../../../engine/rule';
import { subtotalCategories, VAT_NORM, vatRules } from './template';

/**
 * `exists(cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory[VAT]/cbc:ID[normalize-space(.) = 'K'])`.
 *
 * @param view - The document view.
 * @returns `true` when there is an intra-community breakdown.
 */
function hasBreakdown(view: DocumentView): boolean {
  return subtotalCategories(view, 'K', VAT_NORM).length > 0;
}

/**
 * `string-length(x) > 1`, absent counting as empty.
 *
 * @param value - The text.
 * @returns `true` when it has at least two characters.
 */
function longerThanOne(value: string | undefined): boolean {
  return Array.from(value ?? '').length > 1;
}

/**
 * `cac:InvoicePeriod/*`: the period exists and has a child element.
 *
 * @param document - The document.
 * @returns `true` when it does.
 */
function hasPeriodChild(document: UncheckedDocument): boolean {
  const period = document.invoicePeriod;
  return period !== undefined && Object.values(period).some((child) => child !== undefined);
}

/** The rules of this family. */
export const rules: readonly Rule[] = Object.freeze([
  ...vatRules({
    breakdown: 'exactlyOne',
    code: 'K',
    exemption: 'required',
    identifiers: (ids) => (ids.supplierVat || ids.taxRepresentativeVat) && ids.customerVat,
    prefix: 'BR-IC',
    rate: 'zero',
    taxable: 'exact',
    taxAmount: 'zero',
  }),
  rule('BR-IC-11', {
    at: 'document',
    test: (document, ctx) =>
      !hasBreakdown(ctx.view) ||
      longerThanOne(document.delivery?.actualDeliveryDate) ||
      hasPeriodChild(document),
  }),
  rule('BR-IC-12', {
    at: 'document',
    test: (document, ctx) =>
      !hasBreakdown(ctx.view) ||
      longerThanOne(document.delivery?.deliveryLocation?.address?.country?.identificationCode),
  }),
]);
