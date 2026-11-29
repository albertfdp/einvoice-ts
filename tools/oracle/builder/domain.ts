/**
 * The inputs the builder verification draws from, and the rules it holds the built documents to.
 *
 * An input states what a caller knows - lines, quantities, prices, VAT categories, allowances and
 * charges (as an amount, or as a percentage of a base amount), a prepaid amount, a rounding amount
 * and at most one shaped VAT breakdown line - and none of the amounts `computeTotals` derives
 * (`packages/core/src/create/totals.ts`). Every amount the input does state has two decimals, as
 * BR-DEC asks; quantities, prices and base quantities carry up to four. Values are written as
 * strings or numbers, and one VAT rate is spelt several ways (`25`, `'25.0'`, `'25.00'`) so that
 * the grouping of breakdown lines by category and rate is exercised.
 */
import type {
  AllowanceChargeInput,
  ClassifiedTaxCategoryInput,
  CreditNoteInput,
  CreditNoteLineInput,
  InvoiceInput,
  InvoiceLineInput,
  LineAllowanceChargeInput,
  TaxSubtotalInput,
} from '@einvoice-ts/core';

import * as fc from 'fast-check';

import { creditNoteInput, invoiceInput } from '../../../packages/core/test/fixtures.ts';

/** A builder input of either kind. */
export type BuilderInput =
  | { readonly input: CreditNoteInput; readonly kind: 'CreditNote' }
  | { readonly input: InvoiceInput; readonly kind: 'Invoice' };

/**
 * The issue ids of the rules the builder's arithmetic and structure answer for: the totals and
 * their presence (BR-12 to BR-15, BR-CO-10 to BR-CO-18), the VAT breakdown and its completeness
 * (BR-45 to BR-48, and slots 01, 08 and 09 of every VAT category family: one breakdown per
 * category, its taxable amount, its tax amount), two decimals on every amount (BR-DEC), the
 * computed allowance amounts and line net amounts (PEPPOL-EN16931-R040, R120), a single tax total
 * with subtotals (R053), and a document the library can read back (`EINV-*`).
 *
 * Every other rule (parties, references, exemption reasons, codes) is about facts the input
 * supplies and the builder copies, so a failure there says nothing about the builder.
 */
const CALCULATION_RULES: readonly RegExp[] = [
  /^BR-1[2-5]$/,
  /^BR-4[5-8]$/,
  /^BR-CO-1[0-8]$/,
  /^BR-(?:AE|AF|AG|E|G|IC|O|S|Z)-0[189]$/,
  /^BR-DEC-\d+$/,
  /^PEPPOL-EN16931-R(?:040|053|120)$/,
  /^EINV-/,
];

/**
 * Whether an issue or failed assert id is one of the rules the builder answers for.
 *
 * @param id - The rule id, as the validator or the Schematron reports it.
 * @returns `true` for a calculation rule.
 */
export function isCalculationRule(id: string): boolean {
  return CALCULATION_RULES.some((pattern) => pattern.test(id));
}

/** A VAT category code (BT-151, BT-95, BT-102, BT-118). */
type CategoryCode = ClassifiedTaxCategoryInput['id'];

/** A VAT category code, and the rates (spelt every way the domain uses) it is drawn with. */
interface CategoryChoice {
  readonly id: CategoryCode;
  /** Spellings of one rate; `undefined` for a category that carries none (`O`). */
  readonly spellings: readonly (number | string | undefined)[];
}

/** Standard rate 25 %, spelt three ways. */
const STANDARD: CategoryChoice = { id: 'S', spellings: [25, '25.0', '25.00'] };

/**
 * The VAT categories of the domain. `B` (split payment) is left out: it has no breakdown rules
 * (no BR-B-08 or BR-B-09) and its BR-B-01 is about the supplier's country, not arithmetic.
 */
const CATEGORIES: readonly CategoryChoice[] = [
  STANDARD,
  { id: 'S', spellings: ['12.5', 12.5, '12.50'] },
  { id: 'S', spellings: ['7.7', 7.7] },
  { id: 'S', spellings: [21, '21'] },
  { id: 'L', spellings: [7, '7.0'] },
  { id: 'M', spellings: ['9.5', 9.5] },
  { id: 'Z', spellings: [0, '0', '0.00'] },
  { id: 'E', spellings: [0, '0.0'] },
  { id: 'AE', spellings: [0, '0'] },
  { id: 'K', spellings: [0, '0.00'] },
  { id: 'G', spellings: [0] },
  { id: 'O', spellings: [undefined] },
];

/**
 * A decimal written from its unscaled value and scale, as a string or (sometimes) a number.
 *
 * @param unscaled - The digits, sign included.
 * @param scale - How many of them follow the point.
 * @returns The decimal text, e.g. `-12.05` for `(-1205n, 2)`.
 */
export function decimalText(unscaled: bigint, scale: number): string {
  const negative = unscaled < 0n;
  const digits = (negative ? -unscaled : unscaled).toString().padStart(scale + 1, '0');
  const point = digits.length - scale;
  const text = scale === 0 ? digits : `${digits.slice(0, point)}.${digits.slice(point)}`;
  return negative ? `-${text}` : text;
}

