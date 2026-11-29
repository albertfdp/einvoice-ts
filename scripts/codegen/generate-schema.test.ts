import { beforeAll, describe, expect, it } from 'vitest';

import { formatGenerated } from '../lib/codegen.ts';
import { renderSchema, SCHEMA_FILES } from './generate-schema.ts';
import { FIXTURE_PROVENANCE, fixtureDocuments } from './lib/structure-fixture.ts';

interface Node {
  attrs?: { name: string; prop: string; required: boolean }[];
  bt?: string[];
  children?: Node[];
  default?: string;
  fixed?: string;
  kind: string;
  max: number;
  min: number;
  name: string;
  ns: string;
  prop: string;
  type?: string;
}

/**
 * Evaluates a generated schema module: the emitted code is plain object literals once the
 * type-only import and annotations are dropped, so it can be run as JavaScript.
 *
 * @param source - The formatted module.
 * @param exportName - The root constant to return.
 * @returns The root node.
 */
function evaluate(source: string, exportName: string): Node {
  const javascript = source
    .replace(/^import type .*$/m, '')
    .replace(/: SchemaNode =/g, ' =')
    .replace(/^export const/gm, 'const');
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- evaluating generated code is the test
  const module = new Function(`${javascript}\nreturn ${exportName};`) as () => Node;
  return module();
}

const child = (node: Node, name: string): Node => {
  const found = node.children?.find((candidate) => candidate.name === name);
  if (found === undefined) {
    throw new Error(`no child ${name}`);
  }
  return found;
};

