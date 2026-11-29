import type { InvoicePdfView, PdfAllowanceCharge, PdfLine, PdfParty } from '@/pdf/to-pdf-view';

import type {
  InvoiceContent,
  InvoiceTheme,
  LayoutNode,
  LineColumn,
  LineColumnId,
  SectionId,
} from './types';

// Pure decisions about what a theme renders for a document: which sections, which columns, which
// labelled rows. Section components only lay these results out.

export interface KeyValueRow {
  readonly key: string;
  readonly value: string;
}

/** `layout.body` with the sections that render nothing for this document removed. */
export type ResolvedNode =
  | {
      readonly children: readonly ResolvedNode[];
      readonly gap?: number;
      readonly kind: 'row' | 'stack';
      readonly width?: number;
    }
  | { readonly kind: 'section'; readonly section: SectionId; readonly width?: number };

/**
 * The body layout for `view`: every section `content` turns off or the document has no data for is
 * dropped, and rows and stacks left empty go with it. Order, arrangement and widths are kept.
 */
export function resolveBody(theme: InvoiceTheme, view: InvoicePdfView): ResolvedNode[] {
  return theme.layout.body.flatMap((node) => resolveNode(node, theme, view));
}

function resolveNode(node: LayoutNode, theme: InvoiceTheme, view: InvoicePdfView): ResolvedNode[] {
  if (typeof node === 'string') node = { section: node };
  if ('section' in node) {
    return SECTION_HAS_CONTENT[node.section](theme, view)
      ? [{ kind: 'section', section: node.section, width: node.width }]
      : [];
  }
  const [kind, members] =
    'row' in node ? (['row', node.row] as const) : (['stack', node.stack] as const);
  const children = members.flatMap((child) => resolveNode(child, theme, view));
  return children.length === 0 ? [] : [{ children, gap: node.gap, kind, width: node.width }];
}

const SECTION_HAS_CONTENT: Readonly<
  Record<SectionId, (theme: InvoiceTheme, view: InvoicePdfView) => boolean>
> = {
  allowancesCharges: ({ content }, view) =>
    content.allowancesCharges && view.allowancesCharges.length > 0,
  attachments: ({ content }, view) => content.attachments && view.attachments.length > 0,
  buyer: (theme, view) => hasParty(theme, view.buyer),
  delivery: (theme, view) => theme.content.delivery && deliveryRows(theme, view).length > 0,
  lines: (_, view) => view.lines.length > 0,
  meta: (theme, view) => metaRows(theme, view).length > 0,
  notes: ({ content }, view) => content.notes && view.notes.length > 0,
  payee: (theme, view) => theme.content.payee && hasParty(theme, view.payee),
  payment: (theme, view) => paymentRows(theme, view).length > 0,
  references: (theme, view) => referenceRows(theme, view).length > 0,
  seller: (theme, view) => hasParty(theme, view.seller),
  taxRepresentative: (theme, view) =>
    theme.content.taxRepresentative && hasParty(theme, view.taxRepresentative),
  totals: (theme, view) => totalRows(theme, view).length > 0,
  vatBreakdown: ({ content }, view) => content.vatBreakdown.show && view.vat.length > 0,
};

function hasParty(theme: InvoiceTheme, party: PdfParty | undefined): boolean {
  return party !== undefined && (party.name !== undefined || partyLines(theme, party).length > 0);
}

const OPTIONAL_COLUMNS: Partial<
  Record<
    LineColumnId,
    {
      readonly enabled: (lines: InvoiceContent['lines']) => boolean;
      readonly value: (line: PdfLine) => string | undefined;
    }
  >
> = {
  period: { enabled: (lines) => lines.period, value: (line) => line.period },
  sellerItemId: { enabled: (lines) => lines.itemIdentifiers, value: (line) => line.sellerItemId },
};

