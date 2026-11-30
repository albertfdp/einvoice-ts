/**
 * XPath's operators on atomic values: arithmetic with numeric type promotion, the general
 * comparisons (`=`, `!=`, `<`, `<=`, `>`, `>=`) and the value comparisons (`eq`, `ne`, `lt`,
 * `le`, `gt`, `ge`), with the conversions XPath 2.0 applies to `xs:untypedAtomic` operands.
 *
 * Arithmetic follows the operand types: two integers give an integer (and a decimal for most
 * `div`s), an integer or decimal gives an exact decimal, anything with a double gives a double. An
 * untyped operand is cast to `xs:double`, so a node holding `1.50` adds as a double, while
 * `xs:decimal(cbc:Amount)` adds exactly. Where Saxon's answer depends on how it computes, as in
 * the decimals a quotient keeps and the order of an untyped value against a number, the rule here
 * is Saxon-HE 12's, which the conformance table pins.
 */
import { Decimal } from '@einvoice-ts/core';

import type { AtomicValue, NumericValue, Sequence } from './values';

import { XPathDynamicError } from './errors';
import {
  atomizeOne,
  ceiling,
  collapse,
  compareDates,
  compareStrings,
  floor,
  isNumeric,
  isStringLike,
  stringOf,
  toBoolean,
  toDate,
  toDouble,
  truncate,
  withoutTrailing,
} from './values';

/**
 * An arithmetic operator.
 *
 * @example
 * ```ts
 * const op: ArithmeticOperator = 'div';
 * ```
 */
export type ArithmeticOperator = '*' | '+' | '-' | 'div' | 'mod';

/**
 * A general comparison operator.
 *
 * @example
 * ```ts
 * const op: ComparisonOperator = '!=';
 * ```
 */
export type ComparisonOperator = '!=' | '<' | '<=' | '=' | '>' | '>=';

/** The decimals a quotient keeps beyond the dividend's over the divisor's, Saxon's convention. */
const DIVIDE_SCALE = 18;

/** The widest scale `Decimal` divides with. */
const MAX_SCALE = 1000;

/** 2^31: Saxon divides two integers below it, neither negative, as integers. */
const SMALL_INTEGER = Decimal.from(2_147_483_648);

/** The range of a Java `long`, in which Saxon compares an untyped integer with an integer exactly. */
const LONG_MIN = Decimal.from(-(2n ** 63n));
const LONG_MAX = Decimal.from(2n ** 63n - 1n);

/** An untyped integer Saxon compares exactly with an integer: at most 15 digits. */
const SHORT_INTEGER = /^-?\d{1,15}$/u;

/** The operator that holds with the operands swapped. */
const SWAPPED: Readonly<Record<ComparisonOperator, ComparisonOperator>> = {
  '!=': '!=',
  '<': '>',
  '<=': '>=',
  '=': '=',
  '>': '<',
  '>=': '<=',
};

/** A number computed with exactly: an `xs:decimal`, `xs:integer` or `xs:int`. */
type ExactValue = Exclude<NumericValue, { readonly type: 'xs:double' }>;

/**
 * An operand of an arithmetic operator, as Saxon takes one: atomized, checked for one item, then
 * cast. The evaluator takes the left operand this way before it evaluates the right one.
 *
 * @param sequence - The operand's value.
 * @param operator - The operator, for error messages.
 * @returns The number, or `undefined` for the empty sequence.
 * @throws {XPathDynamicError} `XPTY0004` for several items, a string or a boolean, `FORG0001` when
 *   an untyped value is not a number.
 * @example
 * ```ts
 * arithmeticOperand([{ type: 'xs:untypedAtomic', value: '1.50' }], '+'); // xs:double 1.5
 * ```
 */
export function arithmeticOperand(sequence: Sequence, operator: string): NumericValue | undefined {
  const value = atomizeOne(sequence, `Operator ${operator}`);
  return value === undefined ? undefined : numericOperand(value, operator);
}

/**
 * Applies an arithmetic operator to two numbers.
 *
 * @param operator - The operator.
 * @param a - The left operand.
 * @param b - The right operand.
 * @returns The result, typed by numeric promotion.
 * @throws {XPathDynamicError} `FOAR0001` for an integer or decimal division by zero.
 * @example
 * ```ts
 * arithmetic('+', integer(1), integer(2)); // { type: 'xs:integer', value: 3 }
 * ```
 */
