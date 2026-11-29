/**
 * A condensed Peppol BIS structure for the generator tests: an invoice and a credit note that
 * keep every shape the real files have (shared parts, cardinalities, attributes, defaults, fixed
 * values, small and large code lists, elements that differ between the two documents) at a
 * fraction of the size, plus a code-list index with the real counts.
 */
import type { CodeListIndex, CodeListInfo } from './spec-sources.ts';
import type { StructureDocument } from './structure-ir.ts';

import { CODE_LIST_SPECS, codeListNames } from '../generate-codelists.ts';
import { parseStructure } from './structure-ir.ts';

/** Provenance string used in the fixture headers. */
export const FIXTURE_PROVENANCE = 'OpenPEPPOL/peppol-bis-invoice-3@0123456789abcdef (3.0.21)';

interface AttributeSpec {
  readonly bt?: string;
  readonly desc?: string;
  readonly lists?: readonly string[];
  readonly name?: string;
  readonly optional?: boolean;
  readonly rules?: readonly string[];
}

interface LeafSpec {
  readonly attrs?: readonly string[];
  readonly bt?: string;
  readonly card?: string;
  readonly def?: string;
  readonly desc?: string;
  readonly fixed?: string;
  readonly lists?: readonly string[];
  readonly name?: string;
  readonly rules?: readonly string[];
  readonly type?: string;
}

interface GroupSpec {
  readonly bt?: string;
  readonly card?: string;
  readonly desc?: string;
  readonly name?: string;
  readonly rules?: readonly string[];
}

/** Real code counts of the 3.0.21 lists, by structure identifier. */
const CODE_LIST_COUNTS: Readonly<Record<string, number>> = {
  eas: 94,
  ICD: 240,
  ISO3166: 251,
  ISO4217: 179,
  MimeCode: 6,
  SEPA: 1,
  'UNCL1001-cn': 5,
  'UNCL1001-inv': 27,
  UNCL1153: 818,
  UNCL2005: 3,
  UNCL4461: 84,
  UNCL5189: 19,
  UNCL5305: 10,
  UNCL7143: 185,
  UNCL7161: 178,
  UNECERec20: 2162,
  vatex: 88,
};

/**
 * Renders the shared metadata children (`Name`, `Description`, `DataType`, `Reference`s).
 *
 * @param spec - The metadata.
 * @returns XML lines.
 */
function metadata(
  spec: GroupSpec & { readonly lists?: readonly string[]; readonly type?: string },
): string {
  return [
    spec.name === undefined ? '' : `<Name>${spec.name}</Name>`,
    spec.desc === undefined ? '' : `<Description>${spec.desc}</Description>`,
    spec.type === undefined ? '' : `<DataType>${spec.type}</DataType>`,
    spec.bt === undefined ? '' : `<Reference type="BUSINESS_TERM">${spec.bt}</Reference>`,
    ...(spec.rules ?? []).map((rule) => `<Reference type="RULE">${rule}</Reference>`),
    ...(spec.lists ?? []).map((list) => `<Reference type="CODE_LIST">${list}</Reference>`),
  ].join('');
}

/**
 * Renders an `<Attribute>`.
 *
 * @param name - Attribute name.
 * @param spec - Metadata.
 * @returns The XML.
 */
export function attribute(name: string, spec: AttributeSpec = {}): string {
  return `<Attribute${spec.optional === true ? ' usage="Optional"' : ''}><Term>${name}</Term>${metadata(spec)}</Attribute>`;
}

/**
 * Renders a basic `<Element>`.
 *
 * @param term - Qualified term.
 * @param spec - Cardinality, metadata, values and rendered attributes.
 * @returns The XML.
 */
export function leaf(term: string, spec: LeafSpec = {}): string {
  return [
    `<Element${spec.card === undefined ? '' : ` cardinality="${spec.card}"`}><Term>${term}</Term>`,
    metadata(spec),
    ...(spec.attrs ?? []),
    spec.def === undefined ? '' : `<Value type="DEFAULT">${spec.def}</Value>`,
    spec.fixed === undefined ? '' : `<Value type="FIXED">${spec.fixed}</Value>`,
    '</Element>',
  ].join('');
}

