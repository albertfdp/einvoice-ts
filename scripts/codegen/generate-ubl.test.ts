import { beforeAll, describe, expect, it } from 'vitest';

import type { PeppolElement, UblXsd, UblXsdChild } from './generate-ubl.ts';

import { childrenOf } from '../../packages/core/src/ubl/grammar.ts';
import { formatGenerated } from '../lib/codegen.ts';
import { listSpecFiles, readSpecFile } from '../lib/spec-files.ts';
import {
  readSchemaSet,
  readUblXsd,
  renderGrammar,
  renderSchemaSet,
  renderTypes,
  requirePeppolWithinUbl,
  SCHEMA_SET_FILE,
  TYPES_FILE,
} from './generate-ubl.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';

const pinned = readUblXsd((path) => readSpecFile('ubl-2.1', path));

/**
 * A child as `[prefix:]Local min..max`, with `=Type` or `:term`, for compact expectations.
 *
 * @param child - The child.
 * @returns The rendering.
 */
function show(child: UblXsdChild): string {
  const what = child.kind === 'aggregate' ? `=${child.type}` : `:${child.term}`;
  return `${child.local}${what} ${String(child.min)}..${child.repeats ? 'n' : '1'}`;
}

const XSD = 'xmlns:xsd="http://www.w3.org/2001/XMLSchema"';

/**
 * A minimal set of the six modules the reader reads, with an invoice of one aggregate child.
 *
 * @param overrides - Modules to replace, by path.
 * @returns A reader over them.
 */
function modules(overrides: Readonly<Record<string, string>> = {}): (path: string) => string {
  const files: Readonly<Record<string, string>> = {
    'common/CCTS_CCT_SchemaModule-2.1.xsd': `<xsd:schema ${XSD}><xsd:complexType name="TextType"><xsd:simpleContent><xsd:extension base="xsd:string"><xsd:attribute name="languageID"/></xsd:extension></xsd:simpleContent></xsd:complexType></xsd:schema>`,
    'common/UBL-CommonAggregateComponents-2.1.xsd': `<xsd:schema ${XSD}><xsd:element name="Party" type="PartyType"/><xsd:complexType name="PartyType"><xsd:sequence><xsd:element ref="cbc:Note" minOccurs="0" maxOccurs="unbounded"/></xsd:sequence></xsd:complexType></xsd:schema>`,
    'common/UBL-CommonBasicComponents-2.1.xsd': `<xsd:schema ${XSD}><xsd:element name="Note" type="NoteType"/><xsd:complexType name="NoteType"><xsd:simpleContent><xsd:extension base="udt:TextType"/></xsd:simpleContent></xsd:complexType></xsd:schema>`,
    'common/UBL-CommonExtensionComponents-2.1.xsd': `<xsd:schema ${XSD} targetNamespace="urn:ext"><xsd:element name="UBLExtensions" type="UBLExtensionsType"/><xsd:complexType name="UBLExtensionsType"><xsd:sequence><xsd:element ref="UBLExtension" maxOccurs="unbounded"/></xsd:sequence></xsd:complexType><xsd:element name="UBLExtension" type="UBLExtensionType"/><xsd:complexType name="UBLExtensionType"><xsd:sequence><xsd:element ref="cbc:Note" minOccurs="0"/><xsd:element ref="ExtensionURI" minOccurs="0"/><xsd:element ref="ExtensionContent"/></xsd:sequence></xsd:complexType><xsd:element name="ExtensionContent" type="ExtensionContentType"/><xsd:element name="ExtensionURI" type="ExtensionURIType"/><xsd:complexType name="ExtensionURIType"><xsd:simpleContent><xsd:extension base="udt:TextType"/></xsd:simpleContent></xsd:complexType></xsd:schema>`,
    'common/UBL-ExtensionContentDataType-2.1.xsd': `<xsd:schema ${XSD}><xsd:complexType name="ExtensionContentType"><xsd:sequence><xsd:any namespace="##other" processContents="lax"/></xsd:sequence></xsd:complexType></xsd:schema>`,
    'common/UBL-UnqualifiedDataTypes-2.1.xsd': `<xsd:schema ${XSD}><xsd:complexType name="TextType"><xsd:simpleContent><xsd:extension base="ccts-cct:TextType"/></xsd:simpleContent></xsd:complexType></xsd:schema>`,
    'maindoc/UBL-CreditNote-2.1.xsd': `<xsd:schema ${XSD}><xsd:complexType name="CreditNoteType"><xsd:sequence/></xsd:complexType></xsd:schema>`,
    'maindoc/UBL-Invoice-2.1.xsd': `<xsd:schema ${XSD}><xsd:complexType name="InvoiceType"><xsd:sequence><xsd:element ref="ext:UBLExtensions" minOccurs="0"/><xsd:element ref="cac:Party"/></xsd:sequence></xsd:complexType></xsd:schema>`,
    ...overrides,
  };
  return (path) => {
    const file = files[path];
    if (file === undefined) {
      throw new Error(`unexpected read of ${path}`);
    }
    return file;
  };
}

