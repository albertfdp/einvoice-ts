// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Allowance reason codes (UNCL5189 subset): the 19 codes of the Peppol BIS Billing 3.0 code list
 * `UNCL5189`.
 *
 * @example
 * ```ts
 * import { ALLOWANCE_REASON_CODES } from '@einvoice-ts/core/codelists/allowance-reason';
 *
 * ALLOWANCE_REASON_CODES.includes('41'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
 */
export const ALLOWANCE_REASON_CODES = [
  '41',
  '42',
  '60',
  '62',
  '63',
  '64',
  '65',
  '66',
  '67',
  '68',
  '70',
  '71',
  '88',
  '95',
  '100',
  '102',
  '103',
  '104',
  '105',
] as const;

/**
 * One of the 19 codes of the `UNCL5189` code list.
 *
 * @example
 * ```ts
 * const code: AllowanceReasonCode = '41';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
 */
export type AllowanceReasonCode = (typeof ALLOWANCE_REASON_CODES)[number];

const ALLOWANCE_REASON_CODE_SET: ReadonlySet<string> = new Set(ALLOWANCE_REASON_CODES);

/**
 * Whether a string is one of the 19 `UNCL5189` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link AllowanceReasonCode}.
 * @example
 * ```ts
 * isAllowanceReasonCode('41'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
 */
export function isAllowanceReasonCode(value: string): value is AllowanceReasonCode {
  return ALLOWANCE_REASON_CODE_SET.has(value);
}

/**
 * The `UNCL5189` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * allowanceReasonCodeList.codes.length; // 19
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
 */
export const allowanceReasonCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: ALLOWANCE_REASON_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/',
  id: 'UNCL5189',
  title: 'Allowance reason codes (UNCL5189 subset)',
  version: 'D.16B',
};