/**
 * Renders an aggregate `<Element>`.
 *
 * @param term - Qualified term.
 * @param spec - Cardinality and metadata.
 * @param children - Rendered children.
 * @returns The XML.
 */
export function group(term: string, spec: GroupSpec, children: readonly string[]): string {
  return `<Element${spec.card === undefined ? '' : ` cardinality="${spec.card}"`}><Term>${term}</Term>${metadata(spec)}${children.join('')}</Element>`;
}

const amount = (term: string, bt: string, name: string, card?: string): string =>
  leaf(term, {
    attrs: [
      attribute('currencyID', {
        desc: 'Mandatory attribute. Use BT-5',
        lists: ['ISO4217'],
        rules: ['PEPPOL-EN16931-CL007', 'PEPPOL-EN16931-R051'],
      }),
    ],
    bt,
    ...(card === undefined ? {} : { card }),
    name,
    rules: ['UBL-DT-01'],
    type: 'Amount',
  });

const taxScheme = (withDefault: boolean): string =>
  group('cac:TaxScheme', { name: 'TAX SCHEME' }, [
    leaf('cbc:ID', {
      desc: withDefault
        ? 'Mandatory element. Use “VAT”'
        : 'Mandatory element. For Seller VAT identifier (BT-31), use value “VAT”, for the seller tax registration identifier (BT-32), use != "VAT"',
      ...(withDefault ? { def: 'VAT' } : {}),
    }),
  ]);

const postalAddress = (
  term: string,
  bg: string,
  who: string,
  bts: readonly [string, string],
): string =>
  group(
    term,
    {
      bt: bg,
      ...(term === 'cac:Address' ? { card: '0..1' } : {}),
      name: `${who.toUpperCase()} POSTAL ADDRESS`,
    },
    [
      leaf('cbc:StreetName', {
        bt: bts[0],
        card: '0..1',
        desc: 'The main address line in an address.',
        name: `${who} address line 1`,
        type: 'Text',
      }),
      group('cac:Country', { name: 'COUNTRY' }, [
        leaf('cbc:IdentificationCode', {
          bt: bts[1],
          desc: 'A code that identifies the country.',
          lists: ['ISO3166'],
          name: `${who} country code`,
          rules: ['BR-CL-14'],
          type: 'Code',
        }),
      ]),
    ],
  );

const taxCategory = (term: string, bt: string, extra: readonly string[]): string =>
  group(term, { name: 'TAX CATEGORY' }, [
    leaf('cbc:ID', { bt, lists: ['UNCL5305'], name: 'VAT category code', type: 'Code' }),
    leaf('cbc:Percent', { bt: `${bt}-rate`, card: '0..1', name: 'VAT rate', type: 'Percentage' }),
    ...extra,
    taxScheme(true),
  ]);

const additionalDocumentReference = (defaulted: boolean): string =>
  group(
    'cac:AdditionalDocumentReference',
    {
      bt: 'BG-24',
      card: '0..n',
      name: 'ADDITIONAL SUPPORTING DOCUMENTS',
      rules: ['PEPPOL-EN16931-R080'],
    },
    [
      leaf('cbc:ID', {
        attrs: [
          attribute('schemeID', { lists: ['UNCL1153'], name: 'Scheme identifier', optional: true }),
        ],
        bt: 'BT-18, BT-122',
        name: 'Supporting document reference',
        rules: ['BR-52'],
        type: 'Identifier',
      }),
      leaf('cbc:DocumentTypeCode', {
        bt: 'BT-18',
        card: '0..1',
        ...(defaulted ? { def: '130' } : {}),
        name: 'Document type code',
        type: 'Code',
      }),
      group('cac:Attachment', { card: '0..1', name: 'ATTACHMENT' }, [
        leaf('cbc:EmbeddedDocumentBinaryObject', {
          attrs: [
            attribute('mimeCode', {
              lists: ['MimeCode'],
              name: 'Attached document Mime code',
              rules: ['UBL-DT-06'],
            }),
            attribute('filename', { name: 'Attached document Filename', rules: ['UBL-DT-07'] }),
          ],
          bt: 'BT-125',
          card: '0..1',
          name: 'Attached document',
          type: 'Binary object',
        }),
      ]),
    ],
  );

