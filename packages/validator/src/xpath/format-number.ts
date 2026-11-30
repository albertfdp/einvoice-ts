/**
 * `format-number()` with the default decimal format, as Saxon implements XSLT's function: the
 * value rounded half to even to the picture's fraction digits, the integer part padded and
 * grouped.
 *
 * A double is formatted from its shortest round-trip digits, as Saxon formats it, so
 * `format-number(1.015e0, '0.00')` is `1.02` (`1.015`, rounded half to even), not `1.01` (the exact
 * binary value is `1.01499999...`).
 *
 * Outside the subset, and rejected as invalid pictures: exponents (`0.0e0`) and grouping
 * separators in the fractional part, which Saxon formats unlike the specification.
 */
import { Decimal } from '@einvoice-ts/core';

import type { NumericValue } from './values';

import { XPathDynamicError } from './errors';

/**
 * A parsed picture string.
 *
 * @example
 * ```ts
 * parsePicture('#,##0.00').minimumFraction; // 2
 * ```
 */
export interface Picture {
  /** Integer-part grouping positions, counted from the decimal point, ascending. */
  readonly grouping: readonly number[];
  /** The grouping interval when the positions are regular (N, 2N, 3N...), which then repeats. */
  readonly groupingInterval: number | undefined;
  /** Maximum digits after the decimal point. */
  readonly maximumFraction: number;
  /** Minimum digits after the decimal point. */
  readonly minimumFraction: number;
  /** Minimum digits before the decimal point. */
  readonly minimumInteger: number;
  /** The negative sub-picture's prefix, suffix and multiplier. */
  readonly negative: Affixes;
  /** The positive sub-picture's prefix, suffix and multiplier. */
  readonly positive: Affixes;
}

/** What a sub-picture puts around the digits. */
interface Affixes {
  /** 100 for a percent sign, 1000 for a per-mille sign, 1 otherwise. */
  readonly multiplier: number;
  /** The passive characters before the digits. */
  readonly prefix: string;
  /** The passive characters after the digits. */
  readonly suffix: string;
}

/** What the mantissa of a sub-picture says about the digits. */
type Digits = Omit<Picture, 'negative' | 'positive'>;

/** The characters of the default decimal format. */
const DECIMAL_SEPARATOR = '.';
const GROUPING_SEPARATOR = ',';
const OPTIONAL_DIGIT = '#';
const PERCENT = '%';
const PER_MILLE = '\u2030';
const PATTERN_SEPARATOR = ';';
const EXPONENT_SEPARATOR = 'e';

/**
 * Parses a picture string of the default decimal format.
 *
 * @param picture - The picture.
 * @returns Its analysis.
 * @throws {XPathDynamicError} `FODF1310` when the picture is invalid or outside the subset.
 * @example
 * ```ts
 * parsePicture('#0.00').minimumInteger; // 1
 * ```
 */
export function parsePicture(picture: string): Picture {
  const parts = picture.split(PATTERN_SEPARATOR);
  if (parts.length > 2) {
    throw invalid(picture, 'it has more than one pattern separator');
  }
  const [positivePart = '', negativePart] = parts;
  const positive = subPicture(positivePart, picture);
  const negative =
    negativePart === undefined
      ? { ...positive.affixes, prefix: `-${positive.affixes.prefix}` }
      : subPicture(negativePart, picture).affixes;
  return { ...positive.digits, negative, positive: positive.affixes };
}

/**
 * Formats a number with a picture.
 *
 * @param value - The number; `undefined` for the empty sequence.
 * @param picture - The parsed picture.
 * @returns The formatted number: `NaN` for NaN and the empty sequence, `Infinity` with the prefix
 *   and suffix for an infinite double.
 * @example
 * ```ts
 * formatNumber({ type: 'xs:double', value: 0.5 }, parsePicture('#.00')); // '.50'
 * ```
 */
