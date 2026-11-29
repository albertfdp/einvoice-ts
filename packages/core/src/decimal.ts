/**
 * Exact decimal arithmetic with the rounding rules of XPath 2.0.
 *
 * Invoice amounts are never binary floats: a `Decimal` is a BigInt fixed-point number, so
 * `value = unscaled * 10^-scale` and `0.1 + 0.2` is exactly `0.3`. Scale is part of the value's
 * identity - `100.00` prints with two decimals - but never part of its comparison, so
 * `100 == 100.00`, exactly like `xs:decimal`.
 */

import { InvalidDecimalError } from './errors';

/**
 * XSD `decimalLexicalRep`: an optional sign, then either digits with an optional fraction or a
 * bare fraction. No exponent, no leading or trailing whitespace, ASCII digits only.
 */
const LEXICAL_DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** Scale that XPath (and Saxon) divide with when the operands ask for nothing wider. */
const DIVIDE_SCALE = 18;

/**
 * Widest precision any operation accepts. Far beyond anything an invoice needs; it exists so a
 * mistyped argument fails immediately instead of computing a power of ten with a billion digits.
 */
const MAX_PRECISION = 1000;

/**
 * Ten to the power of `exponent`, as a bigint.
 *
 * @param exponent - Non-negative exponent.
 * @returns `10 ** exponent`.
 */
