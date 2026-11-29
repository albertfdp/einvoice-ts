// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * SEPA indicator: the 1 codes of the Peppol BIS Billing 3.0 code list `SEPA`.
 *
 * @example
 * ```ts
 * import { SEPA_CODES } from '@einvoice-ts/core/codelists/sepa';
 *
 * SEPA_CODES.includes('SEPA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
 */
export const SEPA_CODES = ['SEPA'] as const;

/**
 * One of the 1 codes of the `SEPA` code list.
 *
 * @example
 * ```ts
 * const code: SepaCode = 'SEPA';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
 */
export type SepaCode = (typeof SEPA_CODES)[number];

const SEPA_CODE_SET: ReadonlySet<string> = new Set(SEPA_CODES);

/**
 * Whether a string is one of the 1 `SEPA` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link SepaCode}.
 * @example
 * ```ts
 * isSepaCode('SEPA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
 */
export function isSepaCode(value: string): value is SepaCode {
  return SEPA_CODE_SET.has(value);
}

/**
 * The `SEPA` code list as data: identifier, version, agency, title, codes and the link to its page
 * in the Peppol documentation.
 *
 * @example
 * ```ts
 * sepaCodeList.codes.length; // 1
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
 */
export const sepaCodeList: CodeList = {
  agency: 'OpenPEPPOL',
  codes: SEPA_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/',
  id: 'SEPA',
  title: 'SEPA indicator',
  version: '1.0',
};
