/**
 * Peppol rules on the lines: the line itself (`cac:InvoiceLine | cac:CreditNoteLine`:
 * `PEPPOL-EN16931-R100`, `R101`, `R120`, `R121`), the line period dates
 * (`.../cac:InvoiceLine/cac:InvoicePeriod/cbc:StartDate|EndDate` of a document with an invoice
 * period date: `R110`, `R111`) and the price base quantity (`cac:Price/cbc:BaseQuantity[@unitCode]`:
 * `R130`).
 *
 * Arithmetic is decimal and follows the Schematron's `<let>`s: absent operands take their
 * defaults, the division comes before the multiplication, and allowance and charge totals are
 * rounded to two decimals. An operand that is present but not a lexical decimal (or a date that
 * does not cast) is the lexical pre-pass's (`EINV-XSD-LEXICAL`): the cast throws and the engine
 * skips the assert for that node, as the XSD would have stopped the Schematron from running.
 */
import type { UncheckedLineAllowanceCharge, UncheckedQuantity } from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView, UncheckedLine } from '../../engine/view';

import { endNotBeforeStart } from '../../engine/dates';
import { rule } from '../../engine/rule';
import { droppedOccurrences, occurrences } from './r-document';

/** The parser diagnostics for a line `cac:DocumentReference` over its cap of one. */
const DOCUMENT_REFERENCE_OVERFLOW_IDS: ReadonlySet<string> = new Set([
  'EINV-XML-CARDINALITY',
  'UBL-SR-52',
]);

/** R130's context node: the base quantity's unit, with the line quantity it must match. */
interface BaseQuantityUnit {
  /** `$quantity`: the line's `cbc:InvoicedQuantity` or `cbc:CreditedQuantity`, if any. */
  readonly quantity: UncheckedQuantity | undefined;
  /** `cac:Price/cbc:BaseQuantity/@unitCode`. */
  readonly unitCode: string;
}

/**
 * `if (x) then xs:decimal(x) else default`; a leaf without a value counts as absent.
 *
 * @param leaf - The operand, possibly absent.
 * @param fallback - Its value when absent.
 * @param ctx - The rule context.
 * @returns The decimal.
 */
function operand(leaf: unknown, fallback: Decimal, ctx: RuleContext): Decimal {
  return ctx.dec(leaf) ?? fallback;
}

/**
 * `round(sum(cac:AllowanceCharge[...]/cbc:Amount/xs:decimal(.)) * 10 * 10) div 100`, which is
 * zero for no allowances (the `else 0` branch).
 *
 * @param charges - The line's allowances or charges.
 * @param ctx - The rule context.
 * @returns The rounded total.
 */
function roundedTotal(
  charges: readonly Hit<UncheckedLineAllowanceCharge>[],
  ctx: RuleContext,
): Decimal {
  return ctx.round2(ctx.sum(charges.map(({ node }) => node.amount)));
}

/**
 * `/*[cac:InvoicePeriod/cbc:X]/cac:InvoiceLine/cac:InvoicePeriod/cbc:X` (or the credit note
 * twin): the line period dates of one bound, when the document period has that bound.
 *
 * @param view - The document view.
 * @param bound - Which date.
 * @returns The line dates.
 */
