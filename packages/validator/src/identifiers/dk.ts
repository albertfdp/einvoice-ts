/**
 * The Danish identifier formats the Peppol Schematron checks inline, on the raw element text
 * (`string()`, so surrounding whitespace is not stripped): CVR numbers (`PEPPOL-COMMON-R042`,
 * scheme `0184`), P-numbers (`PEPPOL-COMMON-R052`, scheme `0096`) and SE numbers
 * (`PEPPOL-COMMON-R053`, scheme `0198`).
 */

/** `DK` followed by eight digits. */
const DK_PREFIXED = /^DK[0-9]{8}$/;

/**
 * A Danish CVR number: `DK` and eight digits, or eight digits.
 *
 * @param value - The element text, raw.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { dkCvr } from '@einvoice-ts/validator';
 *
 * dkCvr('DK12345678'); // true
 * dkCvr('12345678'); // true
 * dkCvr('DK1234567'); // false
 * ```
 */
export function dkCvr(value: string): boolean {
  return DK_PREFIXED.test(value) || /^[0-9]{8}$/.test(value);
}

/**
 * A Danish P-number: ten digits.
 *
 * @param value - The element text, raw.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { dkPNumber } from '@einvoice-ts/validator';
 *
 * dkPNumber('1234567890'); // true
 * dkPNumber('DK12345678'); // false
 * ```
 */
export function dkPNumber(value: string): boolean {
  return /^[0-9]{10}$/.test(value);
}

/**
 * A Danish SE number: `DK` and eight digits.
 *
 * @param value - The element text, raw.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { dkSeNumber } from '@einvoice-ts/validator';
 *
 * dkSeNumber('DK12345678'); // true
 * dkSeNumber('12345678'); // false
 * ```
 */
export function dkSeNumber(value: string): boolean {
  return DK_PREFIXED.test(value);
}
