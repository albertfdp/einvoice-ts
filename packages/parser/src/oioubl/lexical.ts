/**
 * The lexical spaces of the XSD types a UBL 2.1 leaf or attribute has, as the UBL 2.1 structure
 * step checks them: the value of an amount is an `xs:decimal`, an indicator an `xs:boolean`, a
 * `languageID` an `xs:language`, and so on. The spaces are the ones xmllint applies on the pinned
 * schemas, which is how the oracle runs the XSD step, including where it reads XML Schema 1.0
 * narrowly or loosely: it does not trim the whitespace around a date, and skips only the
 * whitespace before a time; it adds a time's fraction to its seconds digit by digit in binary
 * floating point, so seconds that round to 60 are not a time; it keeps a year and a port in 32
 * bits; a `base64Binary` skips the characters outside the base64 alphabet; and an `anyURI` is
 * stripped of the whitespace around it, takes any character RFC 3986 does not use, `[` and `]` in
 * a fragment and anything but `]` between the brackets of a host, and checks the syntax of the
 * rest.
 *
 * An element of an extension's content may name any other built-in type of XML Schema 1.0 with an
 * `xsi:type`, and the spaces of those are xmllint's too: the integers, with the bounds of each
 * type and any number of digits; `float` and `double`, read as one; `dateTime`, `duration` and
 * the `g` types, with the date's and the time's quirks and a few of their own (whitespace before
 * a `duration` or a `--` type is skipped, a field of a `duration` is kept in 32 bits); `hexBinary`;
 * and the names, whose characters are those of XML 1.0's fourth edition (its Appendix B), not
 * the fifth's. A `QName`'s prefix must be declared where the value stands; `ID` and `IDREF` are
 * only names, as xmllint keeps no identity for element content; and xmllint takes no `ENTITY` or
 * `NOTATION` there at all.
 *
 * Each check reads the value once, character by character, with no regular expression over the
 * value: a value is as long as the document makes it (an attachment is megabytes of base64), so
 * the time a check takes grows with the value's length only, and the answer is the same in every
 * JavaScript engine.
 */

/** Character codes the checks compare with. */
const COLON = 0x3a;
const HYPHEN = 0x2d;
const PERCENT = 0x25;
const PLUS = 0x2b;
const POINT = 0x2e;

/**
 * The largest year, either way, the largest port and the largest field of a duration xmllint
 * takes: it keeps them in 32 bits.
 */
const MAX_INT = 2_147_483_647;

/**
 * The bounds of the integer types, as integers are written without leading zeros (`0` for zero);
 * `''` where a type has none.
 */
const INTEGER_BOUNDS: ReadonlyMap<string, readonly [min: string, max: string]> = new Map([
  ['byte', ['-128', '127']],
  ['int', ['-2147483648', '2147483647']],
  ['integer', ['', '']],
  ['long', ['-9223372036854775808', '9223372036854775807']],
  ['negativeInteger', ['', '-1']],
  ['nonNegativeInteger', ['0', '']],
  ['nonPositiveInteger', ['', '0']],
  ['positiveInteger', ['1', '']],
  ['short', ['-32768', '32767']],
  ['unsignedByte', ['0', '255']],
  ['unsignedInt', ['0', '4294967295']],
  ['unsignedLong', ['0', '18446744073709551615']],
  ['unsignedShort', ['0', '65535']],
]);

/**
 * The characters that may start a name without a colon: the letters of XML 1.0 (fourth edition)
 * Appendix B, and `_`. Each range is two base-36 numbers, its distance from the end of the range
 * before it and its length less one.
 */
