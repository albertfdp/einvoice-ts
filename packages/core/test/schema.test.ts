import type { ModelPath } from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { NS } from '@einvoice-ts/core';
import {
  childByQName,
  creditNoteSchema,
  invoiceSchema,
  nodeAt,
  schemaFor,
  toXPath,
  walk,
} from '@einvoice-ts/core/schema';
import { describe, expect, it } from 'vitest';

/**
 * Every node of a schema, depth-first (shared nodes are visited once per place they occur).
 *
 * @param node - The root.
 * @returns The nodes.
 */
function allNodes(node: SchemaNode): SchemaNode[] {
  return [node, ...(node.children ?? []).flatMap(allNodes)];
}

const INVOICE_ROOT_ORDER = [
  'CustomizationID',
  'ProfileID',
  'ID',
  'IssueDate',
  'DueDate',
  'InvoiceTypeCode',
  'Note',
  'TaxPointDate',
  'DocumentCurrencyCode',
  'TaxCurrencyCode',
  'AccountingCost',
  'BuyerReference',
  'InvoicePeriod',
  'OrderReference',
  'BillingReference',
  'DespatchDocumentReference',
  'ReceiptDocumentReference',
  'OriginatorDocumentReference',
  'ContractDocumentReference',
  'AdditionalDocumentReference',
  'ProjectReference',
  'AccountingSupplierParty',
  'AccountingCustomerParty',
  'PayeeParty',
  'TaxRepresentativeParty',
  'Delivery',
  'PaymentMeans',
  'PaymentTerms',
  'AllowanceCharge',
  'TaxTotal',
  'LegalMonetaryTotal',
  'InvoiceLine',
];

const CREDIT_NOTE_ROOT_ORDER = [
  'CustomizationID',
  'ProfileID',
  'ID',
  'IssueDate',
  'TaxPointDate',
  'CreditNoteTypeCode',
  'Note',
  'DocumentCurrencyCode',
  'TaxCurrencyCode',
  'AccountingCost',
  'BuyerReference',
  'InvoicePeriod',
  'OrderReference',
  'BillingReference',
  'DespatchDocumentReference',
  'ReceiptDocumentReference',
  'ContractDocumentReference',
  'AdditionalDocumentReference',
  'OriginatorDocumentReference',
  'AccountingSupplierParty',
  'AccountingCustomerParty',
  'PayeeParty',
  'TaxRepresentativeParty',
  'Delivery',
  'PaymentMeans',
  'PaymentTerms',
  'AllowanceCharge',
  'TaxTotal',
  'LegalMonetaryTotal',
  'CreditNoteLine',
];

