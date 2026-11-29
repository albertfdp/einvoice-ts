import type { InvoiceTheme } from '@/pdf/theme/types';

import { professionalTheme } from '@/lib/pdf-themes/professional';
import { defaultLabels } from '@/pdf/theme/labels';

/** The original demo PDF: serif headings, parties side by side, the essentials of BIS 3. */
export const professionalInvoiceTheme: InvoiceTheme = {
  content: {
    allowancesCharges: false,
    attachments: false,
    delivery: false,
    footerText: true,
    lines: {
      allowancesCharges: false,
      classification: false,
      description: false,
      itemIdentifiers: false,
      note: false,
      orderLineReference: false,
      period: false,
    },
    meta: { currency: false, dueDate: true, invoicePeriod: false, taxPointDate: false },
    notes: true,
    party: { address: true, companyId: true, contact: true, endpointId: true, vatId: true },
    payee: false,
    payment: { account: true, bic: false, means: true, reference: true, terms: true },
    references: {
      accountingCost: false,
      buyer: true,
      contract: false,
      despatchReceipt: false,
      order: true,
      precedingInvoice: false,
      project: false,
      tender: false,
    },
    taxRepresentative: false,
    vatBreakdown: { exemptionReasons: true, show: true },
  },
  description: 'Serif headings, parties side by side, the essentials.',
  id: 'professional',
  labels: defaultLabels,
  layout: {
    body: [
      { row: ['seller', 'buyer', { gap: 0, stack: ['meta', 'references'], width: 170 }] },
      'lines',
      'vatBreakdown',
      { gap: 32, row: ['payment', { section: 'totals', width: 230 }] },
      'notes',
    ],
    footer: { pageNumbers: true, variant: 'minimal' },
    header: { seller: 'right', variant: 'minimal' },
    lines: {
      columns: [
        { id: 'index', width: 24 },
        { id: 'item' },
        { align: 'right', id: 'quantity', width: 70 },
        { align: 'right', id: 'unitPrice', width: 80 },
        { align: 'right', id: 'vat', width: 58 },
        { align: 'right', id: 'net', width: 90 },
      ],
      variant: 'line',
    },
    page: { margin: 44, size: 'A4' },
    sectionGap: 20,
    tables: { variant: 'line' },
    totals: { emphasizeAmountDue: false, style: 'divided' },
  },
  name: 'Professional',
  tokens: professionalTheme,
};
