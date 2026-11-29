/**
 * The template the per-VAT-category rule families share (`BR-S`, `BR-Z`, `BR-E`, `BR-AE`,
 * `BR-IC`, `BR-G`, `BR-O`, `BR-AF`, `BR-AG`): every family is the same ten slots over its own
 * category code, with a few documented variations that its {@link VatSpec} names. The rule ids,
 * messages and severities still come from the generated spec table; only the logic lives here.
 *
 * Slot by slot, `n` being the suffix of `BR-<X>-n`:
 *
 * - `01`: the category's presence on lines, document allowances or charges agrees with its
 *   presence in the VAT breakdown (exactly one breakdown for the exempt-like categories, at least
 *   one for the rated ones);
 * - `02`, `03`, `04`: a line, a document allowance or a document charge of the category requires
 *   certain party VAT identifiers;
 * - `05`, `06`, `07`: the rate of such a line, allowance or charge category is zero, positive,
 *   non-negative or absent;
 * - `08`: a breakdown's taxable amount is the sum of the category's line net amounts plus its
 *   document charges minus its document allowances, per rate for the rated categories;
 * - `09`: a breakdown's tax amount is zero, or the taxable amount times the rate;
 * - `10`: a breakdown carries an exemption reason, or must not.
 *
 * The Schematron XPath of every slot is transliterated as written, quirks included. Where the
 * asserts differ between categories in how they match a category (`cbc:ID = 'L'` here,
 * `normalize-space(cbc:ID) = 'S'` there, with or without a `cac:TaxScheme` filter) the spec names
 * the reading with a {@link CategoryMatch}.
 *
 * This is an internal helper module, not a rule family: it exports no `rules`.
 */
import type {
  UncheckedAllowanceCharge,
  UncheckedAllowanceChargeTaxCategory,
  UncheckedClassifiedTaxCategory,
  UncheckedDocument,
  UncheckedPartyTaxScheme,
  UncheckedTaxSubtotal,
  UncheckedTaxSubtotalTaxCategory,
} from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import type { FailureRefinement, RuleContext } from '../../../engine/context';
import type { Hit, Rule } from '../../../engine/rule';
import type { DocumentView, UncheckedLine, VatCategoryIndex } from '../../../engine/view';
import type { SpecRuleId } from '../../../generated/spec-messages.generated';

import { LexicalError } from '../../../engine/issue';
import { rule } from '../../../engine/rule';
import { normalizeSpace, taxSchemeIsVatNorm } from '../../../engine/selectors';

/** A VAT category, whichever aggregate carries it. */
export type VatCategory =
  | UncheckedAllowanceChargeTaxCategory
  | UncheckedClassifiedTaxCategory
  | UncheckedTaxSubtotalTaxCategory;

/**
 * How an assert matches a tax category against a code: `normalize-space(cbc:ID) = code` (the
 * usual `norm`) or the plain `cbc:ID = code` (`exact`), with or without the
 * `cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT'` filter.
 */
export interface CategoryMatch {
  /** How `cbc:ID` compares; `norm` by default. */
  readonly id?: 'exact' | 'norm';
  /** Whether the category must be of the `VAT` scheme (`vatNorm`) or of any scheme (`any`). */
  readonly scheme: 'any' | 'vatNorm';
}

/** `[normalize-space(cbc:ID) = code][cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT']`. */
export const VAT_NORM: CategoryMatch = Object.freeze({ scheme: 'vatNorm' });

/** `[normalize-space(cbc:ID) = code]`, whatever the scheme. */
export const ANY_SCHEME: CategoryMatch = Object.freeze({ scheme: 'any' });

/** Which party VAT identifiers a document carries, as the `02`-`04` slots test them. */
export interface PartyIdentifiers {
  /** `cac:AccountingCustomerParty/cac:Party/cac:PartyLegalEntity/cbc:CompanyID` exists. */
  readonly customerLegal: boolean;
  /** `cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme[VAT]/cbc:CompanyID` exists. */
  readonly customerVat: boolean;
  /** `cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme/cbc:CompanyID` exists, any scheme. */
  readonly supplierAny: boolean;
  /** `cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[VAT]/cbc:CompanyID` exists. */
  readonly supplierVat: boolean;
  /** `cac:TaxRepresentativeParty/cac:PartyTaxScheme[VAT]/cbc:CompanyID` exists. */
  readonly taxRepresentativeVat: boolean;
}