function linePeriodDates(view: DocumentView, bound: 'endDate' | 'startDate'): Hit<string>[] {
  if (view.root.invoicePeriod?.[bound] === undefined) {
    return [];
  }
  return view.lines().flatMap((line) => {
    const date = line.node.invoicePeriod?.[bound];
    return date === undefined
      ? []
      : [
          {
            node: date,
            parent: line.node.invoicePeriod,
            path: [...line.path, 'invoicePeriod', bound],
          },
        ];
  });
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // count(cac:DocumentReference) <= 1, counting the references in the model plus the ones the
  // parser dropped over the cap on this line
  rule('PEPPOL-EN16931-R100', {
    context: (view) => view.lines(),
    test: (line, ctx, hit) =>
      occurrences(line.documentReference).length +
        droppedOccurrences(ctx, DOCUMENT_REFERENCE_OVERFLOW_IDS, [
          ...hit.path,
          'documentReference',
        ]) <=
        1 || ctx.fail(),
  }),
  // not(cac:DocumentReference) or (cac:DocumentReference/cbc:DocumentTypeCode = '130')
  rule('PEPPOL-EN16931-R101', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      const references = occurrences(line.documentReference);
      return (
        references.length === 0 ||
        references.some((reference) => reference.documentTypeCode === '130') ||
        ctx.fail({ at: ['documentReference'] })
      );
    },
  }),
  // xs:date(text()) >= xs:date(../../../cac:InvoicePeriod/cbc:StartDate)
  // An empty element has no text node: xs:date(()) is the empty sequence, the comparison is
  // false and the assert fires. Whitespace-only text is a cast error and stays skipped.
  rule('PEPPOL-EN16931-R110', {
    context: (view) => linePeriodDates(view, 'startDate'),
    test: (date, ctx) =>
      (date !== '' &&
        endNotBeforeStart({ endDate: date, startDate: ctx.view.root.invoicePeriod?.startDate })) ||
      ctx.fail(),
  }),
  // xs:date(text()) <= xs:date(../../../cac:InvoicePeriod/cbc:EndDate), empty text as for R110
  rule('PEPPOL-EN16931-R111', {
    context: (view) => linePeriodDates(view, 'endDate'),
    test: (date, ctx) =>
      (date !== '' &&
        endNotBeforeStart({ endDate: ctx.view.root.invoicePeriod?.endDate, startDate: date })) ||
      ctx.fail(),
  }),
  // u:slack($lineExtensionAmount, ($quantity * ($priceAmount div $baseQuantity))
  //   + $chargesTotal - $allowancesTotal, 0.02)
  rule('PEPPOL-EN16931-R120', {
    context: (view) => view.lines(),
    test: (line: UncheckedLine, ctx, hit) => {
      const lineExtension = operand(line.lineExtensionAmount, Decimal.ZERO, ctx);
      const quantity = operand(ctx.view.quantity(hit)?.node, Decimal.ONE, ctx);
      const price = operand(line.price?.priceAmount, Decimal.ZERO, ctx);
      // if (cac:Price/cbc:BaseQuantity and xs:decimal(cac:Price/cbc:BaseQuantity) != 0) ... else 1
      const baseQuantity = operand(line.price?.baseQuantity, Decimal.ONE, ctx);
      // The sums cast this line's indicators: one that is not an xs:boolean skips this line.
      const cast = { unreadable: 'throw' } as const;
      const allowances = roundedTotal(ctx.view.lineAllowances('peppol', hit, cast), ctx);
      const charges = roundedTotal(ctx.view.lineCharges('peppol', hit, cast), ctx);
      const unitPrice = price.div(baseQuantity.isZero() ? Decimal.ONE : baseQuantity);
      const expected = quantity.mul(unitPrice).add(charges).sub(allowances);
      return (
        ctx.slack(lineExtension, expected, '0.02') ||
        ctx.fail({
          at: ['lineExtensionAmount'],
          data: { expected: ctx.round2(expected).toString() },
        })
      );
    },
  }),
  // context cac:InvoiceLine | cac:CreditNoteLine:
  // not(cac:Price/cbc:BaseQuantity) or xs:decimal(cac:Price/cbc:BaseQuantity) > 0
  rule('PEPPOL-EN16931-R121', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      const value = ctx.dec(line.price?.baseQuantity);
      return value === null || value.sign() > 0 || ctx.fail({ at: ['price', 'baseQuantity'] });
    },
  }),
  // context cac:Price/cbc:BaseQuantity[@unitCode]: not($hasQuantity) or @unitCode = $quantity/@unitCode
  rule('PEPPOL-EN16931-R130', {
    context: (view) =>
      view.lines().flatMap((line): Hit<BaseQuantityUnit>[] => {
        const unitCode = line.node.price?.baseQuantity?.unitCode;
        return unitCode === undefined
          ? []
          : [
              {
                node: { quantity: view.quantity(line)?.node, unitCode },
                path: [...line.path, 'price', 'baseQuantity'],
              },
            ];
      }),
    test: ({ quantity, unitCode }, ctx) =>
      quantity === undefined || unitCode === quantity.unitCode || ctx.fail({ at: ['unitCode'] }),
  }),
];