describe('invoiceSchema', () => {
  it('is the ubl:Invoice root with its children in the order of the specification table', () => {
    expect(invoiceSchema).toMatchObject({
      kind: 'complex',
      max: 1,
      min: 1,
      name: 'Invoice',
      ns: 'ubl',
      prop: 'document',
    });
    expect(invoiceSchema.children?.map((node) => node.name)).toEqual(INVOICE_ROOT_ORDER);
  });

  it('carries cardinalities, types, business terms and defaults, but no prose', () => {
    expect(nodeAt(['customizationId'], 'Invoice')).toEqual({
      bt: ['BT-24'],
      default: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
      kind: 'text',
      max: 1,
      min: 1,
      name: 'CustomizationID',
      ns: 'cbc',
      prop: 'customizationId',
      type: 'Identifier',
    });
    expect(nodeAt(['invoiceLine'], 'Invoice')).toMatchObject({
      bt: ['BG-25'],
      max: Infinity,
      min: 1,
    });
    expect(nodeAt(['taxTotal'], 'Invoice')).toMatchObject({ max: 2, min: 1 });
    expect(nodeAt(['accountingSupplierParty', 'party', 'partyTaxScheme'], 'Invoice')).toMatchObject(
      {
        max: 2,
        min: 0,
      },
    );
    expect(
      nodeAt(['invoiceLine', 'price', 'allowanceCharge', 'chargeIndicator'], 'Invoice'),
    ).toMatchObject({
      fixed: 'false',
      type: 'Boolean',
    });
    expect(nodeAt(['additionalDocumentReference', 'id'], 'Invoice')?.bt).toEqual([
      'BT-18',
      'BT-122',
    ]);
    expect(Object.keys(nodeAt(['invoiceLine', 'item', 'name'], 'Invoice') ?? {})).not.toContain(
      'description',
    );
  });

  it('places the attributes of the specification: 19 currencyID, 12 schemeID, ...', () => {
    const counts: Record<string, number> = {};
    for (const node of allNodes(invoiceSchema)) {
      for (const attribute of node.attrs ?? []) {
        counts[attribute.name] = (counts[attribute.name] ?? 0) + 1;
      }
    }

    expect(counts).toEqual({
      currencyID: 19,
      filename: 1,
      listID: 1,
      listVersionID: 1,
      mimeCode: 1,
      name: 1,
      schemeID: 12,
      unitCode: 2,
    });
    expect(nodeAt(['invoiceLine', 'invoicedQuantity'], 'Invoice')?.attrs).toEqual([
      { name: 'unitCode', prop: 'unitCode', required: true },
    ]);
    expect(nodeAt(['invoiceLine', 'price', 'baseQuantity'], 'Invoice')?.attrs).toEqual([
      { name: 'unitCode', prop: 'unitCode', required: false },
    ]);
    expect(nodeAt(['paymentMeans', 'paymentMeansCode'], 'Invoice')?.attrs).toEqual([
      { name: 'name', prop: 'name', required: false },
    ]);
  });

  it('references 190 distinct business terms and groups', () => {
    const ids = new Set(allNodes(invoiceSchema).flatMap((node) => node.bt ?? []));

    expect(ids.size).toBe(190);
    expect([...ids].filter((id) => id.startsWith('BG-'))).toHaveLength(30);
    expect(ids.has('BT-1')).toBe(true);
    expect(ids.has('BT-165')).toBe(true);
  });

  it('shares repeated subtrees by identity', () => {
    const customer = nodeAt(
      ['accountingCustomerParty', 'party', 'partyTaxScheme', 'taxScheme'],
      'Invoice',
    );
    const representative = nodeAt(
      ['taxRepresentativeParty', 'partyTaxScheme', 'taxScheme'],
      'Invoice',
    );
    const supplier = nodeAt(
      ['accountingSupplierParty', 'party', 'partyTaxScheme', 'taxScheme'],
      'Invoice',
    );

    expect(customer).toBeDefined();
    expect(customer).toBe(representative);
    expect(customer).toBe(
      nodeAt(['invoiceLine', 'item', 'classifiedTaxCategory', 'taxScheme'], 'Invoice'),
    );
    expect(customer?.children?.[0]?.default).toBe('VAT');
    // The seller's tax scheme may be VAT or TAX, so the specification gives it no default.
    expect(supplier).not.toBe(customer);
    expect(supplier?.children?.[0]?.default).toBeUndefined();
  });
});

describe('creditNoteSchema', () => {
  it('differs from the invoice exactly where the specification does', () => {
    expect(creditNoteSchema).toMatchObject({ name: 'CreditNote', ns: 'ubl', prop: 'document' });
    expect(creditNoteSchema.children?.map((node) => node.name)).toEqual(CREDIT_NOTE_ROOT_ORDER);
    expect(nodeAt(['creditNoteTypeCode'], 'CreditNote')).toMatchObject({
      bt: ['BT-3'],
      type: 'Code',
    });
    expect(nodeAt(['creditNoteLine', 'creditedQuantity'], 'CreditNote')).toMatchObject({
      attrs: [{ name: 'unitCode', prop: 'unitCode', required: true }],
      bt: ['BT-129'],
      type: 'Quantity',
    });
    expect(nodeAt(['dueDate'], 'CreditNote')).toBeUndefined();
    expect(nodeAt(['paymentMeans', 'paymentDueDate'], 'CreditNote')).toMatchObject({
      bt: ['BT-9'],
      max: 1,
      min: 0,
      type: 'Date',
    });
    expect(nodeAt(['paymentMeans', 'paymentDueDate'], 'Invoice')).toBeUndefined();
    expect(nodeAt(['projectReference'], 'CreditNote')).toBeUndefined();
    expect(nodeAt(['creditNoteLine'], 'Invoice')).toBeUndefined();
  });

  it('has the same attribute layout as the invoice', () => {
    const names = allNodes(creditNoteSchema).flatMap((node) =>
      (node.attrs ?? []).map((a) => a.name),
    );

    expect(names.filter((name) => name === 'currencyID')).toHaveLength(19);
    expect(names.filter((name) => name === 'schemeID')).toHaveLength(12);
  });
});

