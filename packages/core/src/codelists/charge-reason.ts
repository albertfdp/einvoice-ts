// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Charge reason code (UNCL7161): the 178 codes of the Peppol BIS Billing 3.0 code list `UNCL7161`.
 *
 * @example
 * ```ts
 * import { CHARGE_REASON_CODES } from '@einvoice-ts/core/codelists/charge-reason';
 *
 * CHARGE_REASON_CODES.includes('AA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
 */
export const CHARGE_REASON_CODES = [
  'AA',
  'AAA',
  'AAC',
  'AAD',
  'AAE',
  'AAF',
  'AAH',
  'AAI',
  'AAS',
  'AAT',
  'AAV',
  'AAY',
  'AAZ',
  'ABA',
  'ABB',
  'ABC',
  'ABD',
  'ABF',
  'ABK',
  'ABL',
  'ABN',
  'ABR',
  'ABS',
  'ABT',
  'ABU',
  'ACF',
  'ACG',
  'ACH',
  'ACI',
  'ACJ',
  'ACK',
  'ACL',
  'ACM',
  'ACS',
  'ADC',
  'ADE',
  'ADJ',
  'ADK',
  'ADL',
  'ADM',
  'ADN',
  'ADO',
  'ADP',
  'ADQ',
  'ADR',
  'ADT',
  'ADW',
  'ADY',
  'ADZ',
  'AEA',
  'AEB',
  'AEC',
  'AED',
  'AEF',
  'AEH',
  'AEI',
  'AEJ',
  'AEK',
  'AEL',
  'AEM',
  'AEN',
  'AEO',
  'AEP',
  'AES',
  'AET',
  'AEU',
  'AEV',
  'AEW',
  'AEX',
  'AEY',
  'AEZ',
  'AJ',
  'AU',
  'CA',
  'CAB',
  'CAD',
  'CAE',
  'CAF',
  'CAI',
  'CAJ',
  'CAK',
  'CAL',
  'CAM',
  'CAN',
  'CAO',
  'CAP',
  'CAQ',
  'CAR',
  'CAS',
  'CAT',
  'CAU',
  'CAV',
  'CAW',
  'CAX',
  'CAY',
  'CAZ',
  'CD',
  'CG',
  'CS',
  'CT',
  'DAB',
  'DAC',
  'DAD',
  'DAF',
  'DAG',
  'DAH',
  'DAI',
  'DAJ',
  'DAK',
  'DAL',
  'DAM',
  'DAN',
  'DAO',
  'DAP',
  'DAQ',
  'DL',
  'EG',
  'EP',
  'ER',
  'FAA',
  'FAB',
  'FAC',
  'FC',
  'FH',
  'FI',
  'GAA',
  'HAA',
  'HD',
  'HH',
  'IAA',
  'IAB',
  'ID',
  'IF',
  'IR',
  'IS',
  'KO',
  'L1',
  'LA',
  'LAA',
  'LAB',
  'LF',
  'MAE',
  'MI',
  'ML',
  'NAA',
  'OA',
  'PA',
  'PAA',
  'PC',
  'PL',
  'PRV',
  'RAB',
  'RAC',
  'RAD',
  'RAF',
  'RE',
  'RF',
  'RH',
  'RV',
  'SA',
  'SAA',
  'SAD',
  'SAE',
  'SAI',
  'SG',
  'SH',
  'SM',
  'SU',
  'TAB',
  'TAC',
  'TT',
  'TV',
  'V1',
  'V2',
  'WH',
  'XAA',
  'YY',
  'ZZZ',
] as const;

/**
 * One of the 178 codes of the `UNCL7161` code list.
 *
 * @example
 * ```ts
 * const code: ChargeReasonCode = 'AA';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
 */
export type ChargeReasonCode = (typeof CHARGE_REASON_CODES)[number];

const CHARGE_REASON_CODE_SET: ReadonlySet<string> = new Set(CHARGE_REASON_CODES);

/**
 * Whether a string is one of the 178 `UNCL7161` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link ChargeReasonCode}.
 * @example
 * ```ts
 * isChargeReasonCode('AA'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
 */
export function isChargeReasonCode(value: string): value is ChargeReasonCode {
  return CHARGE_REASON_CODE_SET.has(value);
}

/**
 * The `UNCL7161` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * chargeReasonCodeList.codes.length; // 178
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
 */
export const chargeReasonCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: CHARGE_REASON_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/',
  id: 'UNCL7161',
  title: 'Charge reason code (UNCL7161)',
  version: 'D.16B',
};
