/**
 * Table tests for the bespoke `UBL-SR` rules (`rules/ubl/sr-bespoke.ts`): the asserts whose test
 * compares values, filters with a predicate or counts distinct occurrences, transliterated from
 * the CEN Schematron embedded in the pinned Peppol release. The ids the parser reports as well are
 * also tested on parsed documents, to show that each context fails once.
 */
import type { Issue, UncheckedInvoice, UncheckedPartyTaxScheme } from '@einvoice-ts/core';

import { NS } from '@einvoice-ts/core';
import { parseInvoice } from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

import type { ValidationResult } from '../../../src/index.ts';

import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';

const SUPPLIER_SCHEMES = 'accountingSupplierParty.party.partyTaxScheme';
const CUSTOMER_SCHEME = 'accountingCustomerParty.party.partyTaxScheme';

/**
 * How often a rule was reported: a counting rule fires once per document, however many
 * occurrences go over the cap.
 *
 * @param result - The result.
 * @param id - The rule id.
 * @returns The number of issues with that id.
 */
const count = (result: ValidationResult, id: string): number =>
  result.issues.filter((issue) => issue.id === id).length;

/**
 * A party tax scheme.
 *
 * @param companyId - `cbc:CompanyID`, omitted when `undefined`.
 * @param taxSchemeId - `cac:TaxScheme/cbc:ID`; `null` for a tax scheme without an id, `undefined`
 *   for no tax scheme at all.
 * @returns The scheme.
 */
function scheme(
  companyId: string | undefined,
  taxSchemeId: null | string | undefined,
): UncheckedPartyTaxScheme {
  return {
    ...(companyId === undefined ? {} : { companyId }),
    ...(taxSchemeId === undefined
      ? {}
      : { taxScheme: taxSchemeId === null ? {} : { id: taxSchemeId } }),
  };
}

/**
 * Parses an invoice body and validates the document with the parser's diagnostics.
 *
 * @param body - The children of the document element.
 * @returns The parser's diagnostics, the validation result, and the validation of the same
 *   document without the diagnostics, as for a document built in code.
 */
function validateParsed(body: string): {
  readonly built: ValidationResult;
  readonly parsed: readonly Issue[];
  readonly result: ValidationResult;
} {
  const { diagnostics, document } = parseInvoice(
    `<?xml version="1.0"?><Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">${body}</Invoice>`,
  );
  return {
    built: validate(document),
    parsed: diagnostics,
    result: validate(document, { diagnostics }),
  };
}

/**
 * How often the parser reported a rule.
 *
 * @param parsed - The parser's diagnostics.
 * @param id - The rule id.
 * @returns The number of diagnostics with that id.
 */
const reportedByParser = (parsed: readonly Issue[], id: string): number =>
  parsed.filter((issue) => issue.id === id).length;

/**
 * The base invoice with a payee party.
 *
 * @param name - The payee's `cac:PartyName/cbc:Name`, omitted when `undefined`.
 * @returns The invoice.
 */
function withPayee(name: string | undefined): UncheckedInvoice {
  return patch(baseInvoice(), 'payeeParty', {
    partyIdentification: { id: { schemeId: 'SEPA', value: 'FR1' } },
    partyLegalEntity: { companyId: { value: '1' } },
    ...(name === undefined ? {} : { partyName: { name } }),
  });
}

describe('UBL-SR-04 (invoiced object identifier at most once)', () => {
  it('counts the identifiers of the references typed 130', () => {
    const three = patch(baseInvoice(), 'additionalDocumentReference', [
      { documentTypeCode: '130', id: { value: 'A' } },
      { documentTypeCode: '130', id: { value: 'B' } },
      { documentTypeCode: '130', id: { value: 'C' } },
    ]);
    const mixed = patch(baseInvoice(), 'additionalDocumentReference', [
      { documentTypeCode: '130', id: { value: 'A' } },
      { documentTypeCode: '130' },
      { documentTypeCode: '916', id: { value: 'B' } },
      { id: { value: 'C' } },
    ]);

    expect(mismatches(validate(baseInvoice()), [pass('UBL-SR-04')])).toEqual([]);
    expect(
      mismatches(validate(three), [fail('UBL-SR-04', { at: 'additionalDocumentReference[1].id' })]),
    ).toEqual([]);
    expect(count(validate(three), 'UBL-SR-04')).toBe(1);
    expect(mismatches(validate(mixed), [pass('UBL-SR-04')])).toEqual([]);
  });
});

