import { describe, expect, it } from 'vitest';

import type { AttributeNode, ElementNode, StructureDocument } from './structure-ir.ts';

import {
  assertLeafShapeUsage,
  documentKindOf,
  groupInterfaces,
  LEAF_SHAPE_ATTRIBUTES,
  LEAF_SHAPES,
  leafShapeOf,
  matchesPathSuffix,
  NAMING_MAPS,
  occurrencePathOf,
  parentLocalOf,
} from './model-naming.ts';

interface ElementOptions {
  readonly attributes?: readonly (readonly [name: string, required: boolean])[];
  readonly children?: readonly ElementNode[];
  readonly max?: number;
  readonly min?: 0 | 1;
}

/**
 * Builds an element node; paths are filled in by `document()`.
 *
 * @param term - Qualified term.
 * @param options - Cardinality, attributes and children.
 * @returns The node.
 */
function element(term: string, options: ElementOptions = {}): ElementNode {
  const [ns, local] = term.split(':') as ['cac' | 'cbc' | 'ubl', string];
  const attributes: AttributeNode[] = (options.attributes ?? []).map(([name, required]) => ({
    businessTerms: [],
    codeLists: [],
    examples: [],
    name,
    required,
    rules: [],
  }));
  return {
    attributes,
    businessTerms: [],
    children: options.children ?? [],
    codeLists: [],
    examples: [],
    local,
    max: options.max ?? 1,
    min: options.min ?? 1,
    ns,
    path: [],
    rules: [],
    term,
  };
}

/**
 * Assigns root-relative paths to a subtree.
 *
 * @param node - The node.
 * @param path - Path of `node`.
 * @returns The node with paths filled in.
 */
function withPaths(node: ElementNode, path: readonly string[]): ElementNode {
  return {
    ...node,
    children: node.children.map((child) => withPaths(child, [...path, child.term])),
    path,
  };
}

/**
 * Builds a document around root children.
 *
 * @param kind - `Invoice` or `CreditNote` (or anything else, to test the kind check).
 * @param children - Root children.
 * @returns The structure document.
 */
function document(kind: string, children: readonly ElementNode[]): StructureDocument {
  return {
    name: kind,
    root: withPaths(element(`ubl:${kind}`, { children }), []),
    term: kind.toLowerCase(),
  };
}

const id = (): ElementNode => element('cbc:ID');
const name = (): ElementNode => element('cbc:Name', { min: 0 });
const country = (): ElementNode =>
  element('cac:Country', { children: [element('cbc:IdentificationCode')] });
const address = (term: string): ElementNode =>
  element(term, { children: [element('cbc:StreetName', { min: 0 }), country()] });

describe('documentKindOf', () => {
  it('reads the kind off the root element', () => {
    expect(documentKindOf(document('Invoice', [id()]))).toBe('Invoice');
    expect(documentKindOf(document('CreditNote', [id()]))).toBe('CreditNote');
  });

  it('rejects any other root', () => {
    expect(() => documentKindOf(document('Order', [id()]))).toThrow(
      'Unsupported document root `ubl:Order`: only ubl:Invoice and ubl:CreditNote are modelled.',
    );
  });
});

describe('parentLocalOf', () => {
  it('names the parent, or nothing for a child of the document root', () => {
    expect(parentLocalOf('Invoice/AllowanceCharge')).toBe('');
    expect(parentLocalOf('Invoice/InvoiceLine/AllowanceCharge')).toBe('InvoiceLine');
  });
});

describe('occurrencePathOf', () => {
  it('joins the document kind and the local names down to the element', () => {
    const invoice = document('Invoice', [element('cac:InvoiceLine', { children: [id()] })]);
    const line = invoice.root.children[0]!;

    expect(occurrencePathOf('Invoice', invoice.root)).toBe('Invoice');
    expect(occurrencePathOf('Invoice', line)).toBe('Invoice/InvoiceLine');
    expect(occurrencePathOf('CreditNote', line.children[0]!)).toBe('CreditNote/InvoiceLine/ID');
  });
});