describe('schemaFor', () => {
  it('selects the schema of a document kind', () => {
    expect(schemaFor('Invoice')).toBe(invoiceSchema);
    expect(schemaFor('CreditNote')).toBe(creditNoteSchema);
  });
});

describe('nodeAt', () => {
  it('walks property names and skips array indexes', () => {
    expect(nodeAt([], 'Invoice')).toBe(invoiceSchema);
    expect(nodeAt(['invoiceLine', 2, 'item', 'name'], 'Invoice')).toMatchObject({
      bt: ['BT-153'],
      name: 'Name',
      type: 'Text',
    });
    expect(nodeAt(['creditNoteLine', 0, 'price', 'priceAmount'], 'CreditNote')?.type).toBe(
      'Amount',
    );
  });

  it('is undefined for paths the schema does not have, attributes included', () => {
    expect(nodeAt(['nope'], 'Invoice')).toBeUndefined();
    expect(nodeAt(['nope', 'deeper'], 'Invoice')).toBeUndefined();
    expect(
      nodeAt(['legalMonetaryTotal', 'payableAmount', 'currencyId'], 'Invoice'),
    ).toBeUndefined();
    expect(nodeAt(['legalMonetaryTotal', 'payableAmount', 'value'], 'Invoice')).toBeUndefined();
  });
});

describe('childByQName', () => {
  it('finds children by namespace URI and local name', () => {
    expect(childByQName(invoiceSchema, NS.cac, 'InvoiceLine')?.prop).toBe('invoiceLine');
    expect(childByQName(invoiceSchema, NS.cbc, 'ID')?.prop).toBe('id');
    expect(childByQName(creditNoteSchema, NS.cac, 'CreditNoteLine')?.prop).toBe('creditNoteLine');
  });

  it('matches by URI, never by prefix or local name alone', () => {
    expect(childByQName(invoiceSchema, NS.cbc, 'InvoiceLine')).toBeUndefined();
    expect(childByQName(invoiceSchema, NS.invoice, 'InvoiceLine')).toBeUndefined();
    expect(childByQName(invoiceSchema, 'urn:example:other', 'ID')).toBeUndefined();
    expect(childByQName(invoiceSchema, NS.cac, 'CreditNoteLine')).toBeUndefined();
  });

  it('answers repeated lookups from the per-node index', () => {
    const first = childByQName(invoiceSchema, NS.cac, 'LegalMonetaryTotal');

    expect(childByQName(invoiceSchema, NS.cac, 'LegalMonetaryTotal')).toBe(first);
    expect(childByQName(first ?? invoiceSchema, NS.cbc, 'PayableAmount')?.prop).toBe(
      'payableAmount',
    );
  });
});

