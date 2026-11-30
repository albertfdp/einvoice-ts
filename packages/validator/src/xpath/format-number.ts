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
 * A parsed picture string: how it formats a positive number (and zero), and a negative one.
 *
 * @example
 * ```ts
 * parsePicture('#,##0.00').positive.minimumFraction; // 2
 * ```
 */
export interface Picture {
  /** The negative sub-picture, or the positive one with a minus sign when there is none. */
  readonly negative: SubPicture;
  /** The positive sub-picture. */
  readonly positive: SubPicture;
}

/** What a sub-picture says about the digits and what it puts around them. */
interface SubPicture {
  /** Integer-part grouping positions, counted from the decimal point, ascending. */
  readonly grouping: readonly number[];
  /** The grouping interval when the grouping is regular, which then repeats. */
  readonly groupingInterval: number | undefined;
  /** Maximum digits after the decimal point. */
  readonly maximumFraction: number;
  /** Minimum digits after the decimal point. */
  readonly minimumFraction: number;
  /** Minimum digits before the decimal point. */
  readonly minimumInteger: number;
  /** 100 for a percent sign, 1000 for a per-mille sign, 1 otherwise. */
  readonly multiplier: number;
  /** The passive characters before the digits. */
  readonly prefix: string;
  /** The passive characters after the digits. */
  readonly suffix: string;
}

/** Where the parser of a sub-picture is: the parts, in the order they come. */
const PREFIX = 0;
const OPTIONAL_INTEGER = 1;
const INTEGER = 2;
const FRACTION = 3;
const OPTIONAL_FRACTION = 4;
const EXPONENT = 5;
const SUFFIX = 6;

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
 * parsePicture('#0.00').positive.minimumInteger; // 1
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
      ? { ...positive, prefix: `-${positive.prefix}` }
      : subPicture(negativePart, picture);
  return { negative, positive };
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
  const sub = negative ? picture.negative : picture.positive;
  let magnitude: Decimal;
  if (value.type === 'xs:double') {
    const scaled = Math.abs(value.value) * sub.multiplier;
    if (!Number.isFinite(scaled)) {
      return `${sub.prefix}Infinity${sub.suffix}`;
    }
    magnitude = Decimal.from(scaled);
  } else {
    magnitude = value.value.abs().mul(Decimal.from(sub.multiplier));
  }
  const rounded = roundHalfEven(magnitude, sub.maximumFraction);
  let fraction = rounded.fraction;
  while (fraction.length > sub.minimumFraction && fraction.endsWith('0')) {
    fraction = fraction.slice(0, -1);
  }
  const integer = group(rounded.integer.replace(/^0+/u, '').padStart(sub.minimumInteger, '0'), sub);
  return `${sub.prefix}${integer}${fraction === '' ? '' : `${DECIMAL_SEPARATOR}${fraction}`}${sub.suffix}`;
}

/**
 * Parses one sub-picture, character by character, as Saxon does: the prefix, the integer part
 * (optional digit signs, then digits), the fractional part (digits, then optional digit signs),
 * the exponent part and the suffix. An exponent separator with no digit after it is dropped, or
 * goes to the suffix with the passive character after it; one followed by digits makes an
 * exponent picture, which is outside the subset, as is grouping in the fractional part.
 *
 * @param text - The sub-picture.
 * @param picture - The whole picture, for error messages.
 * @returns The sub-picture's analysis.
 * @throws {XPathDynamicError} `FODF1310` when the sub-picture is invalid or outside the subset.
 */
