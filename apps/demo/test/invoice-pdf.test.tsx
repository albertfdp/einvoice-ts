import type { UncheckedDocument } from '@einvoice-ts/core';

import { renderDocument } from '@formepdf/core';
import { describe, expect, it } from 'vitest';

import type { InvoiceContent, InvoiceTheme, LayoutNode, SectionId } from '@/pdf/theme/types';

import { inspectXml } from '@/inspect/inspect-xml';
import { brokenSampleXml, validSampleXml } from '@/inspect/samples';
import { InvoicePdf } from '@/pdf/invoice-pdf';
import { invoiceThemes } from '@/pdf/themes';
import { toPdfView } from '@/pdf/to-pdf-view';

import { richInvoice, sampleCreditNote } from './fixtures';
import { pdfText } from './pdf-text';

function parsed(xml: string): UncheckedDocument {
  const result = inspectXml(xml);
  if (result.status !== 'parsed') throw new Error(result.message);
  return result.document;
}

const documents: readonly (readonly [string, () => UncheckedDocument])[] = [
  ['the valid sample', () => parsed(validSampleXml())],
  ['the broken sample', () => parsed(brokenSampleXml())],
  ['a rich invoice', () => richInvoice],
  ['a credit note', () => sampleCreditNote],
  ['an empty document', () => ({ kind: 'Invoice' })],
];

function textOf(theme: InvoiceTheme, document: UncheckedDocument): string[] {
  return pdfText(<InvoicePdf theme={theme} view={toPdfView(document)} />);
}

/** Every section a layout places anywhere in its body. */
function placedSections(nodes: readonly LayoutNode[]): Set<SectionId> {
  return new Set(
    nodes.flatMap((node): SectionId[] => {
      if (typeof node === 'string') return [node];
      if ('section' in node) return [node.section];
      return [...placedSections('row' in node ? node.row : node.stack)];
    }),
  );
}

type ContentPath = string;

function getToggle(content: InvoiceContent, path: ContentPath): boolean {
  return Boolean(
    path
      .split('.')
      .reduce<unknown>((value, key) => (value as Record<string, unknown>)[key], content),
  );
}

function setToggle(content: InvoiceContent, path: ContentPath, value: boolean): InvoiceContent {
  const [head, tail] = path.split('.') as [keyof InvoiceContent, string | undefined];
  if (tail === undefined) return { ...content, [head]: value };
  return { ...content, [head]: { ...(content[head] as object), [tail]: value } };
}

interface Toggle {
  readonly path: ContentPath;
  /** Other toggles that must be on too. */
  readonly requires?: readonly ContentPath[];
  /** The section the text lives in; the footer is always placed. */
  readonly section?: SectionId;
  readonly text: string;
}

// Each text occurs only once in the rich invoice, in the place its toggle controls.
const TOGGLES: readonly Toggle[] = [
  { path: 'party.endpointId', section: 'seller', text: 'Peppol ID 0106:12345678' },
  { path: 'meta.dueDate', section: 'meta', text: '2026-10-01' },
  { path: 'meta.taxPointDate', section: 'meta', text: '2026-08-30' },
  { path: 'references.buyer', section: 'references', text: 'PROJ-7731' },
  { path: 'references.order', section: 'references', text: 'PO-4711' },
  { path: 'references.contract', section: 'references', text: 'CON-2026-12' },
  {
    path: 'references.precedingInvoice',
    section: 'references',
    text: 'INV-2026-0031 (2026-08-01)',
  },
  { path: 'lines.itemIdentifiers', section: 'lines', text: 'BUY-551' },
  { path: 'lines.classification', section: 'lines', text: 'STI 72222000' },
  { path: 'lines.period', section: 'lines', text: '2026-08-01 – 2026-08-15' },
  { path: 'lines.note', section: 'lines', text: 'Includes the discovery workshop' },
  { path: 'notes', section: 'notes', text: 'Work performed on site in Antwerp.' },
  { path: 'payment.means', section: 'payment', text: '58 · SEPA credit transfer' },
  { path: 'payment.account', section: 'payment', text: 'NL91ABNA0417164300' },
  { path: 'payment.bic', section: 'payment', text: 'ABNANL2A' },
  {
    path: 'payment.terms',
    section: 'payment',
    text: 'Payment within 30 days of the invoice date.',
  },
  { path: 'delivery', section: 'delivery', text: 'Brabant Warehouse' },
  {
    path: 'vatBreakdown.exemptionReasons',
    requires: ['vatBreakdown.show'],
    section: 'vatBreakdown',
    text: 'Exempt under Article 135(1)(i)',
  },
  { path: 'allowancesCharges', section: 'allowancesCharges', text: 'Loyalty discount' },
  { path: 'attachments', section: 'attachments', text: 'timesheet-august.pdf' },
  { path: 'taxRepresentative', section: 'taxRepresentative', text: 'Fiscal Rep Benelux BV' },
  { path: 'payee', section: 'payee', text: 'Factoring Partners NV' },
  { path: 'footerText', text: 'Peppol BIS Billing 3.0' },
];

describe.each(invoiceThemes)('InvoicePdf with the $name theme', (theme) => {
  it.each(documents)('renders %s to a PDF with Forme', async (_, document) => {
    const bytes = await renderDocument(<InvoicePdf theme={theme} view={toPdfView(document())} />);

    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
  });

  it.each(documents)('prints no undefined, NaN or empty text for %s', (_, document) => {
    const text = textOf(theme, document());

    expect(text.join('\n')).not.toMatch(/undefined|NaN|\[object /);
    expect(text).not.toContain('');
  });

  it.each(TOGGLES)(
    'prints "$text" exactly when $path is on and its section is placed',
    (toggle) => {
      const placed =
        toggle.section === undefined || placedSections(theme.layout.body).has(toggle.section);
      const required = (toggle.requires ?? []).every((path) => getToggle(theme.content, path));

      for (const on of [true, false]) {
        const variant = { ...theme, content: setToggle(theme.content, toggle.path, on) };
        const printed = textOf(variant, richInvoice).some((text) => text.includes(toggle.text));

        expect(printed).toBe(on && placed && required);
      }
    },
  );

  it('prints its own labels', () => {
    const renamed: InvoiceTheme = {
      ...theme,
      labels: {
        ...theme.labels,
        sections: { ...theme.labels.sections, buyer: 'Invoice addressed to' },
        title: { ...theme.labels.title, Invoice: 'Tax invoice' },
      },
    };

    const text = textOf(renamed, richInvoice);

    expect(text).toContain('Invoice addressed to');
    expect(text).toContain('Tax invoice');
  });
});

describe('the built-in themes', () => {
  it('differ in layout and content', () => {
    const [professional, minimal, detailed] = ['professional', 'minimal', 'detailed'].map((id) =>
      invoiceThemes.find((theme) => theme.id === id)!,
    ) as [InvoiceTheme, InvoiceTheme, InvoiceTheme];
    const text = (theme: InvoiceTheme) => textOf(theme, richInvoice).join('\n');

    expect(text(professional)).toContain('Peppol ID 0106:12345678');
    expect(text(minimal)).not.toContain('SKU-1');
    expect(text(minimal)).not.toContain('Peppol ID');
    expect(text(detailed)).toContain('ABNANL2A');
    expect(text(detailed)).toContain('timesheet-august.pdf');
    expect(text(detailed)).toContain('2026-08-01 – 2026-08-15');
    expect(text(detailed)).toContain('Exempt under Article 135(1)(i)');
    expect(text(detailed)).toContain('CON-2026-12');
  });
});
