/**
 * `u:mod11`: the modulo-11 check digit of a Norwegian organisation number
 * (`PEPPOL-COMMON-R041`, scheme `0192`; `NO-R-001`).
 *
 * Port of the Schematron function: the digits before the check digit are weighted 2, 3, 4, 5, 6,
 * 7, 2, 3, ... from the right, `(11 - sum mod 11) mod 11` must equal the check digit, and the
 * number must be greater than zero. A remainder that would need a check digit of 10 can never
 * match, exactly as upstream. Non-digit input returns `false` (`number()` would be `NaN`).
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the check digit is right.
 * @example
 * ```ts
 * import { mod11 } from '@einvoice-ts/validator';
 *
 * mod11('987654325'); // true
 * mod11('987654321'); // false
 * ```
 */
export function mod11(value: string): boolean {
  if (!/^[0-9]+$/.test(value) || !/[1-9]/.test(value)) {
    return false;
  }
  const length = value.length - 1;
  let weighted = 0;
  for (let index = 0; index < length; index += 1) {
    const digit = value.charCodeAt(length - 1 - index) - 48;
    weighted += digit * ((index % 6) + 2);
  }
  return (11 - (weighted % 11)) % 11 === value.charCodeAt(length) - 48;
}
