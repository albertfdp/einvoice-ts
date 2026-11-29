/**
 * The `xs:date` cast and comparison the Schematron files use, for rules of any family: the
 * EN 16931 period rules (`BR-29`, `BR-30`) and the Peppol and national rules that compare dates.
 *
 * `xsDateInstant()` is the cast as a test (`castable as xs:date`, and the lexical pre-pass);
 * `xsDate()` is the cast itself, which throws a `LexicalError` the engine loop turns into a
 * skip of the rule that depends on the date, as the XSD would have rejected the document
 * before the Schematron ran.
 *
 * Internal to the rule families; not part of the package's public surface.
 */
import { LexicalError } from './issue';

/** `xs:date` lexical form: year, month, day and an optional timezone of at most 14 hours. */
const XS_DATE =
  /^(-?(?:[1-9]\d{3,}|0\d{3}))-(\d{2})-(\d{2})(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))?$/;

/** The XML whitespace the `xs:date` cast strips from both ends. */
const EDGE_WHITESPACE = /^[\t\n\r ]+|[\t\n\r ]+$/g;

/** Milliseconds in a minute, to express instants in minutes like timezone offsets. */
const MS_PER_MINUTE = 60_000;

/**
 * The starting instant of an `xs:date`, as `xs:date` comparisons order dates: whitespace is
 * collapsed, the lexical form and the day of month are checked, and the timezone offset is
 * applied. A date without a timezone is taken as UTC (the Schematron's implicit timezone is the
 * validating machine's; UTC keeps results reproducible).
 *
 * @param raw - The date's text.
 * @returns Minutes since 1970-01-01T00:00Z, or `undefined` when the cast would fail.
 * @example
 * ```ts
 * import { xsDateInstant } from '../../engine/dates';
 *
 * xsDateInstant('1970-01-02+01:00'); // 1380
 * xsDateInstant('2017-02-29'); // undefined
 * ```
 */
export function xsDateInstant(raw: string): number | undefined {
  const match = XS_DATE.exec(raw.replace(EDGE_WHITESPACE, ''));
  if (match === null) {
    return undefined;
  }
  const month = Number(match[2]) - 1;
  const date = new Date(0);
  date.setUTCFullYear(Number(match[1]), month, Number(match[3]));
  // A day beyond the month (or day 00) rolls the date into another month, and a year beyond
  // the `Date` range yields NaN, so comparing the month alone rejects every impossible date.
  if (date.getUTCMonth() !== month) {
    return undefined;
  }
  const zone = match[4] ?? 'Z';
  const offset =
    zone === 'Z'
      ? 0
      : (zone.startsWith('-') ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(4)));
  return date.getTime() / MS_PER_MINUTE - offset;
}

/**
 * `xs:date(x)`: the starting instant of a date, or a `LexicalError` when the cast fails. The
 * lexical pre-pass has already reported such a date, so the engine loop skips the rule that
 * throws this rather than failing it.
 *
 * @param raw - The date's text.
 * @returns Minutes since 1970-01-01T00:00Z.
 * @throws {LexicalError} When the text is not an `xs:date`.
 * @example
 * ```ts
 * import { xsDate } from '../../engine/dates';
 *
 * xsDate('1970-01-02'); // 1440
 * xsDate('2017-02-29'); // throws LexicalError
 * ```
 */
export function xsDate(raw: string): number {
  const instant = xsDateInstant(raw);
  if (instant === undefined) {
    throw new LexicalError(raw, 'xs:date');
  }
  return instant;
}

/**
 * The period test shared by `BR-29` (document period) and `BR-30` (line period):
 * `(exists(cbc:EndDate) and exists(cbc:StartDate) and xs:date(cbc:EndDate) >=
 * xs:date(cbc:StartDate)) or not(exists(cbc:StartDate)) or not(exists(cbc:EndDate))`.
 *
 * @param period - The invoice period of the document or of a line.
 * @param period.endDate - `cbc:EndDate`.
 * @param period.startDate - `cbc:StartDate`.
 * @returns `true` when the assert holds.
 * @throws {LexicalError} When a date present is not an `xs:date`; the engine skips the rule.
 * @example
 * ```ts
 * import { endNotBeforeStart } from '../../engine/dates';
 *
 * endNotBeforeStart({ endDate: '2017-11-01', startDate: '2017-11-02' }); // false
 * endNotBeforeStart({ startDate: '2017-11-02' }); // true
 * ```
 */
export function endNotBeforeStart(period: {
  readonly endDate?: string | undefined;
  readonly startDate?: string | undefined;
}): boolean {
  if (period.startDate === undefined || period.endDate === undefined) {
    return true;
  }
  return xsDate(period.endDate) >= xsDate(period.startDate);
}