/** The part files, keyed by the href the root documents include them by. */
export const FIXTURE_PARTS: Readonly<Record<string, string>> = {
  'part/additional-docs.xml': additionalDocumentReference(true),
  'part/allowance-charge.xml': group(
    'cac:AllowanceCharge',
    { bt: 'BG-20, BG-21', card: '0..n', name: 'DOCUMENT LEVEL ALLOWANCES AND CHARGES' },
    [
      leaf('cbc:ChargeIndicator', {
        desc: 'Use “true” when informing about Charges and “false” when informing about Allowances.',
      }),
      leaf('cbc:AllowanceChargeReasonCode', {
        bt: 'BT-98, BT-105',
        card: '0..1',
        lists: ['UNCL5189', 'UNCL7161'],
        name: 'Document level allowance or charge reason code',
        type: 'Code',
      }),
      leaf('cbc:MultiplierFactorNumeric', {
        bt: 'BT-94,BT-101',
        card: '0..1',
        name: 'Document level allowance or charge percentage',
        type: 'Percentage',
      }),
      amount('cbc:Amount', 'BT-92,BT-99', 'Document level allowance or charge amount'),
      taxCategory('cac:TaxCategory', 'BT-95,BT-102', []),
    ],
  ),
  'part/customer-party.xml': group('cac:AccountingCustomerParty', { bt: 'BG-7', name: 'BUYER' }, [
    group('cac:Party', { name: 'PARTY' }, [
      leaf('cbc:EndpointID', {
        attrs: [
          attribute('schemeID', {
            lists: ['eas'],
            name: 'Buyer electronic address identification scheme identifier',
          }),
        ],
        bt: 'BT-49',
        name: 'Buyer electronic address',
        rules: ['BR-63'],
        type: 'Identifier',
      }),
      group('cac:PartyIdentification', { card: '0..1', name: 'PARTY IDENTIFICATION' }, [
        leaf('cbc:ID', {
          attrs: [attribute('schemeID', { lists: ['ICD'], optional: true })],
          bt: 'BT-46',
          name: 'Buyer identifier',
          type: 'Identifier',
        }),
      ]),
      postalAddress('cac:PostalAddress', 'BG-8', 'Buyer', ['BT-50', 'BT-55']),
      group('cac:PartyTaxScheme', { card: '0..1', name: 'PARTY VAT IDENTIFIER' }, [
        leaf('cbc:CompanyID', { bt: 'BT-48', name: 'Buyer VAT identifier', type: 'Identifier' }),
        taxScheme(true),
      ]),
      group('cac:PartyLegalEntity', { name: 'PARTY LEGAL ENTITY' }, [
        leaf('cbc:RegistrationName', { bt: 'BT-44', name: 'Buyer name', type: 'Text' }),
      ]),
    ]),
  ]),
  'part/delivery.xml': group(
    'cac:Delivery',
    { bt: 'BG-13', card: '0..1', name: 'DELIVERY INFORMATION' },
    [
      group('cac:DeliveryLocation', { card: '0..1' }, [
        postalAddress('cac:Address', 'BG-15', 'Deliver to', ['BT-75', 'BT-80']),
      ]),
    ],
  ),
  'part/item.xml': group('cac:Item', { bt: 'BG-31', name: 'ITEM INFORMATION' }, [
    leaf('cbc:Name', { bt: 'BT-153', name: 'Item name', rules: ['BR-25'], type: 'Text' }),
    group('cac:CommodityClassification', { card: '0..n', name: 'COMMODITY CLASSIFICATION' }, [
      leaf('cbc:ItemClassificationCode', {
        attrs: [
          attribute('listID', {
            lists: ['UNCL7143'],
            name: 'Item classification identifier identification scheme identifier',
            rules: ['BR-CL-13'],
          }),
          attribute('listVersionID', { optional: true, rules: ['DK-R-003'] }),
        ],
        bt: 'BT-158',
        name: 'Item classification identifier',
        rules: ['BR-65'],
        type: 'Identifier',
      }),
    ]),
    taxCategory('cac:ClassifiedTaxCategory', 'BT-151', []),
  ]),
  'part/line-period.xml': group(
    'cac:InvoicePeriod',
    { bt: 'BG-26', card: '0..1', name: 'INVOICE LINE PERIOD' },
    [
      leaf('cbc:StartDate', {
        bt: 'BT-134',
        card: '0..1',
        name: 'Invoice line period start date',
        type: 'Date',
      }),
      leaf('cbc:EndDate', {
        bt: 'BT-135',
        card: '0..1',
        name: 'Invoice line period end date',
        type: 'Date',
      }),
    ],
  ),
  'part/price.xml': group('cac:Price', { bt: 'BG-29', name: 'PRICE DETAILS' }, [
    amount('cbc:PriceAmount', 'BT-146', 'Item net price'),
    leaf('cbc:BaseQuantity', {
      attrs: [
        attribute('unitCode', {
          lists: ['UNECERec20'],
          name: 'Item price base quantity unit of measure code',
          optional: true,
        }),
      ],
      bt: 'BT-149',
      card: '0..1',
      name: 'Item price base quantity',
      type: 'Quantity',
    }),
    group('cac:AllowanceCharge', { card: '0..1', name: 'ALLOWANCE' }, [
      leaf('cbc:ChargeIndicator', { fixed: 'false' }),
      amount('cbc:Amount', 'BT-147', 'Item price discount'),
      amount('cbc:BaseAmount', 'BT-148', 'Item gross price', '0..1'),
    ]),
  ]),
  'part/supplier-party.xml': group('cac:AccountingSupplierParty', { bt: 'BG-4', name: 'SELLER' }, [
    group('cac:Party', { name: 'PARTY' }, [
      leaf('cbc:EndpointID', {
        attrs: [
          attribute('schemeID', {
            lists: ['eas'],
            name: 'Seller electronic address identification scheme identifier',
          }),
        ],
        bt: 'BT-34',
        name: 'Seller electronic address',
        rules: ['BR-62'],
        type: 'Identifier',
      }),
      group('cac:PartyIdentification', { card: '0..n', name: 'PARTY IDENTIFICATION' }, [
        leaf('cbc:ID', {
          attrs: [attribute('schemeID', { lists: ['ICD', 'SEPA'], optional: true })],
          bt: 'BT-29, BT-90',
          name: 'Seller identifier or bank assigned creditor identifier',
          type: 'Identifier',
        }),
      ]),
      postalAddress('cac:PostalAddress', 'BG-5', 'Seller', ['BT-35', 'BT-40']),
      group('cac:PartyTaxScheme', { card: '0..2', name: 'PARTY VAT/TAX IDENTIFIERS' }, [
        leaf('cbc:CompanyID', {
          bt: 'BT-31, BT-32',
          name: 'Seller VAT identifier, Seller tax registration identifier',
          type: 'Identifier',
        }),
        taxScheme(false),
      ]),
      group('cac:PartyLegalEntity', { name: 'PARTY LEGAL ENTITY' }, [
        leaf('cbc:RegistrationName', { bt: 'BT-27', name: 'Seller name', type: 'Text' }),
        leaf('cbc:CompanyLegalForm', {
          bt: 'BT-33',
          card: '0..1',
          name: 'Seller additional legal information',
          type: 'Text',
        }),
      ]),
    ]),
  ]),
  'part/tax-total.xml': group('cac:TaxTotal', { card: '1..2', name: 'TAX TOTAL' }, [
    amount(
      'cbc:TaxAmount',
      'BT-110, BT-111',
      'Invoice total VAT amount, Invoice total VAT amount in accounting currency',
    ),
    group('cac:TaxSubtotal', { bt: 'BG-23', card: '0..n', name: 'VAT BREAKDOWN' }, [
      amount('cbc:TaxableAmount', 'BT-116', 'VAT category taxable amount'),
      amount('cbc:TaxAmount', 'BT-117', 'VAT category tax amount'),
      taxCategory('cac:TaxCategory', 'BT-118', [
        leaf('cbc:TaxExemptionReasonCode', {
          bt: 'BT-121',
          card: '0..1',
          lists: ['vatex'],
          name: 'VAT exemption reason code',
          type: 'Text',
        }),
      ]),
    ]),
  ]),
};

