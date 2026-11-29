/**
 * The second half of the builder: the arithmetic of BIS Billing 3.0 sections 9 and 10.
 *
 * `computeTotals` fills in the amounts a draft is still missing, and only those: a line net
 * amount, the VAT breakdown, the document totals. Every amount the caller stated is left exactly
 * as it was written, and every amount the builder computes is rounded to two decimals the way
 * XPath rounds (halves towards positive infinity), because that is what the Schematron rules
 * check with.
 *
 * The order matters and follows the specification: a line's net amount is rounded before it is
 * summed, the VAT of a category is computed from the rounded taxable amount, and the document
 * totals are sums of amounts that are already rounded - never a re-rounded product.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/bis/#_calculation_on_document_level
 */
import type {
  AllowanceChargeTaxCategory,
  Amount,
  ClassifiedTaxCategory,
  TaxSubtotalTaxCategory,
} from '../model';
import type {
  DraftAllowanceCharge,
  DraftCreditNoteLine,
  DraftDocument,
  DraftInvoiceLine,
  DraftLineAllowanceCharge,
  DraftMonetaryTotal,
  DraftTaxSubtotal,
  DraftTaxTotal,
} from './defaults';

import { Decimal } from '../decimal';

/** The two decimals every computed amount is rounded to. */
const AMOUNT_SCALE = 2;

/** Divisor of a percentage. */
const HUNDRED = Decimal.from(100);

/** The values of `cbc:ChargeIndicator` that mean "charge"; anything else is an allowance. */
const CHARGE_VALUES = new Set(['1', 'true']);

/** The XML whitespace (space, tab, CR, LF) an `xs:boolean` strips from both ends. */
const XML_WHITESPACE_ENDS = /^[\t\n\r ]+|[\t\n\r ]+$/g;

/** A line of either document kind while the builder works on it. */
type DraftLine = DraftCreditNoteLine | DraftInvoiceLine;

/** A VAT category as a line or an allowance states it, before it becomes a breakdown line. */
type SourceCategory = AllowanceChargeTaxCategory | ClassifiedTaxCategory;

/** What the lines and the document level add up to for one VAT category and rate. */
interface CategoryTotal {
  /** The category, as the first line or allowance that used it stated it. */
  readonly category: TaxSubtotalTaxCategory;
  /** BT-116: line net amounts plus charges minus allowances of this category. */
  taxable: Decimal;
}

/**
 * Computes every amount of a draft document the caller left out, in place.
 *
 * @param document - The draft, as {@link applyDefaults} produced it.
 * @throws {RangeError} When a line states a price base quantity (BT-149) of zero.
 * @throws {TypeError} When an allowance or charge states no amount and not both a percentage and a
 * base amount to compute one from, or when a tax total other than the first states no tax amount,
 * or one of its tax subtotals no taxable amount or tax amount.
 * @example
 * ```ts
 * computeTotals(draft);
 * draft.legalMonetaryTotal?.payableAmount; // { value: '6125.00', currencyId: 'EUR' }
 * ```
 */
