// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * ISO 4217 Currency codes: the 179 codes of the Peppol BIS Billing 3.0 code list `ISO4217`.
 *
 * @example
 * ```ts
 * import { CURRENCY_CODES } from '@einvoice-ts/core/codelists/currency';
 *
 * CURRENCY_CODES.includes('AED'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
 */
export const CURRENCY_CODES = [
  'AED',
  'AFN',
  'ALL',
  'AMD',
  'ANG',
  'AOA',
  'ARS',
  'AUD',
  'AWG',
  'AZN',
  'BAM',
  'BBD',
  'BDT',
  'BGN',
  'BHD',
  'BIF',
  'BMD',
  'BND',
  'BOB',
  'BOV',
  'BRL',
  'BSD',
  'BTN',
  'BWP',
  'BYN',
  'BZD',
  'CAD',
  'CDF',
  'CHE',
  'CHF',
  'CHW',
  'CLF',
  'CLP',
  'CNY',
  'COP',
  'COU',
  'CRC',
  'CUP',
  'CVE',
  'CZK',
  'DJF',
  'DKK',
  'DOP',
  'DZD',
  'EGP',
  'ERN',
  'ETB',
  'EUR',
  'FJD',
  'FKP',
  'GBP',
  'GEL',
  'GHS',
  'GIP',
  'GMD',
  'GNF',
  'GTQ',
  'GYD',
  'HKD',
  'HNL',
  'HTG',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'IQD',
  'IRR',
  'ISK',
  'JMD',
  'JOD',
  'JPY',
  'KES',
  'KGS',
  'KHR',
  'KMF',
  'KPW',
  'KRW',
  'KWD',
  'KYD',
  'KZT',
  'LAK',
  'LBP',
  'LKR',
  'LRD',
  'LSL',
  'LYD',
  'MAD',
  'MDL',
  'MGA',
  'MKD',
  'MMK',
  'MNT',
  'MOP',
  'MRU',
  'MUR',
  'MVR',
  'MWK',
  'MXN',
  'MXV',
  'MYR',
  'MZN',
  'NAD',
  'NGN',
  'NIO',
  'NOK',
  'NPR',
  'NZD',
  'OMR',
  'PAB',
  'PEN',
  'PGK',
  'PHP',
  'PKR',
  'PLN',
  'PYG',
  'QAR',
  'RON',
  'RSD',
  'RUB',
  'RWF',
  'SAR',
  'SBD',
  'SCR',
  'SDG',
  'SEK',
  'SGD',
  'SHP',
  'SLE',
  'SOS',
  'SRD',
  'SSP',
  'STN',
  'SVC',
  'SYP',
  'SZL',
  'THB',
  'TJS',
  'TMT',
  'TND',
  'TOP',
  'TRY',
  'TTD',
  'TWD',
  'TZS',
  'UAH',
  'UGX',
  'USD',
  'USN',
  'UYI',
  'UYU',
  'UYW',
  'UZS',
  'VED',
  'VES',
  'VND',
  'VUV',
  'WST',
  'XAF',
  'XAG',
  'XAU',
  'XBA',
  'XBB',
  'XBC',
  'XBD',
  'XCD',
  'XDR',
  'XOF',
  'XPD',
  'XPF',
  'XPT',
  'XSU',
  'XTS',
  'XUA',
  'YER',
  'ZAR',
  'ZMW',
  'ZWG',
  'XXX',
  'CNH',
] as const;

/**
 * One of the 179 codes of the `ISO4217` code list.
 *
 * @example
 * ```ts
 * const code: CurrencyCode = 'AED';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
 */
export type CurrencyCode = (typeof CURRENCY_CODES)[number];

const CURRENCY_CODE_SET: ReadonlySet<string> = new Set(CURRENCY_CODES);

/**
 * Whether a string is one of the 179 `ISO4217` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link CurrencyCode}.
 * @example
 * ```ts
 * isCurrencyCode('AED'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
 */
export function isCurrencyCode(value: string): value is CurrencyCode {
  return CURRENCY_CODE_SET.has(value);
}

/**
 * The `ISO4217` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * currencyCodeList.codes.length; // 179
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
 */
export const currencyCodeList: CodeList = {
  agency: 'ISO',
  codes: CURRENCY_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/',
  id: 'ISO4217',
  title: 'ISO 4217 Currency codes',
  version: '2018-01-01',
};
