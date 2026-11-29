/**
 * EN 16931 conditional and calculation rules (`BR-CO-*`).
 *
 * The calculations port the Schematron's decimal arithmetic exactly: `xs:decimal()` casts are
 * {@link RuleContext.dec}, `sum()` is {@link RuleContext.sum}, `round(x * 10 * 10) div 100` is
 * {@link RuleContext.round2} (halves towards positive infinity, as XPath's `round()`), and a
 * comparison is exact decimal equality. An operand that is absent is the empty sequence, which
 * makes any arithmetic empty and any `=` false. An operand that is present but not lexically a
 * decimal is reported by the lexical pre-pass (`EINV-XSD-LEXICAL`) and makes `ctx.dec()` throw,
 * so the rule is skipped for that node, as the Peppol rules skip it. Where a test branches on
 * whether an element exists (BR-CO-11/12/13/16), the branches are taken on the element's
 * presence in the model, never on its value.
 *
 * Contexts follow the `UBL-model` pattern of the pinned CEN file, including its rule order: the
 * line level `cac:InvoiceLine/cac:InvoicePeriod` rule (BR-CO-20) comes before the bare
 * `cac:InvoicePeriod` rule (BR-CO-19), so a line period is only ever judged by BR-CO-20.
 */
import type {
  DocumentPaths,
  UncheckedAllowanceCharge,
  UncheckedPartyTaxScheme,
} from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule, Verdict } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';
import { taxSchemeIsVatNorm } from '../../engine/selectors';
import { SPEC_CODE_LISTS } from '../../generated/codelists.generated';

/** The `div 100` of BR-CO-17's `cbc:Percent div 100`. */
const HUNDRED = Decimal.from(100);

/**
 * BR-CO-09's list as the string the test searches: `contains(' 1A AD ... ZW ', substring(...))`
 * is a substring search, so a one-character prefix such as `G` is found inside ` GA `.
 */
const BR_CO_09_LIST = ` ${[...SPEC_CODE_LISTS['BR-CO-09']].join(' ')} `;

/**
 * Where a `cac:PartyTaxScheme` can be, in document order. Exported for the test that checks it
 * against the runtime schema; not part of the package API.
 */
export const PARTY_TAX_SCHEMES: readonly Extract<
  keyof DocumentPaths,
  `${string}.partyTaxScheme[]` | `${string}.partyTaxScheme`
>[] = [
  'accountingSupplierParty.party.partyTaxScheme[]',
  'accountingCustomerParty.party.partyTaxScheme',
  'taxRepresentativeParty.partyTaxScheme',
];

/** A document total that sums the document level allowances or charges. */
type AllowanceChargeTotal = 'allowanceTotalAmount' | 'chargeTotalAmount';

/**
 * XPath `=` between an optional decimal and a decimal: an empty operand never matches.
 *
 * @param actual - The value from the document, `null` when absent.
 * @param expected - The computed value.
 * @returns `true` when both are present and equal.
 */
function equals(actual: Decimal | null, expected: Decimal): boolean {
  return actual?.eq(expected) === true;
}

/**
 * BR-CO-11/12: the total equals the rounded sum of the document level allowances (or charges),
 * or neither the total nor any allowance (or charge) is there:
 * `xs:decimal(total) = round(sum(../cac:AllowanceCharge[...]/xs:decimal(cbc:Amount)) x 100) div
 * 100 or (not(total) and not(../cac:AllowanceCharge[...]))`.
 *
 * @param total - The document totals.
 * @param prop - Which total.
 * @param items - The document level allowances or charges it sums.
 * @param ctx - The rule context.
 * @returns The verdict.
 */
function allowanceChargeTotal(
  total: DocumentPaths['legalMonetaryTotal'],
  prop: AllowanceChargeTotal,
  items: readonly Hit<UncheckedAllowanceCharge>[],
  ctx: RuleContext,
): Verdict {
  if (total[prop] === undefined && items.length === 0) {
    return true;
  }
  const expected = ctx.round2(ctx.sum(items.map((item) => item.node.amount)));
  return (
    equals(ctx.dec(total[prop]), expected) ||
    ctx.fail({ at: [prop], data: { expected: expected.toString() } })
  );
}

/**
 * `exists(cbc:AllowanceChargeReason) or exists(cbc:AllowanceChargeReasonCode)`.
 *
 * @param charge - An allowance or charge.
 * @param charge.allowanceChargeReason - The reason.
 * @param charge.allowanceChargeReasonCode - The reason code.
 * @returns `true` when either is present.
 */
function hasReason(charge: {
  readonly allowanceChargeReason?: string | undefined;
  readonly allowanceChargeReasonCode?: string | undefined;
}): boolean {
  return (
    charge.allowanceChargeReason !== undefined || charge.allowanceChargeReasonCode !== undefined
  );
}

