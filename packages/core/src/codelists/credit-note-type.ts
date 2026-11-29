// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Credit note type code (UNCL1001 subset): the 5 codes of the Peppol BIS Billing 3.0 code list
 * `UNCL1001-cn`.
 *
 * @example
 * ```ts
 * import { CREDIT_NOTE_TYPE_CODES } from '@einvoice-ts/core/codelists/credit-note-type';
 *
 * CREDIT_NOTE_TYPE_CODES.includes('81'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/
 */
export const CREDIT_NOTE_TYPE_CODES = ['81', '83', '381', '396', '532'] as const;

/**
 * One of the 5 codes of the `UNCL1001-cn` code list.
 *
 * @example
 * ```ts
 * const code: CreditNoteTypeCode = '81';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/
 */
export type CreditNoteTypeCode = (typeof CREDIT_NOTE_TYPE_CODES)[number];

const CREDIT_NOTE_TYPE_CODE_SET: ReadonlySet<string> = new Set(CREDIT_NOTE_TYPE_CODES);

/**
 * Whether a string is one of the 5 `UNCL1001-cn` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link CreditNoteTypeCode}.
 * @example
 * ```ts
 * isCreditNoteTypeCode('81'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/
 */
export function isCreditNoteTypeCode(value: string): value is CreditNoteTypeCode {
  return CREDIT_NOTE_TYPE_CODE_SET.has(value);
}

/**
 * The `UNCL1001-cn` code list as data: identifier, version, agency, title, codes and the link to
 * its page in the Peppol documentation.
 *
 * @example
 * ```ts
 * creditNoteTypeCodeList.codes.length; // 5
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/
 */
export const creditNoteTypeCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: CREDIT_NOTE_TYPE_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/',
  id: 'UNCL1001-cn',
  title: 'Credit note type code (UNCL1001 subset)',
  version: 'D.16B',
};
