/**
 * `u:abn`: the weighted modulo-89 check of an Australian Business Number
 * (`PEPPOL-COMMON-R050`, scheme `0151`).
 *
 * Port of the Schematron function: the first digit less one, then the other ten digits, are
 * weighted 10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19 and the sum must be divisible by 89. The rule
 * guards the call with `matches(., '^[0-9]{11}$')`; this port returns `false` for anything else.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the check passes.
 * @example
 * ```ts
 * import { abn } from '@einvoice-ts/validator';
 *
 * abn('51824753556'); // true
 * abn('51824753557'); // false
 * ```
 */
export function abn(value: string): boolean {
  if (!/^[0-9]{11}$/.test(value)) {
    return false;
  }
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  let sum = 0;
  for (const [index, weight] of weights.entries()) {
    const digit = value.charCodeAt(index) - 48 - (index === 0 ? 1 : 0);
    sum += digit * weight;
  }
  return sum % 89 === 0;
}