export function computeTotals(document: DraftDocument): void {
  const currency = document.documentCurrencyCode;
  const lines: DraftLine[] =
    document.kind === 'Invoice' ? document.invoiceLine : document.creditNoteLine;
  const categories: CategoryTotal[] = [];

  let lineTotal = Decimal.ZERO;
  for (const line of lines) {
    fillAmounts(line.allowanceCharge, currency, `line ${JSON.stringify(line.id)}`);
    const net = line.lineExtensionAmount ?? amountOf(lineNet(line), currency);
    line.lineExtensionAmount = net;
    lineTotal = lineTotal.add(valueOf(net));
    const category = categoryOf(categories, line.item.classifiedTaxCategory);
    category.taxable = category.taxable.add(valueOf(net));
  }

  fillAmounts(document.allowanceCharge, currency, 'the document');
  let allowanceTotal: Decimal | undefined;
  let chargeTotal: Decimal | undefined;
  for (const allowanceCharge of document.allowanceCharge ?? []) {
    const amount = valueOf(allowanceCharge.amount);
    const category = categoryOf(categories, allowanceCharge.taxCategory);
    if (isCharge(allowanceCharge.chargeIndicator)) {
      chargeTotal = (chargeTotal ?? Decimal.ZERO).add(amount);
      category.taxable = category.taxable.add(amount);
    } else {
      allowanceTotal = (allowanceTotal ?? Decimal.ZERO).add(amount);
      category.taxable = category.taxable.sub(amount);
    }
  }

  const taxAmount = fillTaxTotal(document, categories, currency);

  const total: DraftMonetaryTotal = document.legalMonetaryTotal ?? {};
  total.lineExtensionAmount ??= amountOf(lineTotal, currency);
  if (allowanceTotal !== undefined) {
    total.allowanceTotalAmount ??= amountOf(allowanceTotal, currency);
  }
  if (chargeTotal !== undefined) {
    total.chargeTotalAmount ??= amountOf(chargeTotal, currency);
  }
  // BR-CO-13, BR-CO-15 and BR-CO-16, each built on what the document now states.
  total.taxExclusiveAmount ??= amountOf(
    valueOf(total.lineExtensionAmount)
      .sub(valueOf(total.allowanceTotalAmount))
      .add(valueOf(total.chargeTotalAmount)),
    currency,
  );
  total.taxInclusiveAmount ??= amountOf(valueOf(total.taxExclusiveAmount).add(taxAmount), currency);
  total.payableAmount ??= amountOf(
    valueOf(total.taxInclusiveAmount)
      .sub(valueOf(total.prepaidAmount))
      .add(valueOf(total.payableRoundingAmount)),
    currency,
  );
  document.legalMonetaryTotal = total;
}

/**
 * Computes the amount of every allowance or charge that states a percentage and a base amount but
 * no amount of its own (BT-94 x BT-93 for BT-92, BT-101 x BT-100 for BT-99, BT-138 x BT-137 for
 * BT-136, BT-143 x BT-142 for BT-141).
 *
 * @param allowanceCharges - The allowances and charges of a line or of the document.
 * @param currency - The currency the amounts are stated in.
 * @param owner - What the allowances belong to, for the error message: `the document` or
 * `line "1"`.
 * @throws {TypeError} When an allowance or charge states no amount and not both a percentage and a
 * base amount to compute one from: the canonical document requires the amount (BR-31, BR-36,
 * BR-41, BR-43).
 */
function fillAmounts(
  allowanceCharges: (DraftAllowanceCharge | DraftLineAllowanceCharge)[] | undefined,
  currency: string,
  owner: string,
): void {
  (allowanceCharges ?? []).forEach((allowanceCharge, index) => {
    if (allowanceCharge.amount !== undefined) {
      return;
    }
    const { baseAmount, multiplierFactorNumeric } = allowanceCharge;
    if (baseAmount === undefined || multiplierFactorNumeric === undefined) {
      throw new TypeError(
        `Allowance or charge ${String(index + 1)} of ${owner} has no amount and none can be computed: state amount, or both multiplierFactorNumeric and baseAmount.`,
      );
    }
    allowanceCharge.amount = amountOf(
      valueOf(baseAmount).mul(Decimal.from(multiplierFactorNumeric)).div(HUNDRED),
      currency,
    );
  });
}

/**
 * The net amount of a line (BT-131): quantity times the price per unit, rounded, plus the line
 * charges and minus the line allowances.
 *
 * @param line - The line, with its allowances and charges already priced.
 * @returns The net amount.
 * @throws {RangeError} When the line states a price base quantity (BT-149) of zero, which no
 * price can be divided by.
 */
function lineNet(line: DraftLine): Decimal {
  const quantity = 'invoicedQuantity' in line ? line.invoicedQuantity : line.creditedQuantity;
  const { baseQuantity } = line.price;
  const base = baseQuantity === undefined ? Decimal.ONE : Decimal.from(baseQuantity.value);
  if (base.isZero()) {
    throw new RangeError(
      `Line ${JSON.stringify(line.id)} states a price base quantity (BT-149) of ${base.toString()}: a price cannot be divided by zero.`,
    );
  }
  let net = valueOf(line.price.priceAmount)
    .div(base)
    .mul(Decimal.from(quantity.value))
    .round(AMOUNT_SCALE);
  for (const allowanceCharge of line.allowanceCharge ?? []) {
    const amount = valueOf(allowanceCharge.amount);
    net = isCharge(allowanceCharge.chargeIndicator) ? net.add(amount) : net.sub(amount);
  }
  return net;
}

