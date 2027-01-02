import { describe, expect, it } from 'vitest';

import { UBL_SR_TABLE } from '../src/generated/structural.generated.ts';
import {
  matchCaps,
  matchCountedAttribute,
  matchForbiddenAttribute,
  matchForbiddenElement,
  matchRequiredCaps,
  ruleInfoOf,
} from '../src/structural.ts';

const invoice = { documentTypeCode: undefined, kind: 'Invoice', value: undefined } as const;
const creditNote = { documentTypeCode: undefined, kind: 'CreditNote', value: undefined } as const;

/** An element without a scheme id, under a parent with neither a charge indicator nor a tax scheme. */
const bare = {
  chargeIndicator: undefined,
  schemeId: undefined,
  taxSchemeNotVat: false,
  taxSchemeVat: false,
} as const;

describe('matchForbiddenElement', () => {
  it('matches a path anchored at the document element', () => {
    expect(matchForbiddenElement(['cbc:UUID'], invoice)).toEqual({
      fires: true,
      id: 'UBL-CR-005',
      message: 'A UBL invoice should not include the UUID',
      severity: 'warning',
    });
  });

  it('matches a descendant path at any depth, but an anchored one only at the root', () => {
    expect(
      matchForbiddenElement(['cac:PaymentMeans', 'cac:PayerFinancialAccount'], invoice)?.id,
    ).toBe('UBL-CR-680');
    expect(
      matchForbiddenElement(
        ['cac:InvoiceLine', 'cac:PaymentMeans', 'cac:PayerFinancialAccount'],
        invoice,
      )?.id,
    ).toBe('UBL-CR-680');
    expect(matchForbiddenElement(['cac:InvoiceLine', 'cbc:UUID'], invoice)?.id).toBe('UBL-CR-515');
    expect(matchForbiddenElement(['cac:Delivery', 'cbc:UUID'], invoice)).toBeUndefined();
  });

  it('prefers the longest path when several rules match', () => {
    // `//cac:Price/cac:AllowanceCharge/cbc:AllowanceChargeReason` (UBL-CR-670) and the
    // line-anchored path below both match; the more specific rule describes the element best.
    expect(
      matchForbiddenElement(
        ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AllowanceChargeReason'],
        invoice,
      )?.id,
    ).toBe('UBL-CR-634');
    expect(
      matchForbiddenElement(
        ['cac:Delivery', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AllowanceChargeReason'],
        invoice,
      )?.id,
    ).toBe('UBL-CR-670');
  });

  it('fires UBL-CR-002 only when the UBL version is not 2.1', () => {
    expect(matchForbiddenElement(['cbc:UBLVersionID'], { ...invoice, value: '2.0' })).toMatchObject(
      {
        fires: true,
        id: 'UBL-CR-002',
      },
    );
    expect(matchForbiddenElement(['cbc:UBLVersionID'], { ...invoice, value: '2.1' })).toMatchObject(
      {
        fires: false,
        id: 'UBL-CR-002',
      },
    );
  });

  it('forbids a payment due date in an invoice and allows it in a credit note', () => {
    expect(matchForbiddenElement(['cac:PaymentMeans', 'cbc:PaymentDueDate'], invoice)?.fires).toBe(
      true,
    );
    expect(
      matchForbiddenElement(['cac:PaymentMeans', 'cbc:PaymentDueDate'], creditNote)?.fires,
    ).toBe(false);
  });

  it('fires the invoiced-object rules on the document type code of the reference', () => {
    const path = ['cac:AdditionalDocumentReference', 'cbc:DocumentDescription'];

    expect(matchForbiddenElement(path, { ...invoice, documentTypeCode: '130' })).toMatchObject({
      fires: true,
      id: 'UBL-CR-673',
      severity: 'fatal',
    });
    expect(matchForbiddenElement(path, { ...invoice, documentTypeCode: '916' })?.fires).toBe(false);
    expect(matchForbiddenElement(path, invoice)?.fires).toBe(false);
  });

  it('has nothing to say about an element the rules never mention', () => {
    expect(matchForbiddenElement(['Nonsense'], invoice)).toBeUndefined();
  });
});

describe('matchForbiddenAttribute', () => {
  it('matches an attribute forbidden on one element', () => {
    expect(matchForbiddenAttribute(['cbc:CustomizationID'], 'schemeID', invoice)).toEqual({
      fires: true,
      id: 'UBL-CR-648',
      message: 'A UBL invoice should not include the CustomizationID scheme identifier',
      severity: 'warning',
    });
  });

  it('matches an attribute forbidden on every element', () => {
    expect(matchForbiddenAttribute([], 'unitCodeListID', invoice)?.id).toBe('UBL-CR-663');
    expect(
      matchForbiddenAttribute(
        ['cac:InvoiceLine', 'cbc:InvoicedQuantity'],
        'unitCodeListID',
        invoice,
      )?.id,
    ).toBe('UBL-CR-663');
  });

  it('fires UBL-CR-665 unless the reference is an invoiced object identifier', () => {
    const path = ['cac:AdditionalDocumentReference', 'cbc:ID'];

    expect(
      matchForbiddenAttribute(path, 'schemeID', { ...invoice, documentTypeCode: '130' })?.fires,
    ).toBe(false);
    expect(matchForbiddenAttribute(path, 'schemeID', invoice)).toMatchObject({
      fires: true,
      id: 'UBL-CR-665',
    });
  });

  it('falls back to the attribute forbidden everywhere by a UBL-DT rule', () => {
    expect(matchForbiddenAttribute(['cbc:Note'], 'languageID', invoice)).toEqual({
      fires: true,
      id: 'UBL-DT-19',
      message: 'Language identifier attribute should not be present',
      severity: 'warning',
    });
  });

  it('keeps the one exception UBL-DT-18 makes for the payment means name', () => {
    expect(
      matchForbiddenAttribute(['cac:PaymentMeans', 'cbc:PaymentMeansCode'], 'name', invoice),
    ).toBeUndefined();
    expect(matchForbiddenAttribute(['cbc:InvoiceTypeCode'], 'name', invoice)?.id).toBe('UBL-DT-18');
  });

  it('has nothing to say about an attribute the rules never mention', () => {
    expect(matchForbiddenAttribute(['cbc:ID'], 'madeUp', invoice)).toBeUndefined();
    expect(matchForbiddenAttribute(['cbc:ID'], 'constructor', invoice)).toBeUndefined();
  });
});

describe('matchCaps', () => {
  const ids = (rules: readonly { readonly id: string }[]): string[] => rules.map((rule) => rule.id);

  it('names the cap on a child of the document element, and on a nested context at any depth', () => {
    expect(matchCaps(['cac:InvoicePeriod'], bare)).toEqual([
      UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-08'),
    ]);
    expect(
      ids(
        matchCaps(
          ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:TaxExemptionReason'],
          bare,
        ),
      ),
    ).toEqual(['UBL-SR-32']);
  });

  it('anchors a cap on the document element at the document element, never at a suffix', () => {
    expect(ids(matchCaps(['cac:PaymentMeans', 'cac:CardAccount'], bare))).toEqual(['UBL-SR-54']);
    expect(matchCaps(['cac:InvoiceLine', 'cac:PaymentMeans', 'cac:CardAccount'], bare)).toEqual([]);
    expect(matchCaps(['cac:CardAccount'], bare)).toEqual([]);
  });

  it('picks the rule whose charge indicator the parent carries', () => {
    const reason = ['cac:AllowanceCharge', 'cbc:AllowanceChargeReason'];

    expect(ids(matchCaps(reason, { ...bare, chargeIndicator: false }))).toEqual(['UBL-SR-30']);
    expect(ids(matchCaps(reason, { ...bare, chargeIndicator: true }))).toEqual(['UBL-SR-31']);
    expect(matchCaps(reason, bare)).toEqual([]);
  });

  it('only ever needs the charge indicator of the direct parent', () => {
    expect(
      UBL_SR_TABLE.filter((rule) => rule.chargeIndicator !== undefined).every(
        (rule) => rule.childSegments.length === 1,
      ),
    ).toBe(true);
  });

  it('counts a company id under the tax schemes its predicate selects, under both when the scheme has both', () => {
    const supplier = [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:CompanyID',
    ];
    const customer = [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:CompanyID',
    ];

    expect(ids(matchCaps(supplier, { ...bare, taxSchemeVat: true }))).toEqual(['UBL-SR-12']);
    expect(ids(matchCaps(supplier, { ...bare, taxSchemeNotVat: true }))).toEqual(['UBL-SR-13']);
    expect(
      ids(matchCaps(supplier, { ...bare, taxSchemeNotVat: true, taxSchemeVat: true })),
    ).toEqual(['UBL-SR-12', 'UBL-SR-13']);
    expect(matchCaps(supplier, bare)).toEqual([]);
    expect(ids(matchCaps(customer, { ...bare, taxSchemeVat: true }))).toEqual(['UBL-SR-18']);
    expect(matchCaps(customer, { ...bare, taxSchemeNotVat: true })).toEqual([]);
  });

  it('counts a payee identifier unless its scheme is SEPA, in any case', () => {
    const identifier = ['cac:PayeeParty', 'cac:PartyIdentification', 'cbc:ID'];

    expect(ids(matchCaps(identifier, bare))).toEqual(['UBL-SR-20']);
    expect(ids(matchCaps(identifier, { ...bare, schemeId: '0088' }))).toEqual(['UBL-SR-20']);
    expect(matchCaps(identifier, { ...bare, schemeId: 'sepa' })).toEqual([]);
  });

  it('reaches every element cap the table has', () => {
    for (const rule of UBL_SR_TABLE.filter((row) => row.attribute === undefined)) {
      const conditions = {
        chargeIndicator: rule.chargeIndicator,
        schemeId: undefined,
        taxSchemeNotVat: rule.special === 'tax-scheme-not-vat',
        taxSchemeVat: rule.special === 'tax-scheme-vat',
      };

      expect(matchCaps([...rule.contextSegments, ...rule.childSegments], conditions)).toContain(
        rule,
      );
    }
  });

  it('has nothing to say about an element no rule caps', () => {
    expect(matchCaps(['cbc:Note'], bare)).toEqual([]);
    expect(matchCaps(['cbc:Nonsense'], bare)).toEqual([]);
  });
});

describe('matchRequiredCaps', () => {
  it('finds the lower bound UBL-SR-48 puts on every line, wherever the line sits', () => {
    expect(matchRequiredCaps(['cac:InvoiceLine'])).toEqual([
      expect.objectContaining({ contextSegments: ['cac:InvoiceLine'], id: 'UBL-SR-48', min: 1 }),
    ]);
    expect(matchRequiredCaps(['x:Wrapper', 'cac:CreditNoteLine']).map((rule) => rule.id)).toEqual([
      'UBL-SR-48',
    ]);
  });

  it('requires nothing of any other element', () => {
    expect(matchRequiredCaps([])).toEqual([]);
    expect(matchRequiredCaps(['cac:InvoiceLine', 'cac:Item'])).toEqual([]);
    expect(UBL_SR_TABLE.filter((rule) => rule.min !== undefined)).toHaveLength(2);
  });
});

describe('matchCountedAttribute', () => {
  it('finds the cap UBL-SR-46 puts on the payment means name', () => {
    expect(
      matchCountedAttribute(['cac:PaymentMeans', 'cbc:PaymentMeansCode'], 'name'),
    ).toMatchObject({
      id: 'UBL-SR-46',
      max: 1,
    });
  });

  it('has nothing to say about another attribute or another element', () => {
    expect(
      matchCountedAttribute(['cac:PaymentMeans', 'cbc:PaymentMeansCode'], 'listID'),
    ).toBeUndefined();
    expect(matchCountedAttribute(['cbc:InvoiceTypeCode'], 'name')).toBeUndefined();
  });
});

describe('ruleInfoOf', () => {
  it('reads the wording and severity the specification gives a rule', () => {
    expect(ruleInfoOf('UBL-CR-001')).toEqual({
      message: 'A UBL invoice should not include extensions',
      severity: 'warning',
    });
  });

  it('names a rule the tables do not word, rather than losing it', () => {
    expect(ruleInfoOf('UBL-CR-999')).toEqual({
      message: 'UBL-CR-999: the EN 16931 UBL syntax rules do not allow this.',
      severity: 'fatal',
    });
  });
});
