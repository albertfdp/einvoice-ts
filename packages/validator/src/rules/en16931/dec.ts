/**
 * EN 16931 decimal-precision rules (`BR-DEC-*`): the amounts of the document level allowances
 * and charges, the document totals, the VAT breakdown and the lines have at most two fraction
 * digits.
 *
 * Every test is `string-length(substring-after(cbc:X, '.')) <= 2`, a count of the characters
 * after the decimal point in the document text, so it is taken on the raw string: `100.500` has
 * three fraction digits and a trailing space counts as one. An absent element counts as none.
 */
import type { UncheckedAmount } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Rule, Verdict } from '../../engine/rule';

import { rule } from '../../engine/rule';

/**
 * `string-length(substring-after(cbc:X, '.')) <= 2` for the amount under a property of the
 * context node.
 *
 * @param amount - The amount, possibly absent.
 * @param prop - The property the amount sits under, to point a failure at it.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function twoDecimals(amount: UncheckedAmount | undefined, prop: string, ctx: RuleContext): Verdict {
  return ctx.fractionDigits(amount?.value) <= 2 || ctx.fail({ at: [prop] });
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // /ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = false()]: cbc:Amount
  rule('BR-DEC-01', {
    context: (view) => view.docAllowances('cen'),
    test: (allowance, ctx) => twoDecimals(allowance.amount, 'amount', ctx),
  }),
  // /ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = false()]: cbc:BaseAmount
  rule('BR-DEC-02', {
    context: (view) => view.docAllowances('cen'),
    test: (allowance, ctx) => twoDecimals(allowance.baseAmount, 'baseAmount', ctx),
  }),
  // /ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = true()]: cbc:Amount
  rule('BR-DEC-05', {
    context: (view) => view.docCharges('cen'),
    test: (charge, ctx) => twoDecimals(charge.amount, 'amount', ctx),
  }),
  // /ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = true()]: cbc:BaseAmount
  rule('BR-DEC-06', {
    context: (view) => view.docCharges('cen'),
    test: (charge, ctx) => twoDecimals(charge.baseAmount, 'baseAmount', ctx),
  }),
  rule('BR-DEC-09', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.lineExtensionAmount, 'lineExtensionAmount', ctx),
  }),
  rule('BR-DEC-10', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.allowanceTotalAmount, 'allowanceTotalAmount', ctx),
  }),
  rule('BR-DEC-11', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.chargeTotalAmount, 'chargeTotalAmount', ctx),
  }),
  rule('BR-DEC-12', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.taxExclusiveAmount, 'taxExclusiveAmount', ctx),
  }),
  // (//cac:TaxTotal/cbc:TaxAmount[@currencyID = cbc:DocumentCurrencyCode] and (...)) or
  // (not(//cac:TaxTotal/cbc:TaxAmount[@currencyID = cbc:DocumentCurrencyCode]))
  //
  // Inside the predicate the context item is the cbc:TaxAmount, so `cbc:DocumentCurrencyCode`
  // selects a child of the amount, which never exists: the comparison with an empty sequence is
  // false, the node set is always empty and the `not(...)` branch always holds. The pinned
  // Schematron therefore never reports this rule, and neither does this port.
  rule('BR-DEC-13', {
    at: 'document',
    test: () => true,
  }),
  rule('BR-DEC-14', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.taxInclusiveAmount, 'taxInclusiveAmount', ctx),
  }),
  // Same construct as BR-DEC-13 with `cbc:TaxCurrencyCode`: the predicate looks for the code
  // under cbc:TaxAmount, so the rule never fires in the pinned Schematron.
  rule('BR-DEC-15', {
    at: 'document',
    test: () => true,
  }),
  rule('BR-DEC-16', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.prepaidAmount, 'prepaidAmount', ctx),
  }),
  rule('BR-DEC-17', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.payableRoundingAmount, 'payableRoundingAmount', ctx),
  }),
  rule('BR-DEC-18', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => twoDecimals(total.payableAmount, 'payableAmount', ctx),
  }),
  // cac:TaxTotal/cac:TaxSubtotal: cbc:TaxableAmount
  rule('BR-DEC-19', {
    context: (view) => view.taxSubtotals(),
    test: (subtotal, ctx) => twoDecimals(subtotal.taxableAmount, 'taxableAmount', ctx),
  }),
  // cac:TaxTotal/cac:TaxSubtotal: cbc:TaxAmount
  rule('BR-DEC-20', {
    context: (view) => view.taxSubtotals(),
    test: (subtotal, ctx) => twoDecimals(subtotal.taxAmount, 'taxAmount', ctx),
  }),
  // cac:InvoiceLine | cac:CreditNoteLine: cbc:LineExtensionAmount
  rule('BR-DEC-23', {
    context: (view) => view.lines(),
    test: (line, ctx) => twoDecimals(line.lineExtensionAmount, 'lineExtensionAmount', ctx),
  }),
  // //cac:InvoiceLine/cac:AllowanceCharge[cbc:ChargeIndicator = false()]: cbc:Amount
  rule('BR-DEC-24', {
    context: (view) => view.lineAllowances('cen'),
    test: (allowance, ctx) => twoDecimals(allowance.amount, 'amount', ctx),
  }),
  // //cac:InvoiceLine/cac:AllowanceCharge[cbc:ChargeIndicator = false()]: cbc:BaseAmount
  rule('BR-DEC-25', {
    context: (view) => view.lineAllowances('cen'),
    test: (allowance, ctx) => twoDecimals(allowance.baseAmount, 'baseAmount', ctx),
  }),
  // //cac:InvoiceLine/cac:AllowanceCharge[cbc:ChargeIndicator = true()]: cbc:Amount
  rule('BR-DEC-27', {
    context: (view) => view.lineCharges('cen'),
    test: (charge, ctx) => twoDecimals(charge.amount, 'amount', ctx),
  }),
  // //cac:InvoiceLine/cac:AllowanceCharge[cbc:ChargeIndicator = true()]: cbc:BaseAmount
  rule('BR-DEC-28', {
    context: (view) => view.lineCharges('cen'),
    test: (charge, ctx) => twoDecimals(charge.baseAmount, 'baseAmount', ctx),
  }),
];
