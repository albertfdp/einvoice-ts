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

/** The largest year, either way, and the largest port xmllint takes: it keeps both in 32 bits. */
const MAX_INT = 2_147_483_647;

/**
 * Whether a value is in the lexical space of an XSD type.
 *
 * @param type - The XSD type, without its prefix: `decimal`, `boolean`, `date`, `time`,
 *   `base64Binary`, `language` or `anyURI`; any other type (`string`, `normalizedString`) takes
 *   any text the XML could hold.
 * @param value - The value, as written.
 * @returns `true` when xmllint takes the value.
 * @example
 * ```ts
 * inLexicalSpace('decimal', ' 1. '); // true
 * inLexicalSpace('date', '2019-02-29'); // false
 * ```
 */
export function inLexicalSpace(type: string, value: string): boolean {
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
      return isDate(value);
    }
    case 'decimal': {
      return isDecimal(trimmed(value));
    }
    case 'language': {
      return isLanguage(trimmed(value));
    }
    case 'time': {
      return isTime(value);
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
 * @returns `true` when the rest of the value is a timezone or nothing.
 */
function endsWithTimezone(value: string, at: number): boolean {
  if (at === value.length) {
    return true;
  }
  const code = value.charCodeAt(at);
  if (code === 0x5a) {
    return at + 1 === value.length;
  }
  const hours = twoDigits(value, at + 1);
  const minutes = twoDigits(value, at + 4);
  return (
    (code === PLUS || code === HYPHEN) &&
    value.charCodeAt(at + 3) === COLON &&
    at + 6 === value.length &&
    hours >= 0 &&
    minutes >= 0 &&
    minutes < 60 &&
    (hours < 14 || (hours === 14 && minutes === 0))
  );
}

/**
 * Whether a value is an `xs:date`: a year of four digits or more, without a leading zero past
 * four, not `0000` and at most 2,147,483,647 either way; a month and a real day of the proleptic
 * Gregorian calendar, a year divisible by four being a leap year when its sign is ignored, as
 * xmllint counts it; an optional timezone.
 *
 * @param value - The value.
 * @returns `true` for a date.
 */
function isDate(value: string): boolean {
  const start = value.charCodeAt(0) === HYPHEN ? 1 : 0;
  let at = start;
  while (isDigit(value.charCodeAt(at))) {
    at += 1;
  }
  const digits = at - start;
  // Past ten digits the year is beyond 32 bits, which also keeps `Number()` exact.
  const year = digits > 10 ? 0 : Number(value.slice(start, at));
  const month = twoDigits(value, at + 1);
  const day = twoDigits(value, at + 4);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
  return (
    digits >= 4 &&
    (digits === 4 || value.charCodeAt(start) !== 0x30) &&
    year > 0 &&
    year <= MAX_INT &&
    value.charCodeAt(at) === HYPHEN &&
    value.charCodeAt(at + 3) === HYPHEN &&
    day >= 1 &&
    day <= days &&
    endsWithTimezone(value, at + 6)
  );
}

/**
 * Whether a value is an `xs:time` as xmllint reads one: whitespace before it is skipped; hours,
 * minutes and seconds of two digits; an optional fraction, added to the seconds digit by digit in
 * binary floating point; an optional timezone. The hours are below 24, or 24 with nothing past
 * the hour; the seconds, fraction included, are below 60.
 *
 * @param value - The value.
 * @returns `true` for a time.
 */
function isTime(value: string): boolean {
  let at = 0;
  while (isSpace(value.charCodeAt(at))) {
    at += 1;
  }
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
    endsWithTimezone(value, at) &&
    minutes < 60 &&
    seconds < 60 &&
    (hours < 24 || (hours === 24 && minutes === 0 && seconds === 0))
  );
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
 * @param at - Where the part starts; `-1` reads nothing.
 * @param delimiters - The delimiters the part may hold, of `:@/?[]`.
 * @returns Where the part ends; `-1` when it holds a `%` that does not start an octet.
 */
function run(value: string, at: number, delimiters: string): number {
  if (at === -1) {
    return -1;
  }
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
