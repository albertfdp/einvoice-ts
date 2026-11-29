import { describe, expect, it } from 'vitest';

import type { ElementNode } from './structure-ir.ts';

import {
  applyCardinalityOverrides,
  leafType,
  parseStructure,
  propertyName,
  structuralSignature,
  walkElements,
} from './structure-ir.ts';

const PART_ITEM = `<?xml version="1.0" encoding="UTF-8"?>
<Element xmlns="urn:fdc:difi.no:2017:vefa:structure-1">
  <Term>cac:Item</Term>
  <Name>ITEM INFORMATION</Name>
  <Reference type="BUSINESS_TERM">BG-31</Reference>
  <Element>
    <Term>cbc:Name</Term>
    <Name>Item name</Name>
    <DataType>Text</DataType>
    <Reference type="BUSINESS_TERM">BT-153</Reference>
    <Reference type="RULE">BR-25</Reference>
    <Value type="EXAMPLE">Item name</Value>
  </Element>
  <Element cardinality="0..n">
    <Term>cac:CommodityClassification</Term>
    <Name>COMMODITY CLASSIFICATION</Name>
    <Element>
      <Term>cbc:ItemClassificationCode</Term>
      <Name>Item classification identifier</Name>
      <DataType>Identifier</DataType>
      <Reference type="BUSINESS_TERM">BT-158</Reference>
      <Attribute>
        <Term>listID</Term>
        <Name>Item classification identifier identification scheme identifier</Name>
        <Description>The identification scheme identifier of the Item classification identifier</Description>
        <Reference type="RULE">BR-CL-13</Reference>
        <Reference type="CODE_LIST">UNCL7143</Reference>
        <Value type="EXAMPLE">STI</Value>
      </Attribute>
      <Attribute usage="Optional">
        <Term>listVersionID</Term>
        <Reference type="RULE">DK-R-003</Reference>
      </Attribute>
      <Value type="EXAMPLE">9873242</Value>
    </Element>
  </Element>
</Element>`;

const INVOICE = `<?xml version="1.0" encoding="UTF-8"?>
<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1">
  <Term>ubl-invoice</Term>
  <Name>PEPPOL BIS Invoice 3.0</Name>
  <Namespace prefix="ubl">urn:oasis:names:specification:ubl:schema:xsd:Invoice-2</Namespace>
  <Rules type="schematron">../../rules/sch/PEPPOL-EN16931-UBL.sch</Rules>
  <Document>
    <Term>ubl:Invoice</Term>
    <Element>
      <Term>cbc:CustomizationID</Term>
      <Name>Specification identifier</Name>
      <Description>An identification of the
          specification.  </Description>
      <DataType>Identifier</DataType>
      <Reference type="BUSINESS_TERM">BT-24</Reference>
      <Reference type="RULE">PEPPOL-EN16931-R004</Reference>
      <Reference type="RULE">BR-01</Reference>
      <Value type="DEFAULT">urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</Value>
    </Element>
    <Element cardinality="0..1">
      <Term>cbc:TaxCurrencyCode</Term>
      <Name>VAT accounting currency code</Name>
      <DataType>Code</DataType>
      <Reference type="BUSINESS_TERM">BT-6</Reference>
      <Reference type="CODE_LIST">ISO4217</Reference>
      <!--Reference type="RULE">BR-CL-99</Reference-->
      <Value type="EXAMPLE">SEK</Value>
    </Element>
    <Element cardinality="1..2">
      <Term>cac:TaxTotal</Term>
      <Name>TAX TOTAL</Name>
      <Element>
        <Term>cbc:TaxAmount</Term>
        <Name>Invoice total VAT amount, Invoice total VAT amount in accounting currency</Name>
        <DataType>Amount</DataType>
        <Reference type="BUSINESS_TERM">BT-110, BT-111</Reference>
        <Attribute>
          <Term>currencyID</Term>
          <Description>Mandatory attribute. Use BT-5</Description>
          <Reference type="RULE">PEPPOL-EN16931-CL007</Reference>
          <Reference type="CODE_LIST">ISO4217</Reference>
          <Value type="EXAMPLE">EUR</Value>
        </Attribute>
        <Value type="EXAMPLE">486.25</Value>
      </Element>
    </Element>
    <Element cardinality="1..n">
      <Term>cac:InvoiceLine</Term>
      <Name>INVOICE LINE</Name>
      <Reference type="BUSINESS_TERM">BG-25</Reference>
      <Element>
        <Term>cbc:ID</Term>
        <Name>Invoice line identifier</Name>
        <DataType>Identifier</DataType>
        <Reference type="BUSINESS_TERM">BT-126</Reference>
      </Element>
      <Element cardinality="0..1">
        <Term>cac:AllowanceCharge</Term>
        <Name>ALLOWANCE</Name>
        <Element>
          <Term>cbc:ChargeIndicator</Term>
          <Value type="FIXED">false</Value>
        </Element>
      </Element>
      <Include>part/item.xml</Include>
    </Element>
  </Document>
</Structure>`;

