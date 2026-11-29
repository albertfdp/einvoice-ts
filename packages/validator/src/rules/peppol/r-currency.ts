/**
 * Peppol rules on tax totals and currency: the amount elements (`cbc:Amount | cbc:BaseAmount |
 * ... | cbc:PayableAmount`: `PEPPOL-EN16931-R051`) and the tax total counts and signs, whose
 * Schematron context is the document root (`ubl-creditnote:CreditNote | ubl-invoice:Invoice`:
 * `R053`..`R055`).
 */
import type { Rule } from '../../engine/rule';

import { rule } from '../../engine/rule';

/**
 * The amount elements the Peppol currency contexts name (`R051`, `CL007`), by local name. In
 * the Peppol model these are all the amounts there are.
 *
 * @example
 * ```ts
 * import { AMOUNT_ELEMENTS } from './r-currency';
 *
 * AMOUNT_ELEMENTS.has('PayableAmount'); // true
 * ```
 */
export const AMOUNT_ELEMENTS: ReadonlySet<string> = new Set([
  'AllowanceTotalAmount',
  'Amount',
  'BaseAmount',
  'ChargeTotalAmount',
  'LineExtensionAmount',
  'PayableAmount',
  'PayableRoundingAmount',
  'PrepaidAmount',
  'PriceAmount',
  'TaxableAmount',
  'TaxAmount',
  'TaxExclusiveAmount',
  'TaxInclusiveAmount',
]);

/** Model path length of `cac:TaxTotal/cbc:TaxAmount` (`['taxTotal', i, 'taxAmount']`). */
const TAX_TOTAL_AMOUNT_DEPTH = 3;

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // context: the amounts, with cac:TaxTotal[cac:TaxSubtotal]/cbc:TaxAmount and
  // cac:TaxSubtotal/cbc:TaxAmount as the only tax amounts: @currencyID = $documentCurrencyCode
  rule('PEPPOL-EN16931-R051', {
    context: (view) => {
      const withBreakdown = new Set(view.taxTotalWithSubtotals().map((total) => total.path[1]));
      return view
        .amounts()
        .filter(
          ({ name, path }) =>
            AMOUNT_ELEMENTS.has(name) &&
            (name !== 'TaxAmount' ||
              path.length !== TAX_TOTAL_AMOUNT_DEPTH ||
              withBreakdown.has(path[1])),
        )
        .map(({ path, value }) => ({ node: value, path }));
    },
    // An absent attribute or document currency is an empty sequence: the comparison is false.
    test: (amount, ctx) =>
      (amount.currencyId !== undefined && amount.currencyId === ctx.documentCurrencyCode) ||
      ctx.fail({ at: ['currencyId'] }),
  }),
  // count(cac:TaxTotal[cac:TaxSubtotal]) = 1
  rule('PEPPOL-EN16931-R053', {
    at: 'document',
    test: (_document, ctx) => ctx.view.taxTotalWithSubtotals().length === 1 || ctx.fail(),
  }),
  // count(cac:TaxTotal[not(cac:TaxSubtotal)]) = (if (cbc:TaxCurrencyCode) then 1 else 0)
  rule('PEPPOL-EN16931-R054', {
    at: 'document',
    test: (document, ctx) =>
      ctx.view.taxTotalWithoutSubtotals().length ===
        (document.taxCurrencyCode === undefined ? 0 : 1) || ctx.fail(),
  }),
  // not(cbc:TaxCurrencyCode) or (TaxAmount[@currencyID = normalize-space(TaxCurrencyCode)] <= 0 and
  //   TaxAmount[@currencyID = normalize-space(DocumentCurrencyCode)] <= 0) or (... >= 0 and ... >= 0),
  // over cac:TaxTotal/cbc:TaxAmount, each comparison existential over its sequence
  rule('PEPPOL-EN16931-R055', {
    at: 'document',
    test: (document, ctx) => {
      if (document.taxCurrencyCode === undefined) {
        return true;
      }
      // Upstream compares `TaxAmount <= 0` as xs:double, so `-1E3`, `INF` and `NaN` would be
      // evaluated there; the XSD rejects them first, which the lexical pre-pass mirrors
      // (EINV-XSD-LEXICAL, and this rule is skipped). An amount without a value is an empty
      // sequence and takes no part in the comparisons.
      const signsIn = (code: string): number[] =>
        ctx.view.taxTotals().flatMap(({ node }) => {
          const total = node.taxAmount?.currencyId === code ? ctx.dec(node.taxAmount) : null;
          return total === null ? [] : [total.sign()];
        });
      const accountingSigns = signsIn(ctx.normSpace(document.taxCurrencyCode));
      const invoicedSigns = signsIn(ctx.normSpace(document.documentCurrencyCode));
      return (
        (accountingSigns.some((sign) => sign <= 0) && invoicedSigns.some((sign) => sign <= 0)) ||
        (accountingSigns.some((sign) => sign >= 0) && invoicedSigns.some((sign) => sign >= 0)) ||
        ctx.fail()
      );
    },
  }),
];