/** The three places a category triggers the `02`-`04` (and `05`-`07`) slots from. */
export type CategorySlot = 'allowance' | 'charge' | 'line';

/**
 * How an identifier slot reads its trigger: `(exists(match) and identifiers) or
 * not(exists(unless))`. Both default to {@link VAT_NORM}; `unless` defaults to `match`.
 */
export interface SlotTrigger {
  /** The categories that require the identifiers. */
  readonly match?: CategoryMatch;
  /** The categories whose absence satisfies the rule; `match` when omitted. */
  readonly unless?: CategoryMatch;
}

/**
 * Slot `01` for the rated categories: `(count(sources) > 0 and count(breakdowns) > 0) or
 * (count(sources) = 0 and count(breakdowns') = 0)`, where sources are the document allowance,
 * charge and line categories matched with `scheme`, breakdowns those matched with `subtotal`
 * and breakdowns' those matched with `scheme`.
 */
export interface BreakdownPresence {
  /** How sources, and the breakdowns of the absent branch, match. */
  readonly scheme: CategoryMatch['scheme'];
  /** How the breakdowns of the present branch match. */
  readonly subtotal: CategoryMatch;
}

/** Slot `05`-`07`: what `cbc:Percent` of a category must be. */
export type RateRule = 'absent' | 'nonNegative' | 'positive' | 'zero';

/**
 * Slot `08`: `exact` compares the taxable amount with the category's sum; `perRate` compares
 * per breakdown rate within one; `perRateWithSource` additionally requires a line or an
 * allowance/charge at that rate (`BR-S-08`).
 */
export type TaxableRule = 'exact' | 'perRate' | 'perRateWithSource';

/** The families the template builds; every `<prefix>-01` to `<prefix>-10` is a spec rule id. */
export type VatPrefix =
  | 'BR-AE'
  | 'BR-AF'
  | 'BR-AG'
  | 'BR-E'
  | 'BR-G'
  | 'BR-IC'
  | 'BR-O'
  | 'BR-S'
  | 'BR-Z';

/** The ten slots. */
type SlotNumber = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10';

/** What one VAT category family is: the code and how each slot reads for it. */
export interface VatSpec {
  /** Slot `01`. */
  readonly breakdown: 'exactlyOne' | BreakdownPresence;
  /** The category code, e.g. `S`. */
  readonly code: string;
  /** Slot `10`: whether a breakdown must carry an exemption reason or must not. */
  readonly exemption: 'forbidden' | 'required';
  /** Slots `02`-`04`: whether the party identifiers satisfy the category. */
  readonly identifiers: (identifiers: PartyIdentifiers) => boolean;
  /** The rule id prefix, e.g. `BR-S`. */
  readonly prefix: VatPrefix;
  /** Slots `05`-`07`. */
  readonly rate: RateRule;
  /** Slot `08`. */
  readonly taxable: TaxableRule;
  /** Slot `09`: whether the tax amount is zero or taxable times rate. */
  readonly taxAmount: 'computed' | 'zero';
  /** Slots `02`-`04`: trigger readings that deviate from {@link VAT_NORM}. */
  readonly triggers?: Partial<Record<CategorySlot, SlotTrigger>>;
}

/** A selector of category hits of one code under one match. */
type CategorySelector = (
  view: DocumentView,
  code: string,
  match: CategoryMatch,
) => Hit<VatCategory>[];

/** The three trigger places, with the slots they drive. */
interface SlotEntry {
  readonly identifierSlot: SlotNumber;
  readonly rateSlot: SlotNumber;
  readonly select: CategorySelector;
  readonly slot: CategorySlot;
}

/** `xs:decimal(100)`. */
const HUNDRED = Decimal.from(100);

/**
 * A spec rule id of a family slot; the type keeps every combination inside `SpecRuleId`.
 *
 * @param prefix - The family prefix.
 * @param slot - The slot number.
 * @returns The id.
 */
function slotId(prefix: VatPrefix, slot: SlotNumber): SpecRuleId {
  return `${prefix}-${slot}`;
}

