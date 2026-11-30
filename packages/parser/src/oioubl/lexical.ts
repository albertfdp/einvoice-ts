/**
 * The lexical spaces of the XSD types a UBL 2.1 leaf or attribute has, as the UBL 2.1 structure
 * step checks them: the value of an amount is an `xs:decimal`, an indicator an `xs:boolean`, a
 * `languageID` an `xs:language`, and so on. The spaces are the ones xmllint applies on the pinned
 * schemas, which is how the oracle runs the XSD step, including where it reads XML Schema 1.0
 * narrowly or loosely: a date or a time takes no whitespace around it, a `base64Binary` skips
 * the characters outside the base64 alphabet, and an `anyURI` takes any character RFC 3986 does
 * not use but checks the syntax of the others.
 */

/** XML whitespace, which the `collapse` facet strips from both ends. */
const EDGE_WHITESPACE = /^[\t\n\r ]+|[\t\n\r ]+$/g;

/** `xs:decimal`: an optional sign, digits with an optional point, no exponent. */
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** `xs:boolean`. */
const BOOLEAN = /^(?:true|false|1|0)$/;

/** A timezone: `Z`, or an offset of at most 14 hours. */
const TIMEZONE = '(?:Z|[+-](?:(?:0\\d|1[0-3]):[0-5]\\d|14:00))?';

/**
 * `xs:date`: a year of four digits or more, without a leading zero past four, and not `0000`;
 * month and day of two digits; an optional timezone.
 */
const DATE = new RegExp(`^(-?(?:[1-9]\\d{3,}|0\\d{3}))-(\\d{2})-(\\d{2})${TIMEZONE}$`);

/** `xs:time`: hours, minutes and seconds of two digits, an optional fraction and timezone. */
const TIME = new RegExp(`^(\\d{2}):([0-5]\\d):([0-5]\\d)(?:\\.(\\d+))?${TIMEZONE}$`);

/** `xs:language`: a primary subtag of letters, then subtags of letters and digits. */
const LANGUAGE = /^[a-zA-Z]{1,8}(?:-[a-zA-Z0-9]{1,8})*$/;

/** The characters `base64Binary` reads; xmllint skips the others. */
const NOT_BASE64 = /[^A-Za-z0-9+/=]/g;

/**
 * `base64Binary` without what xmllint skips: groups of four characters, the last one padded with
 * `=` only where its unused bits are zero.
 */
const BASE64 =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}[AEIMQUYcgkosw048]=|[A-Za-z0-9+/][AQgw]==)?$/;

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
      return isUriReference(value);
    }
    case 'base64Binary': {
      return BASE64.test(value.replace(NOT_BASE64, ''));
    }
    case 'boolean': {
      return BOOLEAN.test(value.replace(EDGE_WHITESPACE, ''));
    }
    case 'date': {
      return isDate(value);
    }
    case 'decimal': {
      return DECIMAL.test(value.replace(EDGE_WHITESPACE, ''));
    }
    case 'language': {
      return LANGUAGE.test(value.replace(EDGE_WHITESPACE, ''));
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
 * Whether a value is an `xs:date`: a real day of the proleptic Gregorian calendar, a year
 * divisible by four being a leap year when its sign is ignored, as xmllint counts it.
 *
 * @param value - The value.
 * @returns `true` for a date.
 */
function isDate(value: string): boolean {
  const match = DATE.exec(value);
  if (match === null) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
  return year !== 0 && day >= 1 && day <= days;
}

/**
 * Whether a value is an `xs:time`: hours up to 23, or `24:00:00` with no fraction past zero.
 *
 * @param value - The value.
 * @returns `true` for a time.
 */
function isTime(value: string): boolean {
  const match = TIME.exec(value);
  if (match === null) {
    return false;
  }
  const hours = Number(match[1]);
  const midnight = match[2] === '00' && match[3] === '00' && /^0*$/.test(match[4] ?? '');
  return hours < 24 || (hours === 24 && midnight);
}

/** A percent-encoded octet. */
const PCT = '%[0-9A-Fa-f]{2}';

/**
 * The characters a part of a URI reference may hold beyond the unreserved ones and the
 * percent-encoded octets: RFC 3986's sub-delimiters, and the characters RFC 3986 does not use at
 * all (space, `"`, `<`, `>`, `\`, `^`, `` ` ``, `{`, `|`, `}`, control and non-ASCII
 * characters), which xmllint takes anywhere.
 */
const FREE = 'A-Za-z0-9\\-._~!$&\'()*+,;=\\u{0}-\\u{20}"<>\\\\^`{|}\\u{7F}-\\u{10FFFF}';

/** A path segment character: RFC 3986's `pchar`. */
const PCHAR = `(?:[${FREE}:@]|${PCT})`;

/** A path segment character other than `:`, for the first segment of a relative path. */
const PCHAR_NC = `(?:[${FREE}@]|${PCT})`;

/** A query or fragment. */
const QUERY = `(?:${PCHAR}|[/?])*`;

/**
 * An authority: user information, a host (a registered name or a bracketed literal), and a port,
 * which xmllint takes only with digits.
 */
const AUTHORITY = `(?:(?:[${FREE}:]|${PCT})*@)?(?:\\[[^\\[\\]/?#@]*\\]|(?:[${FREE}]|${PCT})*)(?::\\d+)?`;

/** RFC 3986's `URI-reference`, with the characters it does not use taken as {@link FREE}. */
const URI_REFERENCE = new RegExp(
  `^(?:[A-Za-z][A-Za-z0-9+.-]*:(?://${AUTHORITY}(?:/${PCHAR}*)*|/?(?:${PCHAR}+(?:/${PCHAR}*)*)?)` +
    `|//${AUTHORITY}(?:/${PCHAR}*)*|/(?:${PCHAR}+(?:/${PCHAR}*)*)?|${PCHAR_NC}+(?:/${PCHAR}*)*|)` +
    `(?:\\?${QUERY})?(?:#${QUERY})?$`,
  'u',
);

/**
 * Whether a value is an `xs:anyURI` as xmllint reads one: an RFC 3986 URI reference once the
 * characters RFC 3986 does not use are taken as ordinary ones.
 *
 * @param value - The value.
 * @returns `true` for a URI reference.
 */
function isUriReference(value: string): boolean {
  return URI_REFERENCE.test(value);
}
