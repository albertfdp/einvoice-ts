/**
 * Documents for the UBL 2.1 structure step, each with the issues `parse()` of
 * `@einvoice-ts/parser/oioubl` reports on it as `id xpath`. `oioubl.test.ts` asserts the issues;
 * `structure-xmllint.test.ts` asserts that xmllint rejects exactly the documents with an issue.
 */

const NAMESPACES = [
  'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"',
  'xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"',
  'xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"',
  'xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"',
  'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"',
].join(' ');

/** The required content of a UBL 2.1 invoice after its `cbc:IssueDate`. */
const REST =
  '<cac:AccountingSupplierParty/><cac:AccountingCustomerParty/><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="DKK">1</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="DKK">1</cbc:LineExtensionAmount><cac:Item/></cac:InvoiceLine>';

/**
 * The smallest valid UBL 2.1 invoice, with what a case adds or changes.
 *
 * @param parts - The pieces to put in.
 * @param parts.after - Content after `cbc:IssueDate`.
 * @param parts.attributes - Attributes of the document element.
 * @param parts.before - Content before `cbc:ID`.
 * @param parts.head - Content between `cbc:ID` and `cbc:IssueDate`.
 * @param parts.tail - Content in place of the required rest.
 * @returns The invoice.
 */
function invoice(
  parts: {
    after?: string;
    attributes?: string;
    before?: string;
    head?: string;
    tail?: string;
  } = {},
): string {
  return `<Invoice ${NAMESPACES}${parts.attributes === undefined ? '' : ` ${parts.attributes}`}>${parts.before ?? ''}<cbc:ID>1</cbc:ID>${parts.head ?? ''}<cbc:IssueDate>2020-01-01</cbc:IssueDate>${parts.after ?? ''}${parts.tail ?? REST}</Invoice>`;
}

/**
 * An extension block holding the given content.
 *
 * @param content - The content of `ext:ExtensionContent`.
 * @param attributes - Attributes of `ext:ExtensionContent`.
 * @returns The `ext:UBLExtensions` element.
 */
function extension(content: string, attributes = ''): string {
  return `<ext:UBLExtensions><ext:UBLExtension><cbc:ID>1</cbc:ID><ext:ExtensionURI>urn:x</ext:ExtensionURI><ext:ExtensionContent${attributes}>${content}</ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>`;
}

/** A case: a document and the issues the structure step reports on it, as `id xpath`. */
export interface StructureCase {
  /** The issues, in document order. */
  readonly issues: readonly string[];
  /** What the case is. */
  readonly name: string;
  /** The document. */
  readonly xml: string;
}

const X = 'xmlns:x="urn:x"';
const XSD = 'xmlns:xsd="http://www.w3.org/2001/XMLSchema"';
const LINE = '/Invoice[1]/cac:InvoiceLine[1]';
const TOTAL = '/Invoice[1]/cac:LegalMonetaryTotal[1]';
const CONTENT = '/Invoice[1]/ext:UBLExtensions[1]/ext:UBLExtension[1]/ext:ExtensionContent[1]';

