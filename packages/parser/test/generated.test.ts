import { describe, expect, it } from 'vitest';

import {
  UBL_CR_ATTRIBUTE_TABLE,
  UBL_CR_TABLE,
  UBL_DT_ATTRIBUTE_TABLE,
  UBL_DT_BESPOKE_IDS,
  UBL_RULE_TABLE,
  UBL_SR_BESPOKE_IDS,
  UBL_SR_TABLE,
} from '../src/generated/structural.generated.ts';

describe('UBL_CR_TABLE', () => {
  it('holds the 678 forbidden-element rules, expanded per document type', () => {
    expect(UBL_CR_TABLE).toHaveLength(783);
    expect(UBL_CR_ATTRIBUTE_TABLE).toHaveLength(26);
    expect(
      new Set([
        ...UBL_CR_TABLE.map((rule) => rule.id),
        ...UBL_CR_ATTRIBUTE_TABLE.map((rule) => rule.id),
      ]).size,
    ).toBe(678);
  });

  it('names a forbidden element by its root-relative local names', () => {
    expect(UBL_CR_TABLE.find((rule) => rule.id === 'UBL-CR-005')).toEqual({
      id: 'UBL-CR-005',
      segments: ['cbc:UUID'],
    });
    expect(
      UBL_CR_TABLE.filter((rule) => rule.id === 'UBL-CR-515').map((rule) => rule.segments),
    ).toEqual([
      ['cac:InvoiceLine', 'cbc:UUID'],
      ['cac:CreditNoteLine', 'cbc:UUID'],
    ]);
  });

  it('marks the rules that only fire under a condition', () => {
    expect(UBL_CR_TABLE.find((rule) => rule.id === 'UBL-CR-002')?.special).toBe('ubl-version');
    expect(UBL_CR_TABLE.find((rule) => rule.id === 'UBL-CR-412')?.special).toBe('payment-due-date');
    expect(UBL_CR_TABLE.find((rule) => rule.id === 'UBL-CR-666')).toEqual({
      anywhere: true,
      id: 'UBL-CR-666',
      segments: ['cac:AdditionalDocumentReference', 'cac:Attachment'],
      special: 'document-type-code-130',
    });
  });

  it('gives every forbidden attribute the element path it is forbidden on', () => {
    expect(UBL_CR_ATTRIBUTE_TABLE.find((rule) => rule.id === 'UBL-CR-648')).toEqual({
      attribute: 'schemeID',
      id: 'UBL-CR-648',
      segments: ['cbc:CustomizationID'],
    });
    expect(UBL_CR_ATTRIBUTE_TABLE.find((rule) => rule.id === 'UBL-CR-663')).toEqual({
      anywhere: true,
      attribute: 'unitCodeListID',
      id: 'UBL-CR-663',
      segments: [],
    });
    expect(UBL_CR_ATTRIBUTE_TABLE.find((rule) => rule.id === 'UBL-CR-665')?.special).toBe(
      'document-type-code-not-130',
    );
  });

  it('never lets two rules claim the same path', () => {
    const paths = UBL_CR_TABLE.map(
      (rule) => `${rule.anywhere === true ? '//' : '/'}${rule.segments.join('/')}`,
    );
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('UBL_SR_TABLE', () => {
  it('holds the 47 cardinality caps, one row per context', () => {
    expect(new Set(UBL_SR_TABLE.map((rule) => rule.id)).size).toBe(47);
    expect(UBL_SR_TABLE).toHaveLength(55);
    expect(UBL_SR_BESPOKE_IDS).toHaveLength(12);
  });

  it('caps the rules the Schematron counts with `=`, and the buyer VAT identifiers', () => {
    expect(UBL_SR_TABLE.filter((rule) => rule.id === 'UBL-SR-51')).toEqual([
      {
        anywhere: true,
        childSegments: ['cac:AddressLine'],
        contextSegments: ['cac:PostalAddress'],
        id: 'UBL-SR-51',
        max: 1,
      },
      {
        anywhere: true,
        childSegments: ['cac:AddressLine'],
        contextSegments: ['cac:Address'],
        id: 'UBL-SR-51',
        max: 1,
      },
    ]);
    // Both bounds of `count(cac:Item/cac:ClassifiedTaxCategory) = 1`: the id is the parser's alone.
    expect(UBL_SR_TABLE.filter((rule) => rule.id === 'UBL-SR-48')).toEqual(
      ['cac:InvoiceLine', 'cac:CreditNoteLine'].map((context) => ({
        anywhere: true,
        childSegments: ['cac:Item', 'cac:ClassifiedTaxCategory'],
        contextSegments: [context],
        id: 'UBL-SR-48',
        max: 1,
        min: 1,
      })),
    );
    expect(UBL_SR_BESPOKE_IDS).not.toContain('UBL-SR-48');
    expect(
      UBL_SR_TABLE.filter((rule) => rule.special !== undefined).map((rule) => [
        rule.id,
        rule.special,
      ]),
    ).toEqual([
      ['UBL-SR-12', 'tax-scheme-vat'],
      ['UBL-SR-13', 'tax-scheme-not-vat'],
      ['UBL-SR-18', 'tax-scheme-vat'],
      ['UBL-SR-20', 'scheme-id-not-sepa'],
    ]);
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-18')).toEqual({
      childSegments: [
        'cac:AccountingCustomerParty',
        'cac:Party',
        'cac:PartyTaxScheme',
        'cbc:CompanyID',
      ],
      contextSegments: [],
      id: 'UBL-SR-18',
      max: 1,
      special: 'tax-scheme-vat',
    });
  });

  it('caps a child of the document element and of a nested context', () => {
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-08')).toEqual({
      childSegments: ['cac:InvoicePeriod'],
      contextSegments: [],
      id: 'UBL-SR-08',
      max: 1,
    });
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-42')).toEqual({
      anywhere: true,
      childSegments: ['cac:PartyTaxScheme'],
      contextSegments: ['cac:AccountingSupplierParty', 'cac:Party'],
      id: 'UBL-SR-42',
      max: 2,
    });
  });

  it('matches every relative context at any depth, and only the document one from the root', () => {
    // `cac:TaxSubtotal` never sits directly under the document element, so a root-relative match
    // would find nothing: `anywhere` says the segments are a suffix of the element's path.
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-32')).toEqual({
      anywhere: true,
      childSegments: ['cac:TaxCategory', 'cbc:TaxExemptionReason'],
      contextSegments: ['cac:TaxSubtotal'],
      id: 'UBL-SR-32',
      max: 1,
    });
    expect(
      UBL_SR_TABLE.filter((rule) => rule.contextSegments.length > 0).every(
        (rule) => rule.anywhere === true,
      ),
    ).toBe(true);
    expect(
      UBL_SR_TABLE.filter((rule) => rule.contextSegments.length === 0).every(
        (rule) => rule.anywhere === undefined,
      ),
    ).toBe(true);
  });

  it('carries the counted attribute and the charge indicator a context requires', () => {
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-46')?.attribute).toBe('name');
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-30')?.chargeIndicator).toBe(false);
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-31')?.chargeIndicator).toBe(true);
  });

  it('leaves the rules that compare values to the validator, and tables the count of the payee caps', () => {
    expect(UBL_SR_BESPOKE_IDS).toContain('UBL-SR-44');
    expect(UBL_SR_TABLE.map((rule) => rule.id)).not.toContain('UBL-SR-44');
    // `(count(cac:PartyName/cbc:Name) <= 1) and (payee name != seller name)`: the count is here,
    // the comparison stays with the validator.
    expect(UBL_SR_BESPOKE_IDS).toContain('UBL-SR-19');
    expect(UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-19')).toEqual({
      anywhere: true,
      childSegments: ['cac:PartyName', 'cbc:Name'],
      contextSegments: ['cac:PayeeParty'],
      id: 'UBL-SR-19',
      max: 1,
    });
  });
});