describe('readUblXsd', () => {
  it('reads the two documents and every complex type they reach, by name', () => {
    expect(pinned.types.size).toBe(113);
    expect(pinned.types.has('Invoice')).toBe(true);
    expect(pinned.types.has('CreditNote')).toBe(true);
    expect([...pinned.types.keys()]).toEqual([...pinned.types.keys()].sort());
  });

  it('reads the children of a type in schema order, with their cardinality and type', () => {
    expect(pinned.types.get('PaymentMeans')?.map(show)).toEqual([
      'ID:Identifier 0..1',
      'PaymentMeansCode:Code 1..1',
      'PaymentDueDate:Date 0..1',
      'PaymentChannelCode:Code 0..1',
      'InstructionID:Identifier 0..1',
      'InstructionNote:Text 0..n',
      'PaymentID:Identifier 0..n',
      'CardAccount=CardAccount 0..1',
      'PayerFinancialAccount=FinancialAccount 0..1',
      'PayeeFinancialAccount=FinancialAccount 0..1',
      'CreditAccount=CreditAccount 0..1',
      'PaymentMandate=PaymentMandate 0..1',
      'TradeFinancing=TradeFinancing 0..1',
    ]);
  });

  it('reads where UBL 2.1 lets an element repeat', () => {
    const child = (type: string, local: string) =>
      pinned.types.get(type)?.find((candidate) => candidate.local === local);

    expect(child('InvoiceLine', 'TaxTotal')?.repeats).toBe(true);
    expect(child('CreditNoteLine', 'TaxTotal')?.repeats).toBe(true);
    expect(child('AllowanceCharge', 'TaxTotal')?.repeats).toBe(false);
    expect(child('Invoice', 'PaymentTerms')?.repeats).toBe(true);
    expect(child('Address', 'BuildingNumber')).toEqual({
      kind: 'basic',
      local: 'BuildingNumber',
      min: 0,
      prefix: 'cbc',
      repeats: false,
      term: 'Text',
    });
    expect(child('Invoice', 'InvoiceLine')).toMatchObject({ min: 1, repeats: true });
    expect(child('Invoice', 'ID')).toMatchObject({ min: 1, repeats: false });
  });

  it('reads the term of a basic element through its unqualified data type', () => {
    const terms = (type: string) =>
      new Map(
        pinned.types
          .get(type)
          ?.flatMap((child) => (child.kind === 'basic' ? [[child.local, child.term]] : [])),
      );

    expect(terms('TaxTotal').get('TaxAmount')).toBe('Amount');
    expect(terms('TaxTotal').get('TaxIncludedIndicator')).toBe('Indicator');
    expect(terms('TaxCategory').get('Percent')).toBe('Numeric');
    expect(terms('Party').get('MarkCareIndicator')).toBe('Indicator');
    expect(terms('Invoice').get('IssueTime')).toBe('Time');
    expect(terms('PartyName').get('Name')).toBe('Text');
  });

  it('reads the attributes of each term from the core component types, as the unqualified data types tighten them', () => {
    const names = (term: string) =>
      pinned.terms
        .get(term)
        ?.attributes.map(({ name, required, type }) => `${name}${required ? '!' : ''}:${type}`);

    expect(names('Amount')).toEqual([
      'currencyID!:normalizedString',
      'currencyCodeListVersionID:normalizedString',
    ]);
    expect(names('Identifier')).toEqual([
      'schemeID:normalizedString',
      'schemeName:string',
      'schemeAgencyID:normalizedString',
      'schemeAgencyName:string',
      'schemeVersionID:normalizedString',
      'schemeDataURI:anyURI',
      'schemeURI:anyURI',
    ]);
    expect(names('Text')).toEqual(['languageID:language', 'languageLocaleID:normalizedString']);
    expect(names('Date')).toEqual([]);
  });

  it('reads the XSD type of each term’s value, through the data types', () => {
    expect(Object.fromEntries([...pinned.terms].map(([term, { value }]) => [term, value]))).toEqual(
      {
        Amount: 'decimal',
        BinaryObject: 'base64Binary',
        Code: 'normalizedString',
        Date: 'date',
        Identifier: 'normalizedString',
        Indicator: 'boolean',
        Measure: 'decimal',
        Numeric: 'decimal',
        Quantity: 'decimal',
        Text: 'string',
        Time: 'time',
      },
    );
  });

  it('reads the extension element, its leaves and its one element of another namespace', () => {
    const invoice = readUblXsd(modules());

    expect(invoice.types.get('Invoice')?.map(show)).toEqual([
      'UBLExtensions=UBLExtensions 0..1',
      'Party=Party 1..1',
    ]);
    expect(
      invoice.types.get('UBLExtension')?.map((child) => `${child.prefix}:${show(child)}`),
    ).toEqual([
      'cbc:Note:Text 0..1',
      'ext:ExtensionURI:Text 0..1',
      'ext:ExtensionContent=ExtensionContent 1..1',
    ]);
    expect(invoice.types.get('ExtensionContent')).toEqual([]);
    expect(invoice.wildcards).toEqual(new Map([['ExtensionContent', '##other']]));
    expect(invoice.namespaces.ext).toBe('urn:ext');
    expect(invoice.terms).toEqual(
      new Map([
        [
          'Text',
          {
            attributes: [{ name: 'languageID', required: false, type: 'string' }],
            value: 'string',
          },
        ],
      ]),
    );
  });

  it('fails when two elements read one term unlike each other', () => {
    const basics = `<xsd:schema ${XSD}><xsd:element name="Note" type="NoteType"/><xsd:complexType name="NoteType"><xsd:simpleContent><xsd:extension base="udt:TextType"/></xsd:simpleContent></xsd:complexType><xsd:element name="Name" type="NameType"/><xsd:complexType name="NameType"><xsd:simpleContent><xsd:extension base="udt:NameType"/></xsd:simpleContent></xsd:complexType></xsd:schema>`;
    const unqualified = `<xsd:schema ${XSD}><xsd:complexType name="TextType"><xsd:simpleContent><xsd:extension base="ccts-cct:TextType"/></xsd:simpleContent></xsd:complexType><xsd:complexType name="NameType"><xsd:simpleContent><xsd:restriction base="ccts-cct:TextType"><xsd:attribute name="languageID" use="required"/></xsd:restriction></xsd:simpleContent></xsd:complexType></xsd:schema>`;
    const party = `<xsd:schema ${XSD}><xsd:element name="Party" type="PartyType"/><xsd:complexType name="PartyType"><xsd:sequence><xsd:element ref="cbc:Note" minOccurs="0"/><xsd:element ref="cbc:Name" minOccurs="0"/></xsd:sequence></xsd:complexType></xsd:schema>`;

    expect(() =>
      readUblXsd(
        modules({
          'common/UBL-CommonAggregateComponents-2.1.xsd': party,
          'common/UBL-CommonBasicComponents-2.1.xsd': basics,
          'common/UBL-UnqualifiedDataTypes-2.1.xsd': unqualified,
        }),
      ),
    ).toThrow('`cbc:Name` reads the term Text unlike its other elements');
  });

  it('fails when a type is not a plain sequence of element references', () => {
    const choice = `<xsd:schema ${XSD}><xsd:element name="Party" type="PartyType"/><xsd:complexType name="PartyType"><xsd:choice/></xsd:complexType></xsd:schema>`;

    expect(() =>
      readUblXsd(modules({ 'common/UBL-CommonAggregateComponents-2.1.xsd': choice })),
    ).toThrow('`PartyType` is not one xsd:sequence of element references');
  });

  it('fails on an occurrence other than 0, 1 or unbounded', () => {
    const twice = `<xsd:schema ${XSD}><xsd:complexType name="InvoiceType"><xsd:sequence><xsd:element ref="cac:Party" maxOccurs="2"/></xsd:sequence></xsd:complexType></xsd:schema>`;

    expect(() => readUblXsd(modules({ 'maindoc/UBL-Invoice-2.1.xsd': twice }))).toThrow(
      '`cac:Party` in `InvoiceType` occurs 1..2',
    );
  });

  it('fails when a basic type does not extend an unqualified data type', () => {
    const plain = `<xsd:schema ${XSD}><xsd:element name="Note" type="NoteType"/><xsd:complexType name="NoteType"><xsd:simpleContent><xsd:extension base="xsd:string"/></xsd:simpleContent></xsd:complexType></xsd:schema>`;

    expect(() =>
      readUblXsd(modules({ 'common/UBL-CommonBasicComponents-2.1.xsd': plain })),
    ).toThrow('`cbc:Note` has the type `NoteType`, which extends no udt: type');
  });

  it('fails on an element reference it cannot resolve', () => {
    const unknown = `<xsd:schema ${XSD}><xsd:complexType name="InvoiceType"><xsd:sequence><xsd:element ref="cac:Nowhere"/><xsd:element ref="sig:Signature"/></xsd:sequence></xsd:complexType></xsd:schema>`;

    expect(() => readUblXsd(modules({ 'maindoc/UBL-Invoice-2.1.xsd': unknown }))).toThrow(
      '`cac:Nowhere` in `InvoiceType` has no global declaration',
    );
  });
});