/**
 * Hits for the items of a repeated element.
 *
 * @param items - The array, possibly absent.
 * @param prop - The model property the array sits under.
 * @param parent - The aggregate holding the array.
 * @returns One hit per item.
 */
function hitsOf<T>(items: readonly T[] | undefined, prop: string, parent: object): Hit<T>[] {
  return (items ?? []).map((node, index) => ({ node, parent, path: [prop, index] }));
}

/**
 * The classified tax category of each line that has one, as hits at the category.
 *
 * @param lines - The lines.
 * @returns The category hits, in line order.
 * @example
 * ```ts
 * lineCategoryHits(view.lines()).map((hit) => hit.node.id);
 * ```
 */
export function lineCategoryHits(
  lines: readonly Hit<UncheckedLine>[],
): Hit<UncheckedClassifiedTaxCategory>[] {
  return lines.flatMap((line) => {
    const item = line.node.item;
    const category = item?.classifiedTaxCategory;
    return category === undefined
      ? []
      : [{ node: category, parent: item, path: [...line.path, 'item', 'classifiedTaxCategory'] }];
  });
}

/**
 * The tax category of each allowance, charge or VAT breakdown that has one, as hits at the
 * category whose `parent` is the carrier.
 *
 * @param carriers - The allowances, charges or breakdowns.
 * @returns The category hits, in carrier order.
 * @example
 * ```ts
 * carriedCategoryHits(view.taxSubtotals()).map((hit) => hit.node.id);
 * ```
 */
export function carriedCategoryHits<C extends VatCategory>(
  carriers: readonly Hit<{ readonly taxCategory?: C | undefined }>[],
): Hit<C>[] {
  return carriers.flatMap((carrier) => {
    const category = carrier.node.taxCategory;
    return category === undefined
      ? []
      : [{ node: category, parent: carrier.node, path: [...carrier.path, 'taxCategory'] }];
  });
}

/**
 * Keeps the hits whose `cbc:ID` is exactly the code when the match asks for it; the index the
 * hits come from already matched `normalize-space(cbc:ID)` and the scheme.
 *
 * @param hits - Category hits of the code.
 * @param code - The code.
 * @param match - The match.
 * @returns The hits that match.
 */
function exactly<C extends VatCategory>(
  hits: Hit<C>[],
  code: string,
  match: CategoryMatch,
): Hit<C>[] {
  return match.id === 'exact' ? hits.filter((hit) => hit.node.id === code) : hits;
}

/**
 * `cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory[...]` (or the credit note lines').
 *
 * @param view - The document view.
 * @param code - The category code.
 * @param match - How the category matches.
 * @returns The category hits.
 * @example
 * ```ts
 * lineCategories(view, 'S', VAT_NORM).length > 0;
 * ```
 */
export function lineCategories(
  view: DocumentView,
  code: string,
  match: CategoryMatch,
): Hit<UncheckedClassifiedTaxCategory>[] {
  return exactly(lineCategoryHits(view.vatCategories(code, match.scheme).lines), code, match);
}

/**
 * `cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory[...]`.
 *
 * @param view - The document view.
 * @param code - The category code.
 * @param match - How the category matches.
 * @returns The category hits, each with its breakdown as `parent`.
 * @example
 * ```ts
 * subtotalCategories(view, 'K', VAT_NORM).length === 1;
 * ```
 */
export function subtotalCategories(
  view: DocumentView,
  code: string,
  match: CategoryMatch,
): Hit<UncheckedTaxSubtotalTaxCategory>[] {
  return exactly(
    carriedCategoryHits(view.vatCategories(code, match.scheme).subtotals),
    code,
    match,
  );
}

/**
 * `cac:AllowanceCharge[cbc:ChargeIndicator = false()]/cac:TaxCategory[...]` (allowances) or the
 * `true()` counterpart (charges), under the CEN boolean reading of the indicator. This is a
 * context: an allowance or charge whose indicator is not an `xs:boolean` is left out, and only
 * that node goes untested.
 *
 * @param view - The document view.
 * @param code - The category code.
 * @param match - How the category matches.
 * @param kind - Allowances or charges.
 * @returns The category hits, each with its allowance or charge as `parent`.
 * @example
 * ```ts
 * allowanceCategories(view, 'S', VAT_NORM, 'charge');
 * ```
 */