describe('toXPath', () => {
  it('translates a model path into a positional XPath with the UBL prefixes', () => {
    expect(toXPath(['invoiceLine', 2, 'item', 'name'], 'Invoice')).toBe(
      '/ubl:Invoice/cac:InvoiceLine[3]/cac:Item/cbc:Name',
    );
    expect(toXPath([], 'Invoice')).toBe('/ubl:Invoice');
    expect(toXPath(['creditNoteLine', 0, 'creditedQuantity'], 'CreditNote')).toBe(
      '/ubl:CreditNote/cac:CreditNoteLine[1]/cbc:CreditedQuantity',
    );
    expect(toXPath(['taxTotal', 0, 'taxSubtotal', 1, 'taxCategory', 'id'], 'Invoice')).toBe(
      '/ubl:Invoice/cac:TaxTotal[1]/cac:TaxSubtotal[2]/cac:TaxCategory/cbc:ID',
    );
  });

  it('addresses attributes and the element itself through `value`', () => {
    expect(toXPath(['legalMonetaryTotal', 'payableAmount', 'currencyId'], 'Invoice')).toBe(
      '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID',
    );
    expect(toXPath(['invoiceLine', 0, 'invoicedQuantity', 'unitCode'], 'Invoice')).toBe(
      '/ubl:Invoice/cac:InvoiceLine[1]/cbc:InvoicedQuantity/@unitCode',
    );
    expect(toXPath(['legalMonetaryTotal', 'payableAmount', 'value'], 'Invoice')).toBe(
      '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount',
    );
  });

  it('rejects paths the schema does not have', () => {
    expect(() => toXPath(['nope'], 'Invoice')).toThrow(
      new RangeError(
        'Model path `nope` does not exist in the Invoice schema: `nope` is not a child of ubl:Invoice.',
      ),
    );
    expect(() => toXPath(['invoiceLine', 0, 'item', 'name', 'schemeId'], 'Invoice')).toThrow(
      new RangeError(
        'Model path `invoiceLine[0].item.name.schemeId` does not exist in the Invoice schema: `schemeId` is not an attribute of cbc:Name.',
      ),
    );
    expect(() =>
      toXPath(['legalMonetaryTotal', 'payableAmount', 'currencyId', 'value'], 'Invoice'),
    ).toThrow(
      new RangeError(
        'Model path `legalMonetaryTotal.payableAmount.currencyId.value` does not exist in the Invoice schema: nothing follows an attribute or `value`.',
      ),
    );
    expect(() => toXPath(['dueDate'], 'CreditNote')).toThrow(RangeError);
  });
});

describe('walk', () => {
  it('visits the present values in schema order with their node and path', () => {
    const visited: [string, ModelPath, unknown][] = [];
    const document = {
      delivery: 'not an object',
      id: 'INV-1',
      invoiceLine: [
        { id: 'a', price: { priceAmount: { currencyId: 'EUR', value: '10' } } },
        { id: 'b' },
      ],
      kind: 'Invoice',
      paymentTerms: null,
      taxTotal: [],
    };

    walk(document, 'Invoice', (node, value, path) => {
      visited.push([node.name, path, value]);
    });

    expect(visited).toEqual([
      ['Invoice', [], document],
      ['ID', ['id'], 'INV-1'],
      ['Delivery', ['delivery'], 'not an object'],
      ['PaymentTerms', ['paymentTerms'], null],
      ['InvoiceLine', ['invoiceLine', 0], document.invoiceLine[0]],
      ['ID', ['invoiceLine', 0, 'id'], 'a'],
      ['Price', ['invoiceLine', 0, 'price'], document.invoiceLine[0]?.price],
      [
        'PriceAmount',
        ['invoiceLine', 0, 'price', 'priceAmount'],
        document.invoiceLine[0]?.price?.priceAmount,
      ],
      ['InvoiceLine', ['invoiceLine', 1], document.invoiceLine[1]],
      ['ID', ['invoiceLine', 1, 'id'], 'b'],
    ]);
  });

  it('visits a single value where the schema allows several, without an index', () => {
    const names: string[] = [];

    walk({ creditNoteLine: { id: 'x' } }, 'CreditNote', (node, _value, path) => {
      names.push(`${node.name}@${path.join('.')}`);
    });

    expect(names).toEqual(['CreditNote@', 'CreditNoteLine@creditNoteLine', 'ID@creditNoteLine.id']);
  });
});
