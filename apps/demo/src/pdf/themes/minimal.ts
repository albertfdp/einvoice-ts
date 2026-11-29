import type { InvoiceTheme } from '@/pdf/theme/types';

import { professionalTheme } from '@/lib/pdf-themes/professional';
import { defaultLabels } from '@/pdf/theme/labels';

/** Sans-serif and grey, stacked parties, a compact three-column table, only what pays the bill. */
export const minimalInvoiceTheme: InvoiceTheme = {
  content: {
    allowancesCharges: false,
    attachments: false,
    delivery: false,
    footerText: false,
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
    party: { address: true, companyId: false, contact: false, endpointId: false, vatId: true },
    payee: false,
    payment: { account: true, bic: false, means: false, reference: false, terms: true },
    references: {
      accountingCost: false,
      buyer: true,
      contract: false,
      despatchReceipt: false,
      order: false,
      precedingInvoice: false,
      project: false,
      tender: false,
    },
    taxRepresentative: false,
    vatBreakdown: { exemptionReasons: false, show: false },
  },
  description: 'Sans-serif, stacked parties, a compact table and no identifiers.',
  id: 'minimal',
  labels: {
    ...defaultLabels,
    columns: { ...defaultLabels.columns, net: 'Amount', quantity: 'Qty' },
    sections: { ...defaultLabels.sections, buyer: 'Billed to', seller: 'Billed by' },
    totals: { ...defaultLabels.totals, payable: 'Total due' },
  },
  layout: {
    body: [
      {
        row: [
          { gap: 12, stack: ['seller', 'buyer'] },
          { gap: 0, stack: ['meta', 'references'], width: 180 },
        ],
      },
      'lines',
      {
        gap: 32,
        row: [
          { gap: 12, stack: ['payment', 'notes'] },
          { section: 'totals', width: 200 },
        ],
      },
    ],
    footer: { pageNumbers: false, variant: 'simple' },
    header: { seller: 'none', variant: 'simple' },
    lines: {
      columns: [
        { id: 'item' },
        { align: 'right', id: 'quantity', width: 70 },
        { align: 'right', id: 'net', width: 90 },
      ],
      variant: 'compact',
    },
    page: { margin: 36, size: 'A4' },
    sectionGap: 16,
    tables: { variant: 'compact' },
    totals: { emphasizeAmountDue: true, style: 'plain' },
  },
  name: 'Minimal',
  tokens: {
    ...professionalTheme,
    colors: {
      ...professionalTheme.colors,
      border: '#e5e5e5',
      foreground: '#262626',
      mutedForeground: '#737373',
      primary: '#262626',
    },
    name: 'minimal',
    spacing: { ...professionalTheme.spacing, componentGap: 10, paragraphGap: 6, sectionGap: 16 },
    typography: {
      body: { fontFamily: 'Helvetica', fontSize: 10, lineHeight: 1.45 },
      heading: {
        fontFamily: 'Helvetica',
        fontSize: { h1: 24, h2: 18, h3: 15, h4: 13, h5: 11, h6: 10 },
        fontWeight: 600,
        lineHeight: 1.2,
      },
    },
  },
};
