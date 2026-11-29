import type { InvoiceTheme } from '@/pdf/theme/types';

import { professionalTheme } from '@/lib/pdf-themes/professional';
import { defaultLabels } from '@/pdf/theme/labels';

/** Blue accents and every BIS 3 detail: references, delivery, payment account, line data, files. */
export const detailedInvoiceTheme: InvoiceTheme = {
  content: {
    allowancesCharges: true,
    attachments: true,
    delivery: true,
    footerText: true,
    lines: {
      allowancesCharges: true,
      classification: true,
      description: true,
      itemIdentifiers: true,
      note: true,
      orderLineReference: true,
      period: true,
    },
    meta: { currency: true, dueDate: true, invoicePeriod: true, taxPointDate: true },
    notes: true,
    party: { address: true, companyId: true, contact: true, endpointId: true, vatId: true },
    payee: true,
    payment: { account: true, bic: true, means: true, reference: true, terms: true },
    references: {
      accountingCost: true,
      buyer: true,
      contract: true,
      despatchReceipt: true,
      order: true,
      precedingInvoice: true,
      project: true,
      tender: true,
    },
    taxRepresentative: true,
    vatBreakdown: { exemptionReasons: true, show: true },
  },
  description: 'Every reference, payment account, line period and attachment.',
  id: 'detailed',
  labels: {
    ...defaultLabels,
    columns: { ...defaultLabels.columns, quantity: 'Qty', sellerItemId: 'Item no.' },
    sections: {
      ...defaultLabels.sections,
      buyer: 'Customer',
      meta: 'Document',
      references: 'References',
      seller: 'Supplier',
    },
  },
  layout: {
    body: [
      { row: ['seller', 'buyer', 'payee'] },
      { row: ['meta', 'references'] },
      { row: ['delivery', 'taxRepresentative'] },
      'lines',
      'allowancesCharges',
      { gap: 32, row: ['payment', { section: 'totals', width: 220 }] },
      'vatBreakdown',
      { row: ['attachments', 'notes'] },
    ],
    footer: { pageNumbers: true, variant: 'branded' },
    header: { seller: 'left', variant: 'simple' },
    lines: {
      // Line periods print under the item name: a period column leaves too little room on A4.
      columns: [
        { id: 'index', width: 20 },
        { id: 'item' },
        { id: 'sellerItemId', width: 62 },
        { align: 'right', id: 'quantity', width: 58 },
        { align: 'right', id: 'unitPrice', width: 80 },
        { align: 'right', id: 'vat', width: 58 },
        { align: 'right', id: 'net', width: 90 },
      ],
      variant: 'primary-header',
    },
    page: { margin: { bottom: 48, left: 36, right: 36, top: 40 }, size: 'A4' },
    sectionGap: 16,
    tables: { variant: 'grid' },
    totals: { emphasizeAmountDue: true, style: 'boxed' },
  },
  name: 'Detailed',
  tokens: {
    ...professionalTheme,
    colors: {
      ...professionalTheme.colors,
      accent: '#1d4ed8',
      border: '#cbd5e1',
      foreground: '#0f172a',
      muted: '#eff6ff',
      mutedForeground: '#475569',
      primary: '#1d4ed8',
    },
    name: 'detailed',
    spacing: { ...professionalTheme.spacing, sectionGap: 16 },
    typography: {
      body: { fontFamily: 'Helvetica', fontSize: 10, lineHeight: 1.4 },
      heading: { ...professionalTheme.typography.heading, fontFamily: 'Helvetica' },
    },
  },
};
