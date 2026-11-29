/**
 * EN 16931 VAT category rules for services outside the scope of VAT (`BR-O-*`): the ten
 * template slots (no seller, tax representative or buyer VAT identifier at all, no rate, zero
 * tax, an exemption reason required) plus `BR-O-11` to `BR-O-14`, which forbid any other VAT
 * category in the breakdown, on the lines and on the document allowances and charges once an
 * `O` breakdown exists.
 */
import type { Hit, Rule } from '../../../engine/rule';
import type { DocumentView } from '../../../engine/view';
import type { SpecRuleId } from '../../../generated/spec-messages.generated';
import type { VatCategory } from './template';

import { rule } from '../../../engine/rule';
import { normalizeSpace, taxSchemeIsVatNorm } from '../../../engine/selectors';
import {
  carriedCategoryHits,
  lineCategoryHits,
  subtotalCategories,
  VAT_NORM,
  vatRules,
} from './template';

/**
 * `exists(cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory[VAT]/cbc:ID[normalize-space(.) = 'O'])`.
 *
 * @param view - The document view.
 * @returns `true` when there is an out-of-scope breakdown.
 */
function hasBreakdown(view: DocumentView): boolean {
  return subtotalCategories(view, 'O', VAT_NORM).length > 0;
}

/**
 * `[normalize-space(cbc:ID) != 'O'][cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT']`:
 * the first category of the `VAT` scheme whose `normalize-space(cbc:ID)` is not `O`. An absent
 * `cbc:ID` normalizes to the empty string, so a category without an id counts too.
 *
 * @param categories - The categories to search.
 * @returns The offender, or `undefined`.
 */
function otherCategory(categories: readonly Hit<VatCategory>[]): Hit<VatCategory> | undefined {
  return categories.find(
    (hit) => taxSchemeIsVatNorm(hit.node) && normalizeSpace(hit.node.id) !== 'O',
  );
}

/**
 * One of `BR-O-11` to `BR-O-14`: with an `O` breakdown, no other VAT category in a set.
 *
 * @param id - The rule id.
 * @param select - The categories the rule looks at.
 * @returns The rule.
 */
function noOtherCategory(
  id: SpecRuleId,
  select: (view: DocumentView) => readonly Hit<VatCategory>[],
): Rule {
  return rule(id, {
    at: 'document',
    test: (_document, ctx) => {
      if (!hasBreakdown(ctx.view)) {
        return true;
      }
      const offender = otherCategory(select(ctx.view));
      return offender === undefined || ctx.fail({ at: offender.path });
    },
  });
}

/** The rules of this family. */
export const rules: readonly Rule[] = Object.freeze([
  ...vatRules({
    breakdown: 'exactlyOne',
    code: 'O',
    exemption: 'required',
    identifiers: (ids) => !ids.supplierVat && !ids.taxRepresentativeVat && !ids.customerVat,
    prefix: 'BR-O',
    rate: 'absent',
    taxable: 'exact',
    taxAmount: 'zero',
  }),
  noOtherCategory('BR-O-11', (view) => carriedCategoryHits(view.taxSubtotals())),
  noOtherCategory('BR-O-12', (view) => lineCategoryHits(view.lines())),
  noOtherCategory('BR-O-13', (view) => carriedCategoryHits(view.docAllowances('cen'))),
  noOtherCategory('BR-O-14', (view) => carriedCategoryHits(view.docCharges('cen'))),
]);
