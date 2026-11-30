import { Decimal } from '@einvoice-ts/core';

/**
 * The values the XPath evaluator computes with: sequences of nodes and atomic values, with the
 * casts, canonical strings and effective boolean value XPath 2.0 defines for an untyped
 * document (every node atomizes to `xs:untypedAtomic`).
 *
 * `xs:decimal` and `xs:integer` are exact (`Decimal`); `xs:double` is a binary float, as in
 * Saxon. Where XPath leaves a conversion to the implementation, the rule here is the one Saxon
 * applies, which the conformance table checks.
 */
import type { UblNode } from '../../../core/src/tree';

import { XPathDynamicError } from './errors';

/**
 * An atomic value, tagged with its type. `xs:int` and `xs:integer` hold an integral `Decimal`;
 * `xs:anyURI` (what `namespace-uri()` returns) behaves as a string except in casts.
 *
 * @example
 * ```ts
 * const price: AtomicValue = { type: 'xs:decimal', value: Decimal.from('1.50') };
 * ```
 */
export type AtomicValue =
  | { readonly type: 'xs:anyURI' | 'xs:string' | 'xs:untypedAtomic'; readonly value: string }
  | { readonly type: 'xs:boolean'; readonly value: boolean }
  | { readonly type: 'xs:decimal' | 'xs:int' | 'xs:integer'; readonly value: Decimal }
  | { readonly type: 'xs:double'; readonly value: number };

/**
 * A numeric atomic value.
 *
 * @example
 * ```ts
 * const half: NumericValue = { type: 'xs:double', value: 0.5 };
 * ```
 */
export type NumericValue = Extract<
  AtomicValue,
  { readonly type: 'xs:decimal' | 'xs:double' | 'xs:int' | 'xs:integer' }
>;

/**
 * An item: a node of the tree or an atomic value.
 *
 * @example
 * ```ts
 * const item: Item = tree.root;
 * ```
 */
export type Item = AtomicValue | UblNode;

/**
 * A sequence, the value of every XPath expression.
 *
 * @example
 * ```ts
 * const empty: Sequence = [];
 * ```
 */
export type Sequence = readonly Item[];

/** XML whitespace, which casts trim and `normalize-space()` collapses. */
const XML_SPACE = /^[\t\n\r ]+|[\t\n\r ]+$/gu;

/** The lexical form of an `xs:double` other than `INF`, `-INF`, `+INF` and `NaN`. */
const LEXICAL_DOUBLE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/u;

/** The lexical form of an `xs:integer`. */
const LEXICAL_INTEGER = /^[+-]?\d+$/u;

/** The range of `xs:int`. */
const INT_MIN = Decimal.from(-2_147_483_648);
const INT_MAX = Decimal.from(2_147_483_647);

/** The smallest normal double, 2^-1022; below it a double is subnormal. */
const MIN_NORMAL = 2 ** -1022;

/**
 * Whether an item is a node.
 *
 * @param item - The item.
 * @returns `true` for a node, `false` for an atomic value.
 * @example
 * ```ts
 * isNode(tree.root); // true
 * ```
 */
export function isNode(item: Item): item is UblNode {
  return 'kind' in item;
}

/**
 * Whether an atomic value is numeric.
 *
 * @param value - The value.
 * @returns `true` for `xs:double`, `xs:decimal`, `xs:integer` and `xs:int`.
 * @example
 * ```ts
 * isNumeric({ type: 'xs:double', value: 1 }); // true
 * ```
 */
export function isNumeric(value: AtomicValue): value is NumericValue {
  return (
    value.type === 'xs:decimal' ||
    value.type === 'xs:double' ||
    value.type === 'xs:int' ||
    value.type === 'xs:integer'
  );
}

/**
 * Whether an atomic value is a string for comparison and string functions: an `xs:string` or an
 * `xs:anyURI`, which XPath promotes to `xs:string`.
 *
 * @param value - The value.
 * @returns `true` for `xs:string` and `xs:anyURI`.
 * @example
 * ```ts
 * isStringLike({ type: 'xs:anyURI', value: 'urn:x' }); // true
 * ```
 */
export function isStringLike(
  value: AtomicValue,
): value is { readonly type: 'xs:anyURI' | 'xs:string'; readonly value: string } {
  return value.type === 'xs:string' || value.type === 'xs:anyURI';
}

