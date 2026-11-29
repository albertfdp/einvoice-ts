import { describe, expect, it } from 'vitest';

import type { InvoiceContent, InvoiceTheme } from '@/pdf/theme/types';

import {
  lineCell,
  lineColumns,
  lineDetails,
  metaRows,
  partyLines,
  paymentRows,
  referenceRows,
  resolveBody,
  totalRows,
  vatRows,
} from '@/pdf/theme/select';
import { professionalInvoiceTheme as professional } from '@/pdf/themes/professional';
import { toPdfView } from '@/pdf/to-pdf-view';

import { richInvoice } from './fixtures';

const rich = toPdfView(richInvoice);

function withContent(theme: InvoiceTheme, content: Partial<InvoiceContent>): InvoiceTheme {
  return { ...theme, content: { ...theme.content, ...content } };
}

function withLayout(theme: InvoiceTheme, layout: Partial<InvoiceTheme['layout']>): InvoiceTheme {
  return { ...theme, layout: { ...theme.layout, ...layout } };
}

const allLineContent: InvoiceContent['lines'] = {
  allowancesCharges: true,
  classification: true,
  description: true,
  itemIdentifiers: true,
  note: true,
  orderLineReference: true,
  period: true,
};

describe('resolveBody', () => {
  it("keeps the layout's order, arrangement and widths", () => {
    expect(resolveBody(professional, rich)).toEqual([
      {
        children: [
          { kind: 'section', section: 'seller' },
          { kind: 'section', section: 'buyer' },
          {
            children: [
              { kind: 'section', section: 'meta' },
              { kind: 'section', section: 'references' },
            ],
            gap: 0,
            kind: 'stack',
            width: 170,
          },
        ],
        kind: 'row',
      },
      { kind: 'section', section: 'lines' },
      { kind: 'section', section: 'vatBreakdown' },
      {
        children: [
          { kind: 'section', section: 'payment' },
          { kind: 'section', section: 'totals', width: 230 },
        ],
        gap: 32,
        kind: 'row',
      },
      { kind: 'section', section: 'notes' },
    ]);
  });

  it('drops sections the content turns off', () => {
    const theme = withContent(professional, {
      notes: false,
      vatBreakdown: { exemptionReasons: true, show: false },
    });

    const sections = JSON.stringify(resolveBody(theme, rich));

    expect(sections).not.toContain('"notes"');
    expect(sections).not.toContain('"vatBreakdown"');
    expect(sections).toContain('"lines"');
  });

  it('drops sections a layout places but the document has no data for', () => {
    const theme = withLayout(professional, {
      body: ['delivery', 'attachments', 'payee', 'taxRepresentative', 'allowancesCharges', 'lines'],
    });
    const everything = withContent(theme, {
      allowancesCharges: true,
      attachments: true,
      delivery: true,
      payee: true,
      taxRepresentative: true,
    });

    expect(
      resolveBody(everything, toPdfView({ invoiceLine: [{ id: '1' }], kind: 'Invoice' })),
    ).toEqual([{ kind: 'section', section: 'lines' }]);
    expect(resolveBody(everything, rich)).toHaveLength(6);
  });

  it('removes rows and stacks that end up empty, and keeps the rest of a row', () => {
    const view = toPdfView({
      accountingSupplierParty: { party: { partyName: { name: 'Seller' } } },
      kind: 'Invoice',
    });

    expect(resolveBody(professional, view)).toEqual([
      { children: [{ kind: 'section', section: 'seller' }], kind: 'row' },
    ]);
    expect(resolveBody(professional, toPdfView({ kind: 'Invoice' }))).toEqual([]);
  });
});

describe('lineColumns', () => {
  const columns = [
    { id: 'index' },
    { id: 'item' },
    { id: 'sellerItemId', width: 60 },
    { id: 'period', width: 90 },
    { align: 'right', id: 'net', width: 90 },
  ] as const;
  const theme = withLayout(professional, { lines: { columns, variant: 'grid' } });

  it('keeps the columns in layout order with their widths and alignment', () => {
    expect(lineColumns(professional, rich).map((column) => column.id)).toEqual([
      'index',
      'item',
      'quantity',
      'unitPrice',
      'vat',
      'net',
    ]);
    expect(lineColumns(withContent(theme, { lines: allLineContent }), rich)).toEqual(columns);
  });

  it('drops identifier and period columns the content turns off', () => {
    expect(lineColumns(theme, rich).map((column) => column.id)).toEqual(['index', 'item', 'net']);
  });

  it('drops identifier and period columns no line has a value for', () => {
    const view = toPdfView({
      invoiceLine: [{ id: '1', item: { name: 'Plain' } }],
      kind: 'Invoice',
    });

    expect(
      lineColumns(withContent(theme, { lines: allLineContent }), view).map((column) => column.id),
    ).toEqual(['index', 'item', 'net']);
  });
});