/**
 * A Peppol structure element for the containment tests.
 *
 * @param term - `prefix:Local`.
 * @param children - Its children.
 * @param options - Its cap and attributes.
 * @param options.attributes - Its attribute names.
 * @param options.max - Its maximum occurrences.
 * @returns The element.
 */
function element(
  term: string,
  children: readonly PeppolElement[] = [],
  options: { attributes?: readonly string[]; max?: number } = {},
): PeppolElement {
  const [ns = '', local = ''] = term.split(':');
  return {
    attributes: (options.attributes ?? []).map((name) => ({ name })),
    children,
    local,
    max: options.max ?? 1,
    ns,
  };
}

describe('requirePeppolWithinUbl', () => {
  it('holds for the pinned Peppol structure', () => {
    expect(() => {
      requirePeppolWithinUbl(
        loadStructureDocuments().map((document) => document.root),
        pinned,
      );
    }).not.toThrow();
  });

  it('names every element where the Peppol structure leaves UBL 2.1', () => {
    const invoice = element('ubl:Invoice', [
      element('cbc:ID', [], { attributes: ['schemeID'] }),
      element('cbc:Note', [], { attributes: ['languageID'], max: Infinity }),
      element('cbc:DueDate', [], { max: 2 }),
      element('cac:AccountingSupplierParty', [element('cac:Party', [element('cbc:Shoe')])]),
      element('cac:Delivery', [], { max: Infinity }),
      element('cbc:DocumentCurrencyCode', [], { attributes: ['currencyID'] }),
    ]);

    let message = '';
    try {
      requirePeppolWithinUbl([invoice, element('ubl:Order')], pinned);
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message.split('\n').slice(1, -1)).toEqual([
      '- /Invoice/cbc:Note/@languageID: UBL 2.1 reads a Text as text, with no attributes',
      '- /Invoice/cbc:DueDate: Peppol lets it repeat, UBL 2.1 does not',
      '- /Invoice/cac:AccountingSupplierParty/cac:Party/cbc:Shoe: UBL 2.1 does not define it there',
      '- /Invoice/cbc:DocumentCurrencyCode/@currencyID: UBL 2.1 gives a Code no such attribute',
      '- /Order: UBL 2.1 does not define it there',
    ]);
  });
});

