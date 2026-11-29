// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * VATEX code list: the 88 codes of the Peppol BIS Billing 3.0 code list `vatex`.
 *
 * @example
 * ```ts
 * import { VAT_EXEMPTION_REASON_CODES } from '@einvoice-ts/core/codelists/vat-exemption-reason';
 *
 * VAT_EXEMPTION_REASON_CODES.includes('VATEX-EU-79-C'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
 */
export const VAT_EXEMPTION_REASON_CODES = [
  'VATEX-EU-79-C',
  'VATEX-EU-132',
  'VATEX-EU-132-1A',
  'VATEX-EU-132-1B',
  'VATEX-EU-132-1C',
  'VATEX-EU-132-1D',
  'VATEX-EU-132-1E',
  'VATEX-EU-132-1F',
  'VATEX-EU-132-1G',
  'VATEX-EU-132-1H',
  'VATEX-EU-132-1I',
  'VATEX-EU-132-1J',
  'VATEX-EU-132-1K',
  'VATEX-EU-132-1L',
  'VATEX-EU-132-1M',
  'VATEX-EU-132-1N',
  'VATEX-EU-132-1O',
  'VATEX-EU-132-1P',
  'VATEX-EU-132-1Q',
  'VATEX-EU-135-1',
  'VATEX-EU-143',
  'VATEX-EU-143-1A',
  'VATEX-EU-143-1B',
  'VATEX-EU-143-1C',
  'VATEX-EU-143-1D',
  'VATEX-EU-143-1E',
  'VATEX-EU-143-1F',
  'VATEX-EU-143-1FA',
  'VATEX-EU-143-1G',
  'VATEX-EU-143-1H',
  'VATEX-EU-143-1I',
  'VATEX-EU-143-1J',
  'VATEX-EU-143-1K',
  'VATEX-EU-143-1L',
  'VATEX-EU-144',
  'VATEX-EU-146-1E',
  'VATEX-EU-148',
  'VATEX-EU-148-A',
  'VATEX-EU-148-B',
  'VATEX-EU-148-C',
  'VATEX-EU-148-D',
  'VATEX-EU-148-E',
  'VATEX-EU-148-F',
  'VATEX-EU-148-G',
  'VATEX-EU-151',
  'VATEX-EU-151-1A',
  'VATEX-EU-151-1AA',
  'VATEX-EU-151-1B',
  'VATEX-EU-151-1C',
  'VATEX-EU-151-1D',
  'VATEX-EU-151-1E',
  'VATEX-EU-153',
  'VATEX-EU-159',
  'VATEX-EU-309',
  'VATEX-EU-AE',
  'VATEX-EU-D',
  'VATEX-EU-F',
  'VATEX-EU-G',
  'VATEX-EU-I',
  'VATEX-EU-IC',
  'VATEX-EU-J',
  'VATEX-EU-O',
  'VATEX-FR-298SEXDECIESA',
  'VATEX-FR-AE',
  'VATEX-FR-CGI261-1',
  'VATEX-FR-CGI261-2',
  'VATEX-FR-CGI261-3',
  'VATEX-FR-CGI261-4',
  'VATEX-FR-CGI261-5',
  'VATEX-FR-CGI261-7',
  'VATEX-FR-CGI261-8',
  'VATEX-FR-CGI261A',
  'VATEX-FR-CGI261B',
  'VATEX-FR-CGI261C-1',
  'VATEX-FR-CGI261C-2',
  'VATEX-FR-CGI261C-3',
  'VATEX-FR-CGI261D-1',
  'VATEX-FR-CGI261D-1BIS',
  'VATEX-FR-CGI261D-2',
  'VATEX-FR-CGI261D-3',
  'VATEX-FR-CGI261D-4',
  'VATEX-FR-CGI261E-1',
  'VATEX-FR-CGI261E-2',
  'VATEX-FR-CGI275',
  'VATEX-FR-CGI277A',
  'VATEX-FR-CGI295',
  'VATEX-FR-CNWVAT',
  'VATEX-FR-FRANCHISE',
] as const;

/**
 * One of the 88 codes of the `vatex` code list.
 *
 * @example
 * ```ts
 * const code: VatExemptionReasonCode = 'VATEX-EU-79-C';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
 */
export type VatExemptionReasonCode = (typeof VAT_EXEMPTION_REASON_CODES)[number];

const VAT_EXEMPTION_REASON_CODE_SET: ReadonlySet<string> = new Set(VAT_EXEMPTION_REASON_CODES);

/**
 * Whether a string is one of the 88 `vatex` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link VatExemptionReasonCode}.
 * @example
 * ```ts
 * isVatExemptionReasonCode('VATEX-EU-79-C'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
 */
export function isVatExemptionReasonCode(value: string): value is VatExemptionReasonCode {
  return VAT_EXEMPTION_REASON_CODE_SET.has(value);
}

/**
 * The `vatex` code list as data: identifier, version, agency, title, codes and the link to its page
 * in the Peppol documentation.
 *
 * @example
 * ```ts
 * vatExemptionReasonCodeList.codes.length; // 88
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
 */
export const vatExemptionReasonCodeList: CodeList = {
  agency: 'CEF',
  codes: VAT_EXEMPTION_REASON_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/',
  id: 'vatex',
  title: 'VATEX code list',
};
