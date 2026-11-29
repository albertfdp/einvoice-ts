// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { CodeList } from './code-list';

/**
 * Payment means code (UNCL4461): the 84 codes of the Peppol BIS Billing 3.0 code list `UNCL4461`.
 *
 * @example
 * ```ts
 * import { PAYMENT_MEANS_CODES } from '@einvoice-ts/core/codelists/payment-means';
 *
 * PAYMENT_MEANS_CODES.includes('1'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
 */
export const PAYMENT_MEANS_CODES = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
  '27',
  '28',
  '29',
  '30',
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '38',
  '39',
  '40',
  '41',
  '42',
  '43',
  '44',
  '45',
  '46',
  '47',
  '48',
  '49',
  '50',
  '51',
  '52',
  '53',
  '54',
  '55',
  '56',
  '57',
  '58',
  '59',
  '60',
  '61',
  '62',
  '63',
  '64',
  '65',
  '66',
  '67',
  '68',
  '69',
  '70',
  '74',
  '75',
  '76',
  '77',
  '78',
  '91',
  '92',
  '93',
  '94',
  '95',
  '96',
  '97',
  '98',
  'ZZZ',
] as const;

/**
 * One of the 84 codes of the `UNCL4461` code list.
 *
 * @example
 * ```ts
 * const code: PaymentMeansCode = '1';
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
 */
export type PaymentMeansCode = (typeof PAYMENT_MEANS_CODES)[number];

const PAYMENT_MEANS_CODE_SET: ReadonlySet<string> = new Set(PAYMENT_MEANS_CODES);

/**
 * Whether a string is one of the 84 `UNCL4461` codes.
 *
 * @param value - The string to check.
 * @returns `true` when `value` is a code of the list, narrowing it to {@link PaymentMeansCode}.
 * @example
 * ```ts
 * isPaymentMeansCode('1'); // true
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
 */
export function isPaymentMeansCode(value: string): value is PaymentMeansCode {
  return PAYMENT_MEANS_CODE_SET.has(value);
}

/**
 * The `UNCL4461` code list as data: identifier, version, agency, title, codes and the link to its
 * page in the Peppol documentation.
 *
 * @example
 * ```ts
 * paymentMeansCodeList.codes.length; // 84
 * ```
 * @see https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
 */
export const paymentMeansCodeList: CodeList = {
  agency: 'UN/CEFACT',
  codes: PAYMENT_MEANS_CODES,
  docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/',
  id: 'UNCL4461',
  title: 'Payment means code (UNCL4461)',
  version: 'D.16B',
};