describe('renderGrammar', () => {
  it('is what the reader decodes back to the children, occurrences and terms the schemas declare', () => {
    for (const [type, children] of pinned.types) {
      expect(
        childrenOf(type as Parameters<typeof childrenOf>[0]).map((child) => ({
          kind: child.kind,
          min: child.min,
          name: child.name,
          prefix: child.prefix,
          repeats: child.repeats,
          ...(child.kind === 'aggregate'
            ? { type: child.type }
            : {
                term: {
                  attributes: child.term.attributes.map(({ name, required, type: of }) => ({
                    name,
                    required,
                    type: of,
                  })),
                  name: child.term.name,
                  value: child.term.value,
                },
              }),
          ...(child.kind === 'valued'
            ? { attributes: child.attributes.map(([name]) => name) }
            : {}),
        })),
      ).toEqual(
        children.map((child) => {
          const shared = {
            min: child.min,
            name: `${child.prefix}:${child.local}`,
            prefix: child.prefix,
            repeats: child.repeats,
          };
          if (child.kind === 'aggregate') {
            return { ...shared, kind: 'aggregate', type: child.type };
          }
          const term = pinned.terms.get(child.term);
          const valued = !['Date', 'Indicator', 'Numeric', 'Text', 'Time'].includes(child.term);
          return {
            ...shared,
            kind: valued ? 'valued' : 'text',
            term: {
              attributes: (term?.attributes ?? []).map(({ name, required, type: of }) => ({
                name,
                required,
                type: of === 'normalizedString' ? 'string' : of,
              })),
              name: child.term,
              value: term?.value,
            },
            ...(valued ? { attributes: term?.attributes.map(({ name }) => name) } : {}),
          };
        }),
      );
    }
    const aggregates = [...pinned.types.keys()].flatMap((type) =>
      childrenOf(type as Parameters<typeof childrenOf>[0]).filter(
        (child) => child.kind === 'aggregate',
      ),
    );
    expect([
      ...new Set(
        aggregates.flatMap((child) =>
          child.wildcard === undefined ? [] : [`${child.name} ${child.wildcard}`],
        ),
      ),
    ]).toEqual(['ext:ExtensionContent ##other']);
    expect(
      [...pinned.types.keys()].flatMap((type) =>
        childrenOf(type as Parameters<typeof childrenOf>[0]).filter(
          (child) => child.namespace !== pinned.namespaces[child.prefix],
        ),
      ),
    ).toEqual([]);
  });

  it('writes how often each child occurs after its name', () => {
    const grammar = renderGrammar(pinned, 'x');

    expect(grammar).toContain('~+UBLExtensions #UBLVersionID');
    expect(grammar).toContain('+LegalMonetaryTotal=MonetaryTotal! +InvoiceLine+"');
    expect(grammar).toContain('UBLExtensions: "~+UBLExtension+"');
    expect(grammar).toContain('%IssueDate! :IssueTime %DueDate');
  });

  it('fails on a term it has no reading for', () => {
    const xsd: UblXsd = {
      namespaces: { cac: 'urn:cac', cbc: 'urn:cbc', ext: 'urn:ext' },
      terms: new Map([['Graphic', { attributes: [], value: 'base64Binary' }]]),
      types: new Map([
        [
          'Invoice',
          [
            {
              kind: 'basic',
              local: 'Logo',
              min: 0,
              prefix: 'cbc',
              repeats: false,
              term: 'Graphic',
            },
          ],
        ],
      ]),
      wildcards: new Map(),
    };

    expect(() => renderGrammar(xsd, 'x')).toThrow(
      'UBL 2.1 term `Graphic` (`cbc:Logo`) has no reading',
    );
  });

  it('fails on a name a marker or a suffix could be read in', () => {
    const xsd: UblXsd = {
      namespaces: { cac: 'urn:cac', cbc: 'urn:cbc', ext: 'urn:ext' },
      terms: new Map([['Text', { attributes: [], value: 'string' }]]),
      types: new Map([
        [
          'Invoice',
          [
            {
              kind: 'basic',
              local: 'Odd-Name',
              min: 0,
              prefix: 'cbc',
              repeats: false,
              term: 'Text',
            },
          ],
        ],
      ]),
      wildcards: new Map(),
    };

    expect(() => renderGrammar(xsd, 'x')).toThrow(
      '`cbc:Odd-Name` is not a name of letters and digits',
    );
  });
});