const header = (): string[] => [
  leaf('cbc:CustomizationID', {
    bt: 'BT-24',
    def: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
    desc: 'An identification of the specification containing the total set of rules regarding semantic content, cardinalities and business rules to which the data contained in the instance document conforms.',
    name: 'Specification identifier',
    rules: ['PEPPOL-EN16931-R004', 'BR-01'],
    type: 'Identifier',
  }),
  leaf('cbc:ProfileID', {
    bt: 'BT-23',
    def: 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0',
    name: 'Business process type',
    rules: ['PEPPOL-EN16931-R001'],
    type: 'Text',
  }),
  leaf('cbc:ID', { bt: 'BT-1', name: 'Invoice number', rules: ['BR-02'], type: 'Identifier' }),
  leaf('cbc:IssueDate', { bt: 'BT-2', name: 'Invoice issue date', type: 'Date' }),
];

const period = (): string =>
  group('cac:InvoicePeriod', { bt: 'BG-14', card: '0..1', name: 'DELIVERY OR INVOICE PERIOD' }, [
    leaf('cbc:StartDate', {
      bt: 'BT-73',
      card: '0..1',
      name: 'Invoicing period start date',
      type: 'Date',
    }),
    leaf('cbc:EndDate', {
      bt: 'BT-74',
      card: '0..1',
      name: 'Invoicing period end date',
      type: 'Date',
    }),
    leaf('cbc:DescriptionCode', {
      bt: 'BT-8',
      card: '0..1',
      lists: ['UNCL2005'],
      name: 'Value added tax point date code',
      type: 'Code',
    }),
  ]);