/** The lines table columns: the layout's, minus optional columns that are off or empty. */
export function lineColumns(theme: InvoiceTheme, view: InvoicePdfView): readonly LineColumn[] {
  return theme.layout.lines.columns.filter((column) => {
    const optional = OPTIONAL_COLUMNS[column.id];
    if (!optional) return true;
    return (
      optional.enabled(theme.content.lines) &&
      view.lines.some((line) => optional.value(line) !== undefined)
    );
  });
}

const LINE_CELLS: Readonly<Record<LineColumnId, (line: PdfLine) => string | undefined>> = {
  index: (line) => line.id,
  item: (line) => line.name,
  net: (line) => line.net,
  period: (line) => line.period,
  quantity: (line) => line.quantity,
  sellerItemId: (line) => line.sellerItemId,
  unitPrice: (line) => line.price,
  vat: (line) => line.vat,
};

/** A lines table cell; a gap prints `labels.missing` so the columns stay aligned. */
export function lineCell(theme: InvoiceTheme, column: LineColumn, line: PdfLine): string {
  return LINE_CELLS[column.id](line) ?? theme.labels.missing;
}

/** The sub-lines printed under an item's name, skipping what one of `columns` already shows. */
export function lineDetails(
  theme: InvoiceTheme,
  line: PdfLine,
  columns: readonly LineColumn[],
): string[] {
  const on = theme.content.lines;
  const { fields } = theme.labels;
  const shown = new Set(columns.map((column) => column.id));
  return [
    on.description && line.description,
    on.itemIdentifiers &&
      !shown.has('sellerItemId') &&
      labelled(fields.sellerItemId, line.sellerItemId),
    on.itemIdentifiers && labelled(fields.buyerItemId, line.buyerItemId),
    on.itemIdentifiers && labelled(fields.standardItemId, line.standardItemId),
    ...(on.classification
      ? line.classifications.map((code) => labelled(fields.classification, code))
      : []),
    on.period && !shown.has('period') && labelled(fields.linePeriod, line.period),
    on.orderLineReference && labelled(fields.orderLine, line.orderLineReference),
    ...(on.allowancesCharges
      ? line.allowancesCharges.map((entry) => allowanceChargeText(theme, entry))
      : []),
    on.note && line.note,
  ].filter(isText);
}

/** A party's printed lines under its name: address, identifiers and contact, as toggled. */
export function partyLines(theme: InvoiceTheme, party: PdfParty): string[] {
  const on = theme.content.party;
  const { fields } = theme.labels;
  return [
    ...(on.address ? party.address : []),
    on.vatId && labelled(fields.vatId, party.vatId),
    on.companyId && labelled(fields.companyId, party.companyId),
    on.endpointId && labelled(fields.endpointId, party.endpointId),
    ...(on.contact ? party.contact : []),
  ].filter(isText);
}

/** Issue date, then the dates and period `content.meta` turns on. */
export function metaRows(theme: InvoiceTheme, view: InvoicePdfView): KeyValueRow[] {
  const on = theme.content.meta;
  const { fields } = theme.labels;
  return rows([
    [fields.issueDate, view.dates.issue, true],
    [fields.dueDate, view.dates.due, on.dueDate],
    [fields.taxPointDate, view.dates.taxPoint, on.taxPointDate],
    [fields.invoicePeriod, view.invoicePeriod, on.invoicePeriod],
    [fields.currency, view.currency, on.currency],
  ]);
}

export function referenceRows(theme: InvoiceTheme, view: InvoicePdfView): KeyValueRow[] {
  const on = theme.content.references;
  const { fields } = theme.labels;
  const { references } = view;
  return rows([
    [fields.buyerReference, references.buyer, on.buyer],
    [fields.order, references.order, on.order],
    [fields.salesOrder, references.salesOrder, on.order],
    [fields.contract, references.contract, on.contract],
    [fields.project, references.project, on.project],
    [fields.tender, references.originator, on.tender],
    ...references.precedingInvoices.map(
      (invoice) => [fields.precedingInvoice, invoice, on.precedingInvoice] as const,
    ),
    [fields.despatch, references.despatch, on.despatchReceipt],
    [fields.receipt, references.receipt, on.despatchReceipt],
    [fields.accountingCost, references.accountingCost, on.accountingCost],
  ]);
}