export function arithmetic(
  operator: ArithmeticOperator,
  a: NumericValue,
  b: NumericValue,
): NumericValue {
  if (a.type === 'xs:double' || b.type === 'xs:double') {
    return { type: 'xs:double', value: doubleArithmetic(operator, toDouble(a), toDouble(b)) };
  }
  const integral = a.type !== 'xs:decimal' && b.type !== 'xs:decimal';
  const x = a.value;
  const y = b.value;
  switch (operator) {
    case '*': {
      return exact(integral, x.mul(y));
    }
    case '+': {
      return exact(integral, x.add(y));
    }
    case '-': {
      return exact(integral, x.sub(y));
    }
    case 'div': {
      nonZero(y, operator);
      return quotient(a, b);
    }
    case 'mod': {
      nonZero(y, operator);
      // x - y * trunc(x div y). A rounded quotient can be one too large in magnitude, never too
      // small, which leaves a remainder of the wrong sign: add back one divisor towards x.
      const quotient = truncate(x.div(y, Math.min(MAX_SCALE, Math.max(x.scale(), y.scale()) + 1)));
      const remainder = x.sub(y.mul(quotient));
      if (!remainder.isZero() && remainder.sign() !== x.sign()) {
        return exact(integral, remainder.add(x.sign() > 0 ? y.abs() : y.abs().neg()));
      }
      return exact(integral, remainder);
    }
  }
}

/**
 * Negates a value (`-x`) or applies unary plus (`+x`), which casts an untyped value to a double.
 * Both make an `xs:int` an `xs:integer`, as Saxon does. Saxon adds `0e0` for the unary plus of a
 * double, so a negative zero becomes zero.
 *
 * @param value - The operand.
 * @param minus - `true` for `-`, `false` for `+`.
 * @returns The result, of the operand's numeric type.
 * @throws {XPathDynamicError} `FORG0001` when an untyped operand is not a number, `XPTY0004` when
 *   it is a string or boolean.
 * @example
 * ```ts
 * negate(integer(1), true); // { type: 'xs:integer', value: -1 }
 * ```
 */
export function negate(value: AtomicValue, minus: boolean): AtomicValue {
  const operand = numericOperand(value, minus ? 'unary -' : 'unary +');
  if (operand.type === 'xs:double') {
    return { type: 'xs:double', value: minus ? -operand.value : operand.value + 0 };
  }
  return {
    type: operand.type === 'xs:decimal' ? 'xs:decimal' : 'xs:integer',
    value: minus ? operand.value.neg() : operand.value,
  };
}

/**
 * Rounds, floors, takes the ceiling of or the absolute value of a number, keeping its type.
 * `round()` takes halves towards positive infinity, and a double between -0.5 and zero rounds to
 * negative zero. As in Saxon, an integer the function leaves unchanged is returned as it is (an
 * `xs:int` stays one), and a negated one is an `xs:integer`.
 *
 * @param fn - The function.
 * @param value - The number.
 * @returns The result.
 * @example
 * ```ts
 * numericFunction('round', { type: 'xs:double', value: 2.5 }); // { type: 'xs:double', value: 3 }
 * ```
 */
export function numericFunction(
  fn: 'abs' | 'ceiling' | 'floor' | 'round',
  value: NumericValue,
): NumericValue {
  if (value.type === 'xs:double') {
    return { type: 'xs:double', value: Math[fn === 'ceiling' ? 'ceil' : fn](value.value) };
  }
  if (value.type !== 'xs:decimal' && (fn !== 'abs' || value.value.sign() >= 0)) {
    return value;
  }
  const type = value.type === 'xs:decimal' ? 'xs:decimal' : 'xs:integer';
  switch (fn) {
    case 'abs': {
      return { type, value: value.value.abs() };
    }
    case 'ceiling': {
      return { type, value: ceiling(value.value) };
    }
    case 'floor': {
      return { type, value: floor(value.value) };
    }
    case 'round': {
      return { type, value: value.value.round(0) };
    }
  }
}

/**
 * Whether a general comparison holds: whether some pair of the two sequences' atomic values
 * compares true, trying the pairs in order and failing at the first pair that cannot be compared.
 *
 * An untyped value is cast to the other value's type: to `xs:double` against a number (ordered
 * as Saxon orders it, see {@link untypedNumberComparison}), to `xs:boolean` against a boolean, to
 * `xs:date` against a date, to `xs:string` against a string or another untyped value.
 *
 * @param operator - The operator.
 * @param left - The left operand's atomic values.
 * @param right - The right operand's atomic values.
 * @returns Whether a pair compares true.
 * @throws {XPathDynamicError} `FORG0001` when an untyped value cannot be cast, `XPTY0004` when the
 *   types cannot be compared (a string and a number).
 * @example
 * ```ts
 * generalComparison('=', [string('a'), string('b')], [string('b')]); // true
 * ```
 */
