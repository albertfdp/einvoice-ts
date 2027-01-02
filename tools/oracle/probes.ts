/**
 * Probe documents: the official base invoice, each edited to show one divergence that earlier
 * reviews found or suspected and that the official corpus does not contain. The parity test
 * runs them with the corpus, so every such claim is checked against the Schematron itself: a
 * probe either agrees, or its difference must be listed in `known-oracle-differences.ts` with the
 * reason.
 */
import type { Corpus, CorpusDocument } from './corpus.ts';

import { readSpecFile } from '../../scripts/lib/spec-files.ts';

/** One probe. */
export interface Probe {
  /** What the probe checks, and where the question came from. */
  readonly about: string;
  /** Its name, under `probe/`. */
  readonly name: string;
  /** Builds the document from the base invoice. */
  readonly xml: (base: string) => string;
}

/**
 * Replaces the first match of a pattern, and insists there is one, so a probe cannot silently
 * stop probing when its base document changes.
 *
 * @param xml - The document.
 * @param pattern - What to replace.
 * @param replacement - The replacement.
 * @returns The edited document.
 * @throws {Error} When the pattern does not occur.
 */
export function replaceOnce(xml: string, pattern: RegExp | string, replacement: string): string {
  const found = typeof pattern === 'string' ? xml.includes(pattern) : pattern.test(xml);
  if (!found) {
    throw new Error(`Probe edit: ${String(pattern)} does not occur in the base document.`);
  }
  return xml.replace(pattern, () => replacement);
}

const CUSTOMER_END = '</cac:AccountingCustomerParty>';
const SELLER_LEGAL_ENTITY =
  /<cac:PartyLegalEntity>\s*<cbc:RegistrationName>SupplierOfficialName Ltd<\/cbc:RegistrationName>\s*<cbc:CompanyID>GB983294<\/cbc:CompanyID>\s*<\/cac:PartyLegalEntity>/;
const SELLER_TAX_SCHEME =
  /<cac:PartyTaxScheme>\s*<cbc:CompanyID>GB1232434<\/cbc:CompanyID>\s*<cac:TaxScheme>\s*<cbc:ID>VAT<\/cbc:ID>\s*<\/cac:TaxScheme>\s*<\/cac:PartyTaxScheme>/;
const SUPPLIER_END = '</cac:AccountingSupplierParty>';
const FIRST_LINE_CATEGORY =
  /<cac:ClassifiedTaxCategory>[\s\S]*?<\/cac:ClassifiedTaxCategory>\s*<\/cac:Item>/;
const FIRST_PRICE_AMOUNT = '<cbc:PriceAmount currencyID="EUR">400</cbc:PriceAmount>';
const S25 =
  '<cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>25.0</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory>';

/**
 * A payee party after the buyer.
 *
 * @param base - The base invoice.
 * @param payee - The payee's content.
 * @returns The document.
 */
const withPayee = (base: string, payee: string): string =>
  replaceOnce(base, CUSTOMER_END, `${CUSTOMER_END}<cac:PayeeParty>${payee}</cac:PayeeParty>`);

/**
 * A supplier tax scheme element replaced.
 *
 * @param base - The base invoice.
 * @param schemes - The replacement.
 * @returns The document.
 */
const withSellerTaxSchemes = (base: string, schemes: string): string =>
  replaceOnce(base, SELLER_TAX_SCHEME, schemes);

const name = (value: string) => `<cac:PartyName><cbc:Name>${value}</cbc:Name></cac:PartyName>`;

/** The start tag of the base invoice's document element, which ends its namespace declarations. */
const INVOICE_START = 'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">';

/**
 * A seller registration address, which the Peppol syntax forbids, after the seller's company id.
 *
 * @param base - The base invoice.
 * @param code - The address's country code.
 * @returns The document.
 */
const withRegistrationCountry = (base: string, code: string): string =>
  replaceOnce(
    base,
    '<cbc:CompanyID>GB983294</cbc:CompanyID>',
    `<cbc:CompanyID>GB983294</cbc:CompanyID><cac:RegistrationAddress><cac:Country><cbc:IdentificationCode>${code}</cbc:IdentificationCode></cac:Country></cac:RegistrationAddress>`,
  );

