/**
 * EN 16931 core rules on allowances and charges: document level
 * (`/ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = false()|true()]` and the credit note
 * twin: `BR-31`..`BR-33`, `BR-36`..`BR-38`) and line level
 * (`//cac:InvoiceLine/cac:AllowanceCharge[...]` and the credit note twin: `BR-41`..`BR-44`).
 *
 * `cbc:ChargeIndicator = false()` casts the indicator to `xs:boolean`, so the contexts use the
 * view's `cen` reading (`0`/`1` count, other text selects neither).
 */
import type { UncheckedAllowanceCharge, UncheckedLineAllowanceCharge } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Rule, Verdict } from '../../engine/rule';

import { rule } from '../../engine/rule';
import { taxSchemeIsVatNorm } from '../../engine/selectors';

/**
 * `exists(cbc:Amount)`.
 *
 * @param charge - The allowance or charge.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function amountExists(
  charge: UncheckedAllowanceCharge | UncheckedLineAllowanceCharge,
  ctx: RuleContext,
): Verdict {
  return charge.amount !== undefined || ctx.fail({ at: ['amount'] });
}

/**
 * `exists(cbc:AllowanceChargeReason) or exists(cbc:AllowanceChargeReasonCode)`.
 *
 * @param charge - The allowance or charge.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function reasonExists(
  charge: UncheckedAllowanceCharge | UncheckedLineAllowanceCharge,
  ctx: RuleContext,
): Verdict {
  return (
    charge.allowanceChargeReason !== undefined ||
    charge.allowanceChargeReasonCode !== undefined ||
    ctx.fail({ at: ['allowanceChargeReason'] })
  );
}

/**
 * `exists(cac:TaxCategory[cac:TaxScheme/normalize-space(upper-case(cbc:ID))='VAT']/cbc:ID)`.
 *
 * @param charge - The document level allowance or charge.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function vatCategoryCodeExists(charge: UncheckedAllowanceCharge, ctx: RuleContext): Verdict {
  return (
    (taxSchemeIsVatNorm(charge.taxCategory) && charge.taxCategory?.id !== undefined) ||
    ctx.fail({ at: ['taxCategory', 'id'] })
  );
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // Document level allowances.
  rule('BR-31', { context: (view) => view.docAllowances('cen'), test: amountExists }),
  rule('BR-32', { context: (view) => view.docAllowances('cen'), test: vatCategoryCodeExists }),
  rule('BR-33', { context: (view) => view.docAllowances('cen'), test: reasonExists }),

  // Document level charges.
  rule('BR-36', { context: (view) => view.docCharges('cen'), test: amountExists }),
  rule('BR-37', { context: (view) => view.docCharges('cen'), test: vatCategoryCodeExists }),
  rule('BR-38', { context: (view) => view.docCharges('cen'), test: reasonExists }),

  // Line level allowances.
  rule('BR-41', { context: (view) => view.lineAllowances('cen'), test: amountExists }),
  rule('BR-42', { context: (view) => view.lineAllowances('cen'), test: reasonExists }),

  // Line level charges.
  rule('BR-43', { context: (view) => view.lineCharges('cen'), test: amountExists }),
  rule('BR-44', { context: (view) => view.lineCharges('cen'), test: reasonExists }),
];
