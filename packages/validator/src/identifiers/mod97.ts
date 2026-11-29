/**
 * `u:mod97-0208`: the modulo-97 check digits of a Belgian enterprise number
 * (`PEPPOL-COMMON-R043`, scheme `0208`) or of the digits of a Belgian VAT number
 * (`PEPPOL-COMMON-R062`).
 *
 * Port of the Schematron function: the last two digits must equal `97 - (first eight mod 97)`.
 * The rules guard the call with `^[01][0-9]{9}$` (after the `BE` prefix, for R062); this port
 * returns `false` for anything that is not ten digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the check digits are right.
 * @example
 * ```ts
 * import { mod97Be } from '@einvoice-ts/validator';
 *
 * mod97Be('0123456749'); // true
 * mod97Be('0123456748'); // false
 * ```
 */
export function mod97Be(value: string): boolean {
  if (!/^[0-9]{10}$/.test(value)) {
    return false;
  }
  return Number(value.slice(8, 10)) === 97 - (Number(value.slice(0, 8)) % 97);
}