/**
 * An `xs:boolean`.
 *
 * @param value - The boolean.
 * @returns The atomic value.
 * @example
 * ```ts
 * boolean(true); // { type: 'xs:boolean', value: true }
 * ```
 */
export function boolean(value: boolean): AtomicValue {
  return { type: 'xs:boolean', value };
}

/**
 * An `xs:string`.
 *
 * @param value - The string.
 * @returns The atomic value.
 * @example
 * ```ts
 * string('DKK'); // { type: 'xs:string', value: 'DKK' }
 * ```
 */
export function string(value: string): AtomicValue {
  return { type: 'xs:string', value };
}

/**
 * An `xs:integer`.
 *
 * @param value - The integer.
 * @returns The atomic value.
 * @example
 * ```ts
 * integer(3).value.toString(); // '3'
 * ```
 */
export function integer(value: number): AtomicValue {
  return { type: 'xs:integer', value: Decimal.from(value) };
}

/**
 * The string value of a node: the text of an element or document node and its descendants, the
 * value of any other node.
 *
 * @param node - The node.
 * @returns Its string value.
 * @example
 * ```ts
 * nodeStringValue(parseTree('<a>1<b>2</b></a>').root); // '12'
 * ```
 */
export function nodeStringValue(node: UblNode): string {
  if (node.kind !== 'document' && node.kind !== 'element') {
    return node.value;
  }
  let text = '';
  for (const child of node.children) {
    if (child.kind === 'text') {
      text += child.value;
    } else if (child.kind === 'element') {
      text += nodeStringValue(child);
    }
  }
  return text;
}

/**
 * Atomizes a sequence: every node becomes its typed value, which in an untyped document is its
 * string value as `xs:untypedAtomic` (`xs:string` for a comment or processing instruction).
 *
 * @param sequence - The sequence.
 * @returns The atomic values, in order.
 * @example
 * ```ts
 * atomize([tree.root]); // [{ type: 'xs:untypedAtomic', value: '...' }]
 * ```
 */
export function atomize(sequence: Sequence): AtomicValue[] {
  return sequence.map((item) => {
    if (!isNode(item)) {
      return item;
    }
    const value = nodeStringValue(item);
    return item.kind === 'comment' || item.kind === 'processing-instruction'
      ? string(value)
      : { type: 'xs:untypedAtomic', value };
  });
}

/**
 * Atomizes a sequence that may hold at most one item, as a function argument of type
 * `xs:anyAtomicType?` takes it.
 *
 * @param sequence - The sequence.
 * @param what - What takes the value, for the error message.
 * @returns The atomic value, or `undefined` for the empty sequence.
 * @throws {XPathDynamicError} `XPTY0004` when the sequence has more than one item.
 * @example
 * ```ts
 * atomizeOne([], 'abs()'); // undefined
 * ```
 */
export function atomizeOne(sequence: Sequence, what: string): AtomicValue | undefined {
  if (sequence.length > 1) {
    throw new XPathDynamicError(
      'XPTY0004',
      `${what} takes at most one item, not a sequence of ${String(sequence.length)}.`,
    );
  }
  return atomize(sequence)[0];
}

/**
 * The canonical string of an atomic value, which `string()` and `xsl:value-of` produce.
 *
 * @param value - The value.
 * @returns Its canonical lexical form: `1.5` for the decimal `1.50`, `1.0E6` for the double one
 *   million.
 * @example
 * ```ts
 * stringOf({ type: 'xs:double', value: 1e6 }); // '1.0E6'
 * ```
 */
export function stringOf(value: AtomicValue): string {
  switch (value.type) {
    case 'xs:anyURI':
    case 'xs:string':
    case 'xs:untypedAtomic': {
      return value.value;
    }
    case 'xs:boolean': {
      return String(value.value);
    }
    case 'xs:decimal': {
      return decimalToString(value.value);
    }
    case 'xs:double': {
      return doubleToString(value.value);
    }
    case 'xs:int':
    case 'xs:integer': {
      return value.value.toString();
    }
  }
}

/**
 * The canonical string of a decimal: no trailing zeros after the point, and no point after an
 * integral value.
 *
 * @param value - The decimal.
 * @returns `1.5` for `1.50`, `2` for `2.00`.
 * @example
 * ```ts
 * decimalToString(Decimal.from('2.00')); // '2'
 * ```
 */