const NAME_START = [
  '1t p 4 0 1 p 1x m 1 u 1 1l 2 a 2 7 1 1g 1 1v 9 z 3 1 4 t 1k 2g i 6 5g 0 1 2 1 0 1 j 1 17',
  '1 6 3 0 1 0 1 0 1 0 1 h d b 1 1t 1 b 1 z e 1g 2 1 2 1 3 r 2 7 2 1 1j 11 2 0 7 11 21 q 5',
  '2 1a p 6 9 12 1y 2 4 1 e 1 3 1 0 f 1 f2 1g 3 0 q 9 z 7 2 1 2 l 1 6 1 0 3 3 y 1 1 2 e 1 j',
  '5 4 1 2 l 1 6 1 1 1 1 1 1 v 3 1 0 j 2 g 6 1 0 1 2 1 l 1 6 1 1 1 4 3 0 y 0 10 7 2 1 2 l 1',
  '6 1 1 2 3 3 0 u 1 1 2 z 5 3 2 1 3 3 1 1 0 1 1 3 1 3 2 3 7 1 2 23 7 1 2 1 m 1 9 1 4 12 1',
  'z 7 1 2 1 m 1 9 1 4 10 0 1 1 z 7 1 2 1 m 1 f 12 1 4f 19 1 0 1 1 c 5 1n 1 1 0 2 1 1 0 2 0',
  '6 3 1 6 1 2 1 0 1 0 2 1 1 1 1 0 1 1 9 0 2 4 3f 7 1 w 8m 11 a 12 9 0 1 1 1 2 1 0 1 1 1 4',
  '15 0 1 0 1 0 b 0 1 0 1 0 3 1 3 0 5 2 1 0 1 0 1 0 1 0 3 1 3 1 1 0 14 0 9 0 2 0 2 1 7 1 1',
  '0 1 6 14 0 4 0 8 0 2di 4b 4 2h 6 l 2 5 2 11 2 5 2 7 1 0 1 0 1 0 1 u 2 1g 1 6 1 0 3 2 1 6',
  '3 3 2 5 4 c 5 2 1 6 89 0 3 1 2 0 29 2 2v8 0 p 8 n 2b c 2h a 13 5oz g4l 2fu 8mb',
].join(' ');

/**
 * The characters besides those of {@link NAME_START} that may follow in a name: the digits,
 * combining characters and extenders of Appendix B, `-` and `.`; written as {@link NAME_START} is.
 */
const NAME_REST = [
  '19 1 1 9 3h 0 ew 1 1a 1x q 1 11 0 6z 3 7e g 1 m 1 2 1 0 1 1 1 0 3f 0 a 7 d 9 6 0 2t e 2',
  '1 1 3 2 9 ef 2 1k 0 1 f 3 3 d 1 2 9 h 2 1k 0 1 6 2 1 2 2 9 0 a 1 2 9 i 0 1l 0 1 4 4 1 2',
  '2 o b f 2 1k 0 1 7 1 2 1 2 o 9 h 2 1k 0 1 5 3 1 2 2 8 1 e 9 i 1 1m 4 3 2 1 3 9 0 f 8 h 2',
  '1m 6 1 2 1 3 7 1 f 9 i 1 1m 6 1 2 1 3 7 1 f 9 i 1 1m 5 2 2 1 3 9 0 e 9 5d 0 2 6 b 8 1 9',
  '2f 0 2 5 1 1 9 0 1 5 2 9 1q 1 6 9 b 0 1 0 1 0 4 1 1d j 1 5 4 5 1 0 1 k 3 6 1 0 3di c 4 0',
  '2zn 0 10 5 1 4 2r 1 2 1 2l 2',
].join(' ');

/** {@link NAME_START} and {@link NAME_REST} as boundaries, once a name is checked. */
let tables: undefined | { readonly rest: string; readonly start: string };

/** The declarations in scope where a value stands. */
export interface NamespaceScope {
  /**
   * The namespace URI a prefix is bound to.
   *
   * @param prefix - The prefix.
   * @returns The URI, or `undefined` when the prefix is not declared.
   */
  readonly get: (prefix: string) => string | undefined;
}

/**
 * Whether a value is in the lexical space of an XSD type.
 *
 * @param type - The XSD type, without its prefix: any built-in type of XML Schema 1.0 with simple
 *   content; `string`, `normalizedString`, `token` and `anySimpleType` take any text the XML could
 *   hold.
 * @param value - The value, as written.
 * @param scope - The declarations in scope where the value stands, which a `QName`'s prefix must
 *   be one of; without it, a `QName` takes no prefix.
 * @returns `true` when xmllint takes the value.
 * @example
 * ```ts
 * inLexicalSpace('decimal', ' 1. '); // true
 * inLexicalSpace('date', '2019-02-29'); // false
 * inLexicalSpace('unsignedByte', '256'); // false
 * ```
 */