const paymentMeans = (dueDate: boolean): string =>
  group('cac:PaymentMeans', { bt: 'BG-16', card: '0..n', name: 'PAYMENT INSTRUCTIONS' }, [
    leaf('cbc:PaymentMeansCode', {
      attrs: [
        attribute('name', {
          bt: 'BT-82',
          desc: 'The means, expressed as text, for how a payment is expected to be or has been settled.',
          name: 'Payment means text',
          optional: true,
        }),
      ],
      bt: 'BT-81',
      lists: ['UNCL4461'],
      name: 'Payment means type code',
      rules: ['BR-49', 'BR-CL-16'],
      type: 'Code',
    }),
    ...(dueDate
      ? [
          leaf('cbc:PaymentDueDate', {
            bt: 'BT-9',
            card: '0..1',
            name: 'Payment due date',
            type: 'Date',
          }),
        ]
      : []),
    leaf('cbc:PaymentID', {
      bt: 'BT-83',
      card: '0..1',
      name: 'Remittance information',
      type: 'Text',
    }),
  ]);

const totals = (): string =>
  group('cac:LegalMonetaryTotal', { bt: 'BG-22', name: 'DOCUMENT TOTALS' }, [
    amount('cbc:LineExtensionAmount', 'BT-106', 'Sum of Invoice line net amount'),
    amount('cbc:PayableAmount', 'BT-115', 'Amount due for payment'),
  ]);

const line = (term: string, quantity: string): string =>
  group(term, { bt: 'BG-25', card: '1..n', name: 'INVOICE LINE', rules: ['BR-16'] }, [
    leaf('cbc:ID', { bt: 'BT-126', name: 'Invoice line identifier', type: 'Identifier' }),
    leaf(quantity, {
      attrs: [
        attribute('unitCode', {
          bt: 'BT-130',
          desc: 'The unit of measure that applies to the invoiced quantity.',
          lists: ['UNECERec20'],
          name: 'Invoiced quantity unit of measure',
          rules: ['BR-23'],
        }),
      ],
      bt: 'BT-129',
      desc: 'The quantity of items (goods or services) that is charged in the Invoice line.',
      name: 'Invoiced quantity',
      rules: ['BR-22'],
      type: 'Quantity',
    }),
    amount('cbc:LineExtensionAmount', 'BT-131', 'Invoice line net amount'),
    '<Include>part/line-period.xml</Include>',
    '<Include>part/item.xml</Include>',
    '<Include>part/price.xml</Include>',
  ]);