export function formatNumber(value: NumericValue | undefined, picture: Picture): string {
  if (value === undefined || (value.type === 'xs:double' && Number.isNaN(value.value))) {
    return 'NaN';
  }
  const negative =
    value.type === 'xs:double'
      ? value.value < 0 || Object.is(value.value, -0)
      : value.value.sign() < 0;
  const { multiplier, prefix, suffix } = negative ? picture.negative : picture.positive;
  let magnitude: Decimal;
  if (value.type === 'xs:double') {
    const scaled = Math.abs(value.value) * multiplier;
    if (!Number.isFinite(scaled)) {
      return `${prefix}Infinity${suffix}`;
    }
    magnitude = Decimal.from(scaled);
  } else {
    magnitude = value.value.abs().mul(Decimal.from(multiplier));
  }
  const rounded = roundHalfEven(magnitude, picture.maximumFraction);
  let fraction = rounded.fraction;
  while (fraction.length > picture.minimumFraction && fraction.endsWith('0')) {
    fraction = fraction.slice(0, -1);
  }
  const integer = group(
    rounded.integer.replace(/^0+/u, '').padStart(picture.minimumInteger, '0'),
    picture,
  );
  return `${prefix}${integer}${fraction === '' ? '' : `${DECIMAL_SEPARATOR}${fraction}`}${suffix}`;
}

/**
 * Parses one sub-picture: its prefix and suffix, and what its mantissa says about the digits.
 *
 * @param text - The sub-picture.
 * @param picture - The whole picture, for error messages.
 * @returns The affixes and the digit rules.
 * @throws {XPathDynamicError} `FODF1310` when the sub-picture is invalid or outside the subset.
 */
function subPicture(text: string, picture: string): { affixes: Affixes; digits: Digits } {
  const chars = Array.from(text);
  const mantissaChar = (char: string | undefined): boolean =>
    char !== undefined &&
    (isDigit(char) ||
      char === OPTIONAL_DIGIT ||
      char === DECIMAL_SEPARATOR ||
      char === GROUPING_SEPARATOR);
  const first = chars.findIndex(mantissaChar);
  const last = chars.findLastIndex(mantissaChar);
  if (!chars.some((char) => isDigit(char) || char === OPTIONAL_DIGIT)) {
    throw invalid(picture, 'a sub-picture has no digit sign');
  }
  const mantissa = chars.slice(first, last + 1);
  const passive = mantissa.find((char) => !mantissaChar(char));
  if (passive !== undefined) {
    throw invalid(
      picture,
      passive === EXPONENT_SEPARATOR
        ? 'exponent pictures are outside the subset'
        : `the passive character ${JSON.stringify(passive)} is inside the digits`,
    );
  }
  const affixChars = [...chars.slice(0, first), ...chars.slice(last + 1)];
  const percents = affixChars.filter((char) => char === PERCENT || char === PER_MILLE);
  if (percents.length > 1) {
    throw invalid(picture, 'a sub-picture has more than one percent or per-mille sign');
  }
  const affixes: Affixes = {
    multiplier: percents[0] === undefined ? 1 : percents[0] === PERCENT ? 100 : 1000,
    prefix: chars.slice(0, first).join(''),
    suffix: chars.slice(last + 1).join(''),
  };
  return { affixes, digits: mantissaDigits(mantissa.join(''), picture) };
}

/**
 * Analyses the mantissa of a sub-picture.
 *
 * @param mantissa - The digit signs, separators and grouping separators.
 * @param picture - The whole picture, for error messages.
 * @returns The digit rules.
 * @throws {XPathDynamicError} `FODF1310` when the mantissa is invalid or outside the subset.
 */