describe('row builders', () => {
  it('labels party lines and honours the party toggles', () => {
    expect(partyLines(professional, rich.seller)).toEqual([
      'Keizersgracht 123',
      'Unit 4',
      '1017 AB Amsterdam',
      'Netherlands',
      'VAT NL123456789B01',
      'Company ID 12345678',
      'Peppol ID 0106:12345678',
      'billing@lumenlabs.example',
    ]);
    const minimalParty = withContent(professional, {
      party: { address: true, companyId: false, contact: false, endpointId: false, vatId: false },
    });
    expect(partyLines(minimalParty, rich.seller)).toEqual([
      'Keizersgracht 123',
      'Unit 4',
      '1017 AB Amsterdam',
      'Netherlands',
    ]);
  });

  it('labels meta, reference and payment rows and skips what is off or missing', () => {
    expect(metaRows(professional, rich)).toEqual([
      { key: 'Issue date', value: '2026-09-01' },
      { key: 'Due date', value: '2026-10-01' },
    ]);
    // The order toggle covers the order and the sales order.
    expect(referenceRows(professional, rich)).toEqual([
      { key: 'Buyer reference', value: 'PROJ-7731' },
      { key: 'Order reference', value: 'PO-4711' },
      { key: 'Sales order', value: 'SO-9001' },
    ]);
    expect(paymentRows(professional, rich).map((row) => row.key)).toEqual([
      'Payment means',
      'IBAN',
      'Account name',
      'Payment reference',
      'Terms',
    ]);
    expect(
      paymentRows(
        withContent(professional, { payment: { ...professional.content.payment, bic: true } }),
        rich,
      ),
    ).toContainEqual({
      key: 'BIC',
      value: 'ABNANL2A',
    });
    expect(metaRows(professional, toPdfView({ kind: 'Invoice' }))).toEqual([]);
  });

  it('lists every reference when all reference toggles are on', () => {
    const theme = withContent(professional, {
      meta: { currency: true, dueDate: true, invoicePeriod: true, taxPointDate: true },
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
    });

    expect(metaRows(theme, rich).map((row) => row.key)).toEqual([
      'Issue date',
      'Due date',
      'Tax point date',
      'Invoice period',
      'Currency',
    ]);
    expect(referenceRows(theme, rich)).toEqual([
      { key: 'Buyer reference', value: 'PROJ-7731' },
      { key: 'Order reference', value: 'PO-4711' },
      { key: 'Sales order', value: 'SO-9001' },
      { key: 'Contract', value: 'CON-2026-12' },
      { key: 'Project', value: 'PRJ-ALPHA' },
      { key: 'Tender or lot', value: 'TENDER-3' },
      { key: 'Preceding invoice', value: 'INV-2026-0031 (2026-08-01)' },
      { key: 'Despatch advice', value: 'DESP-88' },
      { key: 'Receipt advice', value: 'REC-12' },
      { key: 'Accounting cost', value: 'CC-4020' },
    ]);
  });

  it('prints line details under the item name, except what a column already shows', () => {
    const line = rich.lines[0];
    const theme = withContent(professional, { lines: allLineContent });

    expect(lineDetails(theme, line, lineColumns(professional, rich))).toEqual([
      'Senior consultant, on site',
      'Seller item ID SKU-1',
      'Buyer item ID BUY-551',
      'Standard ID 0160:05400000000011',
      'Classification STI 72222000',
      'Period 2026-08-01 – 2026-08-15',
      'Order line 10',
      expect.stringMatching(/^Allowance: Volume discount EUR\s100\.00$/),
      'Includes the discovery workshop',
    ]);
    const withColumns = withLayout(theme, {
      lines: { columns: [{ id: 'sellerItemId' }, { id: 'period' }], variant: 'line' },
    });
    expect(lineDetails(withColumns, line, lineColumns(withColumns, rich))).not.toContain(
      'Seller item ID SKU-1',
    );
    expect(lineDetails(professional, line, lineColumns(professional, rich))).toEqual([]);
  });

  it('fills line cells and prints the missing label for gaps', () => {
    const line = rich.lines[0];

    expect(lineCell(professional, { id: 'item' }, line)).toBe('Design sprint');
    expect(lineCell(professional, { id: 'index' }, line)).toBe('1');
    expect(lineCell(professional, { id: 'period' }, line)).toBe('2026-08-01 – 2026-08-15');
    expect(
      lineCell(professional, { id: 'unitPrice' }, { allowancesCharges: [], classifications: [] }),
    ).toBe('—');
  });

  it('labels totals in order and adds exemption reasons to VAT rows when on', () => {
    expect(totalRows(professional, rich).map((row) => row.key)).toEqual([
      'Net total',
      'Allowances',
      'Charges',
      'Total without VAT',
      'VAT',
      'Total with VAT',
      'Paid in advance',
      'Amount due',
    ]);
    expect(vatRows(professional, rich)[1]).toMatchObject({
      category: 'E · Exempt from VAT (Exempt under Article 135(1)(i))',
      rate: '0%',
    });
    const noReasons = withContent(professional, {
      vatBreakdown: { exemptionReasons: false, show: true },
    });
    expect(vatRows(noReasons, rich)[1]?.category).toBe('E · Exempt from VAT');
  });
});
