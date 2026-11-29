import { beforeAll, describe, expect, it } from 'vitest';

import { formatGenerated } from '../lib/codegen.ts';
import { familyName, MODEL_FILES, modelFileOf, renderModel } from './generate-model.ts';
import {
  attribute,
  FIXTURE_PROVENANCE,
  fixtureCodeLists,
  fixtureDocuments,
  group,
  leaf,
} from './lib/structure-fixture.ts';
import { applyCardinalityOverrides, parseStructure } from './lib/structure-ir.ts';

/**
 * The member declarations of an interface, JSDoc stripped.
 *
 * @param source - A generated file.
 * @param name - Interface name.
 * @returns The member lines, e.g. `['kind: 'Invoice';', 'id: string;']`.
 */
function members(source: string, name: string): string[] {
  const match = new RegExp(`\\nexport interface ${name} \\{\\n([\\s\\S]*?)\\n\\}\\n`).exec(source);
  if (match?.[1] === undefined) {
    throw new Error(`no interface ${name}`);
  }
  return match[1]
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('/**') && !line.startsWith('*'));
}

/**
 * The JSDoc block preceding a member of an interface, with the comment decoration stripped and
 * wrapped prose joined back into one line per paragraph or tag.
 *
 * @param source - A generated file.
 * @param name - Interface name.
 * @param member - Property name.
 * @returns The block's text.
 */
function docOf(source: string, name: string, member: string): string {
  const body = new RegExp(`\\nexport interface ${name} \\{\\n([\\s\\S]*?)\\n\\}\\n`).exec(
    source,
  )?.[1];
  const block = new RegExp(`(/\\*\\*(?:(?!/\\*\\*)[\\s\\S])*?\\*/)\\n\\s*${member}\\??:`).exec(
    body ?? '',
  );
  if (block?.[1] === undefined) {
    throw new Error(`no documented member ${name}.${member}`);
  }
  const lines = block[1]
    .split('\n')
    .slice(1, -1)
    .map((line) => line.replace(/^\s*\* ?/, ''));
  const joined: string[] = [];
  for (const line of lines) {
    const previous = joined[joined.length - 1];
    if (line === '' || line.startsWith('@') || previous === undefined || previous === '') {
      joined.push(line);
    } else if (previous.startsWith('@')) {
      joined.push(line);
    } else {
      joined[joined.length - 1] = `${previous} ${line}`;
    }
  }
  return joined.join('\n');
}

const NO_MAPS = { merges: {}, overrides: {} } as const;

describe('familyName', () => {
  it('derives the input and unchecked names from the canonical one', () => {
    expect(familyName('Invoice', 'canonical')).toBe('Invoice');
    expect(familyName('Invoice', 'input')).toBe('InvoiceInput');
    expect(familyName('Invoice', 'unchecked')).toBe('UncheckedInvoice');
  });
});

describe('modelFileOf', () => {
  it('places shared interfaces in common and the rest with their document', () => {
    expect(modelFileOf(new Set(['CreditNote', 'Invoice']))).toBe('common');
    expect(modelFileOf(new Set(['Invoice']))).toBe('invoice');
    expect(modelFileOf(new Set(['CreditNote']))).toBe('creditNote');
  });
});

