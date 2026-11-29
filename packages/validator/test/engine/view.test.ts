import type { UncheckedCreditNote, UncheckedInvoice } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import { LexicalError } from '../../src/engine/issue.ts';
import { createDocumentView } from '../../src/engine/view.ts';
import { baseCreditNote, baseInvoice } from '../fixtures/builders.ts';

const invoice: UncheckedInvoice = {
  accountingCustomerParty: { party: { partyName: { name: 'Buyer' } } },
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0088', value: '5901234123457' },
      partyName: { name: 'Seller' },
    },
  },
  allowanceCharge: [
    {
      amount: { currencyId: 'EUR', value: '1' },
      chargeIndicator: 'true',
      taxCategory: { id: 'S', taxScheme: { id: 'VAT' } },
    },
    {
      amount: { currencyId: 'EUR', value: '2' },
      chargeIndicator: '1',
      taxCategory: { id: 'S ', taxScheme: { id: 'vat' } },
    },
    {
      amount: { currencyId: 'EUR', value: '3' },
      chargeIndicator: 'false',
      taxCategory: { id: 'Z', taxScheme: { id: 'VAT' } },
    },
    {
      amount: { currencyId: 'EUR', value: '4' },
      chargeIndicator: '0',
      taxCategory: { id: 'S', taxScheme: { id: 'TAX' } },
    },
    { amount: { currencyId: 'EUR', value: '5' } },
    {
      amount: { currencyId: 'EUR', value: '6' },
      chargeIndicator: 'false',
      taxCategory: { taxScheme: { id: 'VAT' } },
    },
  ],
  delivery: { deliveryParty: { partyName: { name: 'Receiver' } } },
  documentCurrencyCode: 'EUR',
  dueDate: '2026-01-31',
  invoiceLine: [
    {
      allowanceCharge: [
        { amount: { currencyId: 'EUR', value: '1' }, chargeIndicator: 'false' },
        { amount: { currencyId: 'EUR', value: '2' }, chargeIndicator: '1' },
      ],
      id: '1',
      invoicedQuantity: { unitCode: 'C62', value: '2' },
      item: { classifiedTaxCategory: { id: 'S', taxScheme: { id: 'VAT' } }, name: 'A' },
      price: {
        allowanceCharge: { amount: { currencyId: 'EUR', value: '0.5' }, chargeIndicator: 'false' },
        priceAmount: { currencyId: 'EUR', value: '10' },
      },
    },
    {
      id: '2',
      item: { classifiedTaxCategory: { id: ' S', taxScheme: { id: ' Vat ' } }, name: '' },
      price: { priceAmount: { currencyId: 'EUR', value: '10' } },
    },
    { id: '3', item: { name: 'C' } },
  ],
  invoiceTypeCode: '380',
  kind: 'Invoice',
  legalMonetaryTotal: { payableAmount: { currencyId: 'EUR', value: '  ' } },
  payeeParty: { partyName: { name: 'Payee' } },
  paymentTerms: {},
  taxRepresentativeParty: { partyName: { name: 'Rep' } },
  taxTotal: [
    {
      taxAmount: { currencyId: 'EUR', value: '1' },
      taxSubtotal: [
        {
          taxAmount: { currencyId: 'EUR', value: '1' },
          taxCategory: { id: 'S', taxScheme: { id: 'VAT' } },
        },
        { taxAmount: { currencyId: 'EUR', value: '0' }, taxCategory: { id: 'Z' } },
      ],
    },
    { taxAmount: { currencyId: 'SEK', value: '10' } },
    { taxAmount: { currencyId: 'NOK', value: '10' }, taxSubtotal: [] },
  ],
};

const creditNote: UncheckedCreditNote = {
  creditNoteLine: [{ creditedQuantity: { unitCode: 'C62', value: '1' }, id: '1' }, { id: '2' }],
  creditNoteTypeCode: '381',
  kind: 'CreditNote',
  paymentMeans: [
    { paymentMeansCode: { value: '30' } },
    { paymentDueDate: '2026-02-01', paymentMeansCode: { value: '30' } },
  ],
};