describe('matchesPathSuffix', () => {
  it('matches on segment boundaries only', () => {
    expect(matchesPathSuffix('Invoice/TaxTotal/TaxAmount', 'TaxTotal/TaxAmount')).toBe(true);
    expect(matchesPathSuffix('Invoice/TaxTotal', 'Invoice/TaxTotal')).toBe(true);
    expect(matchesPathSuffix('Invoice/TaxTotal', 'TaxTotal')).toBe(true);
    expect(matchesPathSuffix('Invoice/WithholdingTaxTotal', 'TaxTotal')).toBe(false);
    expect(matchesPathSuffix('Invoice/TaxTotal/TaxSubtotal/TaxAmount', 'TaxTotal/TaxAmount')).toBe(
      false,
    );
  });
});

describe('groupInterfaces', () => {
  const noMaps = { merges: {}, overrides: {} } as const;

  it('shares one interface, named by the local name, between structurally identical elements', () => {
    const invoice = document('Invoice', [
      element('cac:Supplier', { children: [address('cac:PostalAddress')] }),
      element('cac:Customer', { children: [address('cac:PostalAddress')] }),
    ]);

    const { groupOf, groups } = groupInterfaces([invoice], noMaps);

    expect(groups.map((group) => group.name)).toEqual([
      'Supplier',
      'PostalAddress',
      'Country',
      'Customer',
    ]);
    const postal = groups.find((group) => group.name === 'PostalAddress');
    expect(postal?.occurrences.map((occurrence) => occurrence.path)).toEqual([
      'Invoice/Supplier/PostalAddress',
      'Invoice/Customer/PostalAddress',
    ]);
    expect(postal?.occurrences.map((occurrence) => occurrence.document)).toEqual([
      'Invoice',
      'Invoice',
    ]);
    const supplierAddress = invoice.root.children[0]?.children[0];
    const customerAddress = invoice.root.children[1]?.children[0];
    expect(groupOf.get(supplierAddress!)).toBe(postal);
    expect(groupOf.get(customerAddress!)).toBe(postal);
    expect(groupOf.has(invoice.root)).toBe(false);
  });

  it('prefixes the parent name when a local name is shared by different structures', () => {
    const invoice = document('Invoice', [
      element('cac:AllowanceCharge', { children: [id(), name()] }),
      element('cac:Price', {
        children: [element('cac:AllowanceCharge', { children: [id()] })],
      }),
    ]);

    const { groups } = groupInterfaces([invoice], noMaps);

    expect(groups.map((group) => group.name)).toEqual([
      'AllowanceCharge',
      'Price',
      'PriceAllowanceCharge',
    ]);
  });

  it('applies the override map, longest path suffix first', () => {
    const invoice = document('Invoice', [
      element('cac:AccountingSupplierParty', {
        children: [element('cac:Party', { children: [id(), name()] })],
      }),
      element('cac:AccountingCustomerParty', {
        children: [element('cac:Party', { children: [id()] })],
      }),
      element('cac:PayeeParty', { children: [id()] }),
    ]);

    const { groups } = groupInterfaces([invoice], {
      merges: {},
      overrides: {
        'AccountingSupplierParty/Party': 'SupplierParty',
        'CustomerParty/Party': 'Ignored',
        Party: 'AnyParty',
        PayeeParty: 'Payee',
      },
    });

    expect(groups.map((group) => group.name)).toEqual([
      'AccountingSupplierParty',
      'SupplierParty',
      'AccountingCustomerParty',
      'AnyParty',
      'Payee',
    ]);
  });

  it('merges structurally identical elements of different local names through the merge map', () => {
    const invoice = document('Invoice', [
      element('cac:Supplier', { children: [address('cac:PostalAddress')] }),
      element('cac:Delivery', {
        children: [element('cac:DeliveryLocation', { children: [id(), address('cac:Address')] })],
      }),
    ]);

    const { groups } = groupInterfaces([invoice], {
      merges: { 'DeliveryLocation/Address': 'Address' },
      overrides: {},
    });

    expect(groups.map((group) => group.name)).toEqual([
      'Supplier',
      'Address',
      'Country',
      'Delivery',
      'DeliveryLocation',
    ]);
    expect(
      groups.find((group) => group.name === 'Address')?.occurrences.map((o) => o.path),
    ).toEqual(['Invoice/Supplier/PostalAddress', 'Invoice/Delivery/DeliveryLocation/Address']);
  });

  it('rejects a merge entry that matches nothing', () => {
    expect(() =>
      groupInterfaces([document('Invoice', [country()])], {
        merges: { 'DeliveryLocation/Address': 'Address' },
        overrides: {},
      }),
    ).toThrow(
      'Merge map entry `DeliveryLocation/Address` matches no element; remove it from NAMING_MAPS in scripts/codegen/lib/model-naming.ts.',
    );
  });

  it('fails when one structure would get different names under different parents', () => {
    const invoice = document('Invoice', [
      element('cac:Item', { children: [element('cac:Period', { children: [id()] })] }),
      element('cac:Line', { children: [element('cac:Period', { children: [id()] })] }),
      element('cac:Period', { children: [id(), name()] }),
    ]);

    expect(() => groupInterfaces([invoice], noMaps)).toThrow(
      'The structure of `Period` at Invoice/Item/Period, Invoice/Line/Period resolves to several interface names (ItemPeriod, LinePeriod); add an override to NAMING_MAPS in scripts/codegen/lib/model-naming.ts.',
    );
  });

  it('fails when two different structures end up with the same interface name', () => {
    const invoice = document('Invoice', [
      element('cac:Party', { children: [element('cac:LegalEntity', { children: [id()] })] }),
      element('cac:Payee', {
        children: [
          element('cac:Party', {
            children: [element('cac:LegalEntity', { children: [id(), name()] })],
          }),
        ],
      }),
    ]);

    expect(() => groupInterfaces([invoice], noMaps)).toThrow(
      'Interface name `PartyLegalEntity` is claimed by different structures: Invoice/Party/LegalEntity and Invoice/Payee/Party/LegalEntity; add an override to NAMING_MAPS in scripts/codegen/lib/model-naming.ts.',
    );
  });

  it('groups across documents and records which documents use a group', () => {
    const invoice = document('Invoice', [
      element('cac:InvoiceLine', { children: [id(), country()], max: Infinity }),
      element('cac:PaymentMeans', { children: [id()], max: Infinity }),
    ]);
    const creditNote = document('CreditNote', [
      element('cac:CreditNoteLine', { children: [id(), country()], max: Infinity }),
      element('cac:PaymentMeans', { children: [id(), name()], max: Infinity }),
    ]);

    const { groups } = groupInterfaces([invoice, creditNote], {
      merges: {},
      overrides: {
        'CreditNote/PaymentMeans': 'CreditNotePaymentMeans',
        'Invoice/PaymentMeans': 'InvoicePaymentMeans',
      },
    });

    expect(groups.map((group) => [group.name, [...group.documents].sort()])).toEqual([
      ['InvoiceLine', ['Invoice']],
      ['Country', ['CreditNote', 'Invoice']],
      ['InvoicePaymentMeans', ['Invoice']],
      ['CreditNoteLine', ['CreditNote']],
      ['CreditNotePaymentMeans', ['CreditNote']],
    ]);
  });

  it('ships the override and merge maps the Peppol structure needs', () => {
    expect(Object.values(NAMING_MAPS.overrides)).toEqual(
      expect.arrayContaining([
        'SupplierParty',
        'CustomerParty',
        'LineAllowanceCharge',
        'PriceAllowanceCharge',
        'AllowanceChargeTaxCategory',
        'TaxSubtotalTaxCategory',
      ]),
    );
    expect(NAMING_MAPS.merges).toEqual({ 'DeliveryLocation/Address': 'Address' });
  });
});

