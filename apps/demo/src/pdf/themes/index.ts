import type { InvoiceTheme } from '@/pdf/theme/types';

import { detailedInvoiceTheme } from './detailed';
import { minimalInvoiceTheme } from './minimal';
import { professionalInvoiceTheme } from './professional';

/** The built-in PDF themes, in the order the theme selector lists them. */
export const invoiceThemes: readonly InvoiceTheme[] = [
  professionalInvoiceTheme,
  minimalInvoiceTheme,
  detailedInvoiceTheme,
];

export const DEFAULT_INVOICE_THEME: InvoiceTheme = professionalInvoiceTheme;

/** The built-in theme with `id`, or the default theme when there is none. */
export function getInvoiceTheme(id: string): InvoiceTheme {
  return invoiceThemes.find((theme) => theme.id === id) ?? DEFAULT_INVOICE_THEME;
}