/**
 * Fills in the VAT breakdown (BG-23): the amounts of the breakdown lines the caller shaped are
 * computed for them, and every category the document uses that none of them covers is added.
 *
 * A later `cac:TaxTotal`, such as the second one stating BT-111 (the VAT total in the tax
 * currency), is never computed: it must state all its amounts.
 *
 * @param document - The draft document.
 * @param categories - What each category and rate adds up to.
 * @param currency - The document currency.
 * @returns The VAT total of the document (BT-110), for BR-CO-15.
 * @throws {TypeError} When a tax total other than the first states no tax amount, or one of its
 * tax subtotals no taxable amount or tax amount.
 */
function fillTaxTotal(
  document: DraftDocument,
  categories: readonly CategoryTotal[],
  currency: string,
): Decimal {
  requireLaterAmounts(document.taxTotal ?? []);
  const stated = document.taxTotal?.[0];
  const subtotals =
    stated?.taxSubtotal === undefined
      ? categories.map((category) => subtotalOf(category, currency))
      : completed(stated.taxSubtotal, categories, currency);
  const summed = subtotals.reduce(
    (carry, subtotal) => carry.add(valueOf(subtotal.taxAmount)),
    Decimal.ZERO,
  );
  if (stated === undefined) {
    document.taxTotal = [{ taxAmount: amountOf(summed, currency), taxSubtotal: subtotals }];
    return summed;
  }
  stated.taxSubtotal = subtotals;
  // BR-CO-14: the VAT total is the sum of the breakdown, unless the caller says otherwise.
  stated.taxAmount ??= amountOf(summed, currency);
  return valueOf(stated.taxAmount);
}

/**
 * Checks that every tax total after the first states the amounts the canonical document requires:
 * its tax amount (BT-111 for the second) and the taxable and tax amount of each of its tax
 * subtotals. The builder computes only the first tax total, so nothing could fill them in.
 *
 * @param taxTotals - The tax totals of the document, the first included.
 * @throws {TypeError} When a later tax total states no `taxAmount`, or one of its tax subtotals no
 * `taxableAmount` or `taxAmount`.
 */
function requireLaterAmounts(taxTotals: readonly DraftTaxTotal[]): void {
  taxTotals.forEach((taxTotal, index) => {
    if (index === 0) {
      return;
    }
    const number = String(index + 1);
    if (taxTotal.taxAmount === undefined) {
      throw unstated(`Tax total ${number}`, 'taxAmount');
    }
    (taxTotal.taxSubtotal ?? []).forEach((subtotal, position) => {
      for (const field of ['taxableAmount', 'taxAmount'] as const) {
        if (subtotal[field] === undefined) {
          throw unstated(`Tax subtotal ${String(position + 1)} of tax total ${number}`, field);
        }
      }
    });
  });
}

/**
 * The error for an amount of a later tax total the caller left out.
 *
 * @param element - What misses the amount, for the message: `Tax total 2` or
 * `Tax subtotal 1 of tax total 2`.
 * @param field - The property the caller has to state.
 * @returns The error.
 */
function unstated(element: string, field: string): TypeError {
  return new TypeError(
    `${element} has no ${field} and none can be computed: the builder computes only the first tax total (the VAT total in the document currency, BT-110), so state ${field}.`,
  );
}

/**
 * The breakdown the caller shaped, completed: each of its lines gets the amounts of the category
 * it names, and every category of the document that none of them names is appended as a derived
 * breakdown line.
 *
 * A caller shapes breakdown lines to say something the lines cannot, above all an exemption
 * reason (BT-120/BT-121), and usually shapes only the one category that needs it. Keeping the
 * others would then be lost, so they are derived here; nothing the caller stated is touched.
 *
 * @param subtotals - The breakdown lines the caller stated.
 * @param categories - What each category and rate adds up to.
 * @param currency - The document currency.
 * @returns The caller's breakdown lines, with their amounts filled in, followed by the derived
 * ones.
 */