export function inLexicalSpace(type: string, value: string, scope?: NamespaceScope): boolean {
  const bounds = INTEGER_BOUNDS.get(type);
  if (bounds !== undefined) {
    return isInteger(trimmed(value), bounds);
  }
  switch (type) {
    case 'anyURI': {
      return isUriReference(trimmed(value));
    }
    case 'base64Binary': {
      return isBase64(value);
    }
    case 'boolean': {
      return ['0', '1', 'false', 'true'].includes(trimmed(value));
    }
    case 'date': {
      return endsWithTimezone(value, dateEnd(value));
    }
    case 'dateTime': {
      const at = dateEnd(value);
      return value.charAt(at) === 'T' && isTimeAt(value, at + 1, true);
    }
    case 'decimal': {
      return isDecimal(trimmed(value));
    }
    case 'double':
    case 'float': {
      return isFloat(value);
    }
    case 'duration': {
      return isDuration(value);
    }
    case 'ENTITIES': {
      return isList(value, () => false);
    }
    case 'ENTITY':
    case 'NOTATION': {
      return false;
    }
    case 'gDay':
    case 'gMonth':
    case 'gMonthDay': {
      return isRecurring(type, value);
    }
    case 'gYear': {
      return endsWithTimezone(value, yearAt(value)[0]);
    }
    case 'gYearMonth': {
      const [at] = yearAt(value);
      const month = value.charCodeAt(at) === HYPHEN ? twoDigits(value, at + 1) : -1;
      return month >= 1 && month <= 12 && endsWithTimezone(value, at + 3);
    }
    case 'hexBinary': {
      return isHexBinary(trimmed(value));
    }
    case 'ID':
    case 'IDREF':
    case 'NCName': {
      return isName(trimmed(value), true, false);
    }
    case 'IDREFS': {
      return isList(value, (token) => isName(token, true, false));
    }
    case 'language': {
      return isLanguage(trimmed(value));
    }
    case 'Name': {
      return isName(trimmed(value), true, true);
    }
    case 'NMTOKEN': {
      return isName(trimmed(value), false, true);
    }
    case 'NMTOKENS': {
      return isList(value, (token) => isName(token, false, true));
    }
    case 'QName': {
      return isQName(trimmed(value), scope);
    }
    case 'time': {
      let at = 0;
      while (isSpace(value.charCodeAt(at))) {
        at += 1;
      }
      return isTimeAt(value, at);
    }
    default: {
      return true;
    }
  }
}

/**
 * Whether a character is XML whitespace: a space, a tab, a line feed or a carriage return.
 *
 * @param code - The character's code, `NaN` past the end of the value.
 * @returns `true` for whitespace.
 */
function isSpace(code: number): boolean {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
}

/**
 * Whether a character is an ASCII digit.
 *
 * @param code - The character's code, `NaN` past the end of the value.
 * @returns `true` for `0` to `9`.
 */
function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

/**
 * Whether a character is an ASCII letter.
 *
 * @param code - The character's code, `NaN` past the end of the value.
 * @returns `true` for `A` to `Z` and `a` to `z`.
 */
function isLetter(code: number): boolean {
  const lower = code | 0x20;
  return lower >= 0x61 && lower <= 0x7a;
}

/**
 * The value without the XML whitespace around it, as the `collapse` facet strips it.
 *
 * @param value - The value.
 * @returns The value, trimmed.
 */
function trimmed(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && isSpace(value.charCodeAt(start))) {
    start += 1;
  }
  while (end > start && isSpace(value.charCodeAt(end - 1))) {
    end -= 1;
  }
  return value.slice(start, end);
}

/**
 * The number two digits at a position spell.
 *
 * @param value - The value.
 * @param at - Where the digits start.
 * @returns The number, or `-1` when there are not two digits there.
 */
function twoDigits(value: string, at: number): number {
  const tens = value.charCodeAt(at);
  const units = value.charCodeAt(at + 1);
  return isDigit(tens) && isDigit(units) ? (tens - 0x30) * 10 + units - 0x30 : -1;
}

/**
 * Whether a value is an `xs:decimal`: an optional sign, digits with an optional point, and at
 * least one digit.
 *
 * @param value - The value, trimmed.
 * @returns `true` for a decimal.
 */
