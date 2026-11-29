/**
 * `u:TinVerification`: the check digit of a Greek tax identification number (AFM), used by
 * the Greek rules (`GR-R-001-2`, `GR-R-003`, `GR-R-009`, `GR-R-010`).
 *
 * Port of the Schematron function: the first eight digits are weighted 256, 128, ..., 2 and
 * `(sum mod 11) mod 10` must equal the ninth digit. Only the first nine characters are looked at,
 * exactly as upstream; any of them not being a digit (or the value being shorter) makes the
 * arithmetic `NaN` there and returns `false` here.
 *
 * @param value - The identifier; the callers pass it raw or as a substring.
 * @returns `true` when the check digit is right.
 * @example
 * ```ts
 * import { tinGr } from '@einvoice-ts/validator';
 *
 * tinGr('090000045'); // true
 * tinGr('090000044'); // false
 * ```
 */
export function tinGr(value: string): boolean {
  const digits = value.slice(0, 9);
  if (!/^[0-9]{9}$/.test(digits)) {
    return false;
  }
  let checksum = 0;
  for (let index = 0; index < 8; index += 1) {
    checksum += (digits.charCodeAt(index) - 48) * 2 ** (8 - index);
  }
  return (checksum % 11) % 10 === digits.charCodeAt(8) - 48;
}