describe('renderTypes', () => {
  let source = '';

  beforeAll(async () => {
    source = await formatGenerated(TYPES_FILE, renderTypes(pinned, 'os-UBL-2.1 (2.1)'));
  });

  it('starts with the AUTO-GENERATED header', () => {
    expect(source.split('\n')[0]).toBe(
      '// AUTO-GENERATED from os-UBL-2.1 (2.1) by scripts/codegen/generate-ubl.ts — do not edit.',
    );
  });

  it('types a child as a list exactly where UBL 2.1 lets it repeat', () => {
    expect(source).toContain('  paymentId?: UblIdentifier[];');
    expect(source).toContain('  paymentDueDate?: string;');
    expect(source).toContain('  creditAccount?: UblCreditAccount;');
    expect(source).toContain('  payeeFinancialAccount?: UblFinancialAccount;');
    expect(source).toContain('  instructionNote?: string[];');
  });

  it('documents each property with its qualified name and cardinality only', () => {
    expect(source).toContain(
      '  /** `cbc:PaymentMeansCode`, 1..1. */\n  paymentMeansCode?: UblCode;',
    );
    expect(source).not.toContain('ccts:');
  });

  it('gives each document its kind and each valued term its attributes', () => {
    expect(source).toContain(
      "export interface UblInvoice {\n  /** Discriminant of the view union: always `Invoice`. */\n  kind: 'Invoice';",
    );
    expect(source).toContain(
      'export interface UblAmount {\n  /** The value, as written. */\n  value: string;\n  /** Attribute `currencyID`. */\n  currencyId?: string;',
    );
  });
});