function isDecimal(value: string): boolean {
  const signed = value.charCodeAt(0) === PLUS || value.charCodeAt(0) === HYPHEN;
  let digits = 0;
  let point = false;
  for (let at = signed ? 1 : 0; at < value.length; at += 1) {
    const code = value.charCodeAt(at);
    if (isDigit(code)) {
      digits += 1;
    } else if (code === POINT && !point) {
      point = true;
    } else {
      return false;
    }
  }
  return digits > 0;
}

/**
 * Whether a value is an `xs:language`: a primary subtag of one to eight letters, then subtags of
 * one to eight letters and digits, each after a hyphen.
 *
 * @param value - The value, trimmed.
 * @returns `true` for a language tag.
 */
function isLanguage(value: string): boolean {
  let length = 0;
  let primary = true;
  for (let at = 0; at < value.length; at += 1) {
    const code = value.charCodeAt(at);
    if (code === HYPHEN && length > 0) {
      length = 0;
      primary = false;
    } else if (isLetter(code) || (!primary && isDigit(code))) {
      length += 1;
      if (length > 8) {
        return false;
      }
    } else {
      return false;
    }
  }
  return length > 0;
}

/**
 * Whether a value is an `xs:base64Binary` once the characters outside the base64 alphabet are
 * skipped, as xmllint skips them: groups of four characters, the last one padded with `=` only
 * where the bits the padding leaves unused are zero.
 *
 * @param value - The value.
 * @returns `true` for base64.
 */
function isBase64(value: string): boolean {
  let data = 0;
  let padding = 0;
  let last = 0;
  for (let at = 0; at < value.length; at += 1) {
    const code = value.charCodeAt(at);
    if (code === 0x3d) {
      padding += 1;
    } else if (isLetter(code) || isDigit(code) || code === PLUS || code === 0x2f) {
      if (padding > 0) {
        return false;
      }
      data += 1;
      last = code;
    }
  }
  switch (padding) {
    case 0: {
      return data % 4 === 0;
    }
    case 1: {
      return data % 4 === 3 && 'AEIMQUYcgkosw048'.includes(String.fromCharCode(last));
    }
    case 2: {
      return data % 4 === 2 && 'AQgw'.includes(String.fromCharCode(last));
    }
    default: {
      return false;
    }
  }
}

/**
 * Whether a value ends with an optional timezone at a position: `Z`, or an offset of at most 14
 * hours.
 *
 * @param value - The value.
 * @param at - Where the timezone starts.
 * @param spaced - Whether whitespace may follow the timezone, as xmllint lets it follow a
 *   `dateTime`'s, and only when there is one.
 * @returns `true` when the rest of the value is a timezone or nothing.
 */
function endsWithTimezone(value: string, at: number, spaced = false): boolean {
  if (at === value.length) {
    return true;
  }
  const code = value.charCodeAt(at);
  let end = at + 1;
  if (code !== 0x5a) {
    const hours = twoDigits(value, at + 1);
    const minutes = twoDigits(value, at + 4);
    const offset =
      (code === PLUS || code === HYPHEN) &&
      value.charCodeAt(at + 3) === COLON &&
      hours >= 0 &&
      minutes >= 0 &&
      minutes < 60 &&
      (hours < 14 || (hours === 14 && minutes === 0));
    if (!offset) {
      return false;
    }
    end = at + 6;
  }
  while (spaced && isSpace(value.charCodeAt(end))) {
    end += 1;
  }
  return end === value.length;
}

/**
 * Reads a year at the start of a value: an optional `-`, then four digits or more, without a
 * leading zero past four, not `0000` and at most 2,147,483,647.
 *
 * @param value - The value.
 * @returns Where the year ends, `-1` when the value does not start with one, and the year, its
 *   sign ignored.
 */
function yearAt(value: string): readonly [end: number, year: number] {
  const start = value.charCodeAt(0) === HYPHEN ? 1 : 0;
  let at = start;
  while (isDigit(value.charCodeAt(at))) {
    at += 1;
  }
  const digits = at - start;
  // Past ten digits the year is beyond 32 bits, which also keeps `Number()` exact.
  const year = digits > 10 ? 0 : Number(value.slice(start, at));
  const valid =
    digits >= 4 &&
    (digits === 4 || value.charCodeAt(start) !== 0x30) &&
    year > 0 &&
    year <= MAX_INT;
  return [valid ? at : -1, year];
}