describe('UBL-SR-07 (preceding invoice number present)', () => {
  it('requires cac:InvoiceDocumentReference/cbc:ID in every billing reference', () => {
    const creditNote = baseCreditNote();
    const noId = patch(creditNote, 'billingReference[0].invoiceDocumentReference.id', undefined);
    const noReference = patch(baseInvoice(), 'billingReference', [{}]);

    expect(mismatches(validate(creditNote), [pass('UBL-SR-07')])).toEqual([]);
    expect(
      mismatches(validate(noId), [
        fail('UBL-SR-07', { at: 'billingReference[0].invoiceDocumentReference.id' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(noReference), [
        fail('UBL-SR-07', { at: 'billingReference[0].invoiceDocumentReference.id' }),
      ]),
    ).toEqual([]);
  });
});

describe('UBL-SR-12 and UBL-SR-13 (seller VAT identifier and tax registration at most once)', () => {
  it('counts the company ids of the VAT schemes, upper-casing the scheme id', () => {
    const twoVat = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('GB1', 'VAT'),
      scheme('GB2', 'vat'),
      scheme('GB3', 'Vat'),
    ]);
    const oneEach = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('GB1', 'VAT'),
      scheme('GB2', 'FC'),
    ]);
    const noCompanyId = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('GB1', 'VAT'),
      scheme(undefined, 'VAT'),
    ]);
    // upper-case() without normalize-space(): a padded id is not VAT.
    const padded = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('GB1', 'VAT'),
      scheme('GB2', ' VAT'),
    ]);

    expect(mismatches(validate(baseInvoice()), [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
    expect(
      mismatches(validate(twoVat), [
        fail('UBL-SR-12', { at: 'accountingSupplierParty.party.partyTaxScheme[1].companyId' }),
        pass('UBL-SR-13'),
      ]),
    ).toEqual([]);
    expect(count(validate(twoVat), 'UBL-SR-12')).toBe(1);
    expect(mismatches(validate(oneEach), [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
    expect(mismatches(validate(noCompanyId), [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
    expect(mismatches(validate(padded), [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
  });

  it('counts a scheme without an id as a tax registration, and a missing scheme as neither', () => {
    const twoOther = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('1', 'FC'),
      scheme('2', 'GST'),
      scheme('3', 'FC'),
    ]);
    const emptyScheme = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('1', 'FC'),
      scheme('2', null),
    ]);
    const noScheme = patch(baseInvoice(), SUPPLIER_SCHEMES, [
      scheme('1', 'FC'),
      scheme('2', undefined),
    ]);

    expect(
      mismatches(validate(twoOther), [
        pass('UBL-SR-12'),
        fail('UBL-SR-13', { at: 'accountingSupplierParty.party.partyTaxScheme[1].companyId' }),
      ]),
    ).toEqual([]);
    expect(count(validate(twoOther), 'UBL-SR-13')).toBe(1);
    expect(
      mismatches(validate(emptyScheme), [
        pass('UBL-SR-12'),
        fail('UBL-SR-13', { at: 'accountingSupplierParty.party.partyTaxScheme[1].companyId' }),
      ]),
    ).toEqual([]);
    expect(mismatches(validate(noScheme), [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
    expect(
      mismatches(validate(patch(baseInvoice(), 'accountingSupplierParty', undefined)), [
        pass('UBL-SR-12'),
        pass('UBL-SR-13'),
      ]),
    ).toEqual([]);
  });

  it('leave a parsed document to the parser, which reports each rule once', () => {
    const taxScheme = (companyId: string, id: string): string =>
      `<cac:PartyTaxScheme><cbc:CompanyID>${companyId}</cbc:CompanyID><cac:TaxScheme><cbc:ID>${id}</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`;
    const supplier = (schemes: string): string =>
      `<cac:AccountingSupplierParty><cac:Party>${schemes}</cac:Party></cac:AccountingSupplierParty>`;

    // The model holds both schemes, so the validator counts two as well, but leaves them to the parser.
    for (const [id, schemes] of [
      ['UBL-SR-12', taxScheme('A', 'VAT') + taxScheme('B', 'vat')],
      ['UBL-SR-13', taxScheme('A', 'FC') + taxScheme('B', 'GST')],
    ] as const) {
      const { built, parsed, result } = validateParsed(supplier(schemes));

      expect(reportedByParser(parsed, id)).toBe(1);
      expect(count(result, id)).toBe(0);
      expect(count(built, id)).toBe(1);
    }

    // A third VAT scheme only the XML holds: the parser reports it, the model's count is one.
    const third = validateParsed(
      supplier(taxScheme('A', 'VAT') + taxScheme('B', 'FC') + taxScheme('C', 'VAT')),
    );

    expect(reportedByParser(third.parsed, 'UBL-SR-12')).toBe(1);
    expect(count(third.result, 'UBL-SR-12')).toBe(0);

    // A parsed document the parser did not report the rule for is still checked, and passes.
    const other = validateParsed(`<cbc:UUID>1</cbc:UUID>${supplier(taxScheme('A', 'VAT'))}`);

    expect(other.parsed.map((issue) => issue.id)).toEqual(['UBL-CR-005']);
    expect(mismatches(other.result, [pass('UBL-SR-12'), pass('UBL-SR-13')])).toEqual([]);
  });
});

describe('UBL-SR-19, UBL-SR-20 and UBL-SR-21 (payee different from the seller)', () => {
  const allPass = [pass('UBL-SR-19'), pass('UBL-SR-20'), pass('UBL-SR-21')];
  const allFail = [
    fail('UBL-SR-19', { at: 'payeeParty' }),
    fail('UBL-SR-20', { at: 'payeeParty' }),
    fail('UBL-SR-21', { at: 'payeeParty' }),
  ];

  it('pass when the payee name differs from the seller registration name', () => {
    expect(mismatches(validate(baseInvoice()), allPass)).toEqual([]);
    expect(mismatches(validate(withPayee('Payee Ltd')), allPass)).toEqual([]);
  });

  it('fail when the names are equal, or either is absent', () => {
    const same = withPayee('SupplierOfficialName Ltd');
    const noPayeeName = withPayee(undefined);
    const noSellerName = patch(
      withPayee('Payee Ltd'),
      'accountingSupplierParty.party.partyLegalEntity.registrationName',
      undefined,
    );

    for (const document of [same, noPayeeName, noSellerName]) {
      expect(mismatches(validate(document), allFail)).toEqual([]);
    }
  });

  it('pass a payee the parser already reported the rule at, and pin their known divergence from the Schematron', () => {
    // The parser counts the cap part on the XML and reports it with the payee as its context. The
    // validator compares the model's payee name, `Seller`, with the seller's, so SR-20 and SR-21
    // fail, and SR-19 passes because the parser reported it.
    //
    // Known divergence, recorded for the Schematron oracle: the Schematron reports SR-19 only. Its
    // `(cac:PartyName/cbc:Name) != (...RegistrationName)` is a general comparison, which holds
    // because the second name, `Payee`, differs, so the conjunctions of SR-20 and SR-21 pass. The
    // model holds one payee name, and parser diagnostics carry no values, so the validator cannot
    // see the second one. The document is fatal either way (SR-19).
    const validateParsed = (
      body: string,
    ): { issues: ValidationResult; parsed: readonly Issue[] } => {
      const parsed = parseInvoice(
        `<?xml version="1.0"?><Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"><cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>Seller</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>${body}</Invoice>`,
      );
      return {
        issues: validate(parsed.document, { diagnostics: parsed.diagnostics }),
        parsed: parsed.diagnostics,
      };
    };
    const reported = (parsed: readonly Issue[], id: string): (string | undefined)[] =>
      parsed.filter((issue) => issue.id === id).map((issue) => issue.contextXPath);

    const twoNames = validateParsed(
      '<cac:PayeeParty><cac:PartyName><cbc:Name>Seller</cbc:Name><cbc:Name>Payee</cbc:Name></cac:PartyName></cac:PayeeParty>',
    );

    expect(reported(twoNames.parsed, 'UBL-SR-19')).toEqual(['/ubl:Invoice/cac:PayeeParty']);
    expect(
      mismatches(twoNames.issues, [
        pass('UBL-SR-19'),
        fail('UBL-SR-20', { at: 'payeeParty' }),
        fail('UBL-SR-21', { at: 'payeeParty' }),
      ]),
    ).toEqual([]);

    // A second payee is a context of its own: the parser's report there does not pass the first.
    // The Schematron also fails SR-19, 20 and 21 on that second payee, which has no name; neither
    // package compares a payee the model drops. The document is fatal either way.
    const secondPayee = validateParsed(
      '<cac:PayeeParty><cac:PartyName><cbc:Name>Seller</cbc:Name></cac:PartyName></cac:PayeeParty>' +
        '<cac:PayeeParty><cac:PartyLegalEntity><cbc:CompanyID>1</cbc:CompanyID></cac:PartyLegalEntity><cac:PartyLegalEntity><cbc:CompanyID>2</cbc:CompanyID></cac:PartyLegalEntity></cac:PayeeParty>',
    );

    expect(reported(secondPayee.parsed, 'UBL-SR-21')).toEqual(['/ubl:Invoice/cac:PayeeParty[2]']);
    expect(mismatches(secondPayee.issues, allFail)).toEqual([]);
  });
});

describe('UBL-SR-29 (bank creditor reference at most once)', () => {
  it('counts the party identifiers whose scheme is SEPA across every party', () => {
    const supplierTwice = patch(
      baseInvoice(),
      'accountingSupplierParty.party.partyIdentification',
      [
        { id: { schemeId: 'SEPA', value: 'A' } },
        { id: { schemeId: 'sepa', value: 'B' } },
        { id: { schemeId: 'SEPA', value: 'C' } },
      ],
    );
    const supplierAndPayee = patch(
      patch(baseInvoice(), 'accountingSupplierParty.party.partyIdentification', [
        { id: { schemeId: 'SEPA', value: 'A' } },
      ]),
      'payeeParty',
      { partyIdentification: { id: { schemeId: 'SEPA', value: 'B' } }, partyName: { name: 'P' } },
    );
    const customerOnly = patch(baseInvoice(), 'accountingCustomerParty.party.partyIdentification', {
      id: { schemeId: 'SEPA', value: 'A' },
    });

    expect(mismatches(validate(baseInvoice()), [pass('UBL-SR-29')])).toEqual([]);
    expect(
      mismatches(validate(supplierTwice), [
        fail('UBL-SR-29', { at: 'accountingSupplierParty.party.partyIdentification[1].id' }),
      ]),
    ).toEqual([]);
    expect(count(validate(supplierTwice), 'UBL-SR-29')).toBe(1);
    expect(
      mismatches(validate(supplierAndPayee), [
        fail('UBL-SR-29', { at: 'payeeParty.partyIdentification.id' }),
      ]),
    ).toEqual([]);
    expect(mismatches(validate(customerOnly), [pass('UBL-SR-29')])).toEqual([]);
  });
});

describe('UBL-SR-43 (scheme identifier only for invoiced objects)', () => {
  it('allows a scheme id with type code 130, and 50 in a credit note', () => {
    const invoiced = patch(baseInvoice(), 'additionalDocumentReference', [
      { documentTypeCode: '130', id: { schemeId: 'ABT', value: 'A' } },
    ]);
    const plain = patch(baseInvoice(), 'additionalDocumentReference', [{ id: { value: 'A' } }]);
    const fifty = [{ documentTypeCode: '50', id: { schemeId: 'ABT', value: 'A' } }];

    expect(mismatches(validate(invoiced), [pass('UBL-SR-43')])).toEqual([]);
    expect(mismatches(validate(plain), [pass('UBL-SR-43')])).toEqual([]);
    expect(
      mismatches(validate(patch(baseCreditNote(), 'additionalDocumentReference', fifty)), [
        pass('UBL-SR-43'),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(patch(baseInvoice(), 'additionalDocumentReference', fifty)), [
        fail('UBL-SR-43', { at: 'additionalDocumentReference[0].id.schemeId' }),
      ]),
    ).toEqual([]);
  });

  it('rejects a scheme id without a type code, and any other type code', () => {
    const schemeNoCode = patch(baseInvoice(), 'additionalDocumentReference', [
      { id: { schemeId: 'ABT', value: 'A' } },
    ]);
    const otherCode = patch(baseInvoice(), 'additionalDocumentReference', [
      { documentTypeCode: '916', id: { value: 'A' } },
    ]);

    expect(
      mismatches(validate(schemeNoCode), [
        fail('UBL-SR-43', { at: 'additionalDocumentReference[0].id.schemeId' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(otherCode), [
        fail('UBL-SR-43', { at: 'additionalDocumentReference[0].documentTypeCode' }),
      ]),
    ).toEqual([]);
  });
});

describe('UBL-SR-44 and UBL-SR-47 (one payment id, one payment means code)', () => {
  it('count distinct values, not occurrences', () => {
    const base = baseInvoice();
    const means = base.paymentMeans![0]!;
    const repeated = patch(base, 'paymentMeans', [
      means,
      structuredClone(means),
      structuredClone(means),
    ]);
    const otherId = patch(base, 'paymentMeans', [
      means,
      { ...means, paymentId: 'Other' },
      { ...means, paymentId: 'Third' },
    ]);
    const otherCode = patch(base, 'paymentMeans', [
      means,
      { ...means, paymentMeansCode: { value: '31' } },
      { ...means, paymentMeansCode: { value: '32' } },
    ]);
    const bare = patch(base, 'paymentMeans', [means, {}]);

    expect(mismatches(validate(base), [pass('UBL-SR-44'), pass('UBL-SR-47')])).toEqual([]);
    expect(mismatches(validate(repeated), [pass('UBL-SR-44'), pass('UBL-SR-47')])).toEqual([]);
    expect(
      mismatches(validate(otherId), [
        fail('UBL-SR-44', { at: 'paymentMeans[1].paymentId' }),
        pass('UBL-SR-47'),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(otherCode), [
        pass('UBL-SR-44'),
        fail('UBL-SR-47', { at: 'paymentMeans[1].paymentMeansCode' }),
      ]),
    ).toEqual([]);
    expect(count(validate(otherId), 'UBL-SR-44')).toBe(1);
    expect(count(validate(otherCode), 'UBL-SR-47')).toBe(1);
    expect(mismatches(validate(bare), [pass('UBL-SR-44'), pass('UBL-SR-47')])).toEqual([]);
  });

  it('compare the text of the payment means code, not its name', () => {
    const base = baseInvoice();
    const means = base.paymentMeans![0]!;
    const otherName = patch(base, 'paymentMeans', [
      means,
      { ...means, paymentMeansCode: { name: 'Other', value: '30' } },
    ]);
    const noText = patch(base, 'paymentMeans', [means, { paymentMeansCode: { name: 'Other' } }]);

    expect(mismatches(validate(otherName), [pass('UBL-SR-47')])).toEqual([]);
    expect(
      mismatches(validate(noText), [fail('UBL-SR-47', { at: 'paymentMeans[1].paymentMeansCode' })]),
    ).toEqual([]);
  });
});

describe('UBL-SR-48 (exactly one classified tax category per line)', () => {
  it("is the parser's; BR-CO-04 reports a missing category of a document built in code", () => {
    // A canonical line holds exactly one category, so only an Unchecked* line can lack one.
    const missing = patch(baseInvoice(), 'invoiceLine[1].item.classifiedTaxCategory', undefined);
    const noItem = patch(baseCreditNote(), 'creditNoteLine[0].item', undefined);

    expect(
      mismatches(validate(missing), [
        fail('BR-CO-04', { at: 'invoiceLine[1].item.classifiedTaxCategory' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(noItem), [
        fail('BR-CO-04', { at: 'creditNoteLine[0].item.classifiedTaxCategory' }),
      ]),
    ).toEqual([]);
    expect(count(validate(missing), 'UBL-SR-48')).toBe(0);
  });
});

describe('UBL-SR-53 (company id with every tax scheme id)', () => {
  it('requires both cac:TaxScheme/cbc:ID and cbc:CompanyID in every party tax scheme', () => {
    const supplierNoCompanyId = patch(baseInvoice(), SUPPLIER_SCHEMES, [scheme(undefined, 'VAT')]);
    const supplierNoSchemeId = patch(baseInvoice(), SUPPLIER_SCHEMES, [scheme('GB1', null)]);
    const customerNoScheme = patch(baseInvoice(), CUSTOMER_SCHEME, scheme('SE1', undefined));
    const taxRepresentative = patch(baseInvoice(), 'taxRepresentativeParty', {
      partyName: { name: 'Rep' },
      partyTaxScheme: scheme(undefined, 'VAT'),
    });

    expect(mismatches(validate(baseInvoice()), [pass('UBL-SR-53')])).toEqual([]);
    expect(
      mismatches(validate(supplierNoCompanyId), [
        fail('UBL-SR-53', { at: 'accountingSupplierParty.party.partyTaxScheme[0].companyId' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(supplierNoSchemeId), [
        fail('UBL-SR-53', { at: 'accountingSupplierParty.party.partyTaxScheme[0].taxScheme.id' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(customerNoScheme), [
        fail('UBL-SR-53', { at: 'accountingCustomerParty.party.partyTaxScheme.taxScheme.id' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(taxRepresentative), [
        fail('UBL-SR-53', { at: 'taxRepresentativeParty.partyTaxScheme.companyId' }),
      ]),
    ).toEqual([]);
  });
});

describe('robustness', () => {
  it('never throws on an empty document', () => {
    for (const document of [validate({ kind: 'Invoice' }), validate({ kind: 'CreditNote' })]) {
      expect(document.issues.filter((issue) => issue.id === 'EINV-RULE-ERROR')).toEqual([]);
    }
  });
});