/** The cases. */
export const STRUCTURE_CASES: readonly StructureCase[] = [
  { issues: [], name: 'the smallest valid invoice', xml: invoice() },
  {
    issues: [],
    name: 'every element in a default namespace, as written',
    xml: invoice().replace(
      '<cbc:ID>1</cbc:ID>',
      '<ID xmlns="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">1</ID>',
    ),
  },
  {
    issues: [],
    name: 'xsi:schemaLocation, a comment, a processing instruction and whitespace',
    xml: invoice({
      attributes: 'xsi:schemaLocation="urn:x x.xsd" xsi:noNamespaceSchemaLocation="y"',
      head: ' <!-- c --> <?p x?>\n',
    }),
  },
  {
    issues: ['EINV-XML-UNKNOWN-ELEMENT /Invoice[1]/cbc:Foo[1]'],
    name: 'an element UBL 2.1 does not define',
    xml: invoice({ head: '<cbc:Foo><cbc:Bar/></cbc:Foo>' }),
  },
  {
    issues: ['EINV-XML-UNKNOWN-ELEMENT /Invoice[1]/cac:ID[1]'],
    name: 'an element in the wrong namespace',
    xml: invoice({ head: '<cac:ID/>' }),
  },
  {
    issues: ['EINV-XML-ORDER /Invoice[1]/cbc:ID[1]'],
    name: 'an element out of sequence',
    xml: invoice({ before: '<cbc:CopyIndicator>true</cbc:CopyIndicator>' }),
  },
  {
    issues: ['EINV-XML-CARDINALITY /Invoice[1]/cbc:IssueDate[2]'],
    name: 'an element past the one occurrence UBL 2.1 allows',
    xml: invoice({ tail: `<cbc:IssueDate>2020-01-02</cbc:IssueDate>${REST}` }),
  },
  {
    issues: [],
    name: 'two payment terms and two notes, as UBL 2.1 allows',
    xml: invoice({ after: '<cbc:Note>a</cbc:Note><cbc:Note>b</cbc:Note>' }).replace(
      '<cac:LegalMonetaryTotal>',
      '<cac:PaymentTerms><cbc:Note>1</cbc:Note></cac:PaymentTerms><cac:PaymentTerms><cbc:Note>2</cbc:Note></cac:PaymentTerms><cac:LegalMonetaryTotal>',
    ),
  },
  {
    issues: ['EINV-XML-CARDINALITY /Invoice[1]', 'EINV-XML-CARDINALITY /Invoice[1]'],
    name: 'a document without its required elements',
    xml: invoice({ tail: '<cac:AccountingSupplierParty/><cac:AccountingCustomerParty/>' }),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${LINE}`],
    name: 'a line without its item',
    xml: invoice().replace('<cac:Item/>', ''),
  },
  {
    issues: [
      'EINV-XML-UNKNOWN-ATTRIBUTE /Invoice[1]/@foo',
      'EINV-XML-UNKNOWN-ATTRIBUTE /Invoice[1]/@xsi:type',
    ],
    name: 'attributes UBL 2.1 does not give an aggregate',
    xml: invoice({ attributes: 'foo="1" xsi:type="x"' }),
  },
  {
    issues: [
      `EINV-XML-UNKNOWN-ATTRIBUTE ${TOTAL}/cbc:PayableAmount[1]/@foo`,
      `EINV-XML-UNKNOWN-ATTRIBUTE ${TOTAL}/cbc:PayableAmount[1]/@cbc:currencyID`,
    ],
    name: 'attributes UBL 2.1 does not give a leaf',
    xml: invoice().replace(
      'currencyID="DKK">1</cbc:PayableAmount>',
      'currencyID="DKK" foo="1" cbc:currencyID="x">1</cbc:PayableAmount>',
    ),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${TOTAL}/cbc:PayableAmount[1]`],
    name: 'an amount without its currency',
    xml: invoice().replace('<cbc:PayableAmount currencyID="DKK">', '<cbc:PayableAmount>'),
  },
  {
    issues: ['EINV-XML-MIXED-CONTENT /Invoice[1]'],
    name: 'text in an aggregate, even a non-breaking space',
    xml: invoice({ head: ' x' }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ELEMENT ${TOTAL}/cbc:PayableAmount[1]/cbc:ID[1]`],
    name: 'an element in a leaf',
    xml: invoice().replace(
      'currencyID="DKK">1</cbc:PayableAmount>',
      'currencyID="DKK">1<cbc:ID>1</cbc:ID></cbc:PayableAmount>',
    ),
  },
  {
    issues: [],
    name: 'a leaf whose value a comment and a CDATA section split',
    xml: invoice().replace(
      'currencyID="DKK">1</cbc:PayableAmount>',
      'currencyID="DKK">1<!-- c --><![CDATA[2]]></cbc:PayableAmount>',
    ),
  },
  {
    issues: [
      'EINV-XSD-LEXICAL /Invoice[1]/cbc:IssueDate[1]',
      `EINV-XSD-LEXICAL ${TOTAL}/cbc:PayableAmount[1]`,
    ],
    name: 'values outside the lexical space of their type',
    xml: invoice()
      .replace(
        '<cbc:IssueDate>2020-01-01</cbc:IssueDate>',
        '<cbc:IssueDate>2019-02-29</cbc:IssueDate>',
      )
      .replace(
        'currencyID="DKK">1</cbc:PayableAmount>',
        'currencyID="DKK">1e2</cbc:PayableAmount>',
      ),
  },
  {
    issues: [
      'EINV-XSD-LEXICAL /Invoice[1]/cbc:Note[1]/@languageID',
      'EINV-XSD-LEXICAL /Invoice[1]/cbc:Note[2]/@languageID',
    ],
    name: 'attribute values outside the lexical space of their type',
    xml: invoice({
      after:
        '<cbc:Note languageID="da_DK">a</cbc:Note><cbc:Note languageID="">b</cbc:Note><cbc:Note languageID="da">c</cbc:Note>',
    }),
  },
  {
    issues: [],
    name: 'an extension holding an element of another namespace',
    xml: invoice({ before: extension('<x:Foo xmlns:x="urn:x" a="1"><x:Bar/>text</x:Foo>') }),
  },
  {
    issues: [],
    name: 'an extension holding an element of the cbc namespace the grammar does not declare',
    xml: invoice({ before: extension('<cbc:Nope/>') }),
  },
  {
    issues: [`EINV-XSD-LEXICAL ${CONTENT}/cbc:IssueDate[1]`],
    name: 'an extension holding a cbc element the grammar declares, with a value it rejects',
    xml: invoice({ before: extension('<cbc:IssueDate>x</cbc:IssueDate>') }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ELEMENT ${CONTENT}/cac:Party[1]/cbc:Nope[1]`],
    name: 'an extension holding a cac element the grammar declares, with content it rejects',
    xml: invoice({ before: extension('<cac:Party><cbc:Nope/></cac:Party>') }),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${CONTENT}`],
    name: 'an empty extension',
    xml: invoice({ before: extension('') }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ELEMENT ${CONTENT}/Foo[1]`],
    name: 'an extension holding an element in no namespace',
    xml: invoice({ before: extension('<Foo xmlns=""/>') }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ELEMENT ${CONTENT}/ext:Foo[1]`],
    name: 'an extension holding an element of the ext namespace',
    xml: invoice({ before: extension('<ext:Foo/>') }),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${CONTENT}/x:Foo[2]`],
    name: 'an extension holding two elements',
    xml: invoice({ before: extension('<x:Foo xmlns:x="urn:x"/><x:Foo xmlns:x="urn:x"/>') }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ATTRIBUTE ${CONTENT}/@a`, `EINV-XML-MIXED-CONTENT ${CONTENT}`],
    name: 'an extension with an attribute and text of its own',
    xml: invoice({ before: extension('x<x:Foo xmlns:x="urn:x"/>', ' a="1"') }),
  },
  {
    issues: [`EINV-XSD-LEXICAL ${CONTENT}/x:Foo[1]/cbc:IssueDate[1]`],
    name: 'an element of another namespace wrapping a cbc element with a value UBL 2.1 rejects',
    xml: invoice({
      before: extension(`<x:Foo ${X}><cbc:IssueDate>not a date</cbc:IssueDate></x:Foo>`),
    }),
  },
  {
    issues: [
      `EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/x:Bar[1]/cac:InvoiceLine[1]`,
      `EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/x:Bar[1]/cac:InvoiceLine[1]`,
      `EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/x:Bar[1]/cac:InvoiceLine[1]`,
    ],
    name: 'a cac element two foreign elements deep in an extension, without its required children',
    xml: invoice({ before: extension(`<x:Foo ${X}><x:Bar><cac:InvoiceLine/></x:Bar></x:Foo>`) }),
  },
  {
    issues: Array.from({ length: 6 }, () => `EINV-XML-CARDINALITY ${CONTENT}/Invoice[1]`),
    name: 'an extension holding an empty invoice',
    xml: invoice({ before: extension('<Invoice/>') }),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/ext:UBLExtensions[1]`],
    name: 'a foreign element in an extension holding an empty ext:UBLExtensions',
    xml: invoice({ before: extension(`<x:Foo ${X}><ext:UBLExtensions/></x:Foo>`) }),
  },
  {
    issues: [],
    name: 'a foreign element in an extension holding text, a valid cbc element and an extension content',
    xml: invoice({
      before: extension(
        `<x:Foo ${X}>text<cbc:Note>n</cbc:Note>more<ext:ExtensionContent><x:a/></ext:ExtensionContent></x:Foo>`,
      ),
    }),
  },
  {
    issues: [`EINV-XML-CARDINALITY ${CONTENT}/sig:SignatureInformation[1]/cbc:Amount[1]`],
    name: 'an element of a signature namespace the signature schemas do not declare, wrapping a cbc element',
    xml: invoice({
      before: extension(
        '<sig:SignatureInformation xmlns:sig="urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2"><cbc:Amount>1</cbc:Amount></sig:SignatureInformation>',
      ),
    }),
  },
  {
    issues: [],
    name: 'xsi:type naming the type UBL 2.1 gives the element',
    xml: invoice({
      after: '<cac:AccountingSupplierParty xsi:type="cac:SupplierPartyType"/>',
      attributes: 'xsi:type="InvoiceType"',
      head: '<cbc:UUID xsi:type="cbc:UUIDType">1</cbc:UUID>',
      tail: REST.replace('<cac:AccountingSupplierParty/>', ''),
    }),
  },
  {
    issues: [
      '/Invoice[1]/cbc:Note[1]/@xsi:type',
      '/Invoice[1]/cbc:Note[2]/@xsi:type',
      '/Invoice[1]/cac:AccountingSupplierParty[1]/@xsi:type',
    ].map((xpath) => `EINV-XML-UNKNOWN-ATTRIBUTE ${xpath}`),
    name: 'xsi:type naming another type than the one UBL 2.1 gives the element',
    xml: invoice({
      after:
        '<cbc:Note xsi:type="cbc:IDType">n</cbc:Note><cbc:Note xsi:type="q:NoteType">n</cbc:Note><cac:AccountingSupplierParty xsi:type="cac:PartyType"/>',
      tail: REST.replace('<cac:AccountingSupplierParty/>', ''),
    }),
  },
  {
    issues: [],
    name: 'xsi:type in an extension naming types the element then holds',
    xml: invoice({
      before: extension(
        `<x:Foo ${X} ${XSD}><x:a xsi:type="cbc:IDType">a</x:a><x:b xsi:type="cac:PartyType"/><x:c xsi:type="xsd:string">c</x:c><x:d xsi:type="xsd:anyType"><x:e/>t</x:d><x:f xsi:type="xsd:decimal"> 1.5 </x:f><x:g xmlns:udt="urn:oasis:names:specification:ubl:schema:xsd:UnqualifiedDataTypes-2" xsi:type="udt:IdentifierType">g</x:g></x:Foo>`,
      ),
    }),
  },
  {
    issues: [
      `EINV-XML-UNKNOWN-ELEMENT ${CONTENT}/x:Foo[1]/x:a[1]/x:y[1]`,
      `EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/x:b[1]`,
      `EINV-XML-UNKNOWN-ELEMENT ${CONTENT}/x:Foo[1]/x:c[1]/cbc:Bogus[1]`,
      `EINV-XSD-LEXICAL ${CONTENT}/x:Foo[1]/x:d[1]`,
      ...Array.from({ length: 6 }, () => `EINV-XML-CARDINALITY ${CONTENT}/x:Foo[1]/x:e[1]`),
    ],
    name: 'xsi:type in an extension naming types the element does not hold',
    xml: invoice({
      before: extension(
        `<x:Foo ${X} ${XSD}><x:a xsi:type="cbc:IDType"><x:y/></x:a><x:b xsi:type="cbc:AmountType">1</x:b><x:c xsi:type="cac:PartyType"><cbc:Bogus/></x:c><x:d xsi:type="xsd:date">x</x:d><x:e xsi:type="InvoiceType"/></x:Foo>`,
      ),
    }),
  },
  {
    issues: [`EINV-XSD-LEXICAL ${CONTENT}/x:Foo[1]/x:c[1]`],
    name: 'xsi:type in an extension naming xs:QName, its prefix resolved where the value stands',
    xml: invoice({
      before: extension(
        `<x:Foo ${X} ${XSD}><x:a xmlns:p="urn:p" xsi:type="xsd:QName">p:a</x:a><x:b xsi:type="xsd:QName"> x:b </x:b><x:c xsi:type="xsd:QName">q:c</x:c></x:Foo>`,
      ),
    }),
  },
  {
    issues: ['a', 'b', 'c', 'd', 'e', 'f'].map(
      (name) => `EINV-XML-UNKNOWN-ATTRIBUTE ${CONTENT}/x:Foo[1]/x:${name}[1]/@xsi:type`,
    ),
    name: 'xsi:type in an extension naming no type',
    xml: invoice({
      before: extension(
        `<x:Foo ${X} ${XSD}><x:a xsi:type="Bogus"/><x:b xsi:type="q:IDType"/><x:c xsi:type=" cbc:IDType "/><x:d xsi:type="x:IDType"/><x:e xsi:type="xsd:bogus"/><x:f xsi:type="cbc:1D"/></x:Foo>`,
      ),
    }),
  },
  {
    issues: [
      `EINV-XML-UNKNOWN-ATTRIBUTE ${CONTENT.replace('/Invoice[1]', '/ubl:Invoice[1]')}/x:Foo[1]/@xsi:type`,
    ],
    name: 'xsi:type in an extension naming a type in no namespace',
    xml: invoice({ before: extension(`<x:Foo ${X} xsi:type="IDType"/>`) })
      .replace(
        '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"',
        '<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"',
      )
      .replace('</Invoice>', '</ubl:Invoice>'),
  },
  {
    issues: [
      '/Invoice[1]',
      CONTENT,
      '/Invoice[1]/cac:AccountingSupplierParty[1]',
      '/Invoice[1]/cac:AccountingCustomerParty[1]',
    ].map((xpath) => `EINV-XML-MIXED-CONTENT ${xpath}`),
    name: 'CDATA sections where only elements may be, even empty or whitespace',
    xml: invoice({
      after:
        '<cac:AccountingSupplierParty><![CDATA[ ]]></cac:AccountingSupplierParty><cac:AccountingCustomerParty><![CDATA[]]></cac:AccountingCustomerParty>',
      before: `<![CDATA[\n]]>${extension(`<![CDATA[ ]]><x:Foo ${X}/>`)}`,
      tail: REST.replace('<cac:AccountingSupplierParty/><cac:AccountingCustomerParty/>', ''),
    }),
  },
  {
    issues: [],
    name: 'a CDATA section in a value, and whitespace written as a character reference between elements',
    xml: invoice({
      after: '<cbc:Note><![CDATA[ a ]]>b<![CDATA[]]></cbc:Note>',
      head: '&#32;&#10;',
    }),
  },
  {
    issues: [],
    name: 'an invoice whose extension holds an empty credit note, which the invoice schema does not declare',
    xml: invoice({
      before: extension(
        '<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"/>',
      ),
    }),
  },
  {
    issues: [`EINV-XML-UNKNOWN-ATTRIBUTE ${CONTENT}/x:Foo[1]/@xsi:type`],
    name: 'an invoice whose extension holds xsi:type naming the credit note type, which the invoice schema does not declare',
    xml: invoice({
      before: extension(
        `<x:Foo ${X} xmlns:cn="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" xsi:type="cn:CreditNoteType"/>`,
      ),
    }),
  },
];
