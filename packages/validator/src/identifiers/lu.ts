/**
 * The Luxembourg identifier checks of the Peppol Schematron: VAT numbers (`u:mod89-LU_VAT`,
 * `PEPPOL-COMMON-R058`) and Register of Legal Persons numbers (`u:check-lux-0240`,
 * `PEPPOL-COMMON-R059`, scheme `0240`).
 */

/** `(5, 4, 3, 2, 7, 6, 5, 4, 3, 2)`: the weights of the first ten digits of a matricule. */
const MATRICULE_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

/**
 * `u:mod89-LU_VAT`: a Luxembourg VAT number, `LU` and eight digits whose last two are the first
 * six modulo 89, written with two digits (`format-integer(..., '00')`).
 *
 * The rule guards the call with `matches(upper-case(normalize-space(.)), '^LU[0-9]{8}$')`; this
 * port returns `false` for anything else.
 *
 * @param value - The identifier, whitespace-normalized and upper-cased.
 * @returns `true` when the check digits are right.
 * @example
 * ```ts
 * import { luVat } from '@einvoice-ts/validator';
 *
 * luVat('LU15027442'); // true
 * luVat('LU15027443'); // false
 * ```
 */
export function luVat(value: string): boolean {
  if (!/^LU[0-9]{8}$/.test(value)) {
    return false;
  }
  return String(Number(value.slice(2, 8)) % 89).padStart(2, '0') === value.slice(8, 10);
}

/**
 * `u:check-lux-0240`: a Luxembourg Register of Legal Persons number (matricule).
 *
 * Port of the Schematron function: eleven digits; the fifth and sixth, the legal form, between
 * 20 and 99; and the eleventh the mod-11 check digit of the first ten, weighted
 * 5, 4, 3, 2, 7, 6, 5, 4, 3, 2: `0` for a remainder of 0, else `11 - remainder` (so a remainder
 * of 1 has no valid digit). Legal form 24 also accepts the alternative digit: `1` for a
 * remainder of 0, `0` for 1, else `12 - remainder`.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the number is well formed.
 * @example
 * ```ts
 * import { luMatricule } from '@einvoice-ts/validator';
 *
 * luMatricule('19902200013'); // true
 * luMatricule('19902200014'); // false
 * ```
 */
export function luMatricule(value: string): boolean {
  if (!/^[0-9]{11}$/.test(value)) {
    return false;
  }
  const legalForm = Number(value.slice(4, 6));
  if (legalForm < 20) {
    return false;
  }
  // `for $c in string-to-codepoints($val) return $c - 48`
  const digits = Array.from({ length: 11 }, (_, index) => value.charCodeAt(index) - 48);
  const remainder =
    MATRICULE_WEIGHTS.reduce((sum, weight, index) => sum + weight * Number(digits[index]), 0) % 11;
  const check = digits[10];
  const expected = remainder === 0 ? 0 : 11 - remainder;
  if (legalForm !== 24) {
    return check === expected;
  }
  const alternative = remainder === 0 ? 1 : remainder === 1 ? 0 : 12 - remainder;
  return check === expected || check === alternative;
}