/**
 * Decimals between `min` and `max` units with up to `maxScale` decimals; mostly small, sometimes
 * as large as `max`, written as a string or as the number of the same value.
 *
 * @param options - The bounds.
 * @param options.max - The largest value, in whole units.
 * @param options.maxScale - The most decimals.
 * @param options.min - The smallest value, in whole units.
 * @param options.numbers - Whether the value may be a JavaScript number.
 * @returns The arbitrary.
 */
function decimal(options: {
  max: number;
  maxScale: number;
  min: number;
  numbers?: boolean;
}): fc.Arbitrary<number | string> {
  const { max, maxScale, min, numbers = true } = options;
  return fc
    .integer({ max: maxScale, min: 0 })
    .chain((scale) => {
      const factor = 10n ** BigInt(scale);
      const small = fc.bigInt({
        max: BigInt(Math.min(max, 1000)) * factor,
        min: BigInt(Math.max(min, -1000)) * factor,
      });
      const wide = fc.bigInt({ max: BigInt(max) * factor, min: BigInt(min) * factor });
      return fc
        .oneof({ arbitrary: small, weight: 4 }, { arbitrary: wide, weight: 1 })
        .map((unscaled) => decimalText(unscaled, scale));
    })
    .chain((text) =>
      // A number with at most 15 significant digits prints back as the same decimal.
      numbers && text.replaceAll(/[-.]/g, '').replace(/^0+/, '').length <= 15
        ? fc.constantFrom<number | string>(text, Number(text))
        : fc.constant(text),
    );
}

/** An amount the caller states: two decimals, never negative. */
const statedAmount = decimal({ max: 100_000, maxScale: 2, min: 0 });

/** A percentage of an allowance or charge (BT-94, BT-101, BT-138, BT-143). */
const percentage = decimal({ max: 100, maxScale: 2, min: 0 });

/** The allowance or charge indicator, as the canonical lexical form `computeTotals` reads. */
const canonicalIndicator = fc.constantFrom('true', 'false');

/**
 * An allowance or charge stated by its amount, or by a percentage of a base amount.
 *
 * @param indicator - The `chargeIndicator` texts to draw from.
 * @returns The arbitrary, without the tax category a document-level one needs.
 */
function allowanceCharge(indicator: fc.Arbitrary<string>): fc.Arbitrary<LineAllowanceChargeInput> {
  return fc.oneof(
    fc.record({
      allowanceChargeReason: fc.constant('Adjustment'),
      amount: statedAmount,
      chargeIndicator: indicator,
    }),
    fc.record({
      allowanceChargeReason: fc.constant('Adjustment'),
      baseAmount: statedAmount,
      chargeIndicator: indicator,
      multiplierFactorNumeric: percentage,
    }),
  );
}

/** A tax category as an input states it: a code and, for the rated ones, a rate. */
interface StatedCategory {
  readonly id: CategoryCode;
  readonly percent?: number | string;
}

/** A category of the document, with the spelling of its rate one line or allowance uses. */
interface SpeltCategory {
  readonly choice: CategoryChoice;
  readonly stated: StatedCategory;
}

/**
 * The tax category with one spelling of a category's rate.
 *
 * @param choice - The category.
 * @param spelling - Which spelling, modulo how many there are.
 * @returns The `{ id, percent }` of a tax category.
 */
function stated(choice: CategoryChoice, spelling: number): StatedCategory {
  const percent = choice.spellings[spelling % choice.spellings.length];
  return percent === undefined ? { id: choice.id } : { id: choice.id, percent };
}

/**
 * One of the document's categories, with one spelling of its rate.
 *
 * @param choices - The document's categories.
 * @returns The arbitrary.
 */
function spelt(choices: readonly CategoryChoice[]): fc.Arbitrary<SpeltCategory> {
  return fc
    .tuple(fc.constantFrom(...choices), fc.nat())
    .map(([choice, spelling]) => ({ choice, stated: stated(choice, spelling) }));
}

/** What a line states, whichever document it belongs to. */
interface LineFacts {
  readonly allowanceCharge: LineAllowanceChargeInput[];
  readonly baseQuantity: number | string | undefined;
  readonly category: SpeltCategory;
  readonly price: number | string;
  readonly quantity: number | string;
}

/** A document-level allowance or charge, before its category is written into it. */
interface DocumentChargeFacts {
  readonly category: SpeltCategory;
  readonly charge: LineAllowanceChargeInput;
}

/**
 * Which category the caller shapes a breakdown line for (an exemption reason, say), and how it
 * spells the rate: picked among the categories the lines and allowances use, since a breakdown
 * line for a category nothing uses is an input mistake (BR-S-08 and its siblings), not a builder
 * one.
 */
interface ShapedFacts {
  readonly pick: number;
  readonly spelling: number;
}

