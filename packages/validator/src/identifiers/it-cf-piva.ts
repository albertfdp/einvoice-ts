/**
 * The Italian identifier checks of the Peppol Schematron: `u:checkCF` (codice fiscale,
 * `PEPPOL-COMMON-R045`/`R046`), `u:checkPIVAseIT` (partita IVA, `PEPPOL-COMMON-R047`) and
 * `u:checkCodiceIPA` (`PEPPOL-COMMON-R044`), ported with their quirks.
 */

/**
 * `castable as xs:integer`: the cast collapses XML whitespace first (the `whiteSpace` facet of
 * `xs:integer`), so surrounding spaces are allowed, but a value of only whitespace is not.
 */
const XS_INTEGER = /^[\t\n\r ]*[+-]?[0-9]+[\t\n\r ]*$/;

/** The letters `u:checkCF16` allows, either case. */
const LETTERS = /^[A-Za-z]*$/;

/**
 * `u:checkCF16`: the shape of a 16-character codice fiscale - six letters, two digits, a
 * letter, two digits, three characters of anything, a digit and a letter.
 *
 * @param chars - The value's sixteen code points (XPath's `substring()` counts code points).
 * @returns `true` when the shape matches.
 */
function checkCF16(chars: readonly string[]): boolean {
  const part = (start: number, end: number): string => chars.slice(start, end).join('');
  return (
    LETTERS.test(part(0, 6)) &&
    XS_INTEGER.test(part(6, 8)) &&
    LETTERS.test(part(8, 9)) &&
    XS_INTEGER.test(part(9, 11)) &&
    XS_INTEGER.test(part(14, 15)) &&
    LETTERS.test(part(15, 16))
  );
}

/**
 * `u:checkCF`: an Italian codice fiscale is either sixteen characters in the personal shape
 * (see the `u:checkCF16` port) or eleven characters castable to an integer. Lengths and
 * positions count code points, as XPath's `string-length()` and `substring()` do.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the value has one of the two shapes.
 * @example
 * ```ts
 * import { checkCF } from '@einvoice-ts/validator';
 *
 * checkCF('RSSMRA85M01H501Z'); // true
 * checkCF('01234567890'); // true
 * checkCF('RSSMRA85M01H501'); // false
 * ```
 */
export function checkCF(value: string): boolean {
  const chars = Array.from(value);
  if (chars.length === 16) {
    return checkCF16(chars);
  }
  return chars.length === 11 && XS_INTEGER.test(value);
}

/**
 * `u:checkPIVA`: the Luhn-style remainder of a partita IVA - the digits in odd positions count
 * as they are, those in even positions doubled with `0246813579` as the digit map - or `1`
 * when the value is not all digits (upstream: not castable to an integer; a value with a sign or
 * whitespace, such as the code of `IT 1234567890`, is castable but makes the recursion fail, so
 * a sign or whitespace counts as invalid here).
 *
 * @param digits - The eleven digits after the `IT` prefix.
 * @returns The remainder modulo 10; `0` means valid.
 */
function pivaRemainder(digits: string): number {
  if (!/^[0-9]+$/.test(digits)) {
    return 1;
  }
  const map = '0246813579';
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    const digit = digits.charCodeAt(index) - 48;
    sum += index % 2 === 1 ? map.charCodeAt(digit) - 48 : digit;
  }
  return sum % 10;
}

/**
 * `u:checkPIVAseIT`: when the value starts with `IT` (or `it`) it must be followed by eleven
 * digits with a valid check digit; any other prefix passes, the check only applies to Italian
 * numbers. A mixed-case `It` is not recognised as Italian, exactly as upstream.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the value is not Italian or is a valid partita IVA.
 * @example
 * ```ts
 * import { checkPIVAseIT } from '@einvoice-ts/validator';
 *
 * checkPIVAseIT('IT01234567897'); // true
 * checkPIVAseIT('IT01234567890'); // false
 * checkPIVAseIT('FR12345678901'); // true
 * ```
 */
export function checkPIVAseIT(value: string): boolean {
  const country = value.slice(0, 2);
  if (country !== 'IT' && country !== 'it') {
    return true;
  }
  const code = value.slice(2);
  return code.length === 11 && pivaRemainder(code) === 0;
}

/**
 * `u:checkCodiceIPA`: an IPA code is exactly six letters or digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the value is six alphanumeric characters.
 * @example
 * ```ts
 * import { checkCodiceIPA } from '@einvoice-ts/validator';
 *
 * checkCodiceIPA('UFY8Y2'); // true
 * checkCodiceIPA('UF-8Y2'); // false
 * ```
 */
export function checkCodiceIPA(value: string): boolean {
  return /^[A-Za-z0-9]{6}$/.test(value);
}
