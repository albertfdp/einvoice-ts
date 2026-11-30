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
];