function pow10(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

/**
 * Multiplies an unscaled value by a power of ten.
 *
 * @param value - The unscaled value.
 * @param places - How many decimal places to shift left; `0` is a no-op.
 * @returns The shifted value.
 */
function shift(value: bigint, places: number): bigint {
  return places === 0 ? value : value * pow10(places);
}

/**
 * Rejects a digit count that is not an integer between 0 and {@link MAX_PRECISION}.
 *
 * @param value - The value to check.
 * @param what - Name of the parameter, for the error message.
 * @throws {RangeError} When `value` is out of range.
 */
function assertDigitCount(value: number, what: string): void {
  if (!Number.isInteger(value) || value < 0 || value > MAX_PRECISION) {
    throw new RangeError(
      `${what} must be an integer between 0 and ${String(MAX_PRECISION)}, received ${String(value)}.`,
    );
  }
}

/**
 * An exact decimal number: BigInt fixed-point, `value = unscaled * 10^-scale`.
 *
 * Instances are immutable; every operation returns a new `Decimal`. `add`, `sub` and `mul` are
 * exact (the result keeps every digit); `div` and `round` are the only operations that round, and
 * they round the way XPath 2.0 does, which is what the EN 16931 and Peppol Schematron rules
 * assume.
 *
 * A `Decimal` is an opaque object, not a number and not a string: compare with `cmp`/`eq` (`<`,
 * `>` and `===` do not work on it), combine with `add`/`sub`/`mul`/`div` (`+` concatenates its
 * `toString()`), and serialise with `toString()` (`JSON.stringify` sees only private fields and
 * yields `{}`).
 *
 * @example
 * ```ts
 * import { Decimal } from '@einvoice-ts/core';
 *
 * Decimal.from('0.1').add(Decimal.from('0.2')).toString(); // '0.3'
 * Decimal.from('2.5').round().toString(); // '3', XPath rounds halves towards +infinity
 * Decimal.from('-2.5').round().toString(); // '-2'
 * Decimal.parse('1e3'); // null, not a lexical XSD decimal
 * ```
 */
export class Decimal {
  /** The number one, with scale 0. */
  static readonly ONE: Decimal = new Decimal(1n, 0);

  /** The number zero, with scale 0. */
  static readonly ZERO: Decimal = new Decimal(0n, 0);

  /** Number of digits after the decimal point. */
  readonly #scale: number;

  /** The value, scaled by `10 ** scale`. */
  readonly #unscaled: bigint;

  /**
   * Creates a decimal from its unscaled value and scale. Use `parse` or `from` instead.
   *
   * @param unscaled - The value multiplied by `10 ** scale`.
   * @param scale - Number of digits after the decimal point; never negative.
   */
  private constructor(unscaled: bigint, scale: number) {
    this.#unscaled = unscaled;
    this.#scale = scale;
  }

  /**
   * Builds a decimal from a string, a number or a bigint.
   *
   * Strings must be lexical XSD decimals, exactly as {@link Decimal.parse} accepts them. Numbers
   * go through their shortest round-trip representation, so `0.1` becomes `0.1` and not
   * `0.1000000000000000055511151231257827`; they must be finite.
   *
   * @param value - The value to convert.
   * @returns The decimal.
   * @throws {InvalidDecimalError} When the string is not a lexical decimal or the number is not
   * finite.
   * @example
   * ```ts
   * Decimal.from('100.00').toString(); // '100.00'
   * Decimal.from(0.1).toString(); // '0.1'
   * Decimal.from(42n).toString(); // '42'
   * ```
   */
  static from(value: bigint | number | string): Decimal {
    if (typeof value === 'bigint') {
      return new Decimal(value, 0);
    }
    if (typeof value === 'number') {
      return Decimal.#fromNumber(value);
    }
    const parsed = Decimal.parse(value);
    if (parsed === null) {
      throw new InvalidDecimalError(value);
    }
    return parsed;
  }

  /**
   * Parses a lexical XSD decimal, keeping its scale.
   *
   * Accepts an optional sign, digits and an optional fraction (`1`, `-1.5`, `+.5`, `1.`); rejects
   * exponents (`1e3`), surrounding whitespace (`' 1.0'`) and anything else. Values that carry
   * trailing zeros keep them: `'100.500'` has scale 3 and prints as `100.500`.
   *
   * @param raw - The lexical representation, exactly as it appears in the document.
   * @returns The decimal, or `null` when `raw` is not a lexical XSD decimal.
   * @example
   * ```ts
   * Decimal.parse('100.500')?.scale(); // 3
   * Decimal.parse(' 1.0'); // null
   * ```
   */
  static parse(raw: string): Decimal | null {
    return LEXICAL_DECIMAL.test(raw) ? Decimal.#fromLexical(raw) : null;
  }

  /**
   * Builds a decimal from a string already known to be a lexical XSD decimal.
   *
   * @param text - A string matching {@link LEXICAL_DECIMAL}.
   * @returns The decimal.
   */
  static #fromLexical(text: string): Decimal {
    const negative = text.startsWith('-');
    const body = negative || text.startsWith('+') ? text.slice(1) : text;
    const point = body.indexOf('.');
    const digits = point === -1 ? body : body.slice(0, point) + body.slice(point + 1);
    const scale = point === -1 ? 0 : body.length - point - 1;
    const magnitude = BigInt(digits);
    return new Decimal(negative ? -magnitude : magnitude, scale);
  }

  /**
   * Builds a decimal from a finite number through its shortest round-trip string.
   *
   * @param value - The number to convert.
   * @returns The decimal.
   * @throws {InvalidDecimalError} When the number is not finite.
   */
  static #fromNumber(value: number): Decimal {
    if (!Number.isFinite(value)) {
      throw new InvalidDecimalError(String(value));
    }
    const text = String(value);
    const exponentIndex = text.indexOf('e');
    if (exponentIndex === -1) {
      return Decimal.#fromLexical(text);
    }
    // JavaScript prints exponents for |value| >= 1e21 and < 1e-6; shift the point back in.
    const mantissa = Decimal.#fromLexical(text.slice(0, exponentIndex));
    const scale = mantissa.#scale - Number(text.slice(exponentIndex + 1));
    return scale >= 0
      ? new Decimal(mantissa.#unscaled, scale)
      : new Decimal(shift(mantissa.#unscaled, -scale), 0);
  }

  /**
   * The absolute value.
   *
   * @returns `|this|`, with the same scale.
   * @example
   * ```ts
   * Decimal.from('-1.50').abs().toString(); // '1.50'
   * ```
   */
  abs(): Decimal {
    return this.#unscaled < 0n ? new Decimal(-this.#unscaled, this.#scale) : this;
  }

  /**
   * Exact addition.
   *
   * @param other - The value to add.
   * @returns `this + other`, with the larger of the two scales.
   * @example
   * ```ts
   * Decimal.from('0.1').add(Decimal.from('0.2')).toString(); // '0.3'
   * ```
   */
  add(other: Decimal): Decimal {
    const scale = Math.max(this.#scale, other.#scale);
    return new Decimal(
      shift(this.#unscaled, scale - this.#scale) + shift(other.#unscaled, scale - other.#scale),
      scale,
    );
  }

  /**
   * Compares two values, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `-1` when `this` is smaller, `1` when it is larger, `0` when they are equal.
   * @example
   * ```ts
   * Decimal.from('100').cmp(Decimal.from('100.00')); // 0
   * ```
   */
  cmp(other: Decimal): -1 | 0 | 1 {
    const scale = Math.max(this.#scale, other.#scale);
    const left = shift(this.#unscaled, scale - this.#scale);
    const right = shift(other.#unscaled, scale - other.#scale);
    if (left > right) {
      return 1;
    }
    return left < right ? -1 : 0;
  }

  /**
   * Division, rounded to a fixed scale.
   *
   * Follows the XPath implementation convention Saxon uses: the result keeps at least 18 decimals
   * (more when an operand is wider) and an exact half is rounded towards zero. That is *not* how
   * {@link Decimal.round} breaks a tie, so for a quotient with XPath rounding semantics divide
   * wide first and round afterwards: `a.div(b).round(n)`.
   *
   * @param other - The divisor.
   * @param scale - Decimals to keep. Defaults to the largest of 18 and the two operand scales.
   * @returns `this / other`.
   * @throws {RangeError} When `other` is zero, or `scale` is not an integer between 0 and 1000.
   * @example
   * ```ts
   * Decimal.from('2').div(Decimal.from('3')).toString(); // '0.666666666666666667'
   * Decimal.from('1').div(Decimal.from('8'), 2).toString(); // '0.12', the half goes to zero
   * Decimal.from('1').div(Decimal.from('8')).round(2).toString(); // '0.13', the XPath way
   * ```
   */
  div(other: Decimal, scale: number = Math.max(DIVIDE_SCALE, this.#scale, other.#scale)): Decimal {
    assertDigitCount(scale, 'scale');
    if (other.#unscaled === 0n) {
      throw new RangeError('Division by zero.');
    }
    const places = scale + other.#scale - this.#scale;
    const numerator = places >= 0 ? shift(this.#unscaled, places) : this.#unscaled;
    const denominator = places >= 0 ? other.#unscaled : shift(other.#unscaled, -places);
    const numeratorIsNegative = numerator < 0n;
    const denominatorIsNegative = denominator < 0n;
    const negative = numeratorIsNegative !== denominatorIsNegative;
    const absNumerator = numerator < 0n ? -numerator : numerator;
    const absDenominator = denominator < 0n ? -denominator : denominator;
    const quotient = absNumerator / absDenominator;
    const magnitude =
      2n * (absNumerator % absDenominator) > absDenominator ? quotient + 1n : quotient;
    return new Decimal(negative ? -magnitude : magnitude, scale);
  }

  /**
   * Whether two values are numerically equal, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `true` when `this == other`.
   * @example
   * ```ts
   * Decimal.from('100').eq(Decimal.from('100.00')); // true
   * ```
   */
  eq(other: Decimal): boolean {
    return this.cmp(other) === 0;
  }

  /**
   * Whether this value is greater than or equal to another, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `true` when `this >= other`.
   * @example
   * ```ts
   * Decimal.from('1.50').ge(Decimal.from('1.5')); // true
   * ```
   */
  ge(other: Decimal): boolean {
    return this.cmp(other) >= 0;
  }

  /**
   * Whether this value is greater than another, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `true` when `this > other`.
   * @example
   * ```ts
   * Decimal.from('1.51').gt(Decimal.from('1.5')); // true
   * ```
   */
  gt(other: Decimal): boolean {
    return this.cmp(other) > 0;
  }

  /**
   * Whether the value is zero, whatever its scale.
   *
   * @returns `true` for `0`, `0.00` and `-0.0`.
   * @example
   * ```ts
   * Decimal.from('-0.00').isZero(); // true
   * ```
   */
  isZero(): boolean {
    return this.#unscaled === 0n;
  }

  /**
   * Whether this value is less than or equal to another, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `true` when `this <= other`.
   * @example
   * ```ts
   * Decimal.from('1.5').le(Decimal.from('1.500')); // true
   * ```
   */
  le(other: Decimal): boolean {
    return this.cmp(other) <= 0;
  }

  /**
   * Whether this value is less than another, ignoring their scales.
   *
   * @param other - The value to compare with.
   * @returns `true` when `this < other`.
   * @example
   * ```ts
   * Decimal.from('1.5').lt(Decimal.from('1.51')); // true
   * ```
   */
  lt(other: Decimal): boolean {
    return this.cmp(other) < 0;
  }

  /**
   * Exact multiplication.
   *
   * @param other - The value to multiply by.
   * @returns `this * other`, with the sum of the two scales.
   * @example
   * ```ts
   * Decimal.from('1.5').mul(Decimal.from('2.50')).toString(); // '3.750'
   * ```
   */
  mul(other: Decimal): Decimal {
    return new Decimal(this.#unscaled * other.#unscaled, this.#scale + other.#scale);
  }

  /**
   * The negated value.
   *
   * @returns `-this`, with the same scale. Zero stays zero; there is no negative zero.
   * @example
   * ```ts
   * Decimal.from('1.5').neg().toString(); // '-1.5'
   * ```
   */
  neg(): Decimal {
    return new Decimal(-this.#unscaled, this.#scale);
  }

  /**
   * Rounds like XPath's `fn:round`: halves go towards positive infinity.
   *
   * `round(2.5)` is `3` and `round(-2.5)` is `-2`. Values that are already short enough are
   * returned unchanged, scale included; otherwise the result takes the requested precision.
   *
   * @param places - Decimals to keep. Negative values round to tens, hundreds and so on.
   * @returns The rounded value.
   * @throws {RangeError} When `places` is not an integer between -1000 and 1000.
   * @example
   * ```ts
   * Decimal.from('1.125').round(2).toString(); // '1.13'
   * Decimal.from('-2.5').round().toString(); // '-2'
   * Decimal.from('8452').round(-2).toString(); // '8500'
   * ```
   */
  round(places = 0): Decimal {
    if (!Number.isInteger(places) || places < -MAX_PRECISION || places > MAX_PRECISION) {
      throw new RangeError(
        `places must be an integer between -${String(MAX_PRECISION)} and ${String(MAX_PRECISION)}, received ${String(places)}.`,
      );
    }
    if (this.#scale <= places) {
      return this;
    }
    const factor = pow10(this.#scale - places);
    const doubledRemainder = 2n * (this.#unscaled % factor);
    let rounded = this.#unscaled / factor;
    if (doubledRemainder >= factor) {
      rounded += 1n;
    } else if (doubledRemainder < -factor) {
      rounded -= 1n;
    }
    return places >= 0 ? new Decimal(rounded, places) : new Decimal(shift(rounded, -places), 0);
  }

  /**
   * Number of digits after the decimal point.
   *
   * @returns The scale, which is part of how the value prints but never of how it compares.
   * @example
   * ```ts
   * Decimal.from('100.500').scale(); // 3
   * ```
   */
  scale(): number {
    return this.#scale;
  }

  /**
   * The sign of the value.
   *
   * @returns `-1`, `0` or `1`.
   * @example
   * ```ts
   * Decimal.from('-1.5').sign(); // -1
   * ```
   */
  sign(): -1 | 0 | 1 {
    if (this.#unscaled > 0n) {
      return 1;
    }
    return this.#unscaled < 0n ? -1 : 0;
  }

  /**
   * Exact subtraction.
   *
   * @param other - The value to subtract.
   * @returns `this - other`, with the larger of the two scales.
   * @example
   * ```ts
   * Decimal.from('0.3').sub(Decimal.from('0.1')).toString(); // '0.2'
   * ```
   */
  sub(other: Decimal): Decimal {
    const scale = Math.max(this.#scale, other.#scale);
    return new Decimal(
      shift(this.#unscaled, scale - this.#scale) - shift(other.#unscaled, scale - other.#scale),
      scale,
    );
  }

  /**
   * Formats the value with exactly `digits` decimals, rounding halves towards positive infinity.
   *
   * @param digits - How many decimals to print.
   * @returns The formatted value, padded with zeros when it is shorter.
   * @throws {RangeError} When `digits` is not an integer between 0 and 1000.
   * @example
   * ```ts
   * Decimal.from('2.345').toFixed(2); // '2.35'
   * Decimal.from('2').toFixed(2); // '2.00'
   * ```
   */
  toFixed(digits: number): string {
    assertDigitCount(digits, 'digits');
    const rounded = this.round(digits);
    return new Decimal(shift(rounded.#unscaled, digits - rounded.#scale), digits).toString();
  }

  /**
   * Converts the value to the nearest JavaScript number.
   *
   * Only for presentation and interoperability: the result is a binary float and may lose
   * precision. Never compute invoice amounts with it.
   *
   * @returns The value as a number.
   * @example
   * ```ts
   * Decimal.from('1.50').toNumber(); // 1.5
   * ```
   */
  toNumber(): number {
    return Number(this.toString());
  }

  /**
   * The lexical representation, with exactly `scale()` decimals.
   *
   * @returns The value as a string; trailing zeros are preserved.
   * @example
   * ```ts
   * Decimal.from('100.500').toString(); // '100.500'
   * ```
   */
  toString(): string {
    const negative = this.#unscaled < 0n;
    const digits = (negative ? -this.#unscaled : this.#unscaled).toString();
    if (this.#scale === 0) {
      return negative ? `-${digits}` : digits;
    }
    const padded = digits.padStart(this.#scale + 1, '0');
    const point = padded.length - this.#scale;
    const text = `${padded.slice(0, point)}.${padded.slice(point)}`;
    return negative ? `-${text}` : text;
  }
}

/**
 * Counts the digits a raw value writes after its decimal point.
 *
 * This is XPath's `string-length(substring-after($value, '.'))`, which the `UBL-DT-01` and
 * `PEPPOL-EN16931-DEC` rules apply to the text as it appears in the document: `'100.500'` has
 * three fraction digits, and a trailing space counts as one.
 *
 * @param raw - The value exactly as it appears in the document, not normalised.
 * @returns The number of characters after the first decimal point; `0` when there is none.
 * @example
 * ```ts
 * import { fractionDigits } from '@einvoice-ts/core';
 *
 * fractionDigits('100.500'); // 3
 * fractionDigits('100'); // 0
 * fractionDigits('100.50 '); // 3
 * ```
 */
export function fractionDigits(raw: string): number {
  const point = raw.indexOf('.');
  // Array.from() iterates code points, which is what XPath's string-length() counts.
  return point === -1 ? 0 : Array.from(raw.slice(point + 1)).length;
}
