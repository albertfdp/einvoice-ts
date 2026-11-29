/**
 * Peppol rules on allowances and charges: document and line level
 * (`ubl-invoice:Invoice/cac:AllowanceCharge | .../cac:InvoiceLine/cac:AllowanceCharge` and the
 * credit note twins: `PEPPOL-EN16931-R040`..`R043`) and price level
 * (`cac:Price/cac:AllowanceCharge`: `R044`, `R046`).
 *
 * The three document/line level contexts sit in one Schematron pattern, and a node is tested
 * only by the first rule of a pattern whose context matches it: an allowance or charge with a
 * percentage but no base amount is judged by `R041` alone, one with a base amount but no
 * percentage by `R042` alone, and only the rest reach `R040` and `R043`.
 *
 * `cbc:ChargeIndicator` is compared as literal text (`normalize-space() = 'true'`), the Peppol
 * reading. Arithmetic is decimal; an operand that is present but not a lexical decimal is the
 * lexical pre-pass's (`EINV-XSD-LEXICAL`): the cast throws and the engine skips the assert for
 * that node, as the XSD would have stopped the Schematron from running.
 */
import type {
  UncheckedAllowanceCharge,
  UncheckedLineAllowanceCharge,
  UncheckedPrice,
} from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';
import { chargeIndicatorKind } from '../../engine/selectors';

/** A document level or line level allowance or charge. */
export type DocumentOrLineAllowanceCharge = UncheckedAllowanceCharge | UncheckedLineAllowanceCharge;

/** The `div 100` of R040. */
const HUNDRED = Decimal.from(100);

/**
 * `/*\/cac:AllowanceCharge | /*\/cac:InvoiceLine/cac:AllowanceCharge` (or
 * `cac:CreditNoteLine`): every document level allowance or charge, then every line level one,
 * in document order. Price allowances are not included.
 *
 * @param view - The document view.
 * @returns The allowances and charges.
 * @example
 * ```ts
 * import { allowanceCharges } from './r-allowances';
 *
 * allowanceCharges(view).map((hit) => hit.path); // [['allowanceCharge', 0], ['invoiceLine', 0, 'allowanceCharge', 0]]
 * ```
 */
export function allowanceCharges(view: DocumentView): Hit<DocumentOrLineAllowanceCharge>[] {
  const root = view.root;
  const documentLevel = (root.allowanceCharge ?? []).map((node, index) => ({
    node,
    parent: root,
    path: ['allowanceCharge', index],
  }));
  const lineLevel = view.lines().flatMap((line) =>
    (line.node.allowanceCharge ?? []).map((node, index) => ({
      node,
      parent: line.node,
      path: [...line.path, 'allowanceCharge', index],
    })),
  );
  return [...documentLevel, ...lineLevel];
}

/**
 * The allowances and charges that reach the pattern's last rule (`R040`, `R043`): both a
 * percentage and a base amount, or neither.
 *
 * @param view - The document view.
 * @returns The allowances and charges.
 */
function neitherOrBoth(view: DocumentView): Hit<DocumentOrLineAllowanceCharge>[] {
  return allowanceCharges(view).filter(
    ({ node }) => (node.multiplierFactorNumeric === undefined) === (node.baseAmount === undefined),
  );
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // not(cbc:MultiplierFactorNumeric and cbc:BaseAmount) or u:slack(if (cbc:Amount) then cbc:Amount
  //   else 0, (xs:decimal(cbc:BaseAmount) * xs:decimal(cbc:MultiplierFactorNumeric)) div 100, 0.02)
  rule('PEPPOL-EN16931-R040', {
    context: neitherOrBoth,
    test: (charge, ctx) => {
      // Neither element (the first disjunct), or an element without a value, yields null.
      const base = ctx.dec(charge.baseAmount);
      const percentage = ctx.dec(charge.multiplierFactorNumeric);
      const amount = charge.amount === undefined ? Decimal.ZERO : ctx.dec(charge.amount);
      if (base === null || percentage === null || amount === null) {
        return true;
      }
      const expected = base.mul(percentage).div(HUNDRED);
      return (
        ctx.slack(amount, expected, '0.02') ||
        ctx.fail({ at: ['amount'], data: { expected: ctx.round2(expected).toString() } })
      );
    },
  }),
  // context ...cac:AllowanceCharge[cbc:MultiplierFactorNumeric and not(cbc:BaseAmount)]: false()
  rule('PEPPOL-EN16931-R041', {
    context: (view) =>
      allowanceCharges(view).filter(
        ({ node }) => node.multiplierFactorNumeric !== undefined && node.baseAmount === undefined,
      ),
    test: (_charge, ctx) => ctx.fail(),
  }),
  // context ...cac:AllowanceCharge[not(cbc:MultiplierFactorNumeric) and cbc:BaseAmount]: false()
  rule('PEPPOL-EN16931-R042', {
    context: (view) =>
      allowanceCharges(view).filter(
        ({ node }) => node.multiplierFactorNumeric === undefined && node.baseAmount !== undefined,
      ),
    test: (_charge, ctx) => ctx.fail(),
  }),
  // normalize-space(cbc:ChargeIndicator/text()) = 'true' or ... = 'false'
  rule('PEPPOL-EN16931-R043', {
    context: neitherOrBoth,
    test: (charge, ctx) =>
      chargeIndicatorKind(charge.chargeIndicator, 'peppol') !== undefined ||
      ctx.fail({ at: ['chargeIndicator'] }),
  }),
  // normalize-space(cbc:ChargeIndicator) = 'false'
  rule('PEPPOL-EN16931-R044', {
    context: (view) => view.priceAllowances(),
    test: (charge, ctx) =>
      ctx.normSpace(charge.chargeIndicator) === 'false' || ctx.fail({ at: ['chargeIndicator'] }),
  }),
  // not(cbc:BaseAmount) or xs:decimal(../cbc:PriceAmount) = xs:decimal(cbc:BaseAmount) - xs:decimal(cbc:Amount)
  rule('PEPPOL-EN16931-R046', {
    context: (view) => view.priceAllowances(),
    test: (charge, ctx, hit) => {
      if (charge.baseAmount === undefined) {
        return true;
      }
      const net = ctx.dec((hit.parent as UncheckedPrice).priceAmount);
      const gross = ctx.dec(charge.baseAmount);
      const discount = ctx.dec(charge.amount);
      // An absent price, gross price or discount is an empty sequence, and a comparison with
      // it is false.
      return (
        (net !== null && gross !== null && discount !== null && net.eq(gross.sub(discount))) ||
        ctx.fail()
      );
    },
  }),
];