/** The probes. */
export const PROBES: readonly Probe[] = [
  {
    about:
      'UBL-SR-19/20/21: the first payee name is the seller registration name, the second is not',
    name: 'payee-names-seller-then-other',
    xml: (base) => withPayee(base, `${name('SupplierOfficialName Ltd')}${name('Payee Ltd')}`),
  },
  {
    about:
      'UBL-SR-19/20/21: the payee name is the seller registration name, a second cbc:Name in the same cac:PartyName is not',
    name: 'payee-name-seller-then-dropped-name',
    xml: (base) =>
      withPayee(
        base,
        '<cac:PartyName><cbc:Name>SupplierOfficialName Ltd</cbc:Name><cbc:Name>Payee Ltd</cbc:Name></cac:PartyName>',
      ),
  },
  {
    about:
      'UBL-SR-19/20/21: a seller with a second, different registration name, and a payee named like the first',
    name: 'seller-second-registration-name',
    xml: (base) =>
      withPayee(
        replaceOnce(
          base,
          SELLER_LEGAL_ENTITY,
          '<cac:PartyLegalEntity><cbc:RegistrationName>SupplierOfficialName Ltd</cbc:RegistrationName><cbc:CompanyID>GB983294</cbc:CompanyID></cac:PartyLegalEntity><cac:PartyLegalEntity><cbc:RegistrationName>Other Official Name</cbc:RegistrationName></cac:PartyLegalEntity>',
        ),
        name('SupplierOfficialName Ltd'),
      ),
  },
  {
    about:
      'UBL-SR-19/20/21: a dropped second cac:AccountingSupplierParty with a different registration name',
    name: 'second-supplier-registration-name',
    xml: (base) =>
      withPayee(
        replaceOnce(
          base,
          SUPPLIER_END,
          `${SUPPLIER_END}<cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>Other Official Name</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>`,
        ),
        name('SupplierOfficialName Ltd'),
      ),
  },
  {
    about: 'UBL-SR-19/20/21: a dropped second cac:PayeeParty named like the seller',
    name: 'second-payee-named-like-seller',
    xml: (base) =>
      replaceOnce(
        base,
        CUSTOMER_END,
        `${CUSTOMER_END}<cac:PayeeParty>${name('Payee Ltd')}</cac:PayeeParty><cac:PayeeParty>${name('SupplierOfficialName Ltd')}</cac:PayeeParty>`,
      ),
  },
  {
    about:
      'UBL-SR-19/20/21: a payee whose first cac:PartyName has no name and whose dropped second one differs from the seller',
    name: 'payee-without-name-then-other',
    xml: (base) =>
      withPayee(base, `<cac:PartyName><cbc:Name></cbc:Name></cac:PartyName>${name('Payee Ltd')}`),
  },
  {
    about:
      'UBL-SR-19/20/21: the seller registration name only in a dropped second cac:PartyLegalEntity, the payee named differently',
    name: 'seller-registration-name-in-second-legal-entity',
    xml: (base) =>
      withPayee(
        replaceOnce(
          base,
          SELLER_LEGAL_ENTITY,
          '<cac:PartyLegalEntity><cbc:CompanyID>GB983294</cbc:CompanyID></cac:PartyLegalEntity><cac:PartyLegalEntity><cbc:RegistrationName>SupplierOfficialName Ltd</cbc:RegistrationName></cac:PartyLegalEntity>',
        ),
        name('Payee Ltd'),
      ),
  },
  {
    about: 'UBL-SR-12/13: two supplier tax schemes whose ID is in a foreign namespace',
    name: 'tax-scheme-ids-in-foreign-namespace',
    xml: (base) =>
      withSellerTaxSchemes(
        base,
        '<cac:PartyTaxScheme><cbc:CompanyID>GB1232434</cbc:CompanyID><cac:TaxScheme><x:ID xmlns:x="urn:x">VAT</x:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyTaxScheme><cbc:CompanyID>GB1232435</cbc:CompanyID><cac:TaxScheme><x:ID xmlns:x="urn:x">VAT</x:ID></cac:TaxScheme></cac:PartyTaxScheme>',
      ),
  },
  {
    about: 'UBL-SR-12/13: a tax scheme ID written as cac:ID next to a cbc:ID FC scheme',
    name: 'tax-scheme-cac-id-and-fc',
    xml: (base) =>
      withSellerTaxSchemes(
        base,
        '<cac:PartyTaxScheme><cbc:CompanyID>GB1232434</cbc:CompanyID><cac:TaxScheme><cac:ID>VAT</cac:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyTaxScheme><cbc:CompanyID>GB1232435</cbc:CompanyID><cac:TaxScheme><cbc:ID>FC</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>',
      ),
  },
  {
    about: 'UBL-SR-12/13: two supplier tax schemes wrapped in cbc:TaxScheme',
    name: 'tax-scheme-cbc-wrapper',
    xml: (base) =>
      withSellerTaxSchemes(
        base,
        '<cac:PartyTaxScheme><cbc:CompanyID>GB1232434</cbc:CompanyID><cbc:TaxScheme><cbc:ID>VAT</cbc:ID></cbc:TaxScheme></cac:PartyTaxScheme><cac:PartyTaxScheme><cbc:CompanyID>GB1232435</cbc:CompanyID><cbc:TaxScheme><cbc:ID>VAT</cbc:ID></cbc:TaxScheme></cac:PartyTaxScheme>',
      ),
  },
  {
    about: 'BR-CO-04: the first item of a line has no tax category, a dropped second item has one',
    name: 'line-category-only-in-second-item',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_LINE_CATEGORY,
        `</cac:Item><cac:Item><cbc:Name>second item</cbc:Name>${S25}</cac:Item>`,
      ),
  },
  {
    about:
      'UBL-CR-629 (SEGMENT_QUIRKS): a price validity period, which the Schematron names cbc:ValidityPeriod',
    name: 'price-validity-period',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_PRICE_AMOUNT,
        `${FIRST_PRICE_AMOUNT}<cac:ValidityPeriod><cbc:StartDate>2017-11-01</cbc:StartDate></cac:ValidityPeriod>`,
      ),
  },
  {
    about: 'UBL-CR-630 (SEGMENT_QUIRKS): a price list, which the Schematron names cbc:PriceList',
    name: 'price-list',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_PRICE_AMOUNT,
        `${FIRST_PRICE_AMOUNT}<cac:PriceList><cbc:ID>1</cbc:ID></cac:PriceList>`,
      ),
  },
  {
    about: 'UBL-CR-674: a card account number with a schemeID',
    name: 'primary-account-number-scheme-id',
    xml: (base) =>
      replaceOnce(
        base,
        '<cbc:PaymentID>Snippet1</cbc:PaymentID>',
        '<cbc:PaymentID>Snippet1</cbc:PaymentID><cac:CardAccount><cbc:PrimaryAccountNumberID schemeID="x">1234</cbc:PrimaryAccountNumberID><cbc:NetworkID>VISA</cbc:NetworkID></cac:CardAccount>',
      ),
  },
  {
    about: 'UBL-SR-23: a tax representative with two tax schemes',
    name: 'tax-representative-two-tax-schemes',
    xml: (base) =>
      replaceOnce(
        base,
        '<cac:Delivery>',
        '<cac:TaxRepresentativeParty><cac:PartyName><cbc:Name>Representative</cbc:Name></cac:PartyName><cac:PostalAddress><cac:Country><cbc:IdentificationCode>GB</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>GB1</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyTaxScheme><cbc:CompanyID>GB2</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme></cac:TaxRepresentativeParty><cac:Delivery>',
      ),
  },
  {
    about: 'EINV-XSD-LEXICAL: a price amount in exponent notation, not an xs:decimal',
    name: 'lexical-exponent-price',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_PRICE_AMOUNT,
        '<cbc:PriceAmount currencyID="EUR">4E2</cbc:PriceAmount>',
      ),
  },
  {
    about: 'EINV-XSD-LEXICAL: an empty tax amount, which no xs:decimal cast accepts',
    name: 'lexical-empty-tax-amount',
    xml: (base) =>
      replaceOnce(
        base,
        '<cbc:TaxAmount currencyID="EUR">331.25</cbc:TaxAmount>',
        '<cbc:TaxAmount currencyID="EUR"></cbc:TaxAmount>',
      ),
  },
  {
    about: 'EINV-XSD-LEXICAL: an INF percent, an xs:double but not an xs:decimal',
    name: 'lexical-inf-percent',
    xml: (base) =>
      replaceOnce(base, /<cbc:Percent>25\.0<\/cbc:Percent>/, '<cbc:Percent>INF</cbc:Percent>'),
  },
  {
    about:
      'BR-S-08: the taxable amount minus 1 is computed in xs:double, so the lower bound diverges from decimal arithmetic at the exact boundary',
    name: 'vat-breakdown-double-boundary',
    xml: (base) =>
      replaceOnce(
        replaceOnce(
          base,
          '<cbc:Amount currencyID="EUR">25</cbc:Amount>',
          '<cbc:Amount currencyID="EUR">25.1</cbc:Amount>',
        ),
        '<cbc:TaxableAmount currencyID="EUR">1325</cbc:TaxableAmount>',
        '<cbc:TaxableAmount currencyID="EUR">1326.1</cbc:TaxableAmount>',
      ),
  },
  {
    about:
      'DK-R-004: a Danish price allowance with reason code ZZZ and a malformed reason, which the Peppol model does not hold',
    name: 'danish-price-allowance-reason',
    xml: (base) =>
      replaceOnce(
        replaceOnce(
          replaceOnce(
            base,
            '<cbc:IdentificationCode>GB</cbc:IdentificationCode>',
            '<cbc:IdentificationCode>DK</cbc:IdentificationCode>',
          ),
          '<cbc:IdentificationCode>SE</cbc:IdentificationCode>',
          '<cbc:IdentificationCode>DK</cbc:IdentificationCode>',
        ),
        FIRST_PRICE_AMOUNT,
        `${FIRST_PRICE_AMOUNT}<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:AllowanceChargeReasonCode>ZZZ</cbc:AllowanceChargeReasonCode><cbc:AllowanceChargeReason>bad</cbc:AllowanceChargeReason><cbc:Amount currencyID="EUR">10</cbc:Amount><cbc:BaseAmount currencyID="EUR">410</cbc:BaseAmount></cac:AllowanceCharge>`,
      ),
  },
  {
    about:
      'Verdict parity: a seller registration address, which UBL allows and the Peppol syntax forbids (UBL-CR-185), with an invalid country code, which the Schematron rejects (BR-CL-14)',
    name: 'forbidden-registration-address-with-invalid-country',
    xml: (base) => withRegistrationCountry(base, 'XX'),
  },
  {
    about:
      'Verdict parity: the same seller registration address with a valid country code, which both accept with the UBL-CR-185 warning alone',
    name: 'forbidden-registration-address-with-valid-country',
    xml: (base) => withRegistrationCountry(base, 'GB'),
  },
  {
    about:
      'Verdict parity: an invalid country code inside an extension, which UBL allows and the Peppol syntax forbids (UBL-CR-001), and which the Schematron checks like any other (BR-CL-14)',
    name: 'extension-with-invalid-country',
    xml: (base) =>
      replaceOnce(
        base,
        INVOICE_START,
        `${INVOICE_START}<ext:UBLExtensions xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"><ext:UBLExtension><ext:ExtensionContent><cac:Country><cbc:IdentificationCode>XX</cbc:IdentificationCode></cac:Country></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>`,
      ),
  },
  {
    about:
      'untyped comparisons: a standard rate of 0.00 on the VAT breakdown, which `(cbc:Percent) > 0` (BR-S-05/06) compares as untyped text',
    name: 'standard-rate-zero',
    xml: (base) =>
      base.replaceAll('<cbc:Percent>25.0</cbc:Percent>', '<cbc:Percent>0.00</cbc:Percent>'),
  },
  {
    about:
      'untyped comparisons: a standard rate of -0.00, for which `(cbc:Percent) > 0` is false on both sides, although Saxon orders it below zero',
    name: 'standard-rate-negative-zero',
    xml: (base) =>
      base.replaceAll('<cbc:Percent>25.0</cbc:Percent>', '<cbc:Percent>-0.00</cbc:Percent>'),
  },
  {
    about:
      'untyped comparisons: a line price of -0.00, which `(cac:Price/cbc:PriceAmount) >= 0` (BR-27) fails in Saxon and the validator reads as zero',
    name: 'line-price-negative-zero',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_PRICE_AMOUNT,
        '<cbc:PriceAmount currencyID="EUR">-0.00</cbc:PriceAmount>',
      ),
  },
  {
    about:
      'untyped comparisons: PEPPOL-EN16931-R055 compares the signs of the tax amounts in the document and tax currencies; here the tax currency amount is -0.00',
    name: 'tax-currency-negative-zero',
    xml: (base) =>
      replaceOnce(
        replaceOnce(
          base,
          '<cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>',
          '<cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode><cbc:TaxCurrencyCode>SEK</cbc:TaxCurrencyCode>',
        ),
        '<cac:LegalMonetaryTotal>',
        '<cac:TaxTotal><cbc:TaxAmount currencyID="SEK">-0.00</cbc:TaxAmount></cac:TaxTotal><cac:LegalMonetaryTotal>',
      ),
  },
  {
    about:
      'EINV-XSD-LEXICAL: a line allowance with an empty cbc:ChargeIndicator, which the CEN Schematron cannot cast and the Peppol one evaluates (PEPPOL-EN16931-R120)',
    name: 'line-allowance-empty-charge-indicator',
    xml: (base) =>
      replaceOnce(
        replaceOnce(
          base,
          '<cbc:LineExtensionAmount currencyID= "EUR">2800</cbc:LineExtensionAmount>',
          '<cbc:LineExtensionAmount currencyID= "EUR">2790</cbc:LineExtensionAmount>',
        ),
        '<cac:Item>',
        '<cac:AllowanceCharge><cbc:ChargeIndicator></cbc:ChargeIndicator><cbc:AllowanceChargeReason>Discount</cbc:AllowanceChargeReason><cbc:Amount currencyID="EUR">10</cbc:Amount></cac:AllowanceCharge><cac:Item>',
      ),
  },
  {
    about:
      'UBL-CR-665/673 (#66): a document type code 130 in another namespace is not cbc:DocumentTypeCode, so the reference is not an invoiced object',
    name: 'reference-foreign-document-type-code',
    xml: (base) =>
      replaceOnce(
        base,
        '<cac:AccountingSupplierParty>',
        '<cac:AdditionalDocumentReference><cbc:ID schemeID="ABT">R1</cbc:ID><x:DocumentTypeCode xmlns:x="urn:x">130</x:DocumentTypeCode><cbc:DocumentDescription>d</cbc:DocumentDescription></cac:AdditionalDocumentReference><cac:AccountingSupplierParty>',
      ),
  },
  {
    about:
      'UBL-SR-30/31 (#66): a charge indicator in another namespace before cbc:ChargeIndicator does not decide whether the allowance or charge reason is capped',
    name: 'allowance-foreign-charge-indicator',
    xml: (base) =>
      replaceOnce(
        base,
        /<cbc:ChargeIndicator>true<\/cbc:ChargeIndicator>\s*<cbc:AllowanceChargeReason>Insurance<\/cbc:AllowanceChargeReason>/,
        '<x:ChargeIndicator xmlns:x="urn:x">false</x:ChargeIndicator><cbc:ChargeIndicator>true</cbc:ChargeIndicator><cbc:AllowanceChargeReason>Insurance</cbc:AllowanceChargeReason><cbc:AllowanceChargeReason>Other</cbc:AllowanceChargeReason>',
      ),
  },
  {
    about:
      'UBL-DT-01 (#68): an amount inside a price allowance in another namespace is not exempt, and the location names that element as the SVRL does, Q{urn:x}AllowanceCharge',
    name: 'price-foreign-allowance-amount',
    xml: (base) =>
      replaceOnce(
        base,
        FIRST_PRICE_AMOUNT,
        `${FIRST_PRICE_AMOUNT}<x:AllowanceCharge xmlns:x="urn:x"><cbc:Amount currencyID="EUR">1.234</cbc:Amount></x:AllowanceCharge>`,
      ),
  },
  {
    about:
      'PEPPOL-EN16931-R051 and UBL-DT-08 (#77): an attribute in a namespace is never the UBL attribute of its local name. Only the line amount without an unprefixed currencyID fails R051, not the two that have one before or after the foreign one, and a foreign schemeName fails nothing',
    name: 'attributes-in-foreign-namespace',
    xml: (base) =>
      replaceOnce(
        replaceOnce(
          replaceOnce(
            replaceOnce(
              base,
              FIRST_PRICE_AMOUNT,
              '<cbc:PriceAmount xmlns:x="urn:x" x:currencyID="EUR">400</cbc:PriceAmount>',
            ),
            '<cbc:PayableAmount currencyID="EUR">',
            '<cbc:PayableAmount xmlns:x="urn:x" currencyID="EUR" x:currencyID="USD">',
          ),
          '<cbc:TaxInclusiveAmount currencyID="EUR">',
          '<cbc:TaxInclusiveAmount xmlns:x="urn:x" x:currencyID="USD" currencyID="EUR">',
        ),
        '<cbc:AccountingCost>',
        '<cbc:AccountingCost xmlns:x="urn:x" x:schemeName="s">',
      ),
  },
];

/**
 * The probe corpus.
 *
 * @returns The probes, as Peppol documents, in list order.
 */
export function probeCorpus(): Corpus {
  const base = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
  return {
    documents: PROBES.map((probe): CorpusDocument => ({
      name: `probe/${probe.name}`,
      part: 'probe',
      scope: 'peppol',
      xml: probe.xml(base),
    })),
    excluded: [],
  };
}