describe('UBL_DT_ATTRIBUTE_TABLE', () => {
  it('forbids 21 attributes anywhere in the document', () => {
    expect(Object.keys(UBL_DT_ATTRIBUTE_TABLE)).toHaveLength(21);
    expect(UBL_DT_ATTRIBUTE_TABLE['schemeName']).toEqual({ id: 'UBL-DT-08' });
    expect(UBL_DT_ATTRIBUTE_TABLE['listAgencyID']).toEqual({ id: 'UBL-DT-28' });
  });

  it('allows `@name` on cbc:PaymentMeansCode, the one exception UBL-DT-18 makes', () => {
    expect(UBL_DT_ATTRIBUTE_TABLE['name']).toEqual({
      allowedOn: ['cbc:PaymentMeansCode'],
      id: 'UBL-DT-18',
    });
  });

  it('leaves the value rules to the validator', () => {
    expect(UBL_DT_BESPOKE_IDS).toEqual(['UBL-DT-01', 'UBL-DT-06', 'UBL-DT-07']);
  });
});

describe('UBL_RULE_TABLE', () => {
  it('words every rule the other tables name, and UBL-DT-01 for the amounts the parser drops', () => {
    const named = new Set([
      ...UBL_CR_TABLE.map((rule) => rule.id),
      ...UBL_CR_ATTRIBUTE_TABLE.map((rule) => rule.id),
      ...UBL_SR_TABLE.map((rule) => rule.id),
      ...Object.values(UBL_DT_ATTRIBUTE_TABLE).map((rule) => rule.id),
      'UBL-DT-01',
    ]);

    expect(new Set(Object.keys(UBL_RULE_TABLE))).toEqual(named);
  });

  it('carries the Schematron wording and severity, family defaults notwithstanding', () => {
    expect(UBL_RULE_TABLE['UBL-CR-001']).toEqual({
      message: 'A UBL invoice should not include extensions',
      severity: 'warning',
    });
    expect(UBL_RULE_TABLE['UBL-SR-08']).toEqual({
      message: 'Invoice period shall occur maximum once',
      severity: 'fatal',
    });
    expect(UBL_RULE_TABLE['UBL-DT-18']).toEqual({
      message: 'Name attribute should not be present',
      severity: 'warning',
    });
    // The two UBL-CR rules the specification flags as fatal.
    expect(
      Object.entries(UBL_RULE_TABLE)
        .filter(([id, info]) => id.startsWith('UBL-CR-') && info.severity === 'fatal')
        .map(([id]) => id),
    ).toEqual(['UBL-CR-666', 'UBL-CR-673']);
  });
});