/**
 * How many days a month has.
 *
 * @param month - The month, from 1.
 * @param leap - Whether the year is a leap year.
 * @returns The days; `0` for a number that is no month.
 */
function daysIn(month: number, leap: boolean): number {
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

/**
 * Reads the date an `xs:date` or an `xs:dateTime` starts with: a year, then a month and a real
 * day of the proleptic Gregorian calendar, a year divisible by four being a leap year when its
 * sign is ignored, as xmllint counts it. Whitespace around it is not skipped.
 *
 * @param value - The value.
 * @returns Where the date ends; `-1` when the value does not start with one.
 */
function dateEnd(value: string): number {
  const [at, year] = yearAt(value);
  const month = value.charCodeAt(at) === HYPHEN ? twoDigits(value, at + 1) : -1;
  const day = value.charCodeAt(at + 3) === HYPHEN ? twoDigits(value, at + 4) : -1;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return day >= 1 && day <= daysIn(month, leap) ? at + 6 : -1;
}

/**
 * Whether a value is an `xs:time` from a position on, as xmllint reads one: hours, minutes and
 * seconds of two digits; an optional fraction, added to the seconds digit by digit in binary
 * floating point; an optional timezone. The hours are below 24, or 24 with nothing past the hour;
 * the seconds, fraction included, are below 60.
 *
 * @param value - The value.
 * @param start - Where the time starts.
 * @param spaced - Whether whitespace may follow its timezone, as it may follow a `dateTime`'s.
 * @returns `true` for a time.
 */
function isTimeAt(value: string, start: number, spaced = false): boolean {
  let at = start;
  const hours = twoDigits(value, at);
  const minutes = twoDigits(value, at + 3);
  let seconds = twoDigits(value, at + 6);
  if (
    hours < 0 ||
    minutes < 0 ||
    seconds < 0 ||
    value.charCodeAt(at + 2) !== COLON ||
    value.charCodeAt(at + 5) !== COLON
  ) {
    return false;
  }
  at += 8;
  if (value.charCodeAt(at) === POINT) {
    at += 1;
    const fraction = at;
    let unit = 1;
    for (let code = value.charCodeAt(at); isDigit(code); code = value.charCodeAt(at)) {
      unit /= 10;
      seconds += (code - 0x30) * unit;
      at += 1;
    }
    if (at === fraction) {
      return false;
    }
  }
  return (
    endsWithTimezone(value, at, spaced) &&
    minutes < 60 &&
    seconds < 60 &&
    (hours < 24 || (hours === 24 && minutes === 0 && seconds === 0))
  );
}

/**
 * Whether a value is an `xs:gDay`, an `xs:gMonth` or an `xs:gMonthDay` as xmllint reads one:
 * whitespace before it is skipped; `---` and a day, `--` and a month, or `--`, a month, `-` and a
 * day of that month in a leap year; an optional timezone. A gMonth's timezone may look like a
 * day: `--01-01:00` is January at one hour west.
 *
 * @param type - The type.
 * @param value - The value.
 * @returns `true` for a value of the type.
 */
function isRecurring(type: 'gDay' | 'gMonth' | 'gMonthDay', value: string): boolean {
  let at = 0;
  while (isSpace(value.charCodeAt(at))) {
    at += 1;
  }
  if (!value.startsWith('--', at)) {
    return false;
  }
  if (type === 'gDay') {
    const day = value.charCodeAt(at + 2) === HYPHEN ? twoDigits(value, at + 3) : -1;
    return day >= 1 && day <= 31 && endsWithTimezone(value, at + 5);
  }
  const month = twoDigits(value, at + 2);
  if (type === 'gMonth') {
    return month >= 1 && month <= 12 && endsWithTimezone(value, at + 4);
  }
  const day = value.charCodeAt(at + 4) === HYPHEN ? twoDigits(value, at + 5) : -1;
  return day >= 1 && day <= daysIn(month, true) && endsWithTimezone(value, at + 7);
}

/**
 * Whether a value is an `xs:duration` as xmllint reads one: whitespace before it is skipped; an
 * optional `-`, `P`, then years, months and days, then `T` and hours, minutes and seconds, each
 * optional but at least one, and one after a `T`. Each is digits and its letter; only the seconds
 * take a fraction, with digits before or after its point. xmllint keeps each number, the months
 * the years make with the months, and the days the hours, minutes and whole seconds make with the
 * days, in 32 bits.
 *
 * @param value - The value.
 * @returns `true` for a duration.
 */
function isDuration(value: string): boolean {
  let at = 0;
  while (isSpace(value.charCodeAt(at))) {
    at += 1;
  }
  at += value.charCodeAt(at) === HYPHEN ? 1 : 0;
  if (value.charAt(at) !== 'P') {
    return false;
  }
  at += 1;
  let months = 0;
  let days = 0;
  let seconds = 0;
  // Whether the value is past its `T`, the next field it may give (0 for years to 5 for
  // seconds), and whether it gave one since its `P` or its `T`.
  let time = false;
  let next = 0;
  let empty = true;
  while (at < value.length) {
    if (!time && value.charAt(at) === 'T') {
      time = true;
      next = 3;
      empty = true;
      at += 1;
      continue;
    }
    const digits = at;
    let number = 0;
    for (let code = value.charCodeAt(at); isDigit(code); code = value.charCodeAt(at)) {
      number = Math.min(number * 10 + code - 0x30, MAX_INT + 1);
      at += 1;
    }
    let point = false;
    if (value.charCodeAt(at) === POINT) {
      point = true;
      at += 1;
      while (isDigit(value.charCodeAt(at))) {
        at += 1;
      }
    }
    const field = time ? 'HMS'.indexOf(value.charAt(at)) + 3 : 'YMD'.indexOf(value.charAt(at));
    if (
      at === value.length ||
      at === digits + (point ? 1 : 0) ||
      field < next ||
      (point && field !== 5) ||
      number > MAX_INT
    ) {
      return false;
    }
    if (field < 2) {
      months += number * 12 ** (1 - field);
    } else if (field === 2) {
      days = number;
    } else {
      seconds += number * 60 ** (5 - field);
    }
    next = field + 1;
    empty = false;
    at += 1;
  }
  return !empty && months <= MAX_INT && days + Math.floor(seconds / 86_400) <= MAX_INT;
}

/**
 * Whether a value is an integer within bounds: an optional sign and at least one digit.
 *
 * @param value - The value, trimmed.
 * @param bounds - The least and the greatest integer, as {@link INTEGER_BOUNDS} writes them.
 * @returns `true` for an integer within the bounds.
 */
function isInteger(value: string, bounds: readonly [min: string, max: string]): boolean {
  const [min, max] = bounds;
  const sign = value.charCodeAt(0);
  const first = sign === PLUS || sign === HYPHEN ? 1 : 0;
  let start = first;
  let at = first;
  for (let code = value.charCodeAt(at); isDigit(code); code = value.charCodeAt(at)) {
    // The leading zeros, but the last digit.
    start += code === 0x30 && start === at ? 1 : 0;
    at += 1;
  }
  if (at === first || at !== value.length) {
    return false;
  }
  const digits = start === at ? '0' : value.slice(start);
  const number = sign === HYPHEN && digits !== '0' ? `-${digits}` : digits;
  return (
    (min === '' || compareIntegers(number, min) >= 0) &&
    (max === '' || compareIntegers(number, max) <= 0)
  );
}

/**
 * Compares two integers written without leading zeros.
 *
 * @param left - An integer.
 * @param right - Another.
 * @returns A negative number when `left` is the lesser, positive when it is the greater, `0` when
 *   they are equal.
 */
function compareIntegers(left: string, right: string): number {
  const negative = left.startsWith('-');
  if (negative !== right.startsWith('-')) {
    return negative ? -1 : 1;
  }
  const magnitude = left.length - right.length || (left === right ? 0 : left < right ? -1 : 1);
  return negative ? -magnitude : magnitude;
}

/**
 * Whether a value is an `xs:float` or an `xs:double` as xmllint reads one: whitespace before it
 * is skipped; `INF`, `-INF` or `NaN` with nothing after; or an optional sign, digits with an
 * optional point and at least one digit, an optional exponent of `e` or `E`, an optional sign
 * and any number of digits, and whitespace.
 *
 * @param value - The value.
 * @returns `true` for a floating-point number.
 */
function isFloat(value: string): boolean {
  let at = 0;
  while (isSpace(value.charCodeAt(at))) {
    at += 1;
  }
  if (['-INF', 'INF', 'NaN'].includes(value.slice(at))) {
    return true;
  }
  at += value.charCodeAt(at) === PLUS || value.charCodeAt(at) === HYPHEN ? 1 : 0;
  const mantissa = at;
  while (isDigit(value.charCodeAt(at))) {
    at += 1;
  }
  let digits = at - mantissa;
  if (value.charCodeAt(at) === POINT) {
    at += 1;
    while (isDigit(value.charCodeAt(at))) {
      at += 1;
      digits += 1;
    }
  }
  if ((value.charCodeAt(at) | 0x20) === 0x65) {
    at += 1;
    at += value.charCodeAt(at) === PLUS || value.charCodeAt(at) === HYPHEN ? 1 : 0;
    while (isDigit(value.charCodeAt(at))) {
      at += 1;
    }
  }
  while (isSpace(value.charCodeAt(at))) {
    at += 1;
  }
  return digits > 0 && at === value.length;
}

/**
 * Whether a value is an `xs:hexBinary`: pairs of hexadecimal digits.
 *
 * @param value - The value, trimmed.
 * @returns `true` for hexadecimal binary.
 */
function isHexBinary(value: string): boolean {
  for (let at = 0; at < value.length; at += 1) {
    if (!isHex(value.charCodeAt(at))) {
      return false;
    }
  }
  return value.length % 2 === 0;
}

/**
 * Whether a value is a list of items: what XML whitespace separates, each an item.
 *
 * @param value - The value.
 * @param item - Whether a token is an item.
 * @returns `true` when every token is one, which an empty list is.
 */
function isList(value: string, item: (token: string) => boolean): boolean {
  let start = 0;
  for (let at = 0; at <= value.length; at += 1) {
    if (at === value.length || isSpace(value.charCodeAt(at))) {
      if (at > start && !item(value.slice(start, at))) {
        return false;
      }
      start = at + 1;
    }
  }
  return true;
}

/**
 * Whether a value is a name, of the characters of XML 1.0 (fourth edition) Appendix B, as
 * xmllint checks the name types: an `xs:NCName` starts with a letter or `_` and holds letters,
 * digits, combining characters, extenders, `-`, `.` and `_`; an `xs:Name` may also hold `:`, and
 * start with it; an `xs:NMTOKEN` may start with any of them.
 *
 * @param value - The value, trimmed.
 * @param start - Whether the first character must be one a name starts with.
 * @param colons - Whether the name may hold `:`.
 * @returns `true` for a name.
 */
function isName(value: string, start: boolean, colons: boolean): boolean {
  tables ??= { rest: boundaries(NAME_REST), start: boundaries(NAME_START) };
  for (let at = 0; at < value.length; at += 1) {
    const code = value.charCodeAt(at);
    const allowed =
      (colons && code === COLON) ||
      inRanges(tables.start, code) ||
      ((at > 0 || !start) && inRanges(tables.rest, code));
    if (!allowed) {
      return false;
    }
  }
  return value.length > 0;
}

/**
 * Whether a value is an `xs:QName`: a name without a colon, or two joined by one, the first a
 * prefix declared where the value stands.
 *
 * @param value - The value, trimmed.
 * @param scope - The declarations in scope.
 * @returns `true` for a qualified name.
 */
function isQName(value: string, scope: NamespaceScope | undefined): boolean {
  const colon = value.indexOf(':');
  if (colon === -1) {
    return isName(value, true, false);
  }
  const prefix = value.slice(0, colon);
  return (
    isName(prefix, true, false) &&
    isName(value.slice(colon + 1), true, false) &&
    scope?.get(prefix) !== undefined
  );
}

/**
 * Decodes ranges of characters, written as {@link NAME_START} writes them, into their boundaries:
 * the first character of each range and the one after its last, each a character of a string.
 *
 * @param encoded - The ranges.
 * @returns The boundaries, in order.
 */
function boundaries(encoded: string): string {
  let result = '';
  let next = 0;
  for (const [index, part] of encoded.split(' ').entries()) {
    next += Number.parseInt(part, 36) + (index % 2);
    result += String.fromCharCode(next);
  }
  return result;
}

/**
 * Whether a character falls in one of the ranges boundaries delimit.
 *
 * @param bounds - The boundaries, from {@link boundaries}.
 * @param code - The character's code.
 * @returns `true` when the character is in a range.
 */
function inRanges(bounds: string, code: number): boolean {
  let low = 0;
  let high = bounds.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (bounds.charCodeAt(middle) <= code) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low % 2 === 1;
}

/**
 * Whether a value is an `xs:anyURI` as xmllint reads one: an RFC 3986 URI reference once the
 * characters RFC 3986 does not use are taken as ordinary ones, with `[` and `]` in a fragment and
 * anything but `]` between the brackets of a host, and a port of 1 to 2,147,483,647 written with
 * at least one digit.
 *
 * @param value - The value, trimmed.
 * @returns `true` for a URI reference.
 */
function isUriReference(value: string): boolean {
  let scheme = 0;
  if (isLetter(value.charCodeAt(0))) {
    scheme = 1;
    for (
      let code = value.charCodeAt(scheme);
      isLetter(code) || isDigit(code) || code === PLUS || code === HYPHEN || code === POINT;
      code = value.charCodeAt(scheme)
    ) {
      scheme += 1;
    }
  }
  const absolute = scheme > 0 && value.charCodeAt(scheme) === COLON;
  let at = absolute ? scheme + 1 : 0;
  if (value.startsWith('//', at)) {
    at = authority(value, at + 2);
    at = value.charAt(at) === '/' ? run(value, at, ':@/') : at;
  } else if (absolute || value.charAt(at) === '/') {
    at = run(value, at, ':@/');
  } else {
    // The first segment of a relative path holds no `:`, which would make it a scheme.
    at = run(value, at, '@');
    at = value.charAt(at) === '/' ? run(value, at, ':@/') : at;
  }
  at = value.charAt(at) === '?' ? run(value, at + 1, ':@/?') : at;
  at = value.charAt(at) === '#' ? run(value, at + 1, ':@/?[]') : at;
  return at === value.length;
}

/**
 * Reads an authority: optional user information ending with `@`, a host (a registered name, or
 * anything but `]` between brackets) and an optional port of at least one digit, at most
 * 2,147,483,647.
 *
 * @param value - The value.
 * @param start - Where the authority starts, after `//`.
 * @returns Where it ends, at `/`, `?`, `#` or the end of the value; `-1` when it is not one.
 */
function authority(value: string, start: number): number {
  const user = run(value, start, ':');
  let at = value.charAt(user) === '@' ? user + 1 : start;
  if (value.charAt(at) === '[') {
    const close = value.indexOf(']', at + 1);
    at = close === -1 ? -1 : close + 1;
  } else {
    at = run(value, at, '');
  }
  if (value.charAt(at) === ':') {
    const digits = at + 1;
    let port = 0;
    for (at = digits; isDigit(value.charCodeAt(at)) && port <= MAX_INT; at += 1) {
      port = port * 10 + value.charCodeAt(at) - 0x30;
    }
    at = at === digits || port > MAX_INT ? -1 : at;
  }
  return at === value.length || '/?#'.includes(value.charAt(at) || '-') ? at : -1;
}

/**
 * Reads the characters a part of a URI reference may hold: those RFC 3986 lets stand for
 * themselves anywhere, those it does not use, percent-encoded octets, and the given delimiters.
 *
 * @param value - The value.
 * @param at - Where the part starts.
 * @param delimiters - The delimiters the part may hold, of `:@/?[]`.
 * @returns Where the part ends; `-1` when it holds a `%` that does not start an octet.
 */
function run(value: string, at: number, delimiters: string): number {
  let end = at;
  for (; end < value.length; end += 1) {
    const char = value.charAt(end);
    if (char.charCodeAt(0) === PERCENT) {
      if (!isHex(value.charCodeAt(end + 1)) || !isHex(value.charCodeAt(end + 2))) {
        return -1;
      }
      end += 2;
    } else if ('#/:?@[]'.includes(char) && !delimiters.includes(char)) {
      break;
    }
  }
  return end;
}

/**
 * Whether a character is a hexadecimal digit.
 *
 * @param code - The character's code, `NaN` past the end of the value.
 * @returns `true` for `0` to `9`, `A` to `F` and `a` to `f`.
 */
function isHex(code: number): boolean {
  const lower = code | 0x20;
  return isDigit(code) || (lower >= 0x61 && lower <= 0x66);
}