/**
 * `//cac:PartyTaxScheme[cac:TaxScheme/normalize-space(upper-case(cbc:ID))='VAT']`.
 *
 * @param view - The document view.
 * @returns The VAT party tax schemes, in document order.
 */
function vatPartyTaxSchemes(view: DocumentView): Hit<UncheckedPartyTaxScheme>[] {
  return PARTY_TAX_SCHEMES.flatMap(
    (key) => view.select(key) as readonly Hit<UncheckedPartyTaxScheme>[],
  ).filter((hit) => taxSchemeIsVatNorm(hit.node));
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // (exists(cbc:TaxPointDate) and not(cac:InvoicePeriod/cbc:DescriptionCode)) or
  // (not(cbc:TaxPointDate) and exists(cac:InvoicePeriod/cbc:DescriptionCode)) or
  // (not(cbc:TaxPointDate) and not(cac:InvoicePeriod/cbc:DescriptionCode))
  rule('BR-CO-03', {
    at: 'document',
    test: (document, ctx) =>
      document.taxPointDate === undefined ||
      document.invoicePeriod?.descriptionCode === undefined ||
      ctx.fail({ at: ['taxPointDate'] }),
  }),
  // cac:Item/cac:ClassifiedTaxCategory[cac:TaxScheme/(normalize-space(upper-case(cbc:ID))='VAT')]/cbc:ID
  rule('BR-CO-04', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      const category = line.item?.classifiedTaxCategory;
      return (
        (category !== undefined && taxSchemeIsVatNorm(category) && category.id !== undefined) ||
        ctx.fail({ at: ['item', 'classifiedTaxCategory'] })
      );
    },
  }),
  // BR-CO-05..08 are asserted with `true()` in the pinned Schematron: they never fail.
  rule('BR-CO-05', {
    context: (view) => view.docAllowances('cen'),
    test: () => true,
  }),
  rule('BR-CO-06', {
    context: (view) => view.docCharges('cen'),
    test: () => true,
  }),
  rule('BR-CO-07', {
    context: (view) => view.lineAllowances('cen'),
    test: () => true,
  }),
  rule('BR-CO-08', {
    context: (view) => view.lineCharges('cen'),
    test: () => true,
  }),
  // contains(' 1A AD ... ZW ', substring(cbc:CompanyID, 1, 2))
  rule('BR-CO-09', {
    context: vatPartyTaxSchemes,
    test: (scheme, ctx) =>
      BR_CO_09_LIST.includes(
        Array.from(scheme.companyId ?? '')
          .slice(0, 2)
          .join(''),
      ) || ctx.fail({ at: ['companyId'] }),
  }),
  // xs:decimal(cbc:LineExtensionAmount) = xs:decimal(round(sum(//(cac:InvoiceLine|cac:CreditNoteLine)/xs:decimal(cbc:LineExtensionAmount)) * 10 * 10) div 100)
  rule('BR-CO-10', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => {
      const expected = ctx.round2(
        ctx.sum(ctx.view.lines().map((line) => line.node.lineExtensionAmount)),
      );
      return (
        equals(ctx.dec(total.lineExtensionAmount), expected) ||
        ctx.fail({ at: ['lineExtensionAmount'], data: { expected: expected.toString() } })
      );
    },
  }),
  // The sums cast every document level indicator: one that is not an xs:boolean skips the test
  // rather than leaving its amount out of the sum.
  rule('BR-CO-11', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) =>
      allowanceChargeTotal(
        total,
        'allowanceTotalAmount',
        ctx.view.docAllowances('cen', { unreadable: 'throw' }),
        ctx,
      ),
  }),
  rule('BR-CO-12', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) =>
      allowanceChargeTotal(
        total,
        'chargeTotalAmount',
        ctx.view.docCharges('cen', { unreadable: 'throw' }),
        ctx,
      ),
  }),
  // Four branches on (cbc:ChargeTotalAmount) and (cbc:AllowanceTotalAmount): with either total
  // present, BT-109 = round((BT-106 [+ BT-108] [- BT-107]) * 10 * 10) div 100; with neither,
  // xs:decimal(BT-109) = xs:decimal(BT-106), without rounding.
  rule('BR-CO-13', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => {
      const exclusive = ctx.dec(total.taxExclusiveAmount);
      const lines = ctx.dec(total.lineExtensionAmount);
      const charges =
        total.chargeTotalAmount === undefined ? Decimal.ZERO : ctx.dec(total.chargeTotalAmount);
      const allowances =
        total.allowanceTotalAmount === undefined
          ? Decimal.ZERO
          : ctx.dec(total.allowanceTotalAmount);
      if (lines === null || charges === null || allowances === null) {
        return ctx.fail({ at: ['taxExclusiveAmount'] });
      }
      const expected =
        total.chargeTotalAmount === undefined && total.allowanceTotalAmount === undefined
          ? lines
          : ctx.round2(lines.add(charges).sub(allowances));
      return (
        equals(exclusive, expected) ||
        ctx.fail({ at: ['taxExclusiveAmount'], data: { expected: expected.toString() } })
      );
    },
  }),
  // (xs:decimal(child::cbc:TaxAmount) = round((sum(cac:TaxSubtotal/xs:decimal(cbc:TaxAmount)) * 10 * 10)) div 100) or not(cac:TaxSubtotal)
  rule('BR-CO-14', {
    at: 'taxTotal[]',
    test: (total, ctx) => {
      const subtotals = total.taxSubtotal ?? [];
      if (subtotals.length === 0) {
        return true;
      }
      const expected = ctx.round2(ctx.sum(subtotals.map((subtotal) => subtotal.taxAmount)));
      return (
        equals(ctx.dec(total.taxAmount), expected) ||
        ctx.fail({ at: ['taxAmount'], data: { expected: expected.toString() } })
      );
    },
  }),
  // every $Currency in cbc:DocumentCurrencyCode satisfies
  //   (count(cac:TaxTotal/xs:decimal(cbc:TaxAmount[@currencyID=$Currency])) eq 1) and
  //   (cac:LegalMonetaryTotal/xs:decimal(cbc:TaxInclusiveAmount) = round((cac:LegalMonetaryTotal/xs:decimal(cbc:TaxExclusiveAmount) + cac:TaxTotal/xs:decimal(cbc:TaxAmount[@currencyID=$Currency])) * 10 * 10) div 100)
  //
  // `@currencyID = $Currency` compares two untyped values, i.e. the raw strings.
  rule('BR-CO-15', {
    at: 'document',
    test: (document, ctx) => {
      const currency = document.documentCurrencyCode;
      if (currency === undefined) {
        return true;
      }
      const inCurrency = ctx.view
        .taxTotals()
        .filter((hit) => hit.node.taxAmount?.currencyId === currency);
      if (inCurrency.length !== 1) {
        return ctx.fail({ data: { taxTotalsInDocumentCurrency: String(inCurrency.length) } });
      }
      const total = document.legalMonetaryTotal;
      const inclusive = ctx.dec(total?.taxInclusiveAmount);
      const operands = [
        total?.taxExclusiveAmount,
        ...inCurrency.map((hit) => hit.node.taxAmount),
      ].map((leaf) => ctx.dec(leaf));
      if (inclusive === null || operands.includes(null)) {
        return ctx.fail({ at: ['legalMonetaryTotal', 'taxInclusiveAmount'] });
      }
      const expected = ctx.round2(ctx.sum(operands));
      return (
        inclusive.eq(expected) ||
        ctx.fail({
          at: ['legalMonetaryTotal', 'taxInclusiveAmount'],
          data: { expected: expected.toString() },
        })
      );
    },
  }),
  // Four branches on exists(cbc:PrepaidAmount) and exists(cbc:PayableRoundingAmount). With a
  // rounding amount the left side is round((BT-115 - BT-114) * 10 * 10) div 100, otherwise
  // xs:decimal(BT-115); with a prepaid amount the right side is
  // round((BT-112 - BT-113) * 10 * 10) div 100, otherwise xs:decimal(BT-112).
  rule('BR-CO-16', {
    at: 'legalMonetaryTotal',
    test: (total, ctx) => {
      const payable = ctx.dec(total.payableAmount);
      const inclusive = ctx.dec(total.taxInclusiveAmount);
      const prepaid =
        total.prepaidAmount === undefined ? Decimal.ZERO : ctx.dec(total.prepaidAmount);
      const rounding =
        total.payableRoundingAmount === undefined
          ? Decimal.ZERO
          : ctx.dec(total.payableRoundingAmount);
      if (payable === null || inclusive === null || prepaid === null || rounding === null) {
        return ctx.fail({ at: ['payableAmount'] });
      }
      const left =
        total.payableRoundingAmount === undefined ? payable : ctx.round2(payable.sub(rounding));
      const right =
        total.prepaidAmount === undefined ? inclusive : ctx.round2(inclusive.sub(prepaid));
      return (
        left.eq(right) || ctx.fail({ at: ['payableAmount'], data: { expected: right.toString() } })
      );
    },
  }),
  // (round($percent) = 0 and round(xs:decimal(cbc:TaxAmount)) = 0) or
  // (round($percent) != 0 and abs(TaxAmount) - 1 < round(abs(TaxableAmount) * ($percent div 100) * 10 * 10) div 100
  //                       and abs(TaxAmount) + 1 > round(abs(TaxableAmount) * ($percent div 100) * 10 * 10) div 100) or
  // (not(exists($percent)) and round(xs:decimal(cbc:TaxAmount)) = 0)
  // where $percent = cac:TaxCategory[cac:TaxScheme/normalize-space(upper-case(cbc:ID))='VAT']/xs:decimal(cbc:Percent)
  //
  // An absent tax amount or taxable amount is an empty sequence, so every disjunct is false.
  rule('BR-CO-17', {
    context: (view) => view.taxSubtotals(),
    test: (subtotal, ctx) => {
      const category = subtotal.taxCategory;
      const percent = ctx.dec(
        category !== undefined && taxSchemeIsVatNorm(category) ? category.percent : undefined,
      );
      const amount = ctx.dec(subtotal.taxAmount);
      if (amount === null) {
        return ctx.fail({ data: { absent: 'taxAmount' } });
      }
      if (percent === null || percent.round().isZero()) {
        return amount.round().isZero() || ctx.fail({ data: { expected: '0' } });
      }
      const taxable = ctx.dec(subtotal.taxableAmount);
      if (taxable === null) {
        return ctx.fail({ data: { absent: 'taxableAmount' } });
      }
      const expected = ctx.round2(taxable.abs().mul(percent.div(HUNDRED)));
      return (
        ctx.within1(amount.abs(), expected) || ctx.fail({ data: { expected: expected.toString() } })
      );
    },
  }),
  // exists(cac:TaxTotal/cac:TaxSubtotal)
  rule('BR-CO-18', {
    at: 'document',
    test: (_document, ctx) => ctx.view.taxSubtotals().length > 0,
  }),
  // exists(cbc:StartDate) or exists(cbc:EndDate) or
  // (exists(cbc:DescriptionCode) and not(exists(cbc:StartDate)) and not(exists(cbc:EndDate)))
  rule('BR-CO-19', {
    at: 'invoicePeriod',
    test: (period) =>
      period.startDate !== undefined ||
      period.endDate !== undefined ||
      period.descriptionCode !== undefined,
  }),
  // cac:InvoiceLine/cac:InvoicePeriod | cac:CreditNoteLine/cac:InvoicePeriod:
  // exists(cbc:StartDate) or exists(cbc:EndDate)
  rule('BR-CO-20', {
    context: (view) =>
      view.lines().flatMap((line) => {
        const period = line.node.invoicePeriod;
        return period === undefined
          ? []
          : [{ node: period, parent: line.node, path: [...line.path, 'invoicePeriod'] }];
      }),
    test: (period) => period.startDate !== undefined || period.endDate !== undefined,
  }),
  rule('BR-CO-21', {
    context: (view) => view.docAllowances('cen'),
    test: hasReason,
  }),
  rule('BR-CO-22', {
    context: (view) => view.docCharges('cen'),
    test: hasReason,
  }),
  rule('BR-CO-23', {
    context: (view) => view.lineAllowances('cen'),
    test: hasReason,
  }),
  rule('BR-CO-24', {
    context: (view) => view.lineCharges('cen'),
    test: hasReason,
  }),
  // /ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount:
  // ((. > 0) and (exists(//cbc:DueDate) or exists(//cac:PaymentTerms/cbc:Note))) or (. <= 0)
  //
  // XPath compares the untyped amount with `0` as an xs:double; the UBL schema types the amount
  // as xs:decimal, and the sign of a decimal is the sign of its double. An amount without a
  // value is an empty sequence, so neither comparison holds.
  rule('BR-CO-25', {
    context: (view) => {
      const total = view.root.kind === 'Invoice' ? view.root.legalMonetaryTotal : undefined;
      const amount = total?.payableAmount;
      return amount === undefined
        ? []
        : [{ node: amount, parent: total, path: ['legalMonetaryTotal', 'payableAmount'] }];
    },
    test: (amount, ctx) => {
      const value = ctx.dec(amount);
      if (value === null) {
        return false;
      }
      return (
        value.le(Decimal.ZERO) ||
        ctx.view.dueDate() !== undefined ||
        ctx.view.root.paymentTerms?.note !== undefined
      );
    },
  }),
  // exists(cac:Party/cac:PartyTaxScheme[cac:TaxScheme/normalize-space(upper-case(cbc:ID))='VAT']/cbc:CompanyID) or
  // exists(cac:Party/cac:PartyIdentification/cbc:ID) or exists(cac:Party/cac:PartyLegalEntity/cbc:CompanyID)
  rule('BR-CO-26', {
    at: 'accountingSupplierParty',
    test: (supplier) => {
      const party = supplier.party;
      return (
        (party?.partyTaxScheme ?? []).some(
          (scheme) => taxSchemeIsVatNorm(scheme) && scheme.companyId !== undefined,
        ) ||
        (party?.partyIdentification ?? []).some(
          (identification) => identification.id !== undefined,
        ) ||
        party?.partyLegalEntity?.companyId !== undefined
      );
    },
  }),
];