export function allowanceCategories(
  view: DocumentView,
  code: string,
  match: CategoryMatch,
  kind: 'allowance' | 'charge',
): Hit<UncheckedAllowanceChargeTaxCategory>[] {
  const index = view.vatCategories(code, match.scheme);
  return exactly(
    carriedCategoryHits(kind === 'allowance' ? index.docAllowances : index.docCharges),
    code,
    match,
  );
}

/**
 * The `cbc:ChargeIndicator = false()` / `true()` cast over the allowances and charges of an
 * index entry, for the sums: an indicator that is not an `xs:boolean` throws, so the engine
 * skips the test (the lexical pre-pass has reported it) instead of letting it sum a smaller set.
 *
 * @param index - The category's index entry.
 * @throws {LexicalError} For the first indicator the cast rejects.
 */
function castIndicators(index: VatCategoryIndex): void {
  const [raw] = index.unreadable;
  if (raw !== undefined) {
    throw new LexicalError(raw, 'xs:boolean');
  }
}

/**
 * `//cac:AllowanceCharge/cac:TaxCategory[...]`: the category of every document level allowance
 * or charge, whatever its `cbc:ChargeIndicator` says (line and price level ones carry none).
 *
 * @param view - The document view.
 * @param code - The category code.
 * @param match - How the category matches.
 * @returns The category hits.
 * @example
 * ```ts
 * documentCategories(view, 'S', ANY_SCHEME);
 * ```
 */
export function documentCategories(
  view: DocumentView,
  code: string,
  match: CategoryMatch,
): Hit<UncheckedAllowanceChargeTaxCategory>[] {
  const all = hitsOf<UncheckedAllowanceCharge>(
    view.root.allowanceCharge,
    'allowanceCharge',
    view.root,
  );
  return carriedCategoryHits(all).filter(
    (hit) =>
      (match.id === 'exact' ? hit.node.id === code : normalizeSpace(hit.node.id) === code) &&
      (match.scheme === 'any' || taxSchemeIsVatNorm(hit.node)),
  );
}

/**
 * `cac:PartyTaxScheme[cac:TaxScheme/normalize-space(upper-case(cbc:ID)) = 'VAT']/cbc:CompanyID`
 * exists.
 *
 * @param scheme - The party tax scheme, possibly absent.
 * @returns `true` when it is a VAT scheme with an identifier.
 */
function vatCompanyId(scheme: UncheckedPartyTaxScheme | undefined): boolean {
  return scheme?.companyId !== undefined && taxSchemeIsVatNorm(scheme);
}

/**
 * Which party VAT identifiers a document carries.
 *
 * @param document - The document.
 * @returns The identifiers, as booleans.
 * @example
 * ```ts
 * partyIdentifiers(invoice).supplierVat;
 * ```
 */
export function partyIdentifiers(document: UncheckedDocument): PartyIdentifiers {
  const supplier = document.accountingSupplierParty?.party?.partyTaxScheme ?? [];
  const customer = document.accountingCustomerParty?.party;
  return Object.freeze({
    customerLegal: customer?.partyLegalEntity?.companyId !== undefined,
    customerVat: vatCompanyId(customer?.partyTaxScheme),
    supplierAny: supplier.some((scheme) => scheme.companyId !== undefined),
    supplierVat: supplier.some(vatCompanyId),
    taxRepresentativeVat: vatCompanyId(document.taxRepresentativeParty?.partyTaxScheme),
  });
}

/**
 * A failure refinement at a leaf when the leaf is present, none otherwise.
 *
 * @param value - The leaf's value.
 * @param prop - The leaf's model property.
 * @returns The refinement.
 */
function atLeaf(value: unknown, prop: string): FailureRefinement | undefined {
  return value === undefined ? undefined : { at: [prop] };
}

/** The category sums slot `08` adds up, for one code and optionally one rate. */
interface CategoryAmounts {
  /** Document charges minus document allowances of the category (and rate). */
  readonly adjustments: Decimal;
  /** `sum(line net amounts)` of the category (and rate). */
  readonly net: Decimal;
  /** Whether a line of the category at the rate exists. */
  readonly ratedLines: boolean;
}

