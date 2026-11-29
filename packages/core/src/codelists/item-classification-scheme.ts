// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Item type identification code (UNCL7143): the 185 codes of the Peppol BIS Billing 3.0 code list
 * `UNCL7143`.
 *
 * @example
 * ```ts
 * import { ITEM_CLASSIFICATION_SCHEME_CODES } from '@einvoice-ts/core/codelists/item-classification-scheme';
 *
 * ITEM_CLASSIFICATION_SCHEME_CODES.includes('AA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
 */
export const ITEM_CLASSIFICATION_SCHEME_CODES = [
  'AA',
  'AB',
  'AC',
  'AD',
  'AE',
  'AF',
  'AG',
  'AH',
  'AI',
  'AJ',
  'AK',
  'AL',
  'AM',
  'AN',
  'AO',
  'AP',
  'AQ',
  'AR',
  'AS',
  'AT',
  'AU',
  'AV',
  'AW',
  'AX',
  'AY',
  'AZ',
  'BA',
  'BB',
  'BC',
  'BD',
  'BE',
  'BF',
  'BG',
  'BH',
  'BI',
  'BJ',
  'BK',
  'BL',
  'BM',
  'BN',
  'BO',
  'BP',
  'BQ',
  'BR',
  'BS',
  'BT',
  'BU',
  'BV',
  'BW',
  'BX',
  'BY',
  'BZ',
  'CC',
  'CG',
  'CL',
  'CR',
  'CV',
  'DR',
  'DW',
  'EC',
  'EF',
  'EMD',
  'EN',
  'FS',
  'GB',
  'GMN',
  'GN',
  'GS',
  'HS',
  'IB',
  'IN',
  'IS',
  'IT',
  'IZ',
  'MA',
  'MF',
  'MN',
  'MP',
  'NB',
  'ON',
  'PD',
  'PL',
  'PO',
  'PPI',
  'PV',
  'QS',
  'RC',
  'RN',
  'RU',
  'RY',
  'SA',
  'SG',
  'SK',
  'SN',
  'SRS',
  'SRT',
  'SRU',
  'SRV',
  'SRW',
  'SRX',
  'SRY',
  'SRZ',
  'SS',
  'SSA',
  'SSB',
  'SSC',
  'SSD',
  'SSE',
  'SSF',
  'SSG',
  'SSH',
  'SSI',
  'SSJ',
  'SSK',
  'SSL',
  'SSM',
  'SSN',
  'SSO',
  'SSP',
  'SSQ',
  'SSR',
  'SSS',
  'SST',
  'SSU',
  'SSV',
  'SSW',
  'SSX',
  'SSY',
  'SSZ',
  'ST',
  'STA',
  'STB',
  'STC',
  'STD',
  'STE',
  'STF',
  'STG',
  'STH',
  'STI',
  'STJ',
  'STK',
  'STL',
  'STM',
  'STN',
  'STO',
  'STP',
  'STQ',
  'STR',
  'STS',
  'STT',
  'STU',
  'STV',
  'STW',
  'STX',
  'STY',
  'STZ',
  'SUA',
  'SUB',
  'SUC',
  'SUD',
  'SUE',
  'SUF',
  'SUG',
  'SUH',
  'SUI',
  'SUJ',
  'SUK',
  'SUL',
  'SUM',
  'TG',
  'TSN',
  'TSO',
  'TSP',
  'TSQ',
  'TSR',
  'TSS',
  'TST',
  'TSU',
  'UA',
  'UP',
  'VN',
  'VP',
  'VS',
  'VX',
  'ZZZ',
] as const;

/**
 * One of the 185 codes of the `UNCL7143` code list.
 *
 * @example
 * ```ts
 * const code: ItemClassificationSchemeCode = 'AA';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
 */
export type ItemClassificationSchemeCode = (typeof ITEM_CLASSIFICATION_SCHEME_CODES)[number];

const ITEM_CLASSIFICATION_SCHEME_CODE_SET: ReadonlySet<string> = new Set(
  ITEM_CLASSIFICATION_SCHEME_CODES,
);

/**
 * Whether a string is one of the 185 `UNCL7143` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link ItemClassificationSchemeCode}.
 * @example
 * ```ts
 * isItemClassificationSchemeCode('AA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
 */
export function isItemClassificationSchemeCode(
  value: string,
): value is ItemClassificationSchemeCode {
  return ITEM_CLASSIFICATION_SCHEME_CODE_SET.has(value);
}

/**
 * The `UNCL7143` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * itemClassificationSchemeCodeList.codes.length; // 185
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
 */
export const itemClassificationSchemeCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: ITEM_CLASSIFICATION_SCHEME_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/',
  id: 'UNCL7143',
  title: 'Item type identification code (UNCL7143)',
  version: 'D.19A',
};
