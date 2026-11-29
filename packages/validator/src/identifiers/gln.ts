/**
 * `u:gln`: the GS1 modulo-10 check digit of a Global Location Number (`PEPPOL-COMMON-R040`,
 * scheme `0088`).
 *
 * Port of the Schematron function: the digits before the check digit are weighted 3, 1, 3, ...
 * from the right, and `(10 - sum mod 10) mod 10` must equal the check digit, whatever the
 * length. The rule guards the call with `matches(., '^[0-9]{13}$')`; this port returns `false`
 * for anything that is not all digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the check digit is right.
 * @example
 * ```ts
 * import { gln } from '@einvoice-ts/validator';
 *
 * gln('5901234123457'); // true
 * gln('5901234123456'); // false
 * ```
 */
export function gln(value: string): boolean {
  if (!/^[0-9]+$/.test(value)) {
    return false;
  }
  const length = value.length - 1;
  let weighted = 0;
  for (let index = 0; index < length; index += 1) {
    const digit = value.charCodeAt(length - 1 - index) - 48;
    weighted += digit * (1 + ((index + 1) % 2) * 2);
  }
  return (10 - (weighted % 10)) % 10 === value.charCodeAt(length) - 48;
}