describe('renderSchema', () => {
  let invoiceSource = '';
  let invoice: Node = { kind: '', max: 0, min: 0, name: '', ns: '', prop: '' };
  let creditNote: Node = invoice;

  beforeAll(async () => {
    const [invoiceDocument, creditNoteDocument] = fixtureDocuments();
    if (invoiceDocument === undefined || creditNoteDocument === undefined) {
      throw new Error('fixture');
    }
    invoiceSource = await formatGenerated(
      SCHEMA_FILES.Invoice,
      renderSchema(invoiceDocument, FIXTURE_PROVENANCE),
    );
    invoice = evaluate(invoiceSource, 'invoiceSchema');
    creditNote = evaluate(
      await formatGenerated(
        SCHEMA_FILES.CreditNote,
        renderSchema(creditNoteDocument, FIXTURE_PROVENANCE),
      ),
      'creditNoteSchema',
    );
  });

  it('starts with the AUTO-GENERATED header and imports only the node type', () => {
    expect(invoiceSource.split('\n')[0]).toBe(
      `// AUTO-GENERATED from ${FIXTURE_PROVENANCE} by scripts/codegen/generate-schema.ts — do not edit.`,
    );
    expect(invoiceSource).toContain("import type { SchemaNode } from './node';");
    expect(invoiceSource.match(/^import /gm)).toHaveLength(1);
    expect(invoiceSource).toContain('export const invoiceSchema: SchemaNode = {');
  });

  it('renders the root and its children in XSD order', () => {
    expect(invoice).toMatchObject({
      kind: 'complex',
      max: 1,
      min: 1,
      name: 'Invoice',
      ns: 'ubl',
      prop: 'document',
    });
    expect(invoice.children?.map((node) => node.name)).toEqual([
      'CustomizationID',
      'ProfileID',
      'ID',
      'IssueDate',
      'DueDate',
      'InvoiceTypeCode',
      'Note',
      'DocumentCurrencyCode',
      'InvoicePeriod',
      'AdditionalDocumentReference',
      'ProjectReference',
      'AccountingSupplierParty',
      'AccountingCustomerParty',
      'Delivery',
      'PaymentMeans',
      'AllowanceCharge',
      'TaxTotal',
      'LegalMonetaryTotal',
      'InvoiceLine',
    ]);
    expect(creditNote.name).toBe('CreditNote');
    expect(creditNote.children?.map((node) => node.name)).toContain('CreditNoteLine');
  });

  it('renders text nodes with type, business terms, defaults and fixed values, no prose', () => {
    expect(child(invoice, 'CustomizationID')).toEqual({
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
    expect(child(invoice, 'DueDate')).toMatchObject({ max: 1, min: 0, type: 'Date' });
    expect(child(invoice, 'TaxTotal')).toMatchObject({ kind: 'complex', max: 2, min: 1 });
    expect(child(invoice, 'InvoiceLine')).toMatchObject({ max: Infinity, min: 1 });
    const price = child(child(invoice, 'InvoiceLine'), 'Price');
    expect(child(child(price, 'AllowanceCharge'), 'ChargeIndicator')).toEqual({
      fixed: 'false',
      kind: 'text',
      max: 1,
      min: 1,
      name: 'ChargeIndicator',
      ns: 'cbc',
      prop: 'chargeIndicator',
      type: 'Boolean',
    });
    expect(child(invoice, 'AdditionalDocumentReference').bt).toEqual(['BG-24']);
    expect(child(child(invoice, 'AdditionalDocumentReference'), 'ID').bt).toEqual([
      'BT-18',
      'BT-122',
    ]);
    expect(invoiceSource).not.toContain('specification containing');
  });

  it('renders attributes with their model property and required-ness', () => {
    const line = child(invoice, 'InvoiceLine');

    expect(child(line, 'InvoicedQuantity')).toMatchObject({
      attrs: [{ name: 'unitCode', prop: 'unitCode', required: true }],
      type: 'Quantity',
    });
    expect(child(line, 'LineExtensionAmount').attrs).toEqual([
      { name: 'currencyID', prop: 'currencyId', required: true },
    ]);
    expect(child(child(line, 'Price'), 'BaseQuantity').attrs).toEqual([
      { name: 'unitCode', prop: 'unitCode', required: false },
    ]);
    const classification = child(
      child(child(line, 'Item'), 'CommodityClassification'),
      'ItemClassificationCode',
    );
    expect(classification.attrs).toEqual([
      { name: 'listID', prop: 'listId', required: true },
      { name: 'listVersionID', prop: 'listVersionId', required: false },
    ]);
    expect(child(invoice, 'CustomizationID').attrs).toBeUndefined();
  });

  it('emits repeated subtrees once and references them by identity', () => {
    const customerTaxScheme = child(
      child(child(child(invoice, 'AccountingCustomerParty'), 'Party'), 'PartyTaxScheme'),
      'TaxScheme',
    );
    const subtotalTaxScheme = child(
      child(child(child(invoice, 'TaxTotal'), 'TaxSubtotal'), 'TaxCategory'),
      'TaxScheme',
    );
    const supplierTaxScheme = child(
      child(child(child(invoice, 'AccountingSupplierParty'), 'Party'), 'PartyTaxScheme'),
      'TaxScheme',
    );

    expect(customerTaxScheme).toBe(subtotalTaxScheme);
    expect(supplierTaxScheme).not.toBe(customerTaxScheme);
    expect(child(customerTaxScheme, 'ID').default).toBe('VAT');
    expect(child(supplierTaxScheme, 'ID').default).toBeUndefined();
    expect(invoiceSource.match(/^const TAX_SCHEME: SchemaNode = /gm)).toHaveLength(1);
    expect(invoiceSource).not.toContain('const TAX_SCHEME_2');
  });

  it('does not share subtrees that differ only in business terms', () => {
    const supplierCountry = child(
      child(child(child(invoice, 'AccountingSupplierParty'), 'Party'), 'PostalAddress'),
      'Country',
    );
    const customerCountry = child(
      child(child(child(invoice, 'AccountingCustomerParty'), 'Party'), 'PostalAddress'),
      'Country',
    );

    expect(supplierCountry).not.toBe(customerCountry);
    expect(child(supplierCountry, 'IdentificationCode').bt).toEqual(['BT-40']);
    expect(child(customerCountry, 'IdentificationCode').bt).toEqual(['BT-55']);
  });

  it('numbers hoisted constants of the same name but different shape', async () => {
    const [invoiceDocument] = fixtureDocuments();
    if (invoiceDocument === undefined) {
      throw new Error('fixture');
    }
    const duplicated = {
      ...invoiceDocument,
      root: {
        ...invoiceDocument.root,
        children: [
          ...invoiceDocument.root.children,
          ...invoiceDocument.root.children
            .filter((node) => node.name === 'SELLER')
            .map((node) => ({
              ...node,
              local: 'Seller2',
              path: ['cac:Seller2'],
              term: 'cac:Seller2',
            })),
        ],
      },
    };
    const source = await formatGenerated(
      SCHEMA_FILES.Invoice,
      renderSchema(duplicated, FIXTURE_PROVENANCE),
    );

    expect(source).toContain('const TAX_SCHEME: SchemaNode = ');
    expect(source).toContain('const TAX_SCHEME_2: SchemaNode = ');
    expect(source).toContain('const PARTY: SchemaNode = ');
  });

  it('is byte-stable', () => {
    const [invoiceDocument] = fixtureDocuments();
    if (invoiceDocument === undefined) {
      throw new Error('fixture');
    }

    expect(renderSchema(invoiceDocument, FIXTURE_PROVENANCE)).toBe(
      renderSchema(invoiceDocument, FIXTURE_PROVENANCE),
    );
  });
});