function completed(
  subtotals: DraftTaxSubtotal[],
  categories: readonly CategoryTotal[],
  currency: string,
): DraftTaxSubtotal[] {
  for (const subtotal of subtotals) {
    const found = categories.find((candidate) =>
      sameCategory(candidate.category, subtotal.taxCategory),
    );
    subtotal.taxableAmount ??= amountOf(found?.taxable ?? Decimal.ZERO, currency);
    subtotal.taxAmount ??= amountOf(
      vatOf(valueOf(subtotal.taxableAmount), subtotal.taxCategory.percent),
      currency,
    );
  }
  const derived = categories
    .filter(
      (total) => !subtotals.some((subtotal) => sameCategory(total.category, subtotal.taxCategory)),
    )
    .map((total) => subtotalOf(total, currency));
  return [...subtotals, ...derived];
}

/**
 * One line of the VAT breakdown for a category: its taxable amount (BT-116) and its VAT
 * (BT-117).
 *
 * @param total - The category and what it adds up to.
 * @param currency - The document currency.
 * @returns The breakdown line.
 */
function subtotalOf(total: CategoryTotal, currency: string): DraftTaxSubtotal {
  return {
    taxableAmount: amountOf(total.taxable, currency),
    taxAmount: amountOf(vatOf(total.taxable, total.category.percent), currency),
    taxCategory: total.category,
  };
}

/**
 * The VAT of a taxable amount at a rate (BT-117).
 *
 * @param taxable - The taxable amount, already rounded.
 * @param percent - BT-119, the rate; absent for the categories that have none (`O`).
 * @returns The VAT, rounded to two decimals; zero when there is no rate.
 */
function vatOf(taxable: Decimal, percent: string | undefined): Decimal {
  return percent === undefined
    ? Decimal.ZERO
    : taxable.mul(Decimal.from(percent)).div(HUNDRED).round(AMOUNT_SCALE);
}

/**
 * The running total of a category and rate, created on first use so the breakdown comes out in
 * the order the document introduces its categories.
 *
 * @param categories - The totals so far.
 * @param category - The category a line or an allowance states.
 * @returns The total to add to.
 */
function categoryOf(categories: CategoryTotal[], category: SourceCategory): CategoryTotal {
  const found = categories.find((candidate) => sameCategory(candidate.category, category));
  if (found !== undefined) {
    return found;
  }
  const created: CategoryTotal = {
    category: {
      id: category.id,
      ...(category.percent === undefined ? {} : { percent: category.percent }),
      taxScheme: category.taxScheme,
    },
    taxable: Decimal.ZERO,
  };
  categories.push(created);
  return created;
}

/**
 * Whether two VAT categories are the same one: same code and the same rate as a number, so that
 * `25` and `25.0` are one category and not two.
 *
 * @param left - One category.
 * @param right - The other.
 * @returns `true` when they group together.
 */
function sameCategory(left: SourceCategory, right: SourceCategory): boolean {
  if (left.id !== right.id) {
    return false;
  }
  if (left.percent === undefined || right.percent === undefined) {
    return left.percent === right.percent;
  }
  return Decimal.from(left.percent).eq(Decimal.from(right.percent));
}

/**
 * Whether an allowance or charge is a charge (BT-21 `cbc:ChargeIndicator`), read as the Schematron
 * reads the `xs:boolean`: whitespace around the value does not count, so `' true '` is a charge.
 *
 * @param chargeIndicator - BT-21/BT-27/BT-28, the indicator as the document states it.
 * @returns `true` for a charge, `false` for an allowance.
 */
function isCharge(chargeIndicator: string): boolean {
  return CHARGE_VALUES.has(chargeIndicator.replace(XML_WHITESPACE_ENDS, ''));
}

/**
 * An amount as the document states it: two decimals, in the document currency.
 *
 * @param value - The computed value.
 * @param currency - BT-5, the document currency.
 * @returns The amount.
 */
function amountOf(value: Decimal, currency: string): Amount {
  return { currencyId: currency, value: value.toFixed(AMOUNT_SCALE) };
}

/**
 * The value of an amount the document may not state at all.
 *
 * @param amount - The amount, or `undefined`.
 * @returns Its value, or zero.
 */
function valueOf(amount: Amount | undefined): Decimal {
  return amount === undefined ? Decimal.ZERO : Decimal.from(amount.value);
}