function mantissaDigits(mantissa: string, picture: string): Digits {
  const [integerPart = '', fractionPart, extra] = mantissa.split(DECIMAL_SEPARATOR);
  if (extra !== undefined) {
    throw invalid(picture, 'a sub-picture has more than one decimal separator');
  }
  if (
    mantissa.includes(`${GROUPING_SEPARATOR}${GROUPING_SEPARATOR}`) ||
    integerPart.endsWith(GROUPING_SEPARATOR) ||
    fractionPart?.startsWith(GROUPING_SEPARATOR) === true
  ) {
    throw invalid(picture, 'a grouping separator is next to another or to the decimal point');
  }
  if (fractionPart?.includes(GROUPING_SEPARATOR) === true) {
    throw invalid(picture, 'grouping in the fractional part is outside the subset');
  }
  if (/\d.*#/u.test(integerPart)) {
    throw invalid(picture, 'an optional digit sign follows a digit in the integer part');
  }
  if (fractionPart !== undefined && /#.*\d/u.test(fractionPart)) {
    throw invalid(picture, 'a digit follows an optional digit sign in the fractional part');
  }
  const integerDigits = integerPart.replaceAll(GROUPING_SEPARATOR, '');
  const grouping: number[] = [];
  let digitsToTheRight = 0;
  for (const char of Array.from(integerPart).reverse()) {
    if (char === GROUPING_SEPARATOR) {
      grouping.push(digitsToTheRight);
    } else {
      digitsToTheRight += 1;
    }
  }
  const interval = grouping[0];
  const regular =
    interval !== undefined &&
    grouping.every((position, index) => position === interval * (index + 1));
  const fraction = fractionPart ?? '';
  let minimumInteger = Array.from(integerDigits).filter(isDigit).length;
  let minimumFraction = Array.from(fraction).filter(isDigit).length;
  const maximumFraction = fraction.length;
  if (minimumInteger === 0 && fractionPart === undefined) {
    minimumInteger = 1;
  }
  if (minimumInteger === 0 && maximumFraction === 0) {
    minimumInteger = 1;
  }
  if (minimumInteger === 0 && minimumFraction === 0) {
    minimumFraction = 1;
  }
  return {
    grouping,
    groupingInterval: regular ? interval : undefined,
    maximumFraction,
    minimumFraction,
    minimumInteger,
  };
}

/**
 * Inserts the grouping separators into the integer digits.
 *
 * @param digits - The integer digits.
 * @param picture - The picture's grouping positions.
 * @returns The grouped digits.
 */
function group(digits: string, picture: Picture): string {
  const { grouping, groupingInterval } = picture;
  if (grouping.length === 0) {
    return digits;
  }
  let result = '';
  for (let index = 0; index < digits.length; index += 1) {
    const fromRight = digits.length - index;
    const separator =
      index > 0 &&
      (groupingInterval === undefined
        ? grouping.includes(fromRight)
        : fromRight % groupingInterval === 0);
    result += `${separator ? GROUPING_SEPARATOR : ''}${digits.charAt(index)}`;
  }
  return result;
}

/**
 * Rounds a non-negative decimal half to even.
 *
 * @param value - The decimal, not negative.
 * @param places - Digits to keep after the point.
 * @returns The integer digits and exactly `places` fraction digits.
 */
function roundHalfEven(value: Decimal, places: number): { fraction: string; integer: string } {
  const [integer = '', fraction = ''] = value.toString().split('.');
  if (fraction.length <= places) {
    return { fraction: fraction.padEnd(places, '0'), integer };
  }
  const kept = BigInt(`${integer}${fraction.slice(0, places)}`);
  const rest = fraction.slice(places);
  const half = '5'.padEnd(rest.length, '0');
  const up = rest > half || (rest === half && kept % 2n === 1n);
  const digits = String(up ? kept + 1n : kept).padStart(places + 1, '0');
  const point = digits.length - places;
  return { fraction: digits.slice(point), integer: digits.slice(0, point) };
}

/**
 * Whether a character is a digit of the default decimal format's digit family.
 *
 * @param char - The character.
 * @returns `true` for `0` to `9`.
 */
function isDigit(char: string): boolean {
  return char >= '0' && char <= '9';
}

/**
 * The error of an invalid picture.
 *
 * @param picture - The picture.
 * @param reason - What is wrong with it.
 * @returns A `FODF1310` error.
 */
function invalid(picture: string, reason: string): XPathDynamicError {
  return new XPathDynamicError(
    'FODF1310',
    `Invalid format-number() picture ${JSON.stringify(picture)}: ${reason}.`,
  );
}
