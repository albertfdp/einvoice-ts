/**
 * XPath's operators on atomic values: arithmetic with numeric type promotion, the general
 * comparisons (`=`, `!=`, `<`, `<=`, `>`, `>=`) and the value comparisons (`eq`, `ne`, `lt`,
 * `le`, `gt`, `ge`), with the conversions XPath 2.0 applies to `xs:untypedAtomic` operands.
 *
 * Arithmetic follows the operand types: two integers give an integer (and a decimal for `div`),
 * an integer or decimal gives an exact decimal, anything with a double gives a double. An untyped
 * operand is cast to `xs:double`, so a node holding `1.50` adds as a double, while
 * `xs:decimal(cbc:Amount)` adds exactly.
 */
import type { Decimal } from '@einvoice-ts/core';

import type { AtomicValue, NumericValue } from './values';

import { XPathDynamicError } from './errors';
import {
  ceiling,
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

/** The decimals a quotient keeps, Saxon's convention (more when an operand has more). */
const DIVIDE_SCALE = 18;

/** The widest scale `Decimal` divides with. */
const MAX_SCALE = 1000;

/**
 * Applies an arithmetic operator to two atomic values.
 *
 * @param operator - The operator.
 * @param left - The left operand.
 * @param right - The right operand.
 * @returns The result, typed by numeric promotion.
 * @throws {XPathDynamicError} `FORG0001` when an untyped operand is not a number, `XPTY0004` when
 *   an operand is a string or boolean, `FOAR0001` for an integer or decimal division by zero.
 * @example
 * ```ts
 * arithmetic('+', integer(1), integer(2)); // { type: 'xs:integer', value: 3 }
 * ```
 */
export function arithmetic(
  operator: ArithmeticOperator,
  left: AtomicValue,
  right: AtomicValue,
): AtomicValue {
  const a = numericOperand(left, operator);
  const b = numericOperand(right, operator);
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
      return {
        type: 'xs:decimal',
        value: x.div(y, Math.min(MAX_SCALE, Math.max(DIVIDE_SCALE, x.scale(), y.scale()))),
      };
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
 * Both make an `xs:int` an `xs:integer`, as Saxon does.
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
    return { type: 'xs:double', value: minus ? -operand.value : operand.value };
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
 * as Saxon orders it, see {@link untypedWithNumber}), to `xs:boolean` against a boolean, to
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
    return untypedWithNumber(operator, left, right, 1);
  }
  if (right.type === 'xs:untypedAtomic' && isNumeric(left)) {
    return untypedWithNumber(operator, right, left, -1);
  }
  const a = left.type === 'xs:untypedAtomic' ? castLike(left.value, right) : left;
  const b = right.type === 'xs:untypedAtomic' ? castLike(right.value, a) : right;
  return compareAtomic(operator, a, b);
}

/**
 * Compares an untyped value with a number as Saxon-HE does: the untyped value is cast to
 * `xs:double`, and the two are ordered as Java's `Double.compare` orders them, so a negative zero
 * is below zero and not equal to it, and NaN is above every number. A NaN number satisfies only
 * `!=`. Typed doubles compare as IEEE 754 says (`-0e0 = 0`), which is the general path.
 *
 * @param operator - The operator.
 * @param untyped - The untyped operand.
 * @param number - The numeric operand.
 * @param sign - `1` when the untyped operand is on the left, `-1` when it is on the right.
 * @returns Whether the comparison holds.
 * @throws {XPathDynamicError} `FORG0001` when the untyped value is not a number.
 */
function untypedWithNumber(
  operator: ComparisonOperator,
  untyped: AtomicValue,
  number: NumericValue,
  sign: -1 | 1,
): boolean {
  const x = toDouble(untyped);
  const y = toDouble(number);
  if (Number.isNaN(y)) {
    return operator === '!=';
  }
  let order: number;
  if (x < y) {
    order = -1;
  } else if (x > y || Number.isNaN(x)) {
    order = 1;
  } else {
    // Equal numbers: Java orders a negative zero below a positive one.
    order = Number(Object.is(y, -0)) - Number(Object.is(x, -0));
  }
  return holds(operator, sign * order);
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
  let order: number;
  if (isNumeric(a) && isNumeric(b)) {
    order = compareNumbers(a, b);
  } else if (isStringLike(a) && isStringLike(b)) {
    order = compareStrings(a.value, b.value);
  } else if (a.type === 'xs:boolean' && b.type === 'xs:boolean') {
    order = Number(a.value) - Number(b.value);
  } else if (a.type === 'xs:date' && b.type === 'xs:date') {
    order = compareDates(a.value, b.value);
  } else {
    throw new XPathDynamicError(
      'XPTY0004',
      `Cannot compare ${a.type} ${JSON.stringify(stringOf(a))} with ${b.type} ${JSON.stringify(stringOf(b))}.`,
    );
  }
  return holds(operator, order);
}

/**
 * Whether a comparison holds, given how its operands are ordered.
 *
 * @param operator - The operator.
 * @param order - Negative, zero or positive; NaN satisfies only `!=`.
 * @returns Whether the comparison holds.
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
 * Casts an untyped value for comparison with a value that is not a number (an untyped value
 * against a number is {@link untypedWithNumber}'s).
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
function exact(integral: boolean, value: Decimal): AtomicValue {
  return { type: integral ? 'xs:integer' : 'xs:decimal', value };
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