describe('renderModel', () => {
  let common = '';
  let invoice = '';
  let creditNote = '';

  beforeAll(async () => {
    const files = renderModel({
      codeLists: fixtureCodeLists(),
      documents: fixtureDocuments(),
      provenance: FIXTURE_PROVENANCE,
    });
    const formatted = async (file: keyof typeof MODEL_FILES): Promise<string> =>
      formatGenerated(MODEL_FILES[file], files.get(MODEL_FILES[file]) ?? '');
    common = await formatted('common');
    invoice = await formatted('invoice');
    creditNote = await formatted('creditNote');
  });

  it('writes the three files with the AUTO-GENERATED header', () => {
    for (const source of [common, invoice, creditNote]) {
      expect(source.split('\n')[0]).toBe(
        `// AUTO-GENERATED from ${FIXTURE_PROVENANCE} by scripts/codegen/generate-model.ts — do not edit.`,
      );
    }
  });

  it('renders the canonical invoice: kind, required per cardinality, arrays, literal unions', () => {
    expect(members(invoice, 'Invoice')).toEqual([
      "kind: 'Invoice';",
      'customizationId: string;',
      'profileId: string;',
      'id: string;',
      'issueDate: string;',
      'dueDate?: string;',
      'invoiceTypeCode: InvoiceTypeCode;',
      'note?: string;',
      'documentCurrencyCode: string;',
      'invoicePeriod?: InvoicePeriod;',
      'additionalDocumentReference?: AdditionalDocumentReference[];',
      'projectReference?: ProjectReference;',
      'accountingSupplierParty: AccountingSupplierParty;',
      'accountingCustomerParty: AccountingCustomerParty;',
      'delivery?: Delivery;',
      'paymentMeans?: InvoicePaymentMeans[];',
      'allowanceCharge?: AllowanceCharge[];',
      'taxTotal: TaxTotal[];',
      'legalMonetaryTotal: LegalMonetaryTotal;',
      'invoiceLine: InvoiceLine[];',
    ]);
  });

  it('renders the builder input: no kind, defaultable elements optional, numbers accepted', () => {
    expect(members(invoice, 'InvoiceInput')).toEqual([
      'customizationId?: string;',
      'profileId?: string;',
      'id: string;',
      'issueDate: string;',
      'dueDate?: string;',
      'invoiceTypeCode: InvoiceTypeCode;',
      'note?: string;',
      'documentCurrencyCode: string;',
      'invoicePeriod?: InvoicePeriodInput;',
      'additionalDocumentReference?: AdditionalDocumentReferenceInput[];',
      'projectReference?: ProjectReferenceInput;',
      'accountingSupplierParty: AccountingSupplierPartyInput;',
      'accountingCustomerParty: AccountingCustomerPartyInput;',
      'delivery?: DeliveryInput;',
      'paymentMeans?: InvoicePaymentMeansInput[];',
      'allowanceCharge?: AllowanceChargeInput[];',
      'taxTotal?: TaxTotalInput[];',
      'legalMonetaryTotal?: LegalMonetaryTotalInput;',
      'invoiceLine: InvoiceLineInput[];',
    ]);
    expect(members(invoice, 'InvoiceLineInput')).toEqual([
      'id: string;',
      'invoicedQuantity: QuantityInput;',
      'lineExtensionAmount?: string | number | AmountInput;',
      'invoicePeriod?: LinePeriodInput;',
      'item: ItemInput;',
      'price: PriceInput;',
    ]);
    expect(members(common, 'PriceInput')).toEqual([
      'priceAmount: string | number | AmountInput;',
      'baseQuantity?: string | number | BaseQuantityInput;',
      'allowanceCharge?: PriceAllowanceChargeInput;',
    ]);
    expect(members(common, 'AllowanceChargeInput')).toContain(
      'multiplierFactorNumeric?: string | number;',
    );
  });

  it('makes the amounts the builder computes optional in the input family only', () => {
    expect(members(common, 'TaxTotalInput')).toEqual([
      'taxAmount?: string | number | AmountInput;',
      'taxSubtotal?: TaxSubtotalInput[];',
    ]);
    expect(members(common, 'TaxSubtotalInput')).toEqual([
      'taxableAmount?: string | number | AmountInput;',
      'taxAmount?: string | number | AmountInput;',
      'taxCategory: TaxSubtotalTaxCategoryInput;',
    ]);
    expect(members(common, 'LegalMonetaryTotalInput')).toEqual([
      'lineExtensionAmount?: string | number | AmountInput;',
      'payableAmount?: string | number | AmountInput;',
    ]);
    expect(members(creditNote, 'CreditNoteInput')).toContain('taxTotal?: TaxTotalInput[];');
    expect(members(creditNote, 'CreditNoteInput')).toContain(
      'legalMonetaryTotal?: LegalMonetaryTotalInput;',
    );
    expect(members(creditNote, 'CreditNoteLineInput')).toContain(
      'lineExtensionAmount?: string | number | AmountInput;',
    );
    // Other amounts, and the canonical and unchecked families, are untouched.
    expect(members(common, 'PriceAllowanceChargeInput')).toContain(
      'amount: string | number | AmountInput;',
    );
    expect(members(common, 'TaxTotal')).toEqual([
      'taxAmount: Amount;',
      'taxSubtotal?: TaxSubtotal[];',
    ]);
    expect(members(common, 'TaxSubtotal')).toEqual([
      'taxableAmount: Amount;',
      'taxAmount: Amount;',
      'taxCategory: TaxSubtotalTaxCategory;',
    ]);
    expect(members(common, 'LegalMonetaryTotal')).toEqual([
      'lineExtensionAmount: Amount;',
      'payableAmount: Amount;',
    ]);
    expect(members(invoice, 'Invoice')).toContain('taxTotal: TaxTotal[];');
    expect(members(invoice, 'InvoiceLine')).toContain('lineExtensionAmount: Amount;');
    expect(members(invoice, 'UncheckedInvoiceLine')).toContain(
      'lineExtensionAmount?: UncheckedAmount;',
    );
    expect(members(common, 'AllowanceChargeInput')).toContain(
      'amount?: string | number | AmountInput;',
    );
    expect(members(common, 'AllowanceCharge')).toContain('amount: Amount;');
    expect(members(common, 'UncheckedAllowanceCharge')).toContain('amount?: UncheckedAmount;');
  });

  it('makes document and line allowance amounts optional in the input family, never the price discount', async () => {
    // The builder derives BT-92/BT-99 and BT-136/BT-141 from a percentage and a base amount; it
    // never derives BT-147, the price discount, whose path also ends in AllowanceCharge/Amount.
    const amountLeaf = (card?: string): string =>
      leaf('cbc:Amount', {
        attrs: [attribute('currencyID')],
        ...(card === undefined ? {} : { card }),
      });
    const xml = `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>x</Term><Name>x</Name><Document><Term>ubl:Invoice</Term>${[
      group('cac:AllowanceCharge', { card: '0..n' }, [
        leaf('cbc:ChargeIndicator'),
        amountLeaf(),
        group('cac:TaxCategory', {}, [leaf('cbc:ID')]),
      ]),
      group('cac:InvoiceLine', { card: '1..n' }, [
        group('cac:AllowanceCharge', { card: '0..n' }, [
          leaf('cbc:ChargeIndicator'),
          leaf('cbc:MultiplierFactorNumeric', { card: '0..1' }),
          amountLeaf(),
          leaf('cbc:BaseAmount', { attrs: [attribute('currencyID')], card: '0..1' }),
        ]),
        group('cac:Price', {}, [
          group('cac:AllowanceCharge', { card: '0..1' }, [
            leaf('cbc:ChargeIndicator', { fixed: 'false' }),
            amountLeaf(),
          ]),
        ]),
      ]),
    ].join('')}</Document></Structure>`;
    const document = parseStructure(xml, { include: () => '', sourcePath: 'x.xml' });
    const files = renderModel({
      codeLists: fixtureCodeLists(),
      documents: [document],
      naming: {
        merges: {},
        overrides: {
          'InvoiceLine/AllowanceCharge': 'LineAllowanceCharge',
          'Price/AllowanceCharge': 'PriceAllowanceCharge',
        },
      },
      provenance: 'x',
    });
    const source = await formatGenerated(MODEL_FILES.invoice, files.get(MODEL_FILES.invoice) ?? '');

    expect(members(source, 'AllowanceChargeInput')).toEqual([
      'chargeIndicator: string;',
      'amount?: string | number | AmountInput;',
      'taxCategory: TaxCategoryInput;',
    ]);
    expect(members(source, 'LineAllowanceChargeInput')).toEqual([
      'chargeIndicator: string;',
      'multiplierFactorNumeric?: string | number;',
      'amount?: string | number | AmountInput;',
      'baseAmount?: string | number | AmountInput;',
    ]);
    expect(members(source, 'PriceAllowanceChargeInput')).toEqual([
      'chargeIndicator?: string;',
      'amount: string | number | AmountInput;',
    ]);
    expect(members(source, 'LineAllowanceCharge')).toContain('amount: Amount;');
    expect(members(source, 'UncheckedLineAllowanceCharge')).toContain('amount?: UncheckedAmount;');
    expect(docOf(source, 'LineAllowanceChargeInput', 'amount')).toContain(
      'Optional in the builder input: when omitted, `createInvoice` and `createCreditNote` compute it as the base amount times the percentage / 100, rounded to two decimals (BT-137 × BT-138 / 100 for an allowance, BT-142 × BT-143 / 100 for a charge), and throw a `TypeError` when neither the amount nor both `baseAmount` and `multiplierFactorNumeric` are given.',
    );
    expect(docOf(source, 'PriceAllowanceChargeInput', 'amount')).not.toContain('builder input');
  });

  it('documents on each computed input property how the builder computes it', () => {
    const allowance = docOf(common, 'AllowanceChargeInput', 'amount');
    const note = allowance.indexOf('Optional in the builder input');

    expect(allowance).toContain(
      'Optional in the builder input: when omitted, `createInvoice` and `createCreditNote` compute it as the base amount times the percentage / 100, rounded to two decimals (BT-93 × BT-94 / 100 for an allowance, BT-100 × BT-101 / 100 for a charge), and throw a `TypeError` when neither the amount nor both `baseAmount` and `multiplierFactorNumeric` are given.',
    );
    // The note follows the headline and precedes the attribute paragraph.
    expect(note).toBeGreaterThan(allowance.indexOf('BT-92, BT-99 Document level allowance'));
    expect(note).toBeLessThan(allowance.indexOf('Attribute `currencyID`'));
    expect(docOf(invoice, 'InvoiceLineInput', 'lineExtensionAmount')).toContain(
      'Optional in the builder input: when omitted, the builder computes it as the quantity times the price per unit (BT-129 × BT-146 / BT-149), rounded to two decimals',
    );
    expect(docOf(creditNote, 'CreditNoteLineInput', 'lineExtensionAmount')).toContain(
      '(BT-129 × BT-146 / BT-149)',
    );
    expect(docOf(invoice, 'InvoiceInput', 'taxTotal')).toContain(
      'Optional in the builder input: when omitted or empty, the builder adds the VAT total (BT-110)',
    );
    expect(docOf(invoice, 'InvoiceInput', 'taxTotal')).toContain(
      'A later tax total, such as the one stating the VAT total in the tax currency (BT-111), is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when it omits its tax amount or one of its VAT breakdown lines omits its taxable or tax amount.',
    );
    expect(docOf(common, 'TaxTotalInput', 'taxAmount')).toContain('(BR-CO-14)');
    expect(docOf(common, 'TaxTotalInput', 'taxAmount')).toContain(
      'is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when it omits the tax amount.',
    );
    expect(docOf(common, 'TaxSubtotalInput', 'taxableAmount')).toContain(
      'Optional in the builder input: when omitted from a VAT breakdown line of the first tax total',
    );
    expect(docOf(common, 'TaxSubtotalInput', 'taxAmount')).toContain('(BT-116 × BT-119 / 100)');
    for (const member of ['taxableAmount', 'taxAmount']) {
      expect(docOf(common, 'TaxSubtotalInput', member)).toContain(
        'A later tax total is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when one of its VAT breakdown lines omits it.',
      );
    }
    expect(docOf(invoice, 'InvoiceInput', 'legalMonetaryTotal')).toContain(
      '(BR-CO-10 to BR-CO-16), stating BT-107 only when there are document level allowances, BT-108 only when there are document level charges.',
    );
    expect(docOf(common, 'LegalMonetaryTotalInput', 'lineExtensionAmount')).toContain(
      '(BT-131, BR-CO-10)',
    );
    expect(docOf(common, 'LegalMonetaryTotalInput', 'payableAmount')).toContain(
      'BT-112 - BT-113 + BT-114 (BR-CO-16)',
    );
    // Only the input family, and only its computed properties, carry a note.
    expect(docOf(common, 'AllowanceCharge', 'amount')).not.toContain('builder input');
    expect(docOf(common, 'UncheckedAllowanceCharge', 'amount')).not.toContain('builder input');
    expect(docOf(common, 'AllowanceChargeInput', 'chargeIndicator')).not.toContain('builder input');
    expect(docOf(common, 'PriceAllowanceChargeInput', 'amount')).not.toContain('builder input');
  });

  it('treats a fixed value like a default: optional in the input family', () => {
    expect(members(common, 'PriceAllowanceChargeInput')).toEqual([
      'chargeIndicator?: string;',
      'amount: string | number | AmountInput;',
      'baseAmount?: string | number | AmountInput;',
    ]);
    expect(members(common, 'PriceAllowanceCharge')).toContain('chargeIndicator: string;');
    expect(members(common, 'AllowanceChargeInput')).toContain('chargeIndicator: string;');
  });

  it('renders the unchecked invoice: everything optional, codes as strings, kind required', () => {
    const unchecked = members(invoice, 'UncheckedInvoice');

    expect(unchecked[0]).toBe("kind: 'Invoice';");
    expect(unchecked.slice(1).every((line) => line.includes('?:'))).toBe(true);
    expect(unchecked).toContain('invoiceTypeCode?: string;');
    expect(unchecked).toContain('invoiceLine?: UncheckedInvoiceLine[];');
    expect(members(common, 'UncheckedTaxSubtotalTaxCategory')).toEqual([
      'id?: string;',
      'percent?: string;',
      'taxExemptionReasonCode?: string;',
      'taxScheme?: UncheckedTaxScheme;',
    ]);
  });

  it('renders the credit note with its own root and document-specific interfaces', () => {
    const root = members(creditNote, 'CreditNote');

    expect(root).toContain("kind: 'CreditNote';");
    expect(root).toContain('creditNoteTypeCode: CreditNoteTypeCode;');
    expect(root).toContain('creditNoteLine: CreditNoteLine[];');
    expect(root).toContain('paymentMeans?: CreditNotePaymentMeans[];');
    expect(root.some((line) => line.startsWith('dueDate'))).toBe(false);
    expect(root.some((line) => line.startsWith('projectReference'))).toBe(false);
    expect(members(creditNote, 'CreditNotePaymentMeans')).toEqual([
      'paymentMeansCode: PaymentMeansCode;',
      'paymentDueDate?: string;',
      'paymentId?: string;',
    ]);
    expect(members(invoice, 'InvoicePaymentMeans')).toEqual([
      'paymentMeansCode: PaymentMeansCode;',
      'paymentId?: string;',
    ]);
    expect(members(creditNote, 'CreditNoteLine')).toContain('creditedQuantity: Quantity;');
    expect(creditNote).not.toContain('export interface InvoiceLine ');
    expect(invoice).not.toContain('export interface CreditNoteLine ');
  });

  it('shares structurally identical interfaces in common, named by the maps', () => {
    expect(members(common, 'Address')).toEqual(['streetName?: string;', 'country: Country;']);
    expect(members(common, 'SupplierParty')).toEqual([
      'endpointId: Identifier;',
      'partyIdentification?: PartyIdentification[];',
      'postalAddress: Address;',
      'partyTaxScheme?: PartyTaxScheme[];',
      'partyLegalEntity: SupplierPartyLegalEntity;',
    ]);
    expect(members(common, 'CustomerParty')).toEqual([
      'endpointId: Identifier;',
      'partyIdentification?: PartyIdentification;',
      'postalAddress: Address;',
      'partyTaxScheme?: PartyTaxScheme;',
      'partyLegalEntity: CustomerPartyLegalEntity;',
    ]);
    expect(members(common, 'DeliveryLocation')).toEqual(['address?: Address;']);
    expect(members(common, 'AllowanceCharge')).toEqual([
      'chargeIndicator: string;',
      'allowanceChargeReasonCode?: string;',
      'multiplierFactorNumeric?: string;',
      'amount: Amount;',
      'taxCategory: AllowanceChargeTaxCategory;',
    ]);
    expect(members(common, 'PriceAllowanceCharge')).toEqual([
      'chargeIndicator: string;',
      'amount: Amount;',
      'baseAmount?: Amount;',
    ]);
    expect(members(common, 'TaxSubtotalTaxCategory')).toEqual([
      'id: TaxCategoryCode;',
      'percent?: string;',
      'taxExemptionReasonCode?: string;',
      'taxScheme: TaxScheme;',
    ]);
    expect(members(common, 'ClassifiedTaxCategory')).toEqual([
      'id: TaxCategoryCode;',
      'percent?: string;',
      'taxScheme: TaxScheme;',
    ]);
    expect(members(common, 'LinePeriod')).toEqual(['startDate?: string;', 'endDate?: string;']);
    expect(members(common, 'InvoicePeriod')).toEqual([
      'startDate?: string;',
      'endDate?: string;',
      'descriptionCode?: VatDateCode;',
    ]);
    expect(members(common, 'AdditionalDocumentReference')).toEqual([
      'id: Identifier;',
      'documentTypeCode?: string;',
      'attachment?: Attachment;',
    ]);
  });

  it('makes defaultable elements optional in the input family, taxScheme included', () => {
    expect(members(common, 'TaxScheme')).toEqual(['id: string;']);
    expect(members(common, 'TaxSchemeInput')).toEqual(['id?: string;']);
    expect(members(common, 'PartyTaxSchemeInput')).toEqual([
      'companyId: string;',
      'taxScheme?: TaxSchemeInput;',
    ]);
    expect(members(common, 'ClassifiedTaxCategoryInput')).toContain('taxScheme?: TaxSchemeInput;');
  });

  it('types identifier-like leaves by the required-ness of their attributes', () => {
    expect(members(common, 'SupplierPartyInput')).toContain('endpointId: IdentifierInput;');
    expect(members(common, 'PartyIdentificationInput')).toEqual(['id: string | IdentifierInput;']);
    expect(members(invoice, 'InvoicePaymentMeansInput')).toContain(
      'paymentMeansCode: string | PaymentMeansCodeInput;',
    );
    expect(members(common, 'CommodityClassificationInput')).toEqual([
      'itemClassificationCode: ClassificationCodeInput;',
    ]);
    expect(members(common, 'AttachmentInput')).toEqual([
      'embeddedDocumentBinaryObject?: BinaryObjectInput;',
    ]);
  });

  it('emits the shared datatype objects with attribute required-ness from the structure', () => {
    expect(members(common, 'Amount')).toEqual(['value: string;', 'currencyId: string;']);
    expect(members(common, 'AmountInput')).toEqual([
      'value: string | number;',
      'currencyId?: string;',
    ]);
    expect(members(common, 'UncheckedAmount')).toEqual(['value?: string;', 'currencyId?: string;']);
    expect(members(common, 'Quantity')).toEqual(['value: string;', 'unitCode: string;']);
    expect(members(common, 'QuantityInput')).toEqual([
      'value: string | number;',
      'unitCode: string;',
    ]);
    expect(members(common, 'BaseQuantity')).toEqual(['value: string;', 'unitCode?: string;']);
    expect(members(common, 'BaseQuantityInput')).toEqual([
      'value: string | number;',
      'unitCode?: string;',
    ]);
    expect(members(common, 'UncheckedBaseQuantity')).toEqual([
      'value?: string;',
      'unitCode?: string;',
    ]);
    expect(members(common, 'Identifier')).toEqual(['value: string;', 'schemeId?: string;']);
    expect(members(common, 'IdentifierInput')).toEqual(['value: string;', 'schemeId?: string;']);
    expect(members(common, 'BinaryObject')).toEqual([
      'value: string;',
      'mimeCode: MimeCode;',
      'filename: string;',
    ]);
    expect(members(common, 'UncheckedBinaryObject')).toEqual([
      'value?: string;',
      'mimeCode?: string;',
      'filename?: string;',
    ]);
    expect(members(common, 'ClassificationCode')).toEqual([
      'value: string;',
      'listId: string;',
      'listVersionId?: string;',
    ]);
    expect(members(common, 'PaymentMeansCode')).toEqual(['value: string;', 'name?: string;']);
    expect(docOf(common, 'Identifier', 'schemeId')).toContain(
      '@codelist eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/',
    );
    expect(docOf(common, 'Identifier', 'schemeId')).toContain('@codelist SEPA ');
  });

  it('imports the literal union types from their code-list modules and shared names from common', () => {
    expect(common).toContain("import type { MimeCode } from '../codelists/mime';");
    expect(common).toContain("import type { TaxCategoryCode } from '../codelists/tax-category';");
    expect(common).toContain("import type { VatDateCode } from '../codelists/vat-date';");
    expect(invoice).toContain("import type { InvoiceTypeCode } from '../codelists/invoice-type';");
    expect(creditNote).toContain(
      "import type { CreditNoteTypeCode } from '../codelists/credit-note-type';",
    );
    expect(invoice).toMatch(
      /import type \{[^}]*\bAmount\b[^}]*\bUncheckedAmount\b[^}]*\} from '\.\/common\.types\.generated';/,
    );
    expect(common).not.toContain("from './invoice.types.generated'");
    expect(common).not.toContain("from './credit-note.types.generated'");
    expect(invoice.match(/^import /gm)).toHaveLength(2);
  });

  it('documents every property with BT, name, description, tags and the element URL', () => {
    const customizationId = docOf(invoice, 'Invoice', 'customizationId');

    expect(customizationId).toContain('BT-24 Specification identifier.');
    expect(customizationId).toContain('An identification of the specification containing');
    expect(customizationId).toContain('@cardinality 1..1');
    expect(customizationId).toContain(
      '@default urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
    );
    expect(customizationId).toContain('@rules PEPPOL-EN16931-R004, BR-01');
    expect(customizationId).toContain(
      '@see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/',
    );

    const typeCode = docOf(invoice, 'Invoice', 'invoiceTypeCode');
    expect(typeCode).toContain(
      '@codelist UNCL1001-inv https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/',
    );
    expect(docOf(invoice, 'Invoice', 'invoiceLine')).toContain('@cardinality 1..n');
    expect(docOf(invoice, 'Invoice', 'taxTotal')).toContain('@cardinality 1..2');
  });

  it('annotates a cardinality that a codegen override changed, and only that one', async () => {
    const documents = applyCardinalityOverrides(fixtureDocuments(), [
      {
        basis: 'UBL 2.1',
        document: 'ubl-invoice',
        enforcedBy: 'PEPPOL-EN16931-R002',
        from: '0..1',
        path: ['cbc:Note'],
        reason: 'test',
        to: '0..n',
      },
    ]);
    const files = renderModel({
      codeLists: fixtureCodeLists(),
      documents,
      provenance: FIXTURE_PROVENANCE,
    });
    const overridden = await formatGenerated(
      MODEL_FILES.invoice,
      files.get(MODEL_FILES.invoice) ?? '',
    );

    expect(members(overridden, 'Invoice')).toContain('note?: string[];');
    expect(docOf(overridden, 'Invoice', 'note')).toContain(
      '@cardinality 0..n (UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it)',
    );
    expect(docOf(overridden, 'Invoice', 'dueDate')).toContain('@cardinality 0..1');
    expect(docOf(overridden, 'Invoice', 'dueDate')).not.toContain('@cardinality 0..1 (');
    expect(docOf(invoice, 'Invoice', 'note')).not.toContain('@cardinality 0..1 (');
  });

  it('merges the documentation of shared interfaces over every occurrence', () => {
    const streetName = docOf(common, 'Address', 'streetName');

    expect(streetName).toContain(
      'BT-35 Seller address line 1; BT-50 Buyer address line 1; BT-75 Deliver to address line 1.',
    );
    expect(streetName).toContain('The main address line in an address.');
    expect(streetName).toContain(
      '@see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/',
    );
    expect(streetName).toContain(
      '@see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/',
    );
    expect(docOf(common, 'TaxScheme', 'id')).toContain('@default VAT');
    expect(docOf(common, 'AdditionalDocumentReference', 'documentTypeCode')).toContain(
      '@default 130',
    );
  });

  it('documents attributes on the property that carries them', () => {
    const quantity = docOf(invoice, 'InvoiceLine', 'invoicedQuantity');

    expect(quantity).toContain('BT-129 Invoiced quantity.');
    expect(quantity).toContain(
      'Attribute `unitCode` (BT-130 Invoiced quantity unit of measure): The unit of measure that applies to the invoiced quantity.',
    );
    expect(quantity).toContain(
      '@codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/',
    );
    expect(quantity).toContain('@rules BR-22');
    expect(quantity).toContain('@rules unitCode: BR-23');
    expect(docOf(common, 'PriceAllowanceCharge', 'chargeIndicator')).toContain('@fixed false');
    expect(docOf(common, 'PriceAllowanceCharge', 'chargeIndicator')).toContain(
      '`cbc:ChargeIndicator`.',
    );
  });

  it('documents interfaces with their business group and family note', () => {
    // Interface-level prose with its wrapped lines joined back (property docs are indented deeper).
    const flat = (source: string): string => source.replace(/\n \* (?!@)/g, ' ');
    const inputNote =
      'decimals may be numbers; `currencyId` and defaultable elements (those with a default or fixed value) are optional; leaves whose attributes are all optional accept a plain string.';
    const computedNote =
      'The amounts the builder computes are optional as well; each one says how it is computed when omitted.';

    expect(common).toContain(
      ' * BG-5 SELLER POSTAL ADDRESS; BG-8 BUYER POSTAL ADDRESS; BG-15 DELIVER TO POSTAL',
    );
    // Only the interfaces that have computed properties mention them.
    expect(flat(common)).toContain(`Builder input for {@link Address}: ${inputNote}\n *\n`);
    expect(flat(common)).toContain(
      `Builder input for {@link TaxTotal}: ${inputNote} ${computedNote}\n`,
    );
    expect(flat(invoice)).toContain(
      `Builder input for {@link Invoice}: ${inputNote} ${computedNote}\n`,
    );
    expect(common).toContain(' * Parser output for {@link Address}: every property is optional');
    expect(invoice).toContain(' * PEPPOL BIS Invoice 3.0 (`ubl:Invoice`).');
    expect(invoice).toContain(
      ' * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/\n */\nexport interface Invoice {',
    );
  });

  it('is byte-stable', () => {
    const again = renderModel({
      codeLists: fixtureCodeLists(),
      documents: fixtureDocuments(),
      provenance: FIXTURE_PROVENANCE,
    });

    expect([...again.keys()]).toEqual(Object.values(MODEL_FILES).sort());
    expect(again.get(MODEL_FILES.common)).toBe(
      renderModel({
        codeLists: fixtureCodeLists(),
        documents: fixtureDocuments(),
        provenance: FIXTURE_PROVENANCE,
      }).get(MODEL_FILES.common),
    );
  });

  it('rejects a code list the generated lists do not cover', () => {
    const xml = `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>x</Term><Name>x</Name><Document><Term>ubl:Invoice</Term>${leaf(
      'cbc:ID',
      { lists: ['UNCL9999'] },
    )}</Document></Structure>`;
    const document = parseStructure(xml, { include: () => '', sourcePath: 'x.xml' });

    expect(() =>
      renderModel({
        codeLists: fixtureCodeLists(),
        documents: [document],
        naming: NO_MAPS,
        provenance: 'x',
      }),
    ).toThrow(
      '`cbc:ID` references the code list `UNCL9999`, which is not one of the generated lists',
    );
  });

  it('rejects one structure whose occurrences would need different types', () => {
    const xml = `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>x</Term><Name>x</Name><Document><Term>ubl:Invoice</Term>${group(
      'cac:A',
      {},
      [group('cac:Category', {}, [leaf('cbc:ID', { lists: ['UNCL5305'] })])],
    )}${group('cac:B', {}, [group('cac:Category', {}, [leaf('cbc:ID')])])}</Document></Structure>`;
    const document = parseStructure(xml, { include: () => '', sourcePath: 'x.xml' });

    expect(() =>
      renderModel({
        codeLists: fixtureCodeLists(),
        documents: [document],
        naming: NO_MAPS,
        provenance: 'x',
      }),
    ).toThrow(
      '`cbc:ID` at https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-A/cac-Category/cbc-ID/, https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-B/cac-Category/cbc-ID/ shares one structure but not one type (TaxCategoryCode vs string)',
    );
  });

  it('rejects an attribute set no datatype object covers', () => {
    const xml = `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>x</Term><Name>x</Name><Document><Term>ubl:Invoice</Term>${leaf(
      'cbc:Name',
      { attrs: [attribute('languageID', { optional: true })] },
    )}</Document></Structure>`;
    const document = parseStructure(xml, { include: () => '', sourcePath: 'x.xml' });

    expect(() =>
      renderModel({
        codeLists: fixtureCodeLists(),
        documents: [document],
        naming: NO_MAPS,
        provenance: 'x',
      }),
    ).toThrow(
      '`cbc:Name` carries the attributes @languageID?, which no shared datatype object covers',
    );
  });
});
