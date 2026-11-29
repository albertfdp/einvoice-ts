// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * VAT date code (UNCL2005 subset): the 3 codes of the Peppol BIS Billing 3.0 code list `UNCL2005`.
 *
 * @example
 * ```ts
 * import { VAT_DATE_CODES } from '@einvoice-ts/core/codelists/vat-date';
 *
 * VAT_DATE_CODES.includes('3'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
 */
export const VAT_DATE_CODES = ['3', '35', '432'] as const;

/**
 * One of the 3 codes of the `UNCL2005` code list.
 *
 * @example
 * ```ts
 * const code: VatDateCode = '3';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
 */
export type VatDateCode = (typeof VAT_DATE_CODES)[number];

const VAT_DATE_CODE_SET: ReadonlySet<string> = new Set(VAT_DATE_CODES);

/**
 * Whether a string is one of the 3 `UNCL2005` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link VatDateCode}.
 * @example
 * ```ts
 * isVatDateCode('3'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
 */
export function isVatDateCode(value: string): value is VatDateCode {
  return VAT_DATE_CODE_SET.has(value);
}

/**
 * The `UNCL2005` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * vatDateCodeList.codes.length; // 3
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
 */
export const vatDateCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: VAT_DATE_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/',
  id: 'UNCL2005',
  title: 'VAT date code (UNCL2005 subset)',
  version: 'D.16B',
};