/**
 * The sums of slot `08`: lines matched by `cac:Item/cac:ClassifiedTaxCategory/normalize-space(cbc:ID)`
 * and document allowances and charges by `cac:TaxCategory/normalize-space(cbc:ID)` (no scheme
 * filter), optionally restricted to those whose `xs:decimal(cbc:Percent)` equals the rate.
 *
 * @param ctx - The rule context.
 * @param code - The category code.
 * @param rate - The breakdown rate, or `null` for every rate.
 * @returns The sums.
 */
function categoryAmounts(ctx: RuleContext, code: string, rate: Decimal | null): CategoryAmounts {
  const index = ctx.view.vatCategories(code, 'any');
  castIndicators(index);
  const { docAllowances, docCharges, lines } = index;
  const atRate = (category: undefined | VatCategory): boolean => {
    if (rate === null) {
      return true;
    }
    return ctx.dec(category?.percent)?.eq(rate) ?? false;
  };
  const ratedLines = lines.filter((line) => atRate(line.node.item?.classifiedTaxCategory));
  const charges = ctx.sum(
    docCharges.filter((hit) => atRate(hit.node.taxCategory)).map((hit) => hit.node.amount),
  );
  const allowances = ctx.sum(
    docAllowances.filter((hit) => atRate(hit.node.taxCategory)).map((hit) => hit.node.amount),
  );
  return {
    adjustments: charges.sub(allowances),
    net: ctx.sum(ratedLines.map((line) => line.node.lineExtensionAmount)),
    ratedLines: ratedLines.length > 0,
  };
}

/**
 * Slot `01`.
 *
 * @param spec - The family.
 * @returns The rule.
 */
function breakdownRule(spec: VatSpec): Rule {
  const { breakdown, code } = spec;
  return rule(slotId(spec.prefix, '01'), {
    at: 'document',
    test: (_document, ctx) => {
      const { view } = ctx;
      if (breakdown === 'exactlyOne') {
        // `//cac:TaxCategory[VAT]/cbc:ID[. = code]` is any breakdown or document allowance/charge
        // category; `//cac:ClassifiedTaxCategory[VAT]/cbc:ID[. = code]` any line's.
        const breakdowns = subtotalCategories(view, code, VAT_NORM).length;
        const present =
          breakdowns > 0 ||
          documentCategories(view, code, VAT_NORM).length > 0 ||
          lineCategories(view, code, VAT_NORM).length > 0;
        return (
          !present || breakdowns === 1 || ctx.fail({ data: { breakdowns: String(breakdowns) } })
        );
      }
      const sources: CategoryMatch = { scheme: breakdown.scheme };
      const sourced =
        documentCategories(view, code, sources).length +
          lineCategories(view, code, sources).length >
        0;
      return sourced
        ? subtotalCategories(view, code, breakdown.subtotal).length > 0
        : subtotalCategories(view, code, sources).length === 0;
    },
  });
}

/**
 * Slots `02`-`04`: `(exists(trigger) and identifiers) or not(exists(unless))`.
 *
 * @param spec - The family.
 * @param entry - Which trigger place.
 * @returns The rule.
 */
function identifierRule(spec: VatSpec, entry: SlotEntry): Rule {
  const trigger = spec.triggers?.[entry.slot];
  const match = trigger?.match ?? VAT_NORM;
  const unless = trigger?.unless ?? match;
  return rule(slotId(spec.prefix, entry.identifierSlot), {
    at: 'document',
    test: (document, ctx) =>
      (entry.select(ctx.view, spec.code, match).length > 0 &&
        spec.identifiers(partyIdentifiers(document))) ||
      entry.select(ctx.view, spec.code, unless).length === 0,
  });
}

/**
 * The `05`-`07` tests over the rate (`rate`, the `xs:decimal` reading of `cbc:Percent`) and its
 * raw text.
 *
 * `nonNegative` and `positive` port `(cbc:Percent) >= 0` / `> 0`, which the Schematron evaluates
 * as `xs:double` (untyped text against a number): there `2.5E1` or `INF` would pass and a
 * non-numeric value would be a dynamic error, but the XSD rejects all of them first. This port
 * reads the rate as a decimal: an absent rate fails the rule, and a rate that is not a lexical
 * decimal is the lexical pre-pass's (`EINV-XSD-LEXICAL`), with the rule skipped.
 */
