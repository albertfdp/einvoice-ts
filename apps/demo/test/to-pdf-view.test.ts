import type { UncheckedInvoice } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import { sampleValues } from '@/create/form-schema';
import { runPipeline } from '@/create/pipeline';
import { PDF_LINE_LIST_LIMIT, PDF_LIST_LIMIT, toPdfView } from '@/pdf/to-pdf-view';

import { EMBEDDED_ATTACHMENT_CONTENT, richInvoice, sampleCreditNote } from './fixtures';

function sampleInvoice() {
  const result = runPipeline(sampleValues);
  if (result.status !== 'ok') throw new Error(result.message);
  return result.invoice;
}

describe('toPdfView', () => {
  it('lays out a built invoice', () => {
    const view = toPdfView(sampleInvoice(), { footer: 'Valid' });

    expect(view).toMatchObject({
      buyer: { name: 'Atelier Brabant SRL' },
      currency: 'EUR',
      dates: { due: '2026-10-01', issue: '2026-09-01' },
      footer: 'Valid',
      kind: 'Invoice',
      number: 'INV-2026-0042',
      references: { buyer: 'PROJ-7731', order: 'PO-4711', precedingInvoices: [] },
    });
    expect(view.seller).toEqual({
      address: ['Keizersgracht 123', '1017 AB Amsterdam', 'Netherlands'],
      companyId: '12345678',
      contact: ['billing@lumenlabs.example'],
      endpointId: '0106:12345678',
      name: 'Lumen Labs BV',
      vatId: 'NL123456789B01',
    });
    expect(view.lines[0]).toEqual({
      allowancesCharges: [],
      classifications: [],
      id: '1',
      name: 'Design sprint',
      net: expect.stringMatching(/^EUR\s2,850\.00$/),
      price: expect.stringMatching(/^EUR\s950\.00$/),
      quantity: '3 day',
      vat: 'S 21%',
    });
    expect(view.vat).toEqual([
      {
        category: 'S · Standard rate',
        rate: '21%',
        tax: expect.stringMatching(/721\.98$/),
        taxable: expect.stringMatching(/3,438\.00$/),
      },
    ]);
    expect(view.totals.payable).toMatch(/^EUR\s4,159\.98$/);
    expect(view.payment).toEqual({
      accountName: 'Lumen Labs BV',
      iban: 'NL91ABNA0417164300',
      means: '58 · SEPA credit transfer',
      reference: 'INV-2026-0042',
      terms: 'Payment within 30 days of the invoice date.',
    });
    expect(view.notes).toEqual(['Thank you for your business.']);
    expect(view.attachments).toEqual([]);
    expect(view.delivery).toBeUndefined();
  });

  it('maps every field a theme can show', () => {
    const view = toPdfView(richInvoice);

    expect(view.dates).toEqual({ due: '2026-10-01', issue: '2026-09-01', taxPoint: '2026-08-30' });
    expect(view.invoicePeriod).toBe('2026-08-01 – 2026-08-31');
    expect(view.references).toEqual({
      accountingCost: 'CC-4020',
      buyer: 'PROJ-7731',
      contract: 'CON-2026-12',
      despatch: 'DESP-88',
      order: 'PO-4711',
      originator: 'TENDER-3',
      precedingInvoices: ['INV-2026-0031 (2026-08-01)'],
      project: 'PRJ-ALPHA',
      receipt: 'REC-12',
      salesOrder: 'SO-9001',
    });
    expect(view.seller.address).toEqual([
      'Keizersgracht 123',
      'Unit 4',
      '1017 AB Amsterdam',
      'Netherlands',
    ]);
    expect(view.buyer.contact).toEqual(['Anne Peeters', '+32 2 555 01 01', 'ap@atelier.example']);
    expect(view.payee).toEqual({
      address: [],
      companyId: '87654321',
      contact: [],
      name: 'Factoring Partners NV',
    });
    expect(view.taxRepresentative).toEqual({
      address: ['Coolsingel 1', 'Rotterdam', 'Netherlands'],
      contact: [],
      name: 'Fiscal Rep Benelux BV',
      vatId: 'NL999999999B01',
    });
    expect(view.delivery).toEqual({
      address: ['Kaai 7', '2000 Antwerp', 'Belgium'],
      date: '2026-08-28',
      locationId: '0088:5790000435951',
      partyName: 'Brabant Warehouse',
    });
    expect(view.payment).toMatchObject({ bic: 'ABNANL2A', reference: 'RF18539007547034' });
    expect(view.allowancesCharges).toEqual([
      {
        amount: expect.stringMatching(/^EUR\s50\.00$/),
        kind: 'allowance',
        reason: 'Loyalty discount',
        vat: 'S 21%',
      },
      {
        amount: expect.stringMatching(/^EUR\s25\.00$/),
        kind: 'charge',
        reason: 'FC',
        vat: 'S 21%',
      },
    ]);
    expect(view.lines[0]).toMatchObject({
      allowancesCharges: [
        {
          amount: expect.stringMatching(/^EUR\s100\.00$/),
          kind: 'allowance',
          reason: 'Volume discount',
        },
      ],
      buyerItemId: 'BUY-551',
      classifications: ['STI 72222000'],
      description: 'Senior consultant, on site',
      note: 'Includes the discovery workshop',
      orderLineReference: '10',
      period: '2026-08-01 – 2026-08-15',
      sellerItemId: 'SKU-1',
      standardItemId: '0160:05400000000011',
    });
    expect(view.vat[1]).toMatchObject({
      category: 'E · Exempt from VAT',
      exemptionReason: 'Exempt under Article 135(1)(i)',
    });
    expect(view.totals).toMatchObject({
      allowances: expect.stringMatching(/50\.00$/),
      charges: expect.stringMatching(/25\.00$/),
      tax: expect.stringMatching(/578\.25$/),
    });
    expect(view.attachments).toEqual([
      {
        description: 'Timesheet August',
        filename: 'timesheet-august.pdf',
        id: 'ATT-1',
        mimeCode: 'application/pdf',
      },
      { id: 'ATT-2', uri: 'https://lumenlabs.example/sow-7' },
    ]);
  });

  it('never copies embedded attachment content into the view', () => {
    expect(JSON.stringify(toPdfView(richInvoice))).not.toContain(EMBEDDED_ATTACHMENT_CONTENT);
  });

  it('caps the lists it adds so the PDF payload stays bounded', () => {
    const many = <T>(count: number, make: (index: number) => T): T[] =>
      Array.from({ length: count }, (_, index) => make(index));
    const document: UncheckedInvoice = {
      additionalDocumentReference: many(PDF_LIST_LIMIT + 5, (i) => ({
        id: { value: `A${String(i)}` },
      })),
      allowanceCharge: many(PDF_LIST_LIMIT + 5, () => ({ chargeIndicator: 'true' })),
      billingReference: many(PDF_LIST_LIMIT + 5, (i) => ({
        invoiceDocumentReference: { id: `P${String(i)}` },
      })),
      invoiceLine: [
        {
          allowanceCharge: many(PDF_LINE_LIST_LIMIT + 2, () => ({ chargeIndicator: 'false' })),
          item: {
            commodityClassification: many(PDF_LINE_LIST_LIMIT + 2, (i) => ({
              itemClassificationCode: { value: String(i) },
            })),
          },
        },
      ],
      kind: 'Invoice',
    };

    const view = toPdfView(document);

    expect(view.attachments).toHaveLength(PDF_LIST_LIMIT);
    expect(view.allowancesCharges).toHaveLength(PDF_LIST_LIMIT);
    expect(view.references.precedingInvoices).toHaveLength(PDF_LIST_LIMIT);
    expect(view.lines[0]?.allowancesCharges).toHaveLength(PDF_LINE_LIST_LIMIT);
    expect(view.lines[0]?.classifications).toHaveLength(PDF_LINE_LIST_LIMIT);
  });

  it('reads credited quantities and the payment due date of a credit note', () => {
    const view = toPdfView(sampleCreditNote);

    expect(view.kind).toBe('CreditNote');
    expect(view.dates.due).toBe('2026-09-30');
    expect(view.references.precedingInvoices).toEqual(['INV-2026-0042']);
    expect(view.lines).toEqual([
      {
        allowancesCharges: [],
        classifications: [],
        id: '1',
        name: 'Refund',
        net: expect.stringMatching(/^-SEK\s100\.00$/),
        quantity: '2 hour',
        vat: 'Z 0%',
      },
    ]);
  });

  it('leaves gaps undefined and keeps unparseable amounts verbatim', () => {
    const view = toPdfView({
      invoiceLine: [{ lineExtensionAmount: { currencyId: 'XXX1', value: '12,5' } }],
      kind: 'Invoice',
      legalMonetaryTotal: { payableAmount: { currencyId: 'EURO', value: '10.00' } },
    });

    expect(view).toEqual({
      allowancesCharges: [],
      attachments: [],
      buyer: { address: [], contact: [] },
      dates: {},
      footer: 'Peppol BIS Billing 3.0',
      kind: 'Invoice',
      lines: [{ allowancesCharges: [], classifications: [], net: '12,5 XXX1' }],
      notes: [],
      payment: {},
      references: { precedingInvoices: [] },
      seller: { address: [], contact: [] },
      totals: { payable: '10.00 EURO' },
      vat: [],
    });
  });
});