describe('leafShapeOf', () => {
  const leaf = (attributes: readonly (readonly [string, boolean])[]): ElementNode =>
    element('cbc:X', { attributes });

  it('maps the attribute signature of a basic element to its shared datatype object', () => {
    expect(leafShapeOf(leaf([]))).toBeUndefined();
    expect(leafShapeOf(leaf([['currencyID', true]]))).toBe('Amount');
    expect(leafShapeOf(leaf([['unitCode', true]]))).toBe('Quantity');
    expect(leafShapeOf(leaf([['unitCode', false]]))).toBe('BaseQuantity');
    expect(leafShapeOf(leaf([['schemeID', false]]))).toBe('Identifier');
    expect(leafShapeOf(leaf([['schemeID', true]]))).toBe('Identifier');
    expect(
      leafShapeOf(
        leaf([
          ['mimeCode', true],
          ['filename', true],
        ]),
      ),
    ).toBe('BinaryObject');
    expect(
      leafShapeOf(
        leaf([
          ['listID', true],
          ['listVersionID', false],
        ]),
      ),
    ).toBe('ClassificationCode');
    expect(leafShapeOf(leaf([['name', false]]))).toBe('PaymentMeansCode');
  });

  it('rejects an attribute signature no datatype object covers, required-ness included', () => {
    expect(() => leafShapeOf(leaf([['languageID', false]]))).toThrow(
      '`cbc:X` carries the attributes @languageID?, which no shared datatype object covers; extend LEAF_SHAPES in scripts/codegen/lib/model-naming.ts.',
    );
    expect(() => leafShapeOf(leaf([['currencyID', false]]))).toThrow(
      'carries the attributes @currencyID?, which no shared datatype object covers',
    );
  });
});