describe('DocumentView', () => {
  const view = createDocumentView(invoice);
  const cnView = createDocumentView(creditNote);

  it('exposes the kind, the root and the type code of either document', () => {
    expect(view.kind).toBe('Invoice');
    expect(view.root).toBe(invoice);
    expect(view.typeCode()).toBe('380');
    expect(cnView.kind).toBe('CreditNote');
    expect(cnView.typeCode()).toBe('381');
    expect(createDocumentView({ kind: 'Invoice' }).typeCode()).toBeUndefined();
  });

  it('lists the lines of either document with their paths, memoized', () => {
    expect(view.lines().map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0],
      ['invoiceLine', 1],
      ['invoiceLine', 2],
    ]);
    expect(view.lines()[0]?.parent).toBe(invoice);
    expect(view.lines()).toBe(view.lines());
    expect(cnView.lines().map((hit) => hit.path)).toEqual([
      ['creditNoteLine', 0],
      ['creditNoteLine', 1],
    ]);
    expect(createDocumentView({ kind: 'CreditNote' }).lines()).toEqual([]);
  });

  it('reads the quantity of a line of either document', () => {
    expect(view.quantity(view.lines()[0]!)).toEqual({
      node: { unitCode: 'C62', value: '2' },
      parent: invoice.invoiceLine![0],
      path: ['invoiceLine', 0, 'invoicedQuantity'],
    });
    expect(view.quantity(view.lines()[2]!)).toBeUndefined();
    expect(cnView.quantity(cnView.lines()[0]!)?.path).toEqual([
      'creditNoteLine',
      0,
      'creditedQuantity',
    ]);
    expect(cnView.quantity(cnView.lines()[1]!)).toBeUndefined();
  });

  it('reads the due date from cbc:DueDate or the first cac:PaymentMeans/cbc:PaymentDueDate', () => {
    expect(view.dueDate()).toEqual({ node: '2026-01-31', parent: invoice, path: ['dueDate'] });
    expect(cnView.dueDate()).toEqual({
      node: '2026-02-01',
      parent: creditNote.paymentMeans![1],
      path: ['paymentMeans', 1, 'paymentDueDate'],
    });
    expect(createDocumentView({ kind: 'Invoice' }).dueDate()).toBeUndefined();
    expect(createDocumentView({ kind: 'CreditNote' }).dueDate()).toBeUndefined();
    expect(
      createDocumentView({ kind: 'CreditNote', paymentMeans: [{}] }).dueDate(),
    ).toBeUndefined();
  });

  it('splits document allowances and charges under CEN (boolean) semantics', () => {
    expect(view.docCharges('cen').map((hit) => hit.node.amount?.value)).toEqual(['1', '2']);
    expect(view.docAllowances('cen').map((hit) => hit.node.amount?.value)).toEqual(['3', '4', '6']);
    expect(view.docAllowances('cen')[0]?.path).toEqual(['allowanceCharge', 2]);
    expect(view.docAllowances('cen')).toBe(view.docAllowances('cen'));
  });

  it('splits document allowances and charges under Peppol (literal) semantics', () => {
    expect(view.docCharges('peppol').map((hit) => hit.node.amount?.value)).toEqual(['1']);
    expect(view.docAllowances('peppol').map((hit) => hit.node.amount?.value)).toEqual(['3', '6']);
  });

  it('excludes an indicator that is not an xs:boolean, or throws for it on request', () => {
    const category = { id: 'S', taxScheme: { id: 'VAT' } };
    const unreadable = createDocumentView({
      allowanceCharge: [
        { chargeIndicator: 'true', taxCategory: category },
        { chargeIndicator: 'maybe', taxCategory: category },
        { taxCategory: category },
        { chargeIndicator: '', taxCategory: { id: 'Z', taxScheme: { id: 'VAT' } } },
      ],
      invoiceLine: [
        { allowanceCharge: [{ chargeIndicator: 'false' }] },
        { allowanceCharge: [{ chargeIndicator: 'TRUE' }, { chargeIndicator: 'true' }] },
      ],
      kind: 'Invoice',
    });
    const [first, second] = unreadable.lines();
    const cast = { unreadable: 'throw' } as const;

    // By default (and under `exclude`) the unreadable node is simply left out, memoized.
    expect(unreadable.docCharges('cen').map((hit) => hit.path)).toEqual([['allowanceCharge', 0]]);
    expect(unreadable.docCharges('cen', { unreadable: 'exclude' })).toBe(
      unreadable.docCharges('cen'),
    );
    expect(unreadable.docAllowances('peppol')).toEqual([]);
    expect(unreadable.lineCharges('cen').map((hit) => hit.path)).toEqual([
      ['invoiceLine', 1, 'allowanceCharge', 1],
    ]);
    expect(unreadable.lineCharges('cen')).toBe(unreadable.lineCharges('cen'));
    expect(unreadable.lineAllowances('cen', second)).toEqual([]);

    // Under `throw` every indicator the selection reads is cast, and nothing is cached.
    expect(() => unreadable.docCharges('cen', cast)).toThrow(
      new LexicalError('maybe', 'xs:boolean'),
    );
    expect(() => unreadable.docAllowances('peppol', cast)).toThrow(LexicalError);
    expect(() => unreadable.lineCharges('cen', undefined, cast)).toThrow(
      new LexicalError('TRUE', 'xs:boolean'),
    );
    expect(() => unreadable.lineAllowances('peppol', second, cast)).toThrow(LexicalError);
    // Only the selected line's indicators are cast.
    expect(unreadable.lineAllowances('peppol', first, cast).map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0, 'allowanceCharge', 0],
    ]);
    // A readable document selects the same under both.
    expect(view.docAllowances('cen', cast)).toEqual(view.docAllowances('cen'));
    expect(view.lineCharges('cen', undefined, cast)).toEqual(view.lineCharges('cen'));

    // The VAT index excludes too: it records the unreadable texts per category for the sums,
    // and an absent indicator is simply neither.
    expect(unreadable.vatCategories('S')).toMatchObject({
      docAllowances: [],
      docCharges: [{ path: ['allowanceCharge', 0] }],
      unreadable: ['maybe'],
    });
    expect(unreadable.vatCategories('Z').unreadable).toEqual(['']);
  });

  it('splits line allowances and charges, for every line or one line', () => {
    expect(view.lineAllowances('cen').map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0, 'allowanceCharge', 0],
    ]);
    expect(view.lineCharges('cen').map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0, 'allowanceCharge', 1],
    ]);
    expect(view.lineCharges('peppol')).toEqual([]);
    expect(view.lineAllowances('cen', view.lines()[0])).toHaveLength(1);
    expect(view.lineAllowances('cen', view.lines()[1])).toEqual([]);
    expect(view.lineAllowances('cen')[0]?.parent).toBe(invoice.invoiceLine![0]);
  });

  it('lists the price allowances of the lines that have one', () => {
    expect(view.priceAllowances()).toEqual([
      {
        node: invoice.invoiceLine![0]!.price!.allowanceCharge,
        parent: invoice.invoiceLine![0]!.price,
        path: ['invoiceLine', 0, 'price', 'allowanceCharge'],
      },
    ]);
  });

  it('lists tax totals, their subtotals, and the totals with and without a breakdown', () => {
    expect(view.taxTotals().map((hit) => hit.path)).toEqual([
      ['taxTotal', 0],
      ['taxTotal', 1],
      ['taxTotal', 2],
    ]);
    expect(view.taxSubtotals().map((hit) => hit.path)).toEqual([
      ['taxTotal', 0, 'taxSubtotal', 0],
      ['taxTotal', 0, 'taxSubtotal', 1],
    ]);
    expect(view.taxSubtotals()[0]?.parent).toBe(invoice.taxTotal![0]);
    expect(view.taxTotalWithSubtotals().map((hit) => hit.path)).toEqual([['taxTotal', 0]]);
    expect(view.taxTotalWithoutSubtotals().map((hit) => hit.path)).toEqual([
      ['taxTotal', 1],
      ['taxTotal', 2],
    ]);
  });

  it('indexes everything carrying a VAT category code once, by normalized code', () => {
    const s = view.vatCategories('S');

    expect(s.subtotals.map((hit) => hit.path)).toEqual([['taxTotal', 0, 'taxSubtotal', 0]]);
    expect(s.lines.map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0],
      ['invoiceLine', 1],
    ]);
    expect(s.docCharges.map((hit) => hit.path)).toEqual([
      ['allowanceCharge', 0],
      ['allowanceCharge', 1],
    ]);
    expect(s.docAllowances.map((hit) => hit.path)).toEqual([['allowanceCharge', 3]]);
    expect(view.vatCategories('S')).toBe(s);
    expect(view.vatCategories('Z').subtotals).toHaveLength(1);
    expect(view.vatCategories('Z').docAllowances).toHaveLength(1);
    expect(view.vatCategories('').docAllowances.map((hit) => hit.path)).toEqual([
      ['allowanceCharge', 5],
    ]);
    expect(view.vatCategories('E')).toEqual({
      docAllowances: [],
      docCharges: [],
      lines: [],
      subtotals: [],
      unreadable: [],
    });
    expect(Object.isFrozen(s)).toBe(true);
  });

  it('narrows the index to exact or normalized VAT schemes on request', () => {
    const exact = view.vatCategories('S', 'vatExact');
    const norm = view.vatCategories('S', 'vatNorm');

    expect(exact.lines.map((hit) => hit.path)).toEqual([['invoiceLine', 0]]);
    expect(exact.docCharges.map((hit) => hit.path)).toEqual([['allowanceCharge', 0]]);
    expect(exact.docAllowances).toEqual([]);
    expect(norm.lines.map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0],
      ['invoiceLine', 1],
    ]);
    expect(norm.docCharges.map((hit) => hit.path)).toEqual([
      ['allowanceCharge', 0],
      ['allowanceCharge', 1],
    ]);
    expect(view.vatCategories('Z', 'vatNorm').subtotals).toEqual([]);
    expect(view.vatCategories('S', 'vatExact')).toBe(exact);
  });

  it('walks every amount with its element name and path, skipping non-object values', () => {
    const amounts = view.amounts();

    expect(amounts.map((amount) => amount.name).slice(0, 3)).toEqual([
      'Amount',
      'Amount',
      'Amount',
    ]);
    expect(amounts.find((amount) => amount.name === 'PayableAmount')).toMatchObject({
      path: ['legalMonetaryTotal', 'payableAmount'],
      value: { currencyId: 'EUR', value: '  ' },
    });
    expect(amounts.some((amount) => amount.name === 'PriceAmount')).toBe(true);
    expect(
      createDocumentView({
        kind: 'Invoice',
        legalMonetaryTotal: { payableAmount: 'x' as never },
      }).amounts(),
    ).toEqual([]);
    expect(view.amounts()).toBe(amounts);
  });

  it('walks every attribute present', () => {
    expect(view.attributes()).toContainEqual({
      element: 'EndpointID',
      name: 'schemeID',
      path: ['accountingSupplierParty', 'party', 'endpointId', 'schemeId'],
      value: '0088',
    });
    expect(view.attributes().filter((attribute) => attribute.name === 'unitCode')).toHaveLength(1);
    expect(
      createDocumentView({
        invoiceLine: [{ invoicedQuantity: { value: '1' } }],
        kind: 'Invoice',
      }).attributes(),
    ).toEqual([]);
    expect(
      createDocumentView({
        invoiceLine: [{ invoicedQuantity: 'x' as never }],
        kind: 'Invoice',
      }).attributes(),
    ).toEqual([]);
    expect(
      createDocumentView({
        invoiceLine: [{ invoicedQuantity: { unitCode: 1 as never, value: '1' } }],
        kind: 'Invoice',
      }).attributes(),
    ).toEqual([]);
  });

  it('finds the empty elements as PEPPOL-EN16931-R008 defines them', () => {
    expect(view.emptyElements()).toEqual([
      { name: 'PaymentTerms', path: ['paymentTerms'] },
      { name: 'PayableAmount', path: ['legalMonetaryTotal', 'payableAmount'] },
      { name: 'Name', path: ['invoiceLine', 1, 'item', 'name'] },
    ]);
    expect(createDocumentView({ kind: 'Invoice' }).emptyElements()).toEqual([
      { name: 'Invoice', path: [] },
    ]);
    expect(
      createDocumentView({
        kind: 'Invoice',
        legalMonetaryTotal: { payableAmount: { currencyId: 'EUR' } },
      }).emptyElements(),
    ).toEqual([{ name: 'PayableAmount', path: ['legalMonetaryTotal', 'payableAmount'] }]);
    expect(
      createDocumentView({
        id: 1 as never,
        kind: 'Invoice',
        legalMonetaryTotal: 'x' as never,
      }).emptyElements(),
    ).toEqual([]);
    expect(
      createDocumentView({
        kind: 'Invoice',
        legalMonetaryTotal: { payableAmount: { value: 1 as never } },
      }).emptyElements(),
    ).toEqual([]);
  });

  it('lists the parties that are present', () => {
    expect(view.parties()).toEqual({
      customer: {
        node: invoice.accountingCustomerParty!.party,
        parent: invoice.accountingCustomerParty,
        path: ['accountingCustomerParty', 'party'],
      },
      delivery: {
        node: invoice.delivery!.deliveryParty,
        parent: invoice.delivery,
        path: ['delivery', 'deliveryParty'],
      },
      payee: { node: invoice.payeeParty, parent: invoice, path: ['payeeParty'] },
      supplier: {
        node: invoice.accountingSupplierParty!.party,
        parent: invoice.accountingSupplierParty,
        path: ['accountingSupplierParty', 'party'],
      },
      taxRepresentative: {
        node: invoice.taxRepresentativeParty,
        parent: invoice,
        path: ['taxRepresentativeParty'],
      },
    });
    expect(
      createDocumentView({ accountingSupplierParty: {}, delivery: {}, kind: 'Invoice' }).parties(),
    ).toEqual({});
    expect(Object.isFrozen(view.parties())).toBe(true);
  });

  it('resolves DocumentPaths keys, memoized per key', () => {
    expect(view.select('taxTotal[].taxSubtotal[]')).toHaveLength(2);
    expect(view.select('taxTotal[].taxSubtotal[]')).toBe(view.select('taxTotal[].taxSubtotal[]'));
  });

  it('works on the official base examples', () => {
    const base = createDocumentView(baseInvoice());
    const cn = createDocumentView(baseCreditNote());

    expect(base.lines()).toHaveLength(2);
    expect(base.docCharges('cen')).toHaveLength(1);
    expect(base.vatCategories('S').subtotals).toHaveLength(1);
    expect(base.emptyElements()).toEqual([]);
    expect(
      base
        .amounts()
        .map((amount) => amount.value.currencyId)
        .every((c) => c === 'EUR'),
    ).toBe(true);
    expect(cn.lines()).toHaveLength(2);
    expect(cn.typeCode()).toBe('381');
  });
});
