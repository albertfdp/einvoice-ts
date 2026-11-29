// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Mime code (subset of IANA code list): the 6 codes of the Peppol BIS Billing 3.0 code list
 * `MimeCode`.
 *
 * @example
 * ```ts
 * import { MIME_CODES } from '@einvoice-ts/core/codelists/mime';
 *
 * MIME_CODES.includes('application/pdf'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
 */
export const MIME_CODES = [
  'application/pdf',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'text/csv',
] as const;

/**
 * One of the 6 codes of the `MimeCode` code list.
 *
 * @example
 * ```ts
 * const code: MimeCode = 'application/pdf';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
 */
export type MimeCode = (typeof MIME_CODES)[number];

const MIME_CODE_SET: ReadonlySet<string> = new Set(MIME_CODES);

/**
 * Whether a string is one of the 6 `MimeCode` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link MimeCode}.
 * @example
 * ```ts
 * isMimeCode('application/pdf'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
 */
export function isMimeCode(value: string): value is MimeCode {
  return MIME_CODE_SET.has(value);
}

/**
 * The `MimeCode` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * mimeCodeList.codes.length; // 6
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
 */
export const mimeCodeList: CodeList = {
  agency: 'IANA',
  codes: MIME_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/',
  id: 'MimeCode',
  title: 'Mime code (subset of IANA code list)',
  version: '1.0',
};