/** The condensed `ubl-invoice.xml`. */
export const FIXTURE_INVOICE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>ubl-invoice</Term><Name>PEPPOL BIS Invoice 3.0</Name>
<Document><Term>ubl:Invoice</Term>${[
  ...header(),
  leaf('cbc:DueDate', { bt: 'BT-9', card: '0..1', name: 'Payment due date', type: 'Date' }),
  leaf('cbc:InvoiceTypeCode', {
    bt: 'BT-3',
    lists: ['UNCL1001-inv'],
    name: 'Invoice type code',
    rules: ['BR-04', 'BR-CL-01'],
    type: 'Code',
  }),
  leaf('cbc:Note', { bt: 'BT-22', card: '0..1', name: 'Invoice note', type: 'Text' }),
  leaf('cbc:DocumentCurrencyCode', {
    bt: 'BT-5',
    lists: ['ISO4217'],
    name: 'Invoice currency code',
    rules: ['BR-05'],
    type: 'Code',
  }),
  period(),
  '<Include>part/additional-docs.xml</Include>',
  group('cac:ProjectReference', { card: '0..1', name: 'PROJECT REFERENCE' }, [
    leaf('cbc:ID', { bt: 'BT-11', name: 'Project reference', type: 'Document Reference' }),
  ]),
  '<Include>part/supplier-party.xml</Include>',
  '<Include>part/customer-party.xml</Include>',
  '<Include>part/delivery.xml</Include>',
  paymentMeans(false),
  '<Include>part/allowance-charge.xml</Include>',
  '<Include>part/tax-total.xml</Include>',
  totals(),
  line('cac:InvoiceLine', 'cbc:InvoicedQuantity'),
].join('')}</Document></Structure>`;

/** The condensed `ubl-creditnote.xml` (inlines the additional document reference, like the real file). */
export const FIXTURE_CREDIT_NOTE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>ubl-creditnote</Term><Name>PEPPOL Credit Note 3.0</Name>
<Document><Term>ubl:CreditNote</Term>${[
  ...header(),
  leaf('cbc:CreditNoteTypeCode', {
    bt: 'BT-3',
    lists: ['UNCL1001-cn'],
    name: 'Credit note type code',
    rules: ['BR-04', 'BR-CL-01'],
    type: 'Code',
  }),
  leaf('cbc:Note', { bt: 'BT-22', card: '0..1', name: 'Invoice note', type: 'Text' }),
  leaf('cbc:DocumentCurrencyCode', {
    bt: 'BT-5',
    lists: ['ISO4217'],
    name: 'Invoice currency code',
    rules: ['BR-05'],
    type: 'Code',
  }),
  period(),
  additionalDocumentReference(false),
  '<Include>part/supplier-party.xml</Include>',
  '<Include>part/customer-party.xml</Include>',
  '<Include>part/delivery.xml</Include>',
  paymentMeans(true),
  '<Include>part/allowance-charge.xml</Include>',
  '<Include>part/tax-total.xml</Include>',
  totals(),
  line('cac:CreditNoteLine', 'cbc:CreditedQuantity'),
].join('')}</Document></Structure>`;

/**
 * Parses the fixture documents.
 *
 * @returns The invoice and the credit note, in that order.
 */
export function fixtureDocuments(): StructureDocument[] {
  return [
    ['ubl-invoice.xml', FIXTURE_INVOICE_XML],
    ['ubl-creditnote.xml', FIXTURE_CREDIT_NOTE_XML],
  ].map(([sourcePath, xml]) =>
    parseStructure(xml ?? '', {
      include: (href) => {
        const part = FIXTURE_PARTS[href];
        if (part === undefined) {
          throw new Error(`fixture has no part ${href}`);
        }
        return part;
      },
      sourcePath: sourcePath ?? '',
    }),
  );
}

/**
 * The code-list index with the real 3.0.21 identifiers, module names, types and counts.
 *
 * @returns The index.
 */
export function fixtureCodeLists(): CodeListIndex {
  const index = new Map<string, CodeListInfo>();
  for (const spec of CODE_LIST_SPECS) {
    const names = codeListNames(spec.type);
    const id = spec.file
      .replace(/\.xml$/, '')
      .replace('ISO4217_2015', 'ISO4217')
      .replace('ISO3166-1_Alpha2', 'ISO3166')
      .replace('UNECERec20-11e', 'UNECERec20')
      .replace('icd', 'ICD')
      .replace('VATEX', 'vatex');
    index.set(id, {
      count: CODE_LIST_COUNTS[id] ?? 0,
      docsUrl: `https://docs.peppol.eu/poacc/billing/3.0/codelist/${id}/`,
      id,
      module: names.module,
      type: names.type,
    });
  }
  return index;
}
