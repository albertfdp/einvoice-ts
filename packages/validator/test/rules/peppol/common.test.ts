/**
 * Table tests for the Peppol identifier rules (`PEPPOL-COMMON-*`), on top of the official
 * `unit-UBL-PEPPOL/PEPPOL-COMMON-*` testSets: every element the Schematron contexts select, the
 * raw (`string()`) versus normalized readings, exact `@schemeID` matching, `PEPPOL-COMMON-R041`
 * (whose official testSet uses an `<Order>` root the runner skips), `PEPPOL-COMMON-R056-2`
 * and the VAT identifier rules `PEPPOL-COMMON-R058` and `R062` (which have no official testSet)
 * and the upstream-disabled `PEPPOL-COMMON-R048`.
 */
import type { UncheckedDocument } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { SPEC_DISABLED_RULE_IDS } from '../../../src/generated/spec-messages.generated.ts';
import { compileRulesets, validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { PEPPOL } from '../../fixtures/rulesets.ts';

const SUPPLIER_ENDPOINT = 'accountingSupplierParty.party.endpointId';
const SUPPLIER_PARTY_ID = 'accountingSupplierParty.party.partyIdentification[0].id';
const SUPPLIER_LEGAL_ID = 'accountingSupplierParty.party.partyLegalEntity.companyId';
const CUSTOMER_ENDPOINT = 'accountingCustomerParty.party.endpointId';
const CUSTOMER_PARTY_ID = 'accountingCustomerParty.party.partyIdentification.id';
const CUSTOMER_LEGAL_ID = 'accountingCustomerParty.party.partyLegalEntity.companyId';
const PAYEE_PARTY_ID = 'payeeParty.partyIdentification.id';
const PAYEE_LEGAL_ID = 'payeeParty.partyLegalEntity.companyId';

/**
 * Validates a document with the Peppol ruleset and lists the unmet expectations.
 *
 * @param document - The document.
 * @param expectations - What the rules should do.
 * @returns The mismatches; empty when every expectation holds.
 */
function run(document: UncheckedDocument, expectations: readonly Expectation[]): string[] {
  return mismatches(validate(document, { ruleset: PEPPOL }), expectations);
}

/**
 * The base invoice with one identifier element set.
 *
 * @param path - Where the identifier sits.
 * @param schemeId - Its `@schemeID`.
 * @param value - Its text.
 * @returns The invoice.
 */
function withIdentifier(path: string, schemeId: string, value: string): UncheckedDocument {
  return patch(baseInvoice(), path, { schemeId, value });
}

describe('PEPPOL-COMMON identifier rules', () => {
  it('pass on the official base examples', () => {
    const ids = [
      'PEPPOL-COMMON-R040',
      'PEPPOL-COMMON-R041',
      'PEPPOL-COMMON-R042',
      'PEPPOL-COMMON-R043',
      'PEPPOL-COMMON-R044',
      'PEPPOL-COMMON-R045',
      'PEPPOL-COMMON-R046',
      'PEPPOL-COMMON-R047',
      'PEPPOL-COMMON-R049',
      'PEPPOL-COMMON-R050',
      'PEPPOL-COMMON-R052',
      'PEPPOL-COMMON-R053',
      'PEPPOL-COMMON-R054',
      'PEPPOL-COMMON-R055',
      'PEPPOL-COMMON-R056-1',
      'PEPPOL-COMMON-R056-2',
      'PEPPOL-COMMON-R057',
      'PEPPOL-COMMON-R058',
      'PEPPOL-COMMON-R059',
      'PEPPOL-COMMON-R062',
    ];
    for (const document of [baseInvoice(), baseCreditNote()]) {
      const issues = validate(document, { ruleset: PEPPOL }).issues.filter((issue) =>
        issue.id.startsWith('PEPPOL-COMMON-'),
      );

      expect(issues).toEqual([]);
    }
    expect(
      compileRulesets(PEPPOL)
        .rules.map((entry) => entry.rule.id)
        .filter((id) => id.startsWith('PEPPOL-COMMON-'))
        .sort(),
    ).toEqual(ids);
  });

  describe('select every identifier the Schematron contexts name', () => {
    it.each([
      [SUPPLIER_ENDPOINT],
      [SUPPLIER_PARTY_ID],
      [SUPPLIER_LEGAL_ID],
      [CUSTOMER_ENDPOINT],
      [CUSTOMER_PARTY_ID],
      [CUSTOMER_LEGAL_ID],
      [PAYEE_PARTY_ID],
      [PAYEE_LEGAL_ID],
    ])('%s', (path) => {
      expect(
        run(withIdentifier(path, '0088', '5790000435969'), [
          fail('PEPPOL-COMMON-R040', { at: path }),
        ]),
      ).toEqual([]);
      expect(
        run(withIdentifier(path, '0088', '5790000435968'), [pass('PEPPOL-COMMON-R040')]),
      ).toEqual([]);
    });

    it('reports each offending identifier of a credit note', () => {
      const creditNote = patch(
        patch(baseCreditNote(), SUPPLIER_ENDPOINT, { schemeId: '0192', value: '991825822' }),
        CUSTOMER_LEGAL_ID,
        { schemeId: '0192', value: '991825822' },
      );
      const issues = validate(creditNote, { ruleset: PEPPOL }).issues.filter(
        (issue) => issue.id === 'PEPPOL-COMMON-R041',
      );

      expect(issues.map((issue) => issue.pathString)).toEqual([
        SUPPLIER_ENDPOINT,
        CUSTOMER_LEGAL_ID,
      ]);
      expect(issues.map((issue) => issue.xpath)).toEqual([
        '/ubl:CreditNote/cac:AccountingSupplierParty/cac:Party/cbc:EndpointID',
        '/ubl:CreditNote/cac:AccountingCustomerParty/cac:Party/cac:PartyLegalEntity/cbc:CompanyID',
      ]);
    });

    it('matches @schemeID exactly, without normalizing it', () => {
      expect(
        run(withIdentifier(SUPPLIER_ENDPOINT, ' 0088', 'not a GLN'), [pass('PEPPOL-COMMON-R040')]),
      ).toEqual([]);
      expect(
        run(patch(baseInvoice(), SUPPLIER_ENDPOINT, { value: 'not a GLN' }), [
          pass('PEPPOL-COMMON-R040'),
        ]),
      ).toEqual([]);
    });

    it('reads an identifier without text as the empty string', () => {
      expect(
        run(patch(baseInvoice(), SUPPLIER_ENDPOINT, { schemeId: '0184' }), [
          fail('PEPPOL-COMMON-R042', { at: SUPPLIER_ENDPOINT }),
        ]),
      ).toEqual([]);
      expect(
        run(patch(baseInvoice(), SUPPLIER_ENDPOINT, { schemeId: '0106' }), [
          fail('PEPPOL-COMMON-R054', { at: SUPPLIER_ENDPOINT }),
        ]),
      ).toEqual([]);
    });

    it('ignores identifiers outside the contexts, such as item identifiers', () => {
      expect(
        run(
          patch(baseInvoice(), 'invoiceLine[0].item.standardItemIdentification.id', {
            schemeId: '0088',
            value: '5790000435969',
          }),
          [pass('PEPPOL-COMMON-R040')],
        ),
      ).toEqual([]);
    });
  });

  it('takes severities from the specification table', () => {
    const issues = validate(
      patch(withIdentifier(SUPPLIER_ENDPOINT, '0088', '5790000435969'), CUSTOMER_ENDPOINT, {
        schemeId: '0201',
        value: 'UF-8Y2',
      }),
      { ruleset: PEPPOL },
    ).issues;

    expect(issues.find((issue) => issue.id === 'PEPPOL-COMMON-R040')?.severity).toBe('fatal');
    expect(issues.find((issue) => issue.id === 'PEPPOL-COMMON-R044')?.severity).toBe('warning');
    expect(
      validate(withIdentifier(SUPPLIER_ENDPOINT, '0217', '1234'), { ruleset: PEPPOL }).issues.find(
        (issue) => issue.id === 'PEPPOL-COMMON-R057',
      )?.severity,
    ).toBe('fatal');
  });

  describe.each([
    // R040, GLN (0088): thirteen digits, GS1 check digit
    ['0088', '5790000435968', pass('PEPPOL-COMMON-R040')],
    ['0088', '9482348239847239874', fail('PEPPOL-COMMON-R040', { at: SUPPLIER_ENDPOINT })],
    ['0088', '0', fail('PEPPOL-COMMON-R040', { at: SUPPLIER_ENDPOINT })],
    ['0088', ' 5790000435968 ', pass('PEPPOL-COMMON-R040')],
    ['0088', '5790000435969', fail('PEPPOL-COMMON-R040', { at: SUPPLIER_ENDPOINT })],
    ['0088', '579000043596A', fail('PEPPOL-COMMON-R040', { at: SUPPLIER_ENDPOINT })],
    ['0088', '', fail('PEPPOL-COMMON-R040', { at: SUPPLIER_ENDPOINT })],
    // R041, Norwegian organisation number (0192): nine digits, mod 11 (the <Order> testSet values)
    ['0192', '991825827', pass('PEPPOL-COMMON-R041')],
    ['0192', '987654325', pass('PEPPOL-COMMON-R041')],
    ['0192', '123456785', pass('PEPPOL-COMMON-R041')],
    ['0192', '991825822', fail('PEPPOL-COMMON-R041', { at: SUPPLIER_ENDPOINT })],
    ['0192', '9918258222', fail('PEPPOL-COMMON-R041', { at: SUPPLIER_ENDPOINT })],
    ['0192', '000000000', fail('PEPPOL-COMMON-R041', { at: SUPPLIER_ENDPOINT })],
    // R042, Danish CVR (0184): DK + eight digits or eight digits, on the raw text
    ['0184', 'DK12345678', pass('PEPPOL-COMMON-R042')],
    ['0184', '12345678', pass('PEPPOL-COMMON-R042')],
    ['0184', ' 12345678', fail('PEPPOL-COMMON-R042', { at: SUPPLIER_ENDPOINT })],
    ['0184', '1234567', fail('PEPPOL-COMMON-R042', { at: SUPPLIER_ENDPOINT })],
    ['0184', 'SE12345678', fail('PEPPOL-COMMON-R042', { at: SUPPLIER_ENDPOINT })],
    // R043, Belgian enterprise number (0208): ten digits starting with 0 or 1, mod 97
    ['0208', '0123456749', pass('PEPPOL-COMMON-R043')],
    ['0208', '1000000021', pass('PEPPOL-COMMON-R043')],
    ['0208', '2123456791', fail('PEPPOL-COMMON-R043', { at: SUPPLIER_ENDPOINT })],
    ['0208', '0123456748', fail('PEPPOL-COMMON-R043', { at: SUPPLIER_ENDPOINT })],
    ['0208', 'BE0123456749', fail('PEPPOL-COMMON-R043', { at: SUPPLIER_ENDPOINT })],
    // R044, IPA code (0201): six letters or digits
    ['0201', 'UFY8Y2', pass('PEPPOL-COMMON-R044')],
    ['0201', 'UF-8Y2', fail('PEPPOL-COMMON-R044', { at: SUPPLIER_ENDPOINT })],
    // R045, codice fiscale (0210): personal (16) or numeric (11) shape
    ['0210', 'RSSMRA85M01H501Z', pass('PEPPOL-COMMON-R045')],
    ['0210', '01234567890', pass('PEPPOL-COMMON-R045')],
    ['0210', 'RSSMRA85M01H501', fail('PEPPOL-COMMON-R045', { at: SUPPLIER_ENDPOINT })],
    // R046, codice fiscale on an endpoint (9907)
    ['9907', 'RSSMRA85M01H501Z', pass('PEPPOL-COMMON-R046')],
    ['9907', 'RSSMRA85M01H501', fail('PEPPOL-COMMON-R046', { at: SUPPLIER_ENDPOINT })],
    // R047, partita IVA (0211): IT + eleven digits with a check digit; other prefixes pass
    ['0211', 'IT01234567897', pass('PEPPOL-COMMON-R047')],
    ['0211', 'FR12345678901', pass('PEPPOL-COMMON-R047')],
    ['0211', 'IT01234567890', fail('PEPPOL-COMMON-R047', { at: SUPPLIER_ENDPOINT })],
    // R049, Swedish organisation number (0007): ten digits, Luhn
    ['0007', '5560125790', pass('PEPPOL-COMMON-R049')],
    ['0007', '5560125791', fail('PEPPOL-COMMON-R049', { at: SUPPLIER_ENDPOINT })],
    ['0007', '55601257901', fail('PEPPOL-COMMON-R049', { at: SUPPLIER_ENDPOINT })],
    ['0007', '556012-5790', fail('PEPPOL-COMMON-R049', { at: SUPPLIER_ENDPOINT })],
    // R050, ABN (0151): eleven digits, mod 89
    ['0151', '51824753556', pass('PEPPOL-COMMON-R050')],
    ['0151', '51824753557', fail('PEPPOL-COMMON-R050', { at: SUPPLIER_ENDPOINT })],
    // R052, Danish P-number (0096): ten digits, on the raw text
    ['0096', '1234567890', pass('PEPPOL-COMMON-R052')],
    ['0096', '1234567890 ', fail('PEPPOL-COMMON-R052', { at: SUPPLIER_ENDPOINT })],
    ['0096', 'DK12345678', fail('PEPPOL-COMMON-R052', { at: SUPPLIER_ENDPOINT })],
    // R053, Danish SE number (0198): DK + eight digits, on the raw text
    ['0198', 'DK12345678', pass('PEPPOL-COMMON-R053')],
    ['0198', '12345678', fail('PEPPOL-COMMON-R053', { at: SUPPLIER_ENDPOINT })],
    // R054, KVK (0106): eight digits
    ['0106', ' 12345678 ', pass('PEPPOL-COMMON-R054')],
    ['0106', '1234567', fail('PEPPOL-COMMON-R054', { at: SUPPLIER_ENDPOINT })],
    // R055, OIN (0190): twenty digits
    ['0190', '00000001234567890000', pass('PEPPOL-COMMON-R055')],
    ['0190', '0000000123456789000', fail('PEPPOL-COMMON-R055', { at: SUPPLIER_ENDPOINT })],
    // R056-1, Dutch VAT (9944): NL + nine digits + B + two digits
    ['9944', 'NL123456789B01', pass('PEPPOL-COMMON-R056-1')],
    ['9944', 'NL123456789A01', fail('PEPPOL-COMMON-R056-1', { at: SUPPLIER_ENDPOINT })],
    // R057, KVK establishment number (0217): twelve digits
    ['0217', ' 123456789012 ', pass('PEPPOL-COMMON-R057')],
    ['0217', '00000001234567890000', fail('PEPPOL-COMMON-R057', { at: SUPPLIER_ENDPOINT })],
    ['0217', '12345678901A', fail('PEPPOL-COMMON-R057', { at: SUPPLIER_ENDPOINT })],
    // R059, Luxembourg matricule (0240): eleven digits, legal form 20..99, mod 11
    ['0240', ' 19902200013 ', pass('PEPPOL-COMMON-R059')],
    ['0240', '19902200014', fail('PEPPOL-COMMON-R059', { at: SUPPLIER_ENDPOINT })],
  ])('scheme %s, %j', (schemeId, value, expectation) => {
    it(`${expectation.kind}s ${expectation.id}`, () => {
      expect(run(withIdentifier(SUPPLIER_ENDPOINT, schemeId, value), [expectation])).toEqual([]);
    });
  });

  it('PEPPOL-COMMON-R046 selects endpoints only', () => {
    expect(
      run(withIdentifier(SUPPLIER_PARTY_ID, '9907', 'RSSMRA85M01H501'), [
        pass('PEPPOL-COMMON-R046'),
      ]),
    ).toEqual([]);
    expect(
      run(withIdentifier(SUPPLIER_LEGAL_ID, '9907', 'RSSMRA85M01H501'), [
        pass('PEPPOL-COMMON-R046'),
      ]),
    ).toEqual([]);
  });

  it('PEPPOL-COMMON-R041 checks all three identifiers of a party, as its <Order> testSet does', () => {
    const invalid = patch(
      patch(withIdentifier(CUSTOMER_ENDPOINT, '0192', '991825822'), CUSTOMER_PARTY_ID, {
        schemeId: '0192',
        value: '991825822',
      }),
      CUSTOMER_LEGAL_ID,
      { schemeId: '0192', value: '991825822' },
    );
    const issues = validate(invalid, { ruleset: PEPPOL }).issues.filter(
      (issue) => issue.id === 'PEPPOL-COMMON-R041',
    );

    expect(issues.map((issue) => issue.pathString)).toEqual([
      CUSTOMER_ENDPOINT,
      CUSTOMER_PARTY_ID,
      CUSTOMER_LEGAL_ID,
    ]);
    expect(issues.every((issue) => issue.severity === 'fatal')).toBe(true);
  });

  describe('PEPPOL-COMMON-R056-2 (VAT identifiers starting with NL)', () => {
    const SUPPLIER_VAT = 'accountingSupplierParty.party.partyTaxScheme[0].companyId';
    const CUSTOMER_VAT = 'accountingCustomerParty.party.partyTaxScheme.companyId';
    const TAX_REPRESENTATIVE_VAT = 'taxRepresentativeParty.partyTaxScheme.companyId';

    it.each([
      [SUPPLIER_VAT, 'NL123456789B01', pass('PEPPOL-COMMON-R056-2')],
      [SUPPLIER_VAT, ' NL123456789B01 ', pass('PEPPOL-COMMON-R056-2')],
      [SUPPLIER_VAT, 'NL12345', fail('PEPPOL-COMMON-R056-2', { at: SUPPLIER_VAT })],
      [SUPPLIER_VAT, ' NL12345', fail('PEPPOL-COMMON-R056-2', { at: SUPPLIER_VAT })],
      [SUPPLIER_VAT, 'GB12345', pass('PEPPOL-COMMON-R056-2')],
      [SUPPLIER_VAT, 'nl12345', pass('PEPPOL-COMMON-R056-2')],
      [CUSTOMER_VAT, 'NL12345', fail('PEPPOL-COMMON-R056-2', { at: CUSTOMER_VAT })],
      [CUSTOMER_VAT, 'NL123456789B01', pass('PEPPOL-COMMON-R056-2')],
    ])('%s = %j', (path, value, expectation) => {
      expect(run(patch(baseInvoice(), path, value), [expectation])).toEqual([]);
    });

    it('applies to the tax representative', () => {
      const invoice = patch(baseInvoice(), 'taxRepresentativeParty.partyTaxScheme', {
        companyId: 'NL12345',
        taxScheme: { id: 'VAT' },
      });

      expect(run(invoice, [fail('PEPPOL-COMMON-R056-2', { at: TAX_REPRESENTATIVE_VAT })])).toEqual(
        [],
      );
    });

    it.each([
      [' VAT ', fail('PEPPOL-COMMON-R056-2', { at: SUPPLIER_VAT })],
      ['TAX', pass('PEPPOL-COMMON-R056-2')],
      ['vat', pass('PEPPOL-COMMON-R056-2')],
      [undefined, pass('PEPPOL-COMMON-R056-2')],
    ])('tax scheme %j', (scheme, expectation) => {
      const invoice = patch(baseInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0]', {
        companyId: 'NL12345',
        ...(scheme === undefined ? {} : { taxScheme: { id: scheme } }),
      });

      expect(run(invoice, [expectation])).toEqual([]);
    });

    it('skips a tax scheme without an identifier', () => {
      const invoice = patch(baseInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0]', {
        taxScheme: { id: 'VAT' },
      });

      expect(run(invoice, [pass('PEPPOL-COMMON-R056-2')])).toEqual([]);
    });
  });

  describe('PEPPOL-COMMON-R058 and R062 (Luxembourg and Belgian VAT identifiers)', () => {
    const SUPPLIER_VAT = 'accountingSupplierParty.party.partyTaxScheme[0].companyId';
    const CUSTOMER_VAT = 'accountingCustomerParty.party.partyTaxScheme.companyId';

    it.each([
      // R058 selects by upper-case(normalize-space(.)) and checks the same reading
      [SUPPLIER_VAT, 'LU15027442', pass('PEPPOL-COMMON-R058')],
      [SUPPLIER_VAT, ' lu15027442 ', pass('PEPPOL-COMMON-R058')],
      [SUPPLIER_VAT, 'lu15027443', fail('PEPPOL-COMMON-R058', { at: SUPPLIER_VAT })],
      [SUPPLIER_VAT, 'LU1502744', fail('PEPPOL-COMMON-R058', { at: SUPPLIER_VAT })],
      [CUSTOMER_VAT, 'LU15027443', fail('PEPPOL-COMMON-R058', { at: CUSTOMER_VAT })],
      // R062 selects by normalize-space(.) alone, and checks the upper-cased reading
      [SUPPLIER_VAT, 'BE0123456749', pass('PEPPOL-COMMON-R062')],
      [SUPPLIER_VAT, ' BE0123456749 ', pass('PEPPOL-COMMON-R062')],
      [SUPPLIER_VAT, 'BE0123456748', fail('PEPPOL-COMMON-R062', { at: SUPPLIER_VAT })],
      [SUPPLIER_VAT, 'BE2123456791', fail('PEPPOL-COMMON-R062', { at: SUPPLIER_VAT })],
      [SUPPLIER_VAT, 'be0123456748', pass('PEPPOL-COMMON-R062')],
      [CUSTOMER_VAT, 'BE0123456748', fail('PEPPOL-COMMON-R062', { at: CUSTOMER_VAT })],
    ])('%s = %j', (path, value, expectation) => {
      expect(run(patch(baseInvoice(), path, value), [expectation])).toEqual([]);
    });

    it('are warnings', () => {
      const issues = validate(
        patch(patch(baseInvoice(), SUPPLIER_VAT, 'LU15027443'), CUSTOMER_VAT, 'BE0123456748'),
        { ruleset: PEPPOL },
      ).issues.filter(
        (issue) => issue.id === 'PEPPOL-COMMON-R058' || issue.id === 'PEPPOL-COMMON-R062',
      );

      expect(issues.map((issue) => [issue.id, issue.severity])).toEqual([
        ['PEPPOL-COMMON-R062', 'warning'],
        ['PEPPOL-COMMON-R058', 'warning'],
      ]);
    });

    it('apply to VAT tax schemes only', () => {
      const invoice = patch(baseInvoice(), 'accountingSupplierParty.party.partyTaxScheme[0]', {
        companyId: 'LU15027443',
        taxScheme: { id: 'TAX' },
      });

      expect(run(invoice, [pass('PEPPOL-COMMON-R058')])).toEqual([]);
    });
  });

  describe('PEPPOL-COMMON-R048 (disabled upstream)', () => {
    it('is listed as disabled and is not implemented', () => {
      expect(SPEC_DISABLED_RULE_IDS).toContain('PEPPOL-COMMON-R048');
      expect(compileRulesets(PEPPOL).rules.map((entry) => entry.rule.id)).not.toContain(
        'PEPPOL-COMMON-R048',
      );
    });

    it('reports nothing for an invalid partita IVA on a 9906 endpoint', () => {
      const issues = validate(withIdentifier(SUPPLIER_ENDPOINT, '9906', 'IT01234567890'), {
        ruleset: PEPPOL,
      }).issues.filter((issue) => issue.id.startsWith('PEPPOL-COMMON-'));

      expect(issues).toEqual([]);
    });
  });
});