const parts: Record<string, string> = { 'part/item.xml': PART_ITEM };

const parse = (xml: string = INVOICE): ReturnType<typeof parseStructure> =>
  parseStructure(xml, {
    include: (href) => {
      const text = parts[href];
      if (text === undefined) {
        throw new Error(`no such part ${href}`);
      }
      return text;
    },
    sourcePath: 'ubl-invoice.xml',
  });

// A minimal structure document around the given `<Document>` children.
const structure = (documentChildren: string, term = 'ubl:Invoice'): string =>
  `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>ubl-invoice</Term><Name>x</Name><Document><Term>${term}</Term>${documentChildren}</Document></Structure>`;

const child = (node: ElementNode, local: string): ElementNode => {
  const found = node.children.find((candidate) => candidate.local === local);
  if (found === undefined) {
    throw new Error(`no child ${local}`);
  }
  return found;
};

describe('parseStructure', () => {
  it('reads the document header and the root element', () => {
    const doc = parse();

    expect(doc.term).toBe('ubl-invoice');
    expect(doc.name).toBe('PEPPOL BIS Invoice 3.0');
    expect(doc.root.term).toBe('ubl:Invoice');
    expect(doc.root.ns).toBe('ubl');
    expect(doc.root.local).toBe('Invoice');
    expect(doc.root.path).toEqual([]);
    expect(doc.root.min).toBe(1);
    expect(doc.root.max).toBe(1);
    expect(doc.root.children.map((node) => node.term)).toEqual([
      'cbc:CustomizationID',
      'cbc:TaxCurrencyCode',
      'cac:TaxTotal',
      'cac:InvoiceLine',
    ]);
  });

  it('reads a leaf element with its metadata, references and default value', () => {
    const node = child(parse().root, 'CustomizationID');

    expect(node).toMatchObject({
      attributes: [],
      businessTerms: ['BT-24'],
      children: [],
      codeLists: [],
      dataType: 'Identifier',
      defaultValue: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
      description: 'An identification of the specification.',
      examples: [],
      local: 'CustomizationID',
      max: 1,
      min: 1,
      name: 'Specification identifier',
      ns: 'cbc',
      path: ['cbc:CustomizationID'],
      rules: ['PEPPOL-EN16931-R004', 'BR-01'],
      term: 'cbc:CustomizationID',
    });
    expect(node.fixedValue).toBeUndefined();
  });

  it('parses cardinalities, defaulting to 1..1', () => {
    const root = parse().root;

    expect(child(root, 'TaxCurrencyCode')).toMatchObject({ max: 1, min: 0 });
    expect(child(root, 'TaxTotal')).toMatchObject({ max: 2, min: 1 });
    expect(child(root, 'InvoiceLine')).toMatchObject({ max: Infinity, min: 1 });
    expect(child(child(root, 'InvoiceLine'), 'AllowanceCharge')).toMatchObject({ max: 1, min: 0 });
    expect(child(child(root, 'InvoiceLine'), 'ID')).toMatchObject({ max: 1, min: 1 });
  });

  it('keeps code lists and examples, and ignores commented-out references', () => {
    const node = child(parse().root, 'TaxCurrencyCode');

    expect(node.codeLists).toEqual(['ISO4217']);
    expect(node.examples).toEqual(['SEK']);
    expect(node.rules).toEqual([]);
  });

  it('splits comma-separated business term references', () => {
    const node = child(child(parse().root, 'TaxTotal'), 'TaxAmount');

    expect(node.businessTerms).toEqual(['BT-110', 'BT-111']);
  });

  it('reads attributes with their required-ness and metadata', () => {
    const amount = child(child(parse().root, 'TaxTotal'), 'TaxAmount');

    expect(amount.attributes).toEqual([
      {
        businessTerms: [],
        codeLists: ['ISO4217'],
        description: 'Mandatory attribute. Use BT-5',
        examples: ['EUR'],
        name: 'currencyID',
        required: true,
        rules: ['PEPPOL-EN16931-CL007'],
      },
    ]);

    const classification = child(
      child(child(child(parse().root, 'InvoiceLine'), 'Item'), 'CommodityClassification'),
      'ItemClassificationCode',
    );
    expect(
      classification.attributes.map((attribute) => [attribute.name, attribute.required]),
    ).toEqual([
      ['listID', true],
      ['listVersionID', false],
    ]);
    expect(classification.attributes[0]).toMatchObject({
      displayName: 'Item classification identifier identification scheme identifier',
      rules: ['BR-CL-13'],
    });
  });

  it('reads fixed values', () => {
    const indicator = child(
      child(child(parse().root, 'InvoiceLine'), 'AllowanceCharge'),
      'ChargeIndicator',
    );

    expect(indicator.fixedValue).toBe('false');
    expect(indicator.defaultValue).toBeUndefined();
    expect(indicator.dataType).toBeUndefined();
    expect(indicator.name).toBeUndefined();
    expect(indicator.description).toBeUndefined();
  });

  it('resolves includes in place, carrying the cardinality of the included root', () => {
    const line = child(parse().root, 'InvoiceLine');

    expect(line.children.map((node) => node.term)).toEqual([
      'cbc:ID',
      'cac:AllowanceCharge',
      'cac:Item',
    ]);
    const item = child(line, 'Item');
    expect(item).toMatchObject({
      businessTerms: ['BG-31'],
      max: 1,
      min: 1,
      name: 'ITEM INFORMATION',
      path: ['cac:InvoiceLine', 'cac:Item'],
    });
    expect(child(item, 'CommodityClassification')).toMatchObject({
      max: Infinity,
      min: 0,
      path: ['cac:InvoiceLine', 'cac:Item', 'cac:CommodityClassification'],
    });
  });

  it('rejects a document that is not a VEFA structure', () => {
    expect(() => parse('<CodeList><Title>x</Title></CodeList>')).toThrow(
      'ubl-invoice.xml: expected a <Structure> root element, found <CodeList>.',
    );
  });

  it('rejects a structure without a <Document>', () => {
    expect(() =>
      parse('<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>x</Term></Structure>'),
    ).toThrow('ubl-invoice.xml: <Document> is missing.');
  });

  it('rejects a document root that is not a ubl: element', () => {
    expect(() => parse(structure('', 'cac:Invoice'))).toThrow(
      'ubl-invoice.xml: the document root must be a `ubl:` element, found `cac:Invoice`.',
    );
  });

  it('rejects an element without a <Term>', () => {
    expect(() => parse(structure('<Element><Name>x</Name></Element>'))).toThrow(
      'ubl-invoice.xml: an <Element> under `ubl:Invoice` has no <Term>.',
    );
  });

  it('rejects an unknown namespace prefix', () => {
    expect(() => parse(structure('<Element><Term>ext:Foo</Term></Element>'))).toThrow(
      'ubl-invoice.xml: `ext:Foo` (under `ubl:Invoice`) is not a cac:, cbc: or ubl: term.',
    );
  });

  it('rejects a malformed cardinality', () => {
    expect(() =>
      parse(structure('<Element cardinality="many"><Term>cbc:ID</Term></Element>')),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has an unsupported cardinality `many`.');
    expect(() =>
      parse(structure('<Element cardinality="2..n"><Term>cbc:ID</Term></Element>')),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has an unsupported cardinality `2..n`.');
    expect(() =>
      parse(structure('<Element cardinality="1..0"><Term>cbc:ID</Term></Element>')),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has an unsupported cardinality `1..0`.');
  });

  it('rejects a cbc: element with children and a cac: element without', () => {
    expect(() =>
      parse(
        structure('<Element><Term>cbc:ID</Term><Element><Term>cbc:Name</Term></Element></Element>'),
      ),
    ).toThrow('ubl-invoice.xml: `cbc:ID` is a basic element but has child elements.');
    expect(() => parse(structure('<Element><Term>cac:Party</Term></Element>'))).toThrow(
      'ubl-invoice.xml: `cac:Party` is an aggregate element but has no child elements.',
    );
    expect(() => parse(structure(''))).toThrow(
      'ubl-invoice.xml: `ubl:Invoice` is an aggregate element but has no child elements.',
    );
  });

  it('rejects duplicate child terms, which could not become distinct properties', () => {
    expect(() =>
      parse(
        structure('<Element><Term>cbc:ID</Term></Element><Element><Term>cbc:ID</Term></Element>'),
      ),
    ).toThrow('ubl-invoice.xml: `ubl:Invoice` has two `cbc:ID` children.');
  });

  it('rejects unknown element children, reference types, value types and attribute usages', () => {
    expect(() => parse(structure('<Element><Term>cbc:ID</Term><Foo/></Element>'))).toThrow(
      'ubl-invoice.xml: `cbc:ID` has an unexpected <Foo> child.',
    );
    expect(() =>
      parse(structure('<Element><Term>cbc:ID</Term><Reference type="X">a</Reference></Element>')),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has a <Reference> of unknown type `X`.');
    expect(() =>
      parse(structure('<Element><Term>cbc:ID</Term><Value type="HINT">a</Value></Element>')),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has a <Value> of unknown type `HINT`.');
    expect(() =>
      parse(
        structure(
          '<Element><Term>cbc:ID</Term><Attribute usage="Required"><Term>schemeID</Term></Attribute></Element>',
        ),
      ),
    ).toThrow('ubl-invoice.xml: attribute `schemeID` of `cbc:ID` has an unknown usage `Required`.');
    expect(() =>
      parse(
        structure('<Element><Term>cbc:ID</Term><Attribute><Name>x</Name></Attribute></Element>'),
      ),
    ).toThrow('ubl-invoice.xml: an <Attribute> of `cbc:ID` has no <Term>.');
    expect(() =>
      parse(
        structure(
          '<Element><Term>cbc:ID</Term><Attribute><Term>schemeID</Term><Foo/></Attribute></Element>',
        ),
      ),
    ).toThrow('ubl-invoice.xml: attribute `schemeID` of `cbc:ID` has an unexpected <Foo> child.');
  });

  it('rejects two default values, which would be ambiguous', () => {
    expect(() =>
      parse(
        structure(
          '<Element><Term>cbc:ID</Term><Value type="DEFAULT">a</Value><Value type="DEFAULT">b</Value></Element>',
        ),
      ),
    ).toThrow('ubl-invoice.xml: `cbc:ID` has more than one DEFAULT value.');
  });

  it('rejects an include that is not an <Element>, and reports a failing include', () => {
    parts['part/bad.xml'] = '<Structure><Term>x</Term></Structure>';
    expect(() => parse(structure('<Include>part/bad.xml</Include>'))).toThrow(
      'ubl-invoice.xml: include `part/bad.xml` is not an <Element> document (found <Structure>).',
    );
    expect(() => parse(structure('<Include>part/missing.xml</Include>'))).toThrow(
      'no such part part/missing.xml',
    );
    expect(() => parse(structure('<Include></Include>'))).toThrow(
      'ubl-invoice.xml: an <Include> under `ubl:Invoice` is empty.',
    );
  });
});

describe('walkElements', () => {
  it('visits every element depth-first in document order, with its parent', () => {
    const doc = parse();
    const visited: string[] = [];

    walkElements(doc.root, (node, parent) => {
      visited.push(`${parent?.local ?? '-'}>${node.local}`);
    });

    expect(visited).toEqual([
      '->Invoice',
      'Invoice>CustomizationID',
      'Invoice>TaxCurrencyCode',
      'Invoice>TaxTotal',
      'TaxTotal>TaxAmount',
      'Invoice>InvoiceLine',
      'InvoiceLine>ID',
      'InvoiceLine>AllowanceCharge',
      'AllowanceCharge>ChargeIndicator',
      'InvoiceLine>Item',
      'Item>Name',
      'Item>CommodityClassification',
      'CommodityClassification>ItemClassificationCode',
    ]);
  });
});

describe('applyCardinalityOverrides', () => {
  const override = {
    basis: 'UBL 2.1',
    document: 'ubl-invoice',
    enforcedBy: 'PEPPOL-EN16931-R002',
    from: '0..1',
    path: ['cbc:TaxCurrencyCode'],
    reason: 'test',
    to: '0..n',
  } as const;

  it('replaces the cardinality at the path and leaves everything else as parsed', () => {
    const doc = parse();
    const [overridden] = applyCardinalityOverrides([doc], [override]);

    expect(child(overridden?.root ?? doc.root, 'TaxCurrencyCode')).toMatchObject({
      max: Infinity,
      min: 0,
      path: ['cbc:TaxCurrencyCode'],
    });
    expect(overridden).toEqual({
      ...doc,
      root: {
        ...doc.root,
        children: doc.root.children.map((node) =>
          node.local === 'TaxCurrencyCode'
            ? {
                ...node,
                cardinalityNote:
                  'UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it',
                max: Infinity,
              }
            : node,
        ),
      },
    });
    expect(child(doc.root, 'TaxCurrencyCode')).toMatchObject({ max: 1, min: 0 });
  });

  it('reaches nested elements and leaves documents without an override untouched', () => {
    const doc = parse();
    const other = { ...doc, term: 'ubl-creditnote' };
    const [invoice, creditNote] = applyCardinalityOverrides(
      [doc, other],
      [{ ...override, from: '0..1', path: ['cac:InvoiceLine', 'cac:AllowanceCharge'], to: '1..n' }],
    );

    expect(child(child(invoice?.root ?? doc.root, 'InvoiceLine'), 'AllowanceCharge')).toMatchObject(
      { max: Infinity, min: 1 },
    );
    expect(creditNote).toBe(other);
  });

  it('rejects an override that no longer matches the structure', () => {
    const doc = parse();

    expect(() => applyCardinalityOverrides([doc], [{ ...override, from: '1..1' }])).toThrow(
      'The cardinality override of `cbc:TaxCurrencyCode` in ubl-invoice expects 1..1, but the structure says 0..1; review the override.',
    );
    expect(() =>
      applyCardinalityOverrides([doc], [{ ...override, path: ['cbc:Missing'] }]),
    ).toThrow('The cardinality override path `cbc:Missing` does not exist in ubl-invoice.');
    expect(() =>
      applyCardinalityOverrides([doc], [{ ...override, document: 'ubl-order' }]),
    ).toThrow(
      'The cardinality override of `cbc:TaxCurrencyCode` names ubl-order, which is not loaded.',
    );
    expect(() => applyCardinalityOverrides([doc], [{ ...override, to: '0..x' }])).toThrow(
      'The cardinality override of `cbc:TaxCurrencyCode` has an unsupported cardinality `0..x`.',
    );
  });

  it('rejects an override that changes nothing', () => {
    expect(() =>
      applyCardinalityOverrides([parse()], [{ ...override, from: '0..1', to: '0..1' }]),
    ).toThrow(
      'The cardinality override of `cbc:TaxCurrencyCode` changes nothing: from and to are both `0..1`. Remove it.',
    );
  });
});

describe('structuralSignature', () => {
  const element = (xml: string): ElementNode => child(parse(structure(xml)).root, 'X');
  const party = (inner: string): string => `<Element><Term>cac:X</Term>${inner}</Element>`;
  const id = (extra = '', cardinality = ''): string =>
    `<Element${cardinality}><Term>cbc:ID</Term>${extra}</Element>`;

  it('is equal for elements with the same children, cardinalities and attributes', () => {
    const a = element(party(id() + '<Element cardinality="0..1"><Term>cbc:Name</Term></Element>'));
    const b = element(
      party(
        id(
          '<Name>Other</Name><Reference type="BUSINESS_TERM">BT-1</Reference><Value type="DEFAULT">x</Value>',
        ) +
          '<Element cardinality="0..1"><Term>cbc:Name</Term><Description>d</Description></Element>',
      ),
    );

    expect(structuralSignature(a)).toBe(structuralSignature(b));
  });

  it('differs by child order, cardinality, attribute set and attribute required-ness', () => {
    const base = element(party(id()));

    expect(structuralSignature(element(party(id('', ' cardinality="0..1"'))))).not.toBe(
      structuralSignature(base),
    );
    expect(
      structuralSignature(
        element(party(id('<Attribute usage="Optional"><Term>schemeID</Term></Attribute>'))),
      ),
    ).not.toBe(structuralSignature(base));
    expect(
      structuralSignature(element(party(id('<Attribute><Term>schemeID</Term></Attribute>')))),
    ).not.toBe(
      structuralSignature(
        element(party(id('<Attribute usage="Optional"><Term>schemeID</Term></Attribute>'))),
      ),
    );
    const ab = element(party(id() + '<Element><Term>cbc:Name</Term></Element>'));
    const ba = element(party('<Element><Term>cbc:Name</Term></Element>' + id()));
    expect(structuralSignature(ab)).not.toBe(structuralSignature(ba));
  });

  it('is recursive over aggregate children and ignores the element name itself', () => {
    const nested = (name: string, inner: string): ElementNode =>
      element(party(`<Element><Term>cac:${name}</Term>${inner}</Element>`));

    expect(structuralSignature(nested('Country', id()))).not.toBe(
      structuralSignature(nested('Country', id('', ' cardinality="0..1"'))),
    );
    expect(structuralSignature(nested('Country', id()))).not.toBe(
      structuralSignature(nested('Region', id())),
    );
    const other = child(
      parse(structure(party(id()) + '<Element><Term>cac:Y</Term>' + id() + '</Element>')).root,
      'Y',
    );
    expect(structuralSignature(other)).toBe(structuralSignature(element(party(id()))));
  });

  it('describes a basic element by its attributes only', () => {
    expect(structuralSignature(child(parse().root, 'CustomizationID'))).toBe('');
    expect(structuralSignature(child(child(parse().root, 'TaxTotal'), 'TaxAmount'))).toBe(
      '@currencyID!',
    );
  });
});

describe('propertyName', () => {
  it('lowerCamels UBL local names with acronym normalization', () => {
    expect(propertyName('CustomizationID')).toBe('customizationId');
    expect(propertyName('EndpointID')).toBe('endpointId');
    expect(propertyName('URI')).toBe('uri');
    expect(propertyName('ID')).toBe('id');
    expect(propertyName('currencyID')).toBe('currencyId');
    expect(propertyName('schemeID')).toBe('schemeId');
    expect(propertyName('listVersionID')).toBe('listVersionId');
    expect(propertyName('listID')).toBe('listId');
    expect(propertyName('name')).toBe('name');
    expect(propertyName('InvoiceLine')).toBe('invoiceLine');
    expect(propertyName('PrimaryAccountNumberID')).toBe('primaryAccountNumberId');
    expect(propertyName('UBLVersionID')).toBe('ublVersionId');
    expect(propertyName('EmbeddedDocumentBinaryObject')).toBe('embeddedDocumentBinaryObject');
  });
});

describe('leafType', () => {
  it('derives the UBL representation term from the local name', () => {
    expect(leafType('LineExtensionAmount')).toBe('Amount');
    expect(leafType('InvoicedQuantity')).toBe('Quantity');
    expect(leafType('CustomizationID')).toBe('Identifier');
    expect(leafType('ID')).toBe('Identifier');
    expect(leafType('URI')).toBe('Identifier');
    expect(leafType('InvoiceTypeCode')).toBe('Code');
    expect(leafType('IssueDate')).toBe('Date');
    expect(leafType('IssueTime')).toBe('Time');
    expect(leafType('ChargeIndicator')).toBe('Boolean');
    expect(leafType('MultiplierFactorNumeric')).toBe('Numeric');
    expect(leafType('Percent')).toBe('Percent');
    expect(leafType('EmbeddedDocumentBinaryObject')).toBe('Binary');
    expect(leafType('Name')).toBe('Text');
    expect(leafType('Note')).toBe('Text');
    expect(leafType('StreetName')).toBe('Text');
    expect(leafType('ElectronicMail')).toBe('Text');
  });
});
