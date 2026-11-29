/**
 * The Dutch identifier formats the Peppol Schematron checks inline, on the whitespace-normalized
 * text: KVK numbers (`PEPPOL-COMMON-R054`, scheme `0106`), OIN numbers (`PEPPOL-COMMON-R055`,
 * scheme `0190`) and VAT identifiers (`PEPPOL-COMMON-R056-1`/`-2`, scheme `9944`).
 */

/**
 * A Dutch KVK number: eight digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { nlKvk } from '@einvoice-ts/validator';
 *
 * nlKvk('12345678'); // true
 * ```
 */
export function nlKvk(value: string): boolean {
  return /^[0-9]{8}$/.test(value);
}

/**
 * A Dutch OIN number: twenty digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { nlOin } from '@einvoice-ts/validator';
 *
 * nlOin('00000001234567890000'); // true
 * ```
 */
export function nlOin(value: string): boolean {
  return /^[0-9]{20}$/.test(value);
}

/**
 * A Dutch VAT identifier: `NL`, nine digits, `B`, two digits.
 *
 * @param value - The identifier, whitespace-normalized.
 * @returns `true` when the format matches.
 * @example
 * ```ts
 * import { nlVat } from '@einvoice-ts/validator';
 *
 * nlVat('NL123456789B01'); // true
 * nlVat('NL123456789B1'); // false
 * ```
 */
export function nlVat(value: string): boolean {
  return /^NL[0-9]{9}B[0-9]{2}$/.test(value);
}