export function decimalToString(value: Decimal): string {
  const text = value.toString();
  return text.includes('.') ? text.replace(/\.?0+$/u, '') : text;
}

/**
 * The canonical string of a double, as Saxon writes it: in plain notation from one millionth up to
 * one million and in scientific notation (`1.0E6`, `1.5E-7`) outside that range.
 *
 * The digits are those of Steele and White's free-format algorithm as Saxon runs it, which are
 * the shortest that read back as the same double but for two differences: an estimate of the
 * exponent that can be one too large, which gives a leading zero (`1e23` is
 * `0.9999999999999999E23`), and digits that stop at the first that identifies the double, not
 * always the closest such (`9.098490274283277E14`). A subnormal double (below 2^-1022) is written
 * as Java's `Double.toString()` writes it.
 *
 * @param value - The double.
 * @returns Its canonical string; `NaN`, `INF`, `-INF`, `0` and `-0` for the special values.
 * @example
 * ```ts
 * doubleToString(0.1 + 0.2); // '0.30000000000000004'
 * ```
 */
export function doubleToString(value: number): string {
  if (Number.isNaN(value)) {
    return 'NaN';
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? 'INF' : '-INF';
  }
  if (value === 0) {
    return Object.is(value, -0) ? '-0' : '0';
  }
  const sign = value < 0 ? '-' : '';
  const magnitude = Math.abs(value);
  if (magnitude < MIN_NORMAL) {
    return `${sign}${subnormalToString(magnitude)}`;
  }
  const { digits, point } = freeFormatDigits(magnitude);
  if (magnitude >= 1e-6 && magnitude < 1e6) {
    if (point <= 0) {
      return `${sign}0.${'0'.repeat(-point)}${digits}`;
    }
    return digits.length <= point
      ? `${sign}${digits.padEnd(point, '0')}`
      : `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
  }
  return `${sign}${digits.charAt(0)}.${digits.length === 1 ? '0' : digits.slice(1)}E${String(point - 1)}`;
}

/**
 * Removes the XML whitespace around a value, as casting from a string does.
 *
 * @param text - The value.
 * @returns The value without leading and trailing spaces, tabs and line breaks.
 * @example
 * ```ts
 * collapse(' 1.50\n'); // '1.50'
 * ```
 */
export function collapse(text: string): string {
  return text.replace(XML_SPACE, '');
}

/**
 * Reads a string as an `xs:double`, after removing the whitespace around it.
 *
 * @param text - The string.
 * @returns The double, or `undefined` when the string is not a lexical double.
 * @example
 * ```ts
 * parseDouble(' 1e3 '); // 1000
 * parseDouble('INF'); // Infinity
 * ```
 */
export function parseDouble(text: string): number | undefined {
  const trimmed = collapse(text);
  if (LEXICAL_DOUBLE.test(trimmed)) {
    return Number(trimmed);
  }
  switch (trimmed) {
    case '+INF':
    case 'INF': {
      return Infinity;
    }
    case '-INF': {
      return -Infinity;
    }
    case 'NaN': {
      return Number.NaN;
    }
    default: {
      return undefined;
    }
  }
}

/**
 * Casts an atomic value to `xs:double`.
 *
 * @param value - The value.
 * @returns The double.
 * @throws {XPathDynamicError} `FORG0001` when a string is not a lexical double, `XPTY0004` for an
 *   `xs:anyURI`.
 * @example
 * ```ts
 * toDouble({ type: 'xs:untypedAtomic', value: '1.5' }); // 1.5
 * ```
 */
export function toDouble(value: AtomicValue): number {
  switch (value.type) {
    case 'xs:anyURI': {
      throw cannotCastType(value.type, 'xs:double');
    }
    case 'xs:boolean': {
      return value.value ? 1 : 0;
    }
    case 'xs:decimal':
    case 'xs:int':
    case 'xs:integer': {
      return Number(value.value.toString());
    }
    case 'xs:double': {
      return value.value;
    }
    case 'xs:string':
    case 'xs:untypedAtomic': {
      const parsed = parseDouble(value.value);
      if (parsed === undefined) {
        throw cannotCast(value.value, 'xs:double');
      }
      return parsed;
    }
  }
}

/**
 * Casts an atomic value to `xs:decimal`. A double converts exactly, as Saxon converts it:
 * `xs:decimal(0.1e0)` is `0.1000000000000000055511151231257827021181583404541015625`.
 *
 * @param value - The value.
 * @returns The decimal.
 * @throws {XPathDynamicError} `FORG0001` when a string is not a lexical decimal, `FOCA0002` when a
 *   double is NaN or infinite, `XPTY0004` for an `xs:anyURI`.
 * @example
 * ```ts
 * toDecimal({ type: 'xs:untypedAtomic', value: ' 1.50 ' }).toString(); // '1.50'
 * ```
 */
export function toDecimal(value: AtomicValue): Decimal {
  switch (value.type) {
    case 'xs:anyURI': {
      throw cannotCastType(value.type, 'xs:decimal');
    }
    case 'xs:boolean': {
      return value.value ? Decimal.ONE : Decimal.ZERO;
    }
    case 'xs:decimal':
    case 'xs:int':
    case 'xs:integer': {
      return value.value;
    }
    case 'xs:double': {
      return decimalOfDouble(value.value);
    }
    case 'xs:string':
    case 'xs:untypedAtomic': {
      const parsed = Decimal.parse(collapse(value.value));
      if (parsed === null) {
        throw cannotCast(value.value, 'xs:decimal');
      }
      return parsed;
    }
  }
}

/**
 * Casts an atomic value to `xs:integer` or `xs:int`. Numbers are truncated towards zero.
 *
 * @param value - The value.
 * @param type - The target type; `xs:int` also checks the 32-bit range.
 * @returns The integral decimal.
 * @throws {XPathDynamicError} `FORG0001` when a string is not a lexical integer or the value is
 *   outside the range of `xs:int`, `FOCA0002` when a double is NaN or infinite.
 * @example
 * ```ts
 * toInteger({ type: 'xs:double', value: -1.9 }, 'xs:int').toString(); // '-1'
 * ```
 */
export function toInteger(value: AtomicValue, type: 'xs:int' | 'xs:integer'): Decimal {
  let result: Decimal;
  if (value.type === 'xs:string' || value.type === 'xs:untypedAtomic') {
    const trimmed = collapse(value.value);
    if (!LEXICAL_INTEGER.test(trimmed)) {
      throw cannotCast(value.value, type);
    }
    result = Decimal.from(trimmed);
  } else if (value.type === 'xs:double') {
    if (!Number.isFinite(value.value)) {
      throw new XPathDynamicError(
        'FOCA0002',
        `Cannot cast ${doubleToString(value.value)} to ${type}.`,
      );
    }
    result = Decimal.from(BigInt(Math.trunc(value.value)));
  } else {
    result = truncate(toDecimal(value));
  }
  if (type === 'xs:int' && (result.lt(INT_MIN) || result.gt(INT_MAX))) {
    throw cannotCast(result.toString(), type);
  }
  return result;
}

/**
 * Casts an atomic value to `xs:boolean`.
 *
 * @param value - The value.
 * @returns The boolean: `true`, `1`, `false` and `0` for a string; non-zero and not NaN for a
 *   number.
 * @throws {XPathDynamicError} `FORG0001` when a string is not a lexical boolean, `XPTY0004` for an
 *   `xs:anyURI`.
 * @example
 * ```ts
 * toBoolean({ type: 'xs:untypedAtomic', value: ' 1 ' }); // true
 * ```
 */
export function toBoolean(value: AtomicValue): boolean {
  switch (value.type) {
    case 'xs:anyURI': {
      throw cannotCastType(value.type, 'xs:boolean');
    }
    case 'xs:boolean': {
      return value.value;
    }
    case 'xs:decimal':
    case 'xs:int':
    case 'xs:integer': {
      return !value.value.isZero();
    }
    case 'xs:double': {
      return value.value !== 0 && !Number.isNaN(value.value);
    }
    case 'xs:string':
    case 'xs:untypedAtomic': {
      const trimmed = collapse(value.value);
      if (trimmed === 'true' || trimmed === '1') {
        return true;
      }
      if (trimmed === 'false' || trimmed === '0') {
        return false;
      }
      throw cannotCast(value.value, 'xs:boolean');
    }
  }
}

/**
 * The effective boolean value of a sequence, which predicates, `not()`, `and` and `or` take.
 *
 * @param sequence - The sequence.
 * @returns `false` for the empty sequence, `true` when the first item is a node, and for a single
 *   atomic value whether it is `true`, a non-empty string or a number other than zero and NaN.
 * @throws {XPathDynamicError} `FORG0006` for several atomic values.
 * @example
 * ```ts
 * effectiveBooleanValue([string('')]); // false
 * ```
 */
export function effectiveBooleanValue(sequence: Sequence): boolean {
  const [first] = sequence;
  if (first === undefined) {
    return false;
  }
  if (isNode(first)) {
    return true;
  }
  if (sequence.length > 1) {
    throw new XPathDynamicError(
      'FORG0006',
      `No effective boolean value for a sequence of ${String(sequence.length)} items starting with an atomic value.`,
    );
  }
  if (isStringLike(first) || first.type === 'xs:untypedAtomic') {
    return first.value !== '';
  }
  return toBoolean(first);
}

/**
 * Compares two strings by Unicode code point, as XPath's default collation does (JavaScript's
 * `<` compares UTF-16 code units, which orders characters above U+FFFF differently).
 *
 * @param left - The first string.
 * @param right - The second string.
 * @returns `-1`, `0` or `1`.
 * @example
 * ```ts
 * compareStrings('\u{FFFF}', '\u{10000}'); // -1
 * ```
 */
export function compareStrings(left: string, right: string): -1 | 0 | 1 {
  if (left === right) {
    return 0;
  }
  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left.charCodeAt(index);
    const b = right.charCodeAt(index);
    if (a !== b) {
      return codePointOrder(a) < codePointOrder(b) ? -1 : 1;
    }
  }
  return left.length < right.length ? -1 : 1;
}

/**
 * The integral part of a decimal, truncated towards zero.
 *
 * @param value - The decimal.
 * @returns The truncated value, with scale 0.
 * @example
 * ```ts
 * truncate(Decimal.from('-1.9')).toString(); // '-1'
 * ```
 */
export function truncate(value: Decimal): Decimal {
  return value.sign() < 0 ? ceiling(value) : floor(value);
}

/**
 * The largest integer not greater than a decimal.
 *
 * @param value - The decimal.
 * @returns The floor, with scale 0.
 * @example
 * ```ts
 * floor(Decimal.from('-1.5')).toString(); // '-2'
 * ```
 */
export function floor(value: Decimal): Decimal {
  const rounded = value.round(0);
  return rounded.gt(value) ? rounded.sub(Decimal.ONE) : rounded;
}

/**
 * The smallest integer not less than a decimal.
 *
 * @param value - The decimal.
 * @returns The ceiling, with scale 0.
 * @example
 * ```ts
 * ceiling(Decimal.from('1.2')).toString(); // '2'
 * ```
 */
export function ceiling(value: Decimal): Decimal {
  const rounded = value.round(0);
  return rounded.lt(value) ? rounded.add(Decimal.ONE) : rounded;
}

/**
 * The exact decimal value of a finite double: its binary mantissa times a power of two, written
 * out in decimal digits.
 *
 * @param value - A finite double.
 * @returns The decimal equal to it.
 * @throws {XPathDynamicError} `FOCA0002` when the double is NaN or infinite.
 * @example
 * ```ts
 * decimalOfDouble(0.5).toString(); // '0.5'
 * ```
 */
export function decimalOfDouble(value: number): Decimal {
  if (!Number.isFinite(value)) {
    throw new XPathDynamicError('FOCA0002', `Cannot cast ${doubleToString(value)} to xs:decimal.`);
  }
  if (value === 0) {
    return Decimal.ZERO;
  }
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  const bits = view.getBigUint64(0);
  const biased = Number((bits >> 52n) & 0x7ffn);
  const fraction = bits & 0xf_ffff_ffff_ffffn;
  let mantissa = biased === 0 ? fraction : fraction | (1n << 52n);
  let exponent = biased === 0 ? -1074 : biased - 1075;
  // An odd mantissa gives the fewest decimals, the scale Java's new BigDecimal(double) has.
  while (exponent < 0 && mantissa % 2n === 0n) {
    mantissa >>= 1n;
    exponent += 1;
  }
  const sign = bits >> 63n === 1n ? '-' : '';
  if (exponent >= 0) {
    return Decimal.from(`${sign}${String(mantissa << BigInt(exponent))}`);
  }
  // mantissa * 2^-k is mantissa * 5^k / 10^k: the digits of mantissa * 5^k with k decimals.
  const scale = -exponent;
  const digits = String(mantissa * 5n ** BigInt(scale)).padStart(scale + 1, '0');
  return Decimal.from(`${sign}${digits.slice(0, -scale)}.${digits.slice(-scale)}`);
}

/**
 * The decimal digits of a normal double, by Steele and White's free-format algorithm (FPP²) as
 * Saxon runs it: exact arithmetic on the binary value, digits generated until the remainder lies
 * within half a gap of either neighbour, and the last digit rounded up when the remainder is
 * nearer the next one. Saxon treats the gap below a power of two as equal to the gap above
 * (its test for the narrower gap compares the mantissa with 2^51, which a normal double's never
 * equals), and it does here too.
 *
 * @param magnitude - A positive normal double.
 * @returns The digits, and the position of the decimal point: the value is `0.digits × 10^point`.
 */
function freeFormatDigits(magnitude: number): { digits: string; point: number } {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, magnitude);
  const bits = view.getBigUint64(0);
  // magnitude = mantissa × 2^shift, with the mantissa's hidden bit.
  const shift = Number(bits >> 52n) - 1075;
  const mantissa = (bits & 0xf_ffff_ffff_ffffn) | (1n << 52n);
  let remainder = shift > 0 ? mantissa << BigInt(shift) : mantissa;
  let scale = shift > 0 ? 1n : 1n << BigInt(-shift);
  let gap = shift > 0 ? 1n << BigInt(shift) : 1n;
  let point = 0;
  while (remainder < (scale + 9n) / 10n) {
    point -= 1;
    remainder *= 10n;
    gap *= 10n;
  }
  while (2n * remainder + gap >= 2n * scale) {
    scale *= 10n;
    point += 1;
  }
  let digits = '';
  for (;;) {
    remainder *= 10n;
    gap *= 10n;
    const digit = remainder / scale;
    remainder %= scale;
    const low = 2n * remainder < gap;
    const high = 2n * remainder > 2n * scale - gap;
    if (low || high) {
      const up = high && (!low || 2n * remainder > scale);
      return { digits: `${digits}${String(up ? digit + 1n : digit)}`, point };
    }
    digits += String(digit);
  }
}

/**
 * A subnormal double as Java's `Double.toString()` writes it, since Java 19: in scientific
 * notation, with the shortest digits that read back as the double, or, when one digit is enough,
 * the closest decimal of one or two digits that does (`4.9E-324`, not `5.0E-324`).
 *
 * @param magnitude - A positive subnormal double.
 * @returns Its string.
 */
function subnormalToString(magnitude: number): string {
  const shortest = magnitude.toExponential();
  // One digit: of the decimals of one or two digits, the closest is the closest of two digits.
  const [mantissa = '', exponent = ''] = (
    shortest.includes('.') ? shortest : magnitude.toExponential(1)
  ).split('e');
  return `${mantissa}E${exponent}`;
}

/**
 * A UTF-16 code unit's place in code point order: surrogates (which encode code points above
 * U+FFFF) sort after U+E000 to U+FFFF.
 *
 * @param unit - The code unit.
 * @returns A key that orders code units as their code points.
 */
function codePointOrder(unit: number): number {
  if (unit >= 0xe0_00) {
    return unit - 0x8_00;
  }
  return unit >= 0xd8_00 ? unit + 0x20_00 : unit;
}

/**
 * The error of a cast between types XPath does not cast between.
 *
 * @param from - The source type.
 * @param type - The target type.
 * @returns An `XPTY0004` error.
 */
function cannotCastType(from: string, type: string): XPathDynamicError {
  return new XPathDynamicError('XPTY0004', `Cannot cast ${from} to ${type}.`);
}

/**
 * The error of a failed cast from a string.
 *
 * @param text - The string.
 * @param type - The target type.
 * @returns A `FORG0001` error.
 */
function cannotCast(text: string, type: string): XPathDynamicError {
  return new XPathDynamicError('FORG0001', `Cannot cast ${JSON.stringify(text)} to ${type}.`);
}
