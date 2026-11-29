// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Duty or tax or fee category code (Subset of UNCL5305): the 10 codes of the Peppol BIS Billing 3.0
 * code list `UNCL5305`.
 *
 * @example
 * ```ts
 * import { TAX_CATEGORY_CODES } from '@einvoice-ts/core/codelists/tax-category';
 *
 * TAX_CATEGORY_CODES.includes('AE'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
 */
export const TAX_CATEGORY_CODES = ['AE', 'E', 'S', 'Z', 'G', 'O', 'K', 'L', 'M', 'B'] as const;

/**
 * One of the 10 codes of the `UNCL5305` code list.
 *
 * @example
 * ```ts
 * const code: TaxCategoryCode = 'AE';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
 */
export type TaxCategoryCode = (typeof TAX_CATEGORY_CODES)[number];

const TAX_CATEGORY_CODE_SET: ReadonlySet<string> = new Set(TAX_CATEGORY_CODES);

/**
 * Whether a string is one of the 10 `UNCL5305` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link TaxCategoryCode}.
 * @example
 * ```ts
 * isTaxCategoryCode('AE'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
 */
export function isTaxCategoryCode(value: string): value is TaxCategoryCode {
  return TAX_CATEGORY_CODE_SET.has(value);
}

/**
 * The `UNCL5305` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * taxCategoryCodeList.codes.length; // 10
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
 */
export const taxCategoryCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: TAX_CATEGORY_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/',
  id: 'UNCL5305',
  title: 'Duty or tax or fee category code (Subset of UNCL5305)',
  version: 'D.16B',
};
