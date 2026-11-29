/**
 * `u:checkSEOrgnr`: the Luhn check digit of a Swedish organisation number
 * (`PEPPOL-COMMON-R049`, scheme `0007`; `SE-R-013`).
 *
 * Port of the Schematron function: the first nine digits are weighted 2, 1, 2, ... from the
 * right (a doubled digit above 9 has its digits added), and `(10 - sum mod 10) mod 10` must
 * equal the tenth digit. Input that is not all digits returns `false`, as upstream; input
 * shorter than ten digits has no check digit and returns `false` too.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the check digit is right.
 * @example
 * ```ts
 * import { luhnSe } from '@einvoice-ts/validator';
 *
 * luhnSe('5560125790'); // true
 * luhnSe('5560125791'); // false
 * ```
 */
export function luhnSe(value: string): boolean {
  if (!/^[0-9]+$/.test(value)) {
    return false;
  }
  const main = value.slice(0, 9);
  const check = value.slice(9, 10);
  if (check === '') {
    return false;
  }
  let sum = 0;
  for (let position = 1; position <= main.length; position += 1) {
    const digit = main.charCodeAt(main.length - position) - 48;
    sum += position % 2 === 1 ? ((digit * 2) % 10) + Math.floor((digit * 2) / 10) : digit;
  }
  return (10 - (sum % 10)) % 10 === check.charCodeAt(0) - 48;
}