/**
 * A builder input: one to four categories, one to six lines over them, up to three document
 * allowances and charges, and optionally a prepaid amount, a rounding amount and one shaped
 * breakdown line.
 *
 * @param indicator - The `chargeIndicator` texts allowances and charges are drawn with; the
 * canonical `'true'`/`'false'` unless a test widens it.
 * @returns The arbitrary.
 */
export function builderInput(
  indicator: fc.Arbitrary<string> = canonicalIndicator,
): fc.Arbitrary<BuilderInput> {
  return fc
    .uniqueArray(fc.constantFrom(...CATEGORIES), { maxLength: 4, minLength: 1 })
    .chain((choices) => {
      const category = spelt(choices);
      const line = fc.record({
        allowanceCharge: fc.array(allowanceCharge(indicator), { maxLength: 2 }),
        baseQuantity: fc.option(decimal({ max: 1000, maxScale: 3, min: 1 }), { nil: undefined }),
        category,
        price: decimal({ max: 10_000_000, maxScale: 4, min: 0 }),
        quantity: decimal({ max: 1_000_000, maxScale: 4, min: -100 }),
      });
      const documentLevel = fc.record({ category, charge: allowanceCharge(indicator) });
      const shaped = fc.option(fc.record({ pick: fc.nat(), spelling: fc.nat() }), {
        nil: undefined,
      });
      return fc.record({
        allowanceCharge: fc.array(documentLevel, { maxLength: 3 }),
        creditNote: fc.boolean(),
        lines: fc.array(line, { maxLength: 6, minLength: 1 }),
        prepaidAmount: fc.option(statedAmount, { nil: undefined }),
        roundingAmount: fc.option(decimal({ max: 1, maxScale: 2, min: -1 }), { nil: undefined }),
        shaped,
      });
    })
    .map(({ allowanceCharge: charges, creditNote, lines, prepaidAmount, roundingAmount, shaped }) =>
      assemble({ charges, creditNote, lines, prepaidAmount, roundingAmount, shaped }),
    );
}

/**
 * The input of one drawn document.
 *
 * @param drawn - What was drawn.
 * @param drawn.charges - The document-level allowances and charges.
 * @param drawn.creditNote - Whether it is a credit note.
 * @param drawn.lines - The lines.
 * @param drawn.prepaidAmount - BT-113, if any.
 * @param drawn.roundingAmount - BT-114, if any.
 * @param drawn.shaped - The shaped breakdown line, if any.
 * @returns The input.
 */
function assemble(drawn: {
  charges: DocumentChargeFacts[];
  creditNote: boolean;
  lines: LineFacts[];
  prepaidAmount: number | string | undefined;
  roundingAmount: number | string | undefined;
  shaped: ShapedFacts | undefined;
}): BuilderInput {
  const { charges, creditNote, lines, prepaidAmount, roundingAmount, shaped } = drawn;
  const used = [...new Set([...lines, ...charges].map(({ category }) => category.choice))];
  const shapedSubtotal = (facts: ShapedFacts): TaxSubtotalInput => {
    // `used` is never empty, as every document has a line; the fallback only satisfies the type.
    const choice = used[facts.pick % used.length] ?? STANDARD;
    const taxCategory = { ...stated(choice, facts.spelling), taxExemptionReason: 'Stated' };
    return { taxCategory };
  };
  const common = {
    ...(charges.length === 0
      ? {}
      : {
          allowanceCharge: charges.map(({ category, charge }): AllowanceChargeInput => ({
            ...charge,
            taxCategory: category.stated,
          })),
        }),
    buyerReference: 'Verification',
    ...(prepaidAmount === undefined && roundingAmount === undefined
      ? {}
      : {
          legalMonetaryTotal: {
            ...(prepaidAmount === undefined ? {} : { prepaidAmount }),
            ...(roundingAmount === undefined ? {} : { payableRoundingAmount: roundingAmount }),
          },
        }),
    ...(shaped === undefined ? {} : { taxTotal: [{ taxSubtotal: [shapedSubtotal(shaped)] }] }),
  };
  const lineOf = (facts: LineFacts, index: number) => ({
    ...(facts.allowanceCharge.length === 0 ? {} : { allowanceCharge: facts.allowanceCharge }),
    id: String(index + 1),
    item: { classifiedTaxCategory: facts.category.stated, name: `Item ${String(index + 1)}` },
    price: {
      priceAmount: facts.price,
      ...(facts.baseQuantity === undefined
        ? {}
        : { baseQuantity: { unitCode: 'C62', value: facts.baseQuantity } }),
    },
  });
  if (creditNote) {
    const creditNoteLine = lines.map((facts, index): CreditNoteLineInput => ({
      ...lineOf(facts, index),
      creditedQuantity: { unitCode: 'C62', value: facts.quantity },
    }));
    return { input: creditNoteInput({ ...common, creditNoteLine }), kind: 'CreditNote' };
  }
  const invoiceLine = lines.map((facts, index): InvoiceLineInput => ({
    ...lineOf(facts, index),
    invoicedQuantity: { unitCode: 'C62', value: facts.quantity },
  }));
  return { input: invoiceInput({ ...common, invoiceLine }), kind: 'Invoice' };
}