export function generalComparison(
  operator: ComparisonOperator,
  left: readonly AtomicValue[],
  right: readonly AtomicValue[],
): boolean {
  for (const a of left) {
    for (const b of right) {
      if (comparePair(operator, a, b)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Whether a value comparison holds. Each operand is one atomic value; an untyped one is compared
 * as an `xs:string`, whatever the other operand's type.
 *
 * @param operator - The operator, as the general comparison of the same meaning (`=` for `eq`).
 * @param left - The left value.
 * @param right - The right value.
 * @returns Whether the comparison holds.
 * @throws {XPathDynamicError} `XPTY0004` when the types cannot be compared (a string and a
 *   number).
 * @example
 * ```ts
 * valueComparison('=', integer(1), { type: 'xs:double', value: 1 }); // true
 * ```
 */
export function valueComparison(
  operator: ComparisonOperator,
  left: AtomicValue,
  right: AtomicValue,
): boolean {
  const asString = (value: AtomicValue): AtomicValue =>
    value.type === 'xs:untypedAtomic' ? { type: 'xs:string', value: value.value } : value;
  return compareAtomic(operator, asString(left), asString(right));
}

/**
 * Compares two atomic values after the untyped conversions of a general comparison.
 *
 * @param operator - The operator.
 * @param left - The left value.
 * @param right - The right value.
 * @returns Whether the comparison holds.
 */
function comparePair(operator: ComparisonOperator, left: AtomicValue, right: AtomicValue): boolean {
  if (left.type === 'xs:untypedAtomic' && isNumeric(right)) {
    return untypedNumberComparison(operator, left.value, right);
  }
  if (right.type === 'xs:untypedAtomic' && isNumeric(left)) {
    return untypedNumberComparison(SWAPPED[operator], right.value, left);
  }
  const a = left.type === 'xs:untypedAtomic' ? castLike(left.value, right) : left;
  const b = right.type === 'xs:untypedAtomic' ? castLike(right.value, a) : right;
  return compareAtomic(operator, a, b);
}

/**
 * The least or greatest of atomic values, as `min()` and `max()` find it in the comparison Saxon
 * makes of `A < B` when one side is numeric: an untyped value is cast to `xs:double` and NaN is
 * left out.
 *
 * @param values - The values.
 * @param which - `min` or `max`.
 * @returns The least or greatest value; `undefined` when there is none but NaN.
 * @throws {XPathDynamicError} `FORG0001` when an untyped value is not a number, `FORG0006` when two
 *   values do not compare.
 * @example
 * ```ts
 * extremeOf([integer(2), { type: 'xs:untypedAtomic', value: '5' }], 'max'); // xs:double 5
 * ```
 */
export function extremeOf(
  values: Iterable<AtomicValue>,
  which: 'max' | 'min',
): AtomicValue | undefined {
  let extreme: AtomicValue | undefined;
  for (const value of values) {
    const item: AtomicValue =
      value.type === 'xs:untypedAtomic' ? { type: 'xs:double', value: toDouble(value) } : value;
    if (item.type === 'xs:double' && Number.isNaN(item.value)) {
      continue;
    }
    if (extreme === undefined) {
      extreme = item;
      continue;
    }
    const order = atomicOrder(item, extreme, `${which}()`);
    if (which === 'max' ? order > 0 : order < 0) {
      extreme = item;
    }
  }
  return extreme;
}

/**
 * Compares two atomic values of comparable types.
 *
 * @param operator - The operator.
 * @param a - The left value.
 * @param b - The right value.
 * @returns Whether the comparison holds.
 * @throws {XPathDynamicError} `XPTY0004` when the types cannot be compared.
 */
function compareAtomic(operator: ComparisonOperator, a: AtomicValue, b: AtomicValue): boolean {
  return holds(operator, atomicOrder(a, b));
}

/**
 * Orders two atomic values of comparable types.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @param within - The function comparing them, which raises `FORG0006` rather than `XPTY0004`
 *   for values that do not compare.
 * @returns Negative, zero or positive; NaN when a double is NaN.
 * @throws {XPathDynamicError} When the types cannot be compared.
 */
function atomicOrder(a: AtomicValue, b: AtomicValue, within?: string): number {
  if (isNumeric(a) && isNumeric(b)) {
    return compareNumbers(a, b);
  }
  if (isStringLike(a) && isStringLike(b)) {
    return compareStrings(a.value, b.value);
  }
  if (a.type === 'xs:boolean' && b.type === 'xs:boolean') {
    return Number(a.value) - Number(b.value);
  }
  if (a.type === 'xs:date' && b.type === 'xs:date') {
    return compareDates(a.value, b.value);
  }
  throw new XPathDynamicError(
    within === undefined ? 'XPTY0004' : 'FORG0006',
    `${within ?? 'A comparison'} cannot compare ${a.type} ${JSON.stringify(stringOf(a))} with ${b.type} ${JSON.stringify(stringOf(b))}.`,
  );
}

/**
 * Whether a comparison holds for an order.
 *
 * @param operator - The operator.
 * @param order - Negative, zero or positive; NaN when neither is less, equal or greater.
 * @returns Whether the operator holds.
 */
function holds(operator: ComparisonOperator, order: number): boolean {
  switch (operator) {
    case '!=': {
      return order !== 0;
    }
    case '<': {
      return order < 0;
    }
    case '<=': {
      return order <= 0;
    }
    case '=': {
      return order === 0;
    }
    case '>': {
      return order > 0;
    }
    case '>=': {
      return order >= 0;
    }
  }
}

/**
 * Compares an untyped value with a number as Saxon-HE 12 does, which is not quite casting it to
 * `xs:double` first. Against NaN only `!=` holds, and the value is not cast at all. An integer of
 * up to 15 digits is compared exactly with an integer, so ` -0 ` equals `0`. Anything else is
 * cast and compared in the order of Java's `Double.compare()`: a negative zero below zero
 * (`-0.00` is less than `0`), NaN above every number (`NaN` is greater than `INF`).
 *
 * @param operator - The operator, the untyped value on its left.
 * @param text - The untyped value.
 * @param number - The number.
 * @returns Whether the comparison holds.
 * @throws {XPathDynamicError} `FORG0001` when the value is not a number.
 */
function untypedNumberComparison(
  operator: ComparisonOperator,
  text: string,
  number: NumericValue,
): boolean {
  if (number.type === 'xs:double' && Number.isNaN(number.value)) {
    return operator === '!=';
  }
  const trimmed = collapse(text);
  if (
    number.type !== 'xs:decimal' &&
    number.type !== 'xs:double' &&
    number.value.ge(LONG_MIN) &&
    number.value.le(LONG_MAX) &&
    SHORT_INTEGER.test(trimmed)
  ) {
    return holds(operator, Decimal.from(trimmed).cmp(number.value));
  }
  return holds(
    operator,
    javaCompare(toDouble({ type: 'xs:untypedAtomic', value: text }), toDouble(number)),
  );
}

/**
 * Orders a double against another, not NaN, as Java's `Double.compare()` does: numerically, with
 * a negative zero below zero and NaN above every other double.
 *
 * @param a - The first double.
 * @param b - The second double, not NaN.
 * @returns `-1`, `0` or `1`.
 */
function javaCompare(a: number, b: number): -1 | 0 | 1 {
  if (Number.isNaN(a) || a > b) {
    return 1;
  }
  if (a < b) {
    return -1;
  }
  return Object.is(a, b) ? 0 : Object.is(a, -0) ? -1 : 1;
}

/**
 * Casts an untyped value for comparison with a value that is not a number.
 *
 * @param text - The untyped value.
 * @param other - The value it is compared with.
 * @returns A boolean against a boolean, a date against a date, a string otherwise.
 */
function castLike(text: string, other: AtomicValue): AtomicValue {
  const untyped: AtomicValue = { type: 'xs:untypedAtomic', value: text };
  switch (other.type) {
    case 'xs:boolean': {
      return { type: 'xs:boolean', value: toBoolean(untyped) };
    }
    case 'xs:date': {
      return { type: 'xs:date', value: toDate(untyped) };
    }
    default: {
      return { type: 'xs:string', value: text };
    }
  }
}

/**
 * Compares two numbers: as doubles when either is a double, exactly otherwise.
 *
 * @param a - The first number.
 * @param b - The second number.
 * @returns Negative, zero or positive; NaN when a double is NaN.
 */
function compareNumbers(a: NumericValue, b: NumericValue): number {
  if (a.type === 'xs:double' || b.type === 'xs:double') {
    const x = toDouble(a);
    const y = toDouble(b);
    return x === y ? 0 : x - y;
  }
  return a.value.cmp(b.value);
}

/**
 * An arithmetic operand: a number, or an untyped value cast to a double.
 *
 * @param value - The operand.
 * @param operator - The operator, for the error message.
 * @returns The number.
 * @throws {XPathDynamicError} `FORG0001` when an untyped value is not a number, `XPTY0004` for a
 *   string or boolean.
 */
function numericOperand(value: AtomicValue, operator: string): NumericValue {
  if (value.type === 'xs:untypedAtomic') {
    return { type: 'xs:double', value: toDouble(value) };
  }
  if (!isNumeric(value)) {
    throw new XPathDynamicError(
      'XPTY0004',
      `Operator ${operator} is not defined for ${value.type} ${JSON.stringify(stringOf(value))}.`,
    );
  }
  return value;
}

/**
 * Applies an arithmetic operator to two doubles, with IEEE 754 semantics: division by zero is
 * infinite or NaN, never an error.
 *
 * @param operator - The operator.
 * @param x - The left operand.
 * @param y - The right operand.
 * @returns The result.
 */
function doubleArithmetic(operator: ArithmeticOperator, x: number, y: number): number {
  switch (operator) {
    case '*': {
      return x * y;
    }
    case '+': {
      return x + y;
    }
    case '-': {
      return x - y;
    }
    case 'div': {
      return x / y;
    }
    case 'mod': {
      return x % y;
    }
  }
}

/**
 * Types an exact result.
 *
 * @param integral - Whether both operands were integers.
 * @param value - The result.
 * @returns An `xs:integer` or an `xs:decimal`.
 */
function exact(integral: boolean, value: Decimal): NumericValue {
  return { type: integral ? 'xs:integer' : 'xs:decimal', value };
}

/**
 * Divides two exact numbers as Saxon does. Two integers from 0 to 2^31 - 1 that divide exactly
 * give an `xs:integer`. Any other quotient is an `xs:decimal` with
 * `max(18, scale(a) - scale(b) + 18)` decimals, rounded half down, where the scale of a decimal is
 * that of its significant digits (`300.0` has scale -2) and that of an integer is 0, unless one of
 * the two integers is negative or 2^31 or more (Saxon then divides them as decimals too).
 *
 * @param a - The dividend.
 * @param b - The divisor, not zero.
 * @returns The quotient.
 */
function quotient(a: ExactValue, b: ExactValue): NumericValue {
  const integral = a.type !== 'xs:decimal' && b.type !== 'xs:decimal';
  const small = integral && isSmall(a.value) && isSmall(b.value);
  if (small) {
    const whole = a.value.div(b.value, 0);
    if (whole.mul(b.value).eq(a.value)) {
      return { type: 'xs:integer', value: whole };
    }
  }
  const scale = (value: ExactValue): number =>
    small || (value.type !== 'xs:decimal' && !integral) ? 0 : significantScale(value.value);
  return {
    type: 'xs:decimal',
    value: a.value.div(
      b.value,
      Math.min(MAX_SCALE, Math.max(DIVIDE_SCALE, scale(a) - scale(b) + DIVIDE_SCALE)),
    ),
  };
}

/**
 * Whether an integer is one Saxon divides as an integer: from 0 to 2^31 - 1.
 *
 * @param value - The integer.
 * @returns `true` when it is in that range.
 */
function isSmall(value: Decimal): boolean {
  return value.sign() >= 0 && value.lt(SMALL_INTEGER);
}

/**
 * The scale of a decimal without its trailing zeros, as Java's `stripTrailingZeros()` leaves it:
 * negative for trailing zeros before the point.
 *
 * @param value - The decimal.
 * @returns `2` for `1.50`, `0` for `1.0`, `-2` for `300`, `0` for zero.
 */
function significantScale(value: Decimal): number {
  if (value.isZero()) {
    return 0;
  }
  const [whole = '', fraction = ''] = value.abs().toString().split('.');
  const digits = withoutTrailing(fraction, '0');
  return digits === '' ? withoutTrailing(whole, '0').length - whole.length : digits.length;
}

/**
 * Rejects an exact division by zero.
 *
 * @param divisor - The divisor.
 * @param operator - The operator, for the error message.
 * @throws {XPathDynamicError} `FOAR0001` when the divisor is zero.
 */
function nonZero(divisor: Decimal, operator: string): void {
  if (divisor.isZero()) {
    throw new XPathDynamicError('FOAR0001', `Integer or decimal ${operator} by zero.`);
  }
}