function subPicture(text: string, picture: string): SubPicture {
  const chars = Array.from(text);
  if (!chars.some((char) => isDigit(char) || char === OPTIONAL_DIGIT)) {
    throw invalid(picture, 'a sub-picture has no digit sign');
  }
  let part: number = PREFIX;
  let prefix = '';
  let suffix = '';
  let minimumInteger = 0;
  let maximumInteger = 0;
  let minimumFraction = 0;
  let maximumFraction = 0;
  let exponentDigits = 0;
  let exponent = false;
  let point = false;
  let multiplier = 1;
  const integerGroups: number[] = [];
  let fractionGroups = 0;
  // After the exponent separator, a passive character ends the digits, and in the suffix an
  // active character is out of place.
  const misplaced = (char: string): XPathDynamicError =>
    invalid(picture, `the active character ${JSON.stringify(char)} is in the suffix`);
  for (const char of chars) {
    if (char === PERCENT || char === PER_MILLE) {
      if (multiplier !== 1) {
        throw invalid(picture, 'a sub-picture has more than one percent or per-mille sign');
      }
      multiplier = char === PERCENT ? 100 : 1000;
      if (part === PREFIX) {
        prefix += char;
      } else {
        if (exponent && part !== SUFFIX) {
          throw invalid(
            picture,
            'a sub-picture has both an exponent and a percent or per-mille sign',
          );
        }
        part = SUFFIX;
        suffix += char;
      }
    } else if (char === OPTIONAL_DIGIT) {
      if (part <= OPTIONAL_INTEGER) {
        part = OPTIONAL_INTEGER;
        maximumInteger += 1;
      } else if (part === FRACTION || part === OPTIONAL_FRACTION) {
        part = OPTIONAL_FRACTION;
        maximumFraction += 1;
      } else {
        throw part === INTEGER
          ? invalid(picture, 'an optional digit sign follows a digit in the integer part')
          : misplaced(char);
      }
    } else if (isDigit(char)) {
      if (part <= INTEGER) {
        part = INTEGER;
        minimumInteger += 1;
        maximumInteger += 1;
      } else if (part === FRACTION) {
        minimumFraction += 1;
        maximumFraction += 1;
      } else if (part === EXPONENT) {
        exponentDigits += 1;
      } else {
        throw part === OPTIONAL_FRACTION
          ? invalid(picture, 'a digit follows an optional digit sign in the fractional part')
          : misplaced(char);
      }
    } else if (char === DECIMAL_SEPARATOR) {
      if (point || part > INTEGER) {
        throw invalid(picture, 'a decimal separator is out of place');
      }
      part = FRACTION;
      point = true;
    } else if (char === GROUPING_SEPARATOR) {
      if (part <= INTEGER) {
        if (integerGroups.includes(maximumInteger)) {
          throw invalid(picture, 'a grouping separator is next to another');
        }
        integerGroups.push(maximumInteger);
      } else if (part === FRACTION || part === OPTIONAL_FRACTION) {
        if (maximumFraction === 0 || fractionGroups === maximumFraction) {
          throw invalid(picture, 'a grouping separator is next to another or to the decimal point');
        }
        fractionGroups = maximumFraction;
      } else {
        throw misplaced(char);
      }
    } else if (char === EXPONENT_SEPARATOR && part !== SUFFIX && part !== PREFIX) {
      if (part === EXPONENT) {
        // A second exponent separator ends the exponent part, and is the suffix's first character.
        part = SUFFIX;
        suffix += char;
      } else {
        part = EXPONENT;
        exponent = true;
      }
    } else if (part === PREFIX) {
      prefix += char;
    } else {
      // A passive character right after an exponent separator makes the separator passive too.
      suffix += part === EXPONENT && exponentDigits === 0 ? `${EXPONENT_SEPARATOR}${char}` : char;
      part = SUFFIX;
    }
  }
  if (exponentDigits > 0) {
    throw invalid(picture, 'exponent pictures are outside the subset');
  }
  if (fractionGroups > 0) {
    throw invalid(picture, 'grouping in the fractional part is outside the subset');
  }
  // A mantissa without a digit sign leaves all of them in the exponent, rejected above.
  if (minimumInteger === 0 && maximumFraction === 0) {
    minimumInteger = 1;
  }
  if (minimumInteger === 0 && minimumFraction === 0) {
    minimumFraction = 1;
  }
  return {
    ...grouping(integerGroups, maximumInteger, picture),
    maximumFraction,
    minimumFraction,
    minimumInteger,
    multiplier,
    prefix,
    suffix,
  };
}

/**
 * The integer part's grouping, as Saxon reads it. The positions count from the decimal point.
 * The grouping is regular, and repeats, when every separator is at a multiple of the first one's
 * position and the picture has no room for another separator at the next multiple.
 *
 * @param groups - How many integer digit signs precede each grouping separator.
 * @param digits - How many integer digit signs the sub-picture has.
 * @param picture - The whole picture, for error messages.
 * @returns The positions, and the interval when the grouping is regular.
 * @throws {XPathDynamicError} `FODF1310` when a separator ends the integer part.
 */
function grouping(
  groups: readonly number[],
  digits: number,
  picture: string,
): Pick<SubPicture, 'grouping' | 'groupingInterval'> {
  const positions = groups.map((before) => digits - before).reverse();
  const [interval, ...rest] = positions;
  if (interval === undefined) {
    return { grouping: [], groupingInterval: undefined };
  }
  if (interval === 0) {
    throw invalid(picture, 'a grouping separator ends the integer part');
  }
  const regular =
    rest.every((position, index) => position === interval * (index + 2)) &&
    digits - Math.max(...positions) <= interval;
  return { grouping: positions, groupingInterval: regular ? interval : undefined };
}

/**
 * Inserts the grouping separators into the integer digits.
 *
 * @param digits - The integer digits.
 * @param picture - The sub-picture's grouping positions.
 * @returns The grouped digits.
 */
function group(digits: string, picture: SubPicture): string {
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