const RATE_TESTS: Readonly<
  Record<RateRule, (rate: Decimal | null, raw: string | undefined) => boolean>
> = {
  // `not(cbc:Percent)`
  absent: (_rate, raw) => raw === undefined,
  // `(cbc:Percent) >= 0`
  nonNegative: (rate) => rate?.ge(Decimal.ZERO) ?? false,
  // `(cbc:Percent) > 0`
  positive: (rate) => rate?.gt(Decimal.ZERO) ?? false,
  // `xs:decimal(cbc:Percent) = 0`: an absent rate is an empty sequence and compares false.
  zero: (rate) => rate?.isZero() ?? false,
};

/**
 * Slots `05`-`07`.
 *
 * @param spec - The family.
 * @param entry - Which trigger place.
 * @returns The rule.
 */
function rateRule(spec: VatSpec, entry: SlotEntry): Rule<VatCategory> {
  const passes = RATE_TESTS[spec.rate];
  return rule<VatCategory>(slotId(spec.prefix, entry.rateSlot), {
    context: (view) => entry.select(view, spec.code, VAT_NORM),
    test: (category, ctx) =>
      passes(ctx.dec(category.percent), category.percent) ||
      ctx.fail(atLeaf(category.percent, 'percent')),
  });
}

/**
 * Slot `08`.
 *
 * The rated variants port `../xs:decimal(cbc:TaxableAmount - 1) < sum and
 * ../xs:decimal(cbc:TaxableAmount + 1) > sum`. In the Schematron the `- 1` / `+ 1` is done on
 * the untyped text, i.e. in `xs:double`, and only then cast back to `xs:decimal`; here it is exact
 * decimal arithmetic (`ctx.within1`). For two-decimal amounts below about 1e12 the double
 * rounding error is far smaller than 0.01, so the two readings can only differ when the
 * difference is exactly one: this port fails such a document (the comparison is strict), the
 * double version may pass or fail depending on the amount's binary representation (Saxon passes
 * taxable `100.10` against a sum of `99.10`, since `100.10 - 1` is `99.0999...` as a double).
 * Slot `09` casts every operand with `xs:decimal()` first and is exact in both.
 *
 * @param spec - The family.
 * @returns The rule.
 */
function taxableRule(spec: VatSpec): Rule<UncheckedTaxSubtotalTaxCategory> {
  const { code } = spec;
  return rule<UncheckedTaxSubtotalTaxCategory>(slotId(spec.prefix, '08'), {
    context: (view) => subtotalCategories(view, code, VAT_NORM),
    test: (category, ctx, hit) => {
      const subtotal = hit.parent as UncheckedTaxSubtotal;
      const taxable = ctx.dec(subtotal.taxableAmount);
      const explain = (expected: Decimal): FailureRefinement => ({
        data: { actual: subtotal.taxableAmount?.value ?? '', expected: expected.toString() },
      });
      // `exists(//cac:InvoiceLine)` / `exists(//cac:CreditNoteLine)`: the document's own lines.
      const hasLines = ctx.view.lines().length > 0;
      if (spec.taxable === 'exact') {
        const { adjustments, net } = categoryAmounts(ctx, code, null);
        const expected = net.add(adjustments);
        return (hasLines && (taxable?.eq(expected) ?? false)) || ctx.fail(explain(expected));
      }
      // `every $rate in xs:decimal(cbc:Percent) satisfies ...` is vacuous without a rate.
      const rate = ctx.dec(category.percent);
      if (rate === null) {
        return true;
      }
      const { adjustments, net, ratedLines } = categoryAmounts(ctx, code, rate);
      const expected = net.add(adjustments);
      if (taxable === null) {
        return ctx.fail(explain(expected));
      }
      if (spec.taxable === 'perRate') {
        return (hasLines && ctx.within1(taxable, expected)) || ctx.fail(explain(expected));
      }
      // `BR-S-08` guards each branch with `exists(lines at the rate) or exists(allowances or
      // charges at the rate)` instead of `exists(lines)`. Its credit note branch, evaluated on an
      // invoice too, sees no `cac:CreditNoteLine` at all, so a document allowance or charge at the
      // rate satisfies it with the lines left out of the sum; the transliteration keeps that.
      const sourced = documentCategories(ctx.view, code, ANY_SCHEME).some(
        (entry) => ctx.dec(entry.node.percent)?.eq(rate) ?? false,
      );
      return (
        ((ratedLines || sourced) && ctx.within1(taxable, expected)) ||
        (sourced && ctx.within1(taxable, adjustments)) ||
        ctx.fail(explain(expected))
      );
    },
  });
}

