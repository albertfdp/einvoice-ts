// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Electronic Address Scheme (EAS): the 83 codes of the Peppol BIS Billing 3.0 code list `eas`.
 *
 * @example
 * ```ts
 * import { EAS_CODES } from '@einvoice-ts/core/codelists/eas';
 *
 * EAS_CODES.includes('0002'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
 */
export const EAS_CODES = [
  '0002',
  '0007',
  '0009',
  '0060',
  '0088',
  '0096',
  '0097',
  '0106',
  '0130',
  '0135',
  '0142',
  '0151',
  '0158',
  '0183',
  '0184',
  '0188',
  '0190',
  '0191',
  '0192',
  '0195',
  '0196',
  '0198',
  '0199',
  '0200',
  '0201',
  '0204',
  '0208',
  '0209',
  '0210',
  '0211',
  '0216',
  '0218',
  '0221',
  '0225',
  '0230',
  '0235',
  '0240',
  '0242',
  '0244',
  '0245',
  '0246',
  '0248',
  '9910',
  '9913',
  '9914',
  '9915',
  '9918',
  '9919',
  '9920',
  '9922',
  '9923',
  '9924',
  '9925',
  '9926',
  '9927',
  '9928',
  '9929',
  '9930',
  '9931',
  '9932',
  '9933',
  '9934',
  '9935',
  '9936',
  '9937',
  '9938',
  '9939',
  '9940',
  '9941',
  '9942',
  '9943',
  '9944',
  '9945',
  '9946',
  '9947',
  '9948',
  '9949',
  '9950',
  '9951',
  '9952',
  '9953',
  '9957',
  '9959',
] as const;

/**
 * One of the 83 codes of the `eas` code list.
 *
 * @example
 * ```ts
 * const code: EasCode = '0002';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
 */
export type EasCode = (typeof EAS_CODES)[number];

const EAS_CODE_SET: ReadonlySet<string> = new Set(EAS_CODES);

/**
 * Whether a string is one of the 83 `eas` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link EasCode}.
 * @example
 * ```ts
 * isEasCode('0002'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
 */
export function isEasCode(value: string): value is EasCode {
  return EAS_CODE_SET.has(value);
}

/**
 * The `eas` code list as data: identifier, version, agency, title, codes and the link to its page
 * in the Peppol documentation.
 *
 * @example
 * ```ts
 * easCodeList.codes.length; // 83
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
 */
export const easCodeList: CodeList = {
  agency: 'CEF',
  codes: EAS_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/',
  id: 'eas',
  title: 'Electronic Address Scheme (EAS)',
};
