import type { PageFooterVariant } from '@/components/pdf/page-footer/page-footer';
import type { TableVariant } from '@/components/pdf/table/table.types';
import type { PdfcnTheme } from '@/types/pdf-themes';

// Type-only imports: the theme modules load with the app, and must not pull in the Forme engine.

/** A block of the document body. Where it goes is `layout.body`; whether it shows is `content`. */
export type SectionId =
  | 'allowancesCharges'
  | 'attachments'
  | 'buyer'
  | 'delivery'
  | 'lines'
  | 'meta'
  | 'notes'
  | 'payee'
  | 'payment'
  | 'references'
  | 'seller'
  | 'taxRepresentative'
  | 'totals'
  | 'vatBreakdown';

/**
 * One node of the body layout. A bare section id takes the remaining width of its row; the object
 * forms set a fixed width, or arrange children side by side (`row`) or on top of each other
 * (`stack`). In a row whose flexible nodes have no content, fixed-width nodes keep to the right.
 */
export type LayoutNode =
  | SectionId
  | { readonly gap?: number; readonly row: readonly LayoutNode[]; readonly width?: number }
  | { readonly gap?: number; readonly stack: readonly LayoutNode[]; readonly width?: number }
  | { readonly section: SectionId; readonly width?: number };

export type LineColumnId =
  | 'index'
  | 'item'
  | 'net'
  | 'period'
  | 'quantity'
  | 'sellerItemId'
  | 'unitPrice'
  | 'vat';

export interface LineColumn {
  readonly align?: 'center' | 'left' | 'right';
  readonly id: LineColumnId;
  /** Points; a column without a width takes the remaining space. */
  readonly width?: number;
}

/**
 * Where the seller's name goes in the page header: `left` makes it the title (a letterhead, the
 * document title moves right), `right` prints it opposite the title. Only the two-sided header
 * variants have room for it.
 */
export type HeaderLayout =
  | { readonly seller: 'left' | 'none' | 'right'; readonly variant: 'minimal' | 'simple' }
  | { readonly seller: 'none'; readonly variant: 'branded' | 'centered' };

/** How the document is arranged: page, header, body order and arrangement, tables, footer. */
export interface InvoiceLayout {
  /** Top to bottom; section order and arrangement are data, not JSX. */
  readonly body: readonly LayoutNode[];
  readonly footer: {
    readonly pageNumbers: boolean;
    /**
     * Single-line footers only: Forme leaves too little room above the two-line `centered` and
     * `detailed` variants, so a full page runs into them.
     */
    readonly variant: Exclude<PageFooterVariant, 'centered' | 'detailed'>;
  };
  readonly header: HeaderLayout;
  readonly lines: { readonly columns: readonly LineColumn[]; readonly variant: TableVariant };
  readonly page: {
    readonly margin:
      | number
      | {
          readonly bottom: number;
          readonly left: number;
          readonly right: number;
          readonly top: number;
        };
    readonly size: 'A4' | 'Legal' | 'Letter';
  };
  /** Space between the top-level body nodes, and the default gap inside rows and stacks. */
  readonly sectionGap: number;
  /** The VAT breakdown and allowances/charges tables. */
  readonly tables: { readonly variant: TableVariant };
  readonly totals: {
    readonly emphasizeAmountDue: boolean;
    readonly style: 'boxed' | 'divided' | 'plain';
  };
}

/** What the document shows. A section or field that is off, or has no data, renders nothing. */
export interface InvoiceContent {
  readonly allowancesCharges: boolean;
  readonly attachments: boolean;
  readonly delivery: boolean;
  readonly footerText: boolean;
  readonly lines: {
    readonly allowancesCharges: boolean;
    readonly classification: boolean;
    readonly description: boolean;
    /** Seller, buyer and standard item identifiers. */
    readonly itemIdentifiers: boolean;
    readonly note: boolean;
    readonly orderLineReference: boolean;
    readonly period: boolean;
  };
  readonly meta: {
    readonly currency: boolean;
    readonly dueDate: boolean;
    readonly invoicePeriod: boolean;
    readonly taxPointDate: boolean;
  };
  readonly notes: boolean;
  readonly party: {
    readonly address: boolean;
    readonly companyId: boolean;
    readonly contact: boolean;
    readonly endpointId: boolean;
    readonly vatId: boolean;
  };
  readonly payee: boolean;
  readonly payment: {
    /** IBAN and account name. */
    readonly account: boolean;
    readonly bic: boolean;
    readonly means: boolean;
    readonly reference: boolean;
    readonly terms: boolean;
  };
  readonly references: {
    readonly accountingCost: boolean;
    readonly buyer: boolean;
    readonly contract: boolean;
    /** Despatch and receipt advice. */
    readonly despatchReceipt: boolean;
    /** Order and sales order. */
    readonly order: boolean;
    readonly precedingInvoice: boolean;
    readonly project: boolean;
    readonly tender: boolean;
  };
  readonly taxRepresentative: boolean;
  readonly vatBreakdown: { readonly exemptionReasons: boolean; readonly show: boolean };
}

/** Every display string the document prints. An empty section heading prints no heading. */
export interface InvoiceLabels {
  readonly allowanceColumns: {
    readonly amount: string;
    readonly kind: string;
    readonly reason: string;
    readonly vat: string;
  };
  readonly allowanceKinds: { readonly allowance: string; readonly charge: string };
  readonly columns: Readonly<Record<LineColumnId, string>>;
  readonly fields: {
    readonly accountingCost: string;
    readonly accountName: string;
    readonly bic: string;
    readonly buyerItemId: string;
    readonly buyerReference: string;
    readonly classification: string;
    readonly companyId: string;
    readonly contract: string;
    readonly currency: string;
    readonly deliveryAddress: string;
    readonly deliveryDate: string;
    readonly deliveryLocation: string;
    readonly deliveryParty: string;
    readonly despatch: string;
    readonly dueDate: string;
    readonly endpointId: string;
    readonly iban: string;
    readonly invoicePeriod: string;
    readonly issueDate: string;
    readonly linePeriod: string;
    readonly order: string;
    readonly orderLine: string;
    readonly paymentMeans: string;
    readonly paymentReference: string;
    readonly precedingInvoice: string;
    readonly project: string;
    readonly receipt: string;
    readonly salesOrder: string;
    readonly sellerItemId: string;
    readonly standardItemId: string;
    readonly taxPointDate: string;
    readonly tender: string;
    readonly terms: string;
    readonly vatId: string;
  };
  /** Printed in a table cell whose value the document lacks, so the columns stay aligned. */
  readonly missing: string;
  /** Forme expands `{{pageNumber}}` and `{{totalPages}}`. */
  readonly pageNumber: string;
  readonly sections: Readonly<Record<SectionId, string>>;
  readonly title: { readonly CreditNote: string; readonly Invoice: string };
  readonly totals: {
    readonly allowances: string;
    readonly charges: string;
    readonly net: string;
    readonly payable: string;
    readonly prepaid: string;
    readonly rounding: string;
    readonly tax: string;
    readonly taxExclusive: string;
    readonly taxInclusive: string;
  };
  readonly vatColumns: {
    readonly category: string;
    readonly rate: string;
    readonly tax: string;
    readonly taxable: string;
  };
}

/** A complete PDF theme: style tokens, layout, content and labels. */
export interface InvoiceTheme {
  readonly content: InvoiceContent;
  readonly description: string;
  readonly id: string;
  readonly labels: InvoiceLabels;
  readonly layout: InvoiceLayout;
  readonly name: string;
  /** pdfcn style tokens: colors, typography, spacing. */
  readonly tokens: PdfcnTheme;
}