describe('assertLeafShapeUsage', () => {
  const leaf = (attributes: readonly (readonly [string, boolean])[]): ElementNode =>
    element('cbc:X', { attributes });

  it('accepts an element at least as strict as the object', () => {
    expect(() => {
      assertLeafShapeUsage('Identifier', leaf([['schemeID', true]]));
    }).not.toThrow();
    expect(() => {
      assertLeafShapeUsage('Identifier', leaf([['schemeID', false]]));
    }).not.toThrow();
    expect(() => {
      assertLeafShapeUsage('Quantity', leaf([['unitCode', true]]));
    }).not.toThrow();
  });

  it('rejects an element weaker than the object, or without its attributes', () => {
    expect(() => {
      assertLeafShapeUsage('Quantity', leaf([['unitCode', false]]));
    }).toThrow(
      '`cbc:X` cannot use Quantity: its `unitCode` attribute is optional but Quantity requires it; fix LEAF_SHAPES in scripts/codegen/lib/model-naming.ts.',
    );
    expect(() => {
      assertLeafShapeUsage('Amount', leaf([['unitCode', true]]));
    }).toThrow(
      '`cbc:X` cannot use Amount: it has no `currencyID` attribute; fix LEAF_SHAPES in scripts/codegen/lib/model-naming.ts.',
    );
  });

  it('holds for every signature of LEAF_SHAPES, so no object is stronger than its users', () => {
    for (const [signature, shape] of Object.entries(LEAF_SHAPES)) {
      const attributes = [...signature.matchAll(/@(\w+)([!?])/g)].map(
        ([, name, flag]) => [name ?? '', flag === '!'] as const,
      );

      expect(() => {
        assertLeafShapeUsage(shape, leaf(attributes));
      }).not.toThrow();
      expect(LEAF_SHAPE_ATTRIBUTES[shape].map((attribute) => attribute.name).sort()).toEqual(
        attributes.map(([name]) => name).sort(),
      );
    }
  });
});