export function paymentRows(theme: InvoiceTheme, view: InvoicePdfView): KeyValueRow[] {
  const on = theme.content.payment;
  const { fields } = theme.labels;
  const { payment } = view;
  return rows([
    [fields.paymentMeans, payment.means, on.means],
    [fields.iban, payment.iban, on.account],
    [fields.accountName, payment.accountName, on.account],
    [fields.bic, payment.bic, on.bic],
    [fields.paymentReference, payment.reference, on.reference],
    [fields.terms, payment.terms, on.terms],
  ]);
}

export function deliveryRows(theme: InvoiceTheme, view: InvoicePdfView): KeyValueRow[] {
  const { fields } = theme.labels;
  const { delivery } = view;
  return rows([
    [fields.deliveryDate, delivery?.date, true],
    [fields.deliveryParty, delivery?.partyName, true],
    [fields.deliveryLocation, delivery?.locationId, true],
    [fields.deliveryAddress, delivery?.address.join(', '), true],
  ]);
}

/** Every total the document states, in the order they add up to the amount due. */
export function totalRows(theme: InvoiceTheme, view: InvoicePdfView): KeyValueRow[] {
  const labels = theme.labels.totals;
  const { totals } = view;
  return rows([
    [labels.net, totals.net, true],
    [labels.allowances, totals.allowances, true],
    [labels.charges, totals.charges, true],
    [labels.taxExclusive, totals.taxExclusive, true],
    [labels.tax, totals.tax, true],
    [labels.taxInclusive, totals.taxInclusive, true],
    [labels.prepaid, totals.prepaid, true],
    [labels.rounding, totals.rounding, true],
    [labels.payable, totals.payable, true],
  ]);
}

export interface VatCells {
  readonly category: string;
  readonly rate: string;
  readonly tax: string;
  readonly taxable: string;
}

/** VAT breakdown cells; the exemption reason follows the category when `content` turns it on. */
export function vatRows(theme: InvoiceTheme, view: InvoicePdfView): VatCells[] {
  const { missing } = theme.labels;
  return view.vat.map((row) => {
    const category = row.category ?? missing;
    const reason = theme.content.vatBreakdown.exemptionReasons && row.exemptionReason;
    return {
      category: reason ? `${category} (${reason})` : category,
      rate: row.rate ?? missing,
      tax: row.tax ?? missing,
      taxable: row.taxable ?? missing,
    };
  });
}

export interface AllowanceChargeCells {
  readonly amount: string;
  readonly kind: string;
  readonly reason: string;
  readonly vat: string;
}

export function allowanceChargeRows(
  theme: InvoiceTheme,
  view: InvoicePdfView,
): AllowanceChargeCells[] {
  const { allowanceKinds, missing } = theme.labels;
  return view.allowancesCharges.map((entry) => ({
    amount: entry.amount ?? missing,
    kind: allowanceKinds[entry.kind],
    reason: entry.reason ?? missing,
    vat: entry.vat ?? missing,
  }));
}

/** One printed line per attachment: identifier, description and file name or link. */
export function attachmentLines(view: InvoicePdfView): string[] {
  return view.attachments.map((attachment) =>
    [attachment.id, attachment.description, attachment.filename ?? attachment.uri]
      .filter(isText)
      .join(' · '),
  );
}

function allowanceChargeText(theme: InvoiceTheme, entry: PdfAllowanceCharge): string {
  const label = theme.labels.allowanceKinds[entry.kind];
  const detail = [entry.reason, entry.amount].filter(isText).join(' ');
  return detail ? `${label}: ${detail}` : label;
}

function labelled(label: string, value: string | undefined): string | undefined {
  return value === undefined ? undefined : `${label} ${value}`;
}

function rows(
  entries: readonly (readonly [key: string, value: string | undefined, enabled: boolean])[],
): KeyValueRow[] {
  return entries.flatMap(([key, value, enabled]) => (enabled && value ? [{ key, value }] : []));
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}
