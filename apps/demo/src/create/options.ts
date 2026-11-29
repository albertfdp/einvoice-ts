import { COUNTRY_CODES } from '@einvoice-ts/core/codelists/country';
import { EAS_CODES } from '@einvoice-ts/core/codelists/eas';

import {
  COMMON_CURRENCIES,
  countryName,
  currencyName,
  EAS_LABELS,
  INVOICE_TYPE_LABELS,
  PAYMENT_MEANS_LABELS,
  UNIT_LABELS,
  VAT_CATEGORY_LABELS,
  withLabel,
} from '@/lib/labels';

export interface Option {
  readonly label: string;
  readonly value: string;
}

function labelled(labels: Readonly<Partial<Record<string, string>>>): Option[] {
  return Object.keys(labels).map((value) => ({ label: withLabel(labels, value), value }));
}

export const countryOptions: readonly Option[] = COUNTRY_CODES.map((value) => ({
  label: `${countryName(value)} (${value})`,
  value,
})).sort((a, b) => a.label.localeCompare(b.label));

export const currencyOptions: readonly Option[] = COMMON_CURRENCIES.map((value) => ({
  label: `${value} · ${currencyName(value)}`,
  value,
}));

export const easOptions: readonly Option[] = EAS_CODES.map((value) => ({
  label: withLabel(EAS_LABELS, value),
  value,
}));

export const invoiceTypeOptions: readonly Option[] = labelled(INVOICE_TYPE_LABELS);
export const paymentMeansOptions: readonly Option[] = labelled(PAYMENT_MEANS_LABELS);
export const unitOptions: readonly Option[] = labelled(UNIT_LABELS);

// The categories a typical EU invoice uses; L, M and B are regional and left out of the select.
export const vatCategoryOptions: readonly Option[] = (
  ['S', 'Z', 'E', 'AE', 'K', 'G', 'O'] as const
).map((value) => ({ label: withLabel(VAT_CATEGORY_LABELS, value), value }));
