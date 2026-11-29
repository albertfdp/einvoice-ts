import type { CreditNoteTypeCode } from '@einvoice-ts/core/codelists/credit-note-type';
import type { InvoiceTypeCode } from '@einvoice-ts/core/codelists/invoice-type';
import type { TaxCategoryCode } from '@einvoice-ts/core/codelists/tax-category';

// The generated code lists carry codes only. These are the human names the demo shows for the
// codes it offers in its selects; anything else is shown as the bare code.

export const INVOICE_TYPE_LABELS: Partial<Record<InvoiceTypeCode, string>> = {
  '326': 'Partial invoice',
  '380': 'Commercial invoice',
  '383': 'Debit note',
  '384': 'Corrected invoice',
  '386': 'Prepayment invoice',
  '389': 'Self-billed invoice',
  '393': 'Factored invoice',
};

export const CREDIT_NOTE_TYPE_LABELS: Partial<Record<CreditNoteTypeCode, string>> = {
  '381': 'Credit note',
  '396': 'Factored credit note',
};

export const VAT_CATEGORY_LABELS: Record<TaxCategoryCode, string> = {
  AE: 'Reverse charge',
  B: 'Transferred VAT (Italy)',
  E: 'Exempt from VAT',
  G: 'Export outside the EU',
  K: 'Intra-community supply',
  L: 'Canary Islands IGIC',
  M: 'Ceuta and Melilla IPSI',
  O: 'Not subject to VAT',
  S: 'Standard rate',
  Z: 'Zero rated',
};

export const PAYMENT_MEANS_LABELS: Readonly<Partial<Record<string, string>>> = {
  '1': 'Not defined',
  '10': 'In cash',
  '30': 'Credit transfer',
  '31': 'Debit transfer',
  '42': 'Payment to bank account',
  '48': 'Bank card',
  '49': 'Direct debit',
  '54': 'Credit card',
  '55': 'Debit card',
  '57': 'Standing agreement',
  '58': 'SEPA credit transfer',
  '59': 'SEPA direct debit',
  ZZZ: 'Mutually defined',
};

export const UNIT_LABELS: Readonly<Partial<Record<string, string>>> = {
  ANN: 'year',
  C62: 'unit',
  DAY: 'day',
  H87: 'piece',
  HUR: 'hour',
  KGM: 'kilogram',
  KWH: 'kilowatt hour',
  LTR: 'litre',
  MIN: 'minute',
  MON: 'month',
  MTK: 'square metre',
  MTR: 'metre',
  WEE: 'week',
};

export const EAS_LABELS: Readonly<Partial<Record<string, string>>> = {
  '0002': 'SIRENE (FR)',
  '0007': 'Organisationsnummer (SE)',
  '0088': 'Global Location Number (GLN)',
  '0106': 'KvK number (NL)',
  '0151': 'Australian Business Number',
  '0184': 'CVR number (DK)',
  '0190': 'OIN (NL)',
  '0192': 'Organisasjonsnummer (NO)',
  '0204': 'Leitweg-ID (DE)',
  '0208': 'Enterprise number (BE)',
  '0211': 'Partita IVA (IT)',
  '0216': 'OVT code (FI)',
  '9930': 'VAT number (DE)',
  '9944': 'VAT number (NL)',
  '9957': 'VAT number (FR)',
};

export const COMMON_CURRENCIES: readonly string[] = [
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'DKK',
  'NOK',
  'SEK',
  'ISK',
  'PLN',
  'CZK',
  'HUF',
  'RON',
  'AUD',
  'NZD',
  'SGD',
  'JPY',
];

const regionNames = new Intl.DisplayNames(['en'], { fallback: 'code', type: 'region' });
const currencyNames = new Intl.DisplayNames(['en'], { fallback: 'code', type: 'currency' });

/**
 * English name of an ISO 3166-1 alpha-2 code, or the code itself when unknown.
 *
 * @param code
 */
export function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    // Intl throws RangeError for strings that are not region codes at all.
    return code;
  }
}

/**
 * English name of an ISO 4217 code, or the code itself when unknown.
 *
 * @param code
 */
export function currencyName(code: string): string {
  try {
    return currencyNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * `code · label` when the code has a label, the bare code otherwise.
 *
 * @param labels
 * @param code
 */
export function withLabel(labels: Readonly<Partial<Record<string, string>>>, code: string): string {
  const label = labels[code];
  return label === undefined ? code : `${code} · ${label}`;
}