describe('readSchemaSet', () => {
  const set = readSchemaSet(
    (path) => readSpecFile('ubl-2.1', path),
    listSpecFiles('ubl-2.1', '**/*.xsd'),
  );

  it('reads the target namespace of every pinned module', () => {
    expect(set.namespaces).toEqual(
      expect.arrayContaining([
        'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
        'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
        'urn:oasis:names:specification:ubl:schema:xsd:UnqualifiedDataTypes-2',
        'urn:un:unece:uncefact:data:specification:CoreComponentTypeSchemaModule:2',
        'http://www.w3.org/2000/09/xmldsig#',
        'http://uri.etsi.org/01903/v1.3.2#',
      ]),
    );
    expect(new Set(set.namespaces).size).toBe(set.namespaces.length);
  });

  it('reads the global elements the signature schemas declare, by namespace', () => {
    const elements = new Map(
      set.signatures.map(({ elements: names, namespace }) => [namespace, names]),
    );

    expect(
      elements.get('urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2'),
    ).toEqual(['UBLDocumentSignatures']);
    expect(
      elements.get('urn:oasis:names:specification:ubl:schema:xsd:SignatureAggregateComponents-2'),
    ).toEqual(['SignatureInformation']);
    expect(elements.get('http://www.w3.org/2000/09/xmldsig#')).toEqual(
      expect.arrayContaining(['Signature', 'SignedInfo', 'KeyInfo', 'X509Data']),
    );
    expect(elements.get('http://uri.etsi.org/01903/v1.3.2#')).toEqual(
      expect.arrayContaining(['QualifyingProperties', 'SignedProperties']),
    );
    expect([...elements.keys()]).toHaveLength(6);
  });

  it('renders a module the parser reads, behind the AUTO-GENERATED header', async () => {
    const source = await formatGenerated(SCHEMA_SET_FILE, renderSchemaSet(set, 'x'));

    expect(source).toMatch(/^\/\/ AUTO-GENERATED from x by scripts\/codegen\/generate-ubl\.ts/u);
    expect(source).toContain("'http://www.w3.org/2000/09/xmldsig#':");
  });

  it('fails on a module that is not a schema, or has no target namespace', () => {
    expect(() => readSchemaSet(() => '<x/>', ['a.xsd'])).toThrow('a.xsd is not an XML schema.');
    expect(() => readSchemaSet(() => `<xsd:schema ${XSD}/>`, ['a.xsd'])).toThrow(
      'a.xsd has no target namespace.',
    );
  });
});