/**
 * Slot `09`.
 *
 * @param spec - The family.
 * @returns The rule.
 */
function taxAmountRule(spec: VatSpec): Rule<UncheckedTaxSubtotalTaxCategory> {
  return rule<UncheckedTaxSubtotalTaxCategory>(slotId(spec.prefix, '09'), {
    context: (view) => subtotalCategories(view, spec.code, VAT_NORM),
    test: (category, ctx, hit) => {
      const subtotal = hit.parent as UncheckedTaxSubtotal;
      const tax = ctx.dec(subtotal.taxAmount);
      const actual = subtotal.taxAmount?.value ?? '';
      if (spec.taxAmount === 'zero') {
        // `xs:decimal(../cbc:TaxAmount) = 0`
        return (tax?.isZero() ?? false) || ctx.fail({ data: { actual, expected: '0' } });
      }
      // `abs(TaxAmount) - 1 < round(abs(TaxableAmount) * (Percent div 100) * 10 * 10) div 100`
      // `and abs(TaxAmount) + 1 > ...`: an absent operand makes both comparisons false.
      const taxable = ctx.dec(subtotal.taxableAmount);
      const rate = ctx.dec(category.percent);
      if (tax === null || taxable === null || rate === null) {
        return ctx.fail({ data: { actual } });
      }
      const expected = ctx.round2(taxable.abs().mul(rate).div(HUNDRED));
      return (
        ctx.within1(tax.abs(), expected) ||
        ctx.fail({ data: { actual, expected: expected.toString() } })
      );
    },
  });
}

/**
 * Slot `10`.
 *
 * @param spec - The family.
 * @returns The rule.
 */
function exemptionRule(spec: VatSpec): Rule<UncheckedTaxSubtotalTaxCategory> {
  return rule<UncheckedTaxSubtotalTaxCategory>(slotId(spec.prefix, '10'), {
    context: (view) => subtotalCategories(view, spec.code, VAT_NORM),
    test: (category, ctx) => {
      const { taxExemptionReason, taxExemptionReasonCode } = category;
      const present = taxExemptionReason !== undefined || taxExemptionReasonCode !== undefined;
      if (spec.exemption === 'required') {
        return present;
      }
      return (
        !present ||
        ctx.fail({
          at: [taxExemptionReason === undefined ? 'taxExemptionReasonCode' : 'taxExemptionReason'],
        })
      );
    },
  });
}

/** The trigger places, in slot order. */
const SLOTS: readonly SlotEntry[] = [
  { identifierSlot: '02', rateSlot: '05', select: lineCategories, slot: 'line' },
  {
    identifierSlot: '03',
    rateSlot: '06',
    select: (view, code, match) => allowanceCategories(view, code, match, 'allowance'),
    slot: 'allowance',
  },
  {
    identifierSlot: '04',
    rateSlot: '07',
    select: (view, code, match) => allowanceCategories(view, code, match, 'charge'),
    slot: 'charge',
  },
];

/**
 * The ten rules of a VAT category family, `<prefix>-01` to `<prefix>-10`, in id order.
 *
 * @param spec - The family.
 * @returns The rules, frozen.
 * @example
 * ```ts
 * export const rules = vatRules({
 *   breakdown: 'exactlyOne',
 *   code: 'Z',
 *   exemption: 'forbidden',
 *   identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
 *   prefix: 'BR-Z',
 *   rate: 'zero',
 *   taxAmount: 'zero',
 *   taxable: 'exact',
 * });
 * ```
 */
export function vatRules(spec: VatSpec): readonly Rule[] {
  return Object.freeze([
    breakdownRule(spec),
    ...SLOTS.map((entry) => identifierRule(spec, entry)),
    ...SLOTS.map((entry) => rateRule(spec, entry)),
    taxableRule(spec),
    taxAmountRule(spec),
    exemptionRule(spec),
  ]);
}
