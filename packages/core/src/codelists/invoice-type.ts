// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Invoice type code (UNCL1001 subset): the 27 codes of the Peppol BIS Billing 3.0 code list
 * `UNCL1001-inv`.
 *
 * @example
 * ```ts
 * import { INVOICE_TYPE_CODES } from '@einvoice-ts/core/codelists/invoice-type';
 *
 * INVOICE_TYPE_CODES.includes('71'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
 */
export const INVOICE_TYPE_CODES = [
  '71',
  '80',
  '82',
  '84',
  '102',
  '218',
  '219',
  '326',
  '331',
  '380',
  '382',
  '383',
  '384',
  '386',
  '388',
  '389',
  '393',
  '395',
  '553',
  '575',
  '623',
  '780',
  '817',
  '870',
  '875',
  '876',
  '877',
] as const;

/**
 * One of the 27 codes of the `UNCL1001-inv` code list.
 *
 * @example
 * ```ts
 * const code: InvoiceTypeCode = '71';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
 */
export type InvoiceTypeCode = (typeof INVOICE_TYPE_CODES)[number];

const INVOICE_TYPE_CODE_SET: ReadonlySet<string> = new Set(INVOICE_TYPE_CODES);

/**
 * Whether a string is one of the 27 `UNCL1001-inv` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link InvoiceTypeCode}.
 * @example
 * ```ts
 * isInvoiceTypeCode('71'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
 */
export function isInvoiceTypeCode(value: string): value is InvoiceTypeCode {
  return INVOICE_TYPE_CODE_SET.has(value);
}

/**
 * The `UNCL1001-inv` code list as data: identifier, version, agency, title, codes and the link to
 * its page in the Peppol documentation.
 *
 * @example
 * ```ts
 * invoiceTypeCodeList.codes.length; // 27
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
 */
export const invoiceTypeCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: INVOICE_TYPE_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/',
  id: 'UNCL1001-inv',
  title: 'Invoice type code (UNCL1001 subset)',
  version: 'D.16B',
};
