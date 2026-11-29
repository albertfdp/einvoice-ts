import { describe, expect, it } from 'vitest';

import {
  canonicalLocation,
  compareDocument,
  isDocumentContext,
  onlyInOracle,
  onlyInOurs,
} from './compare.ts';

const INVOICE = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
const CREDIT_NOTE = 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2';
const CAC = 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2';
const CBC = 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2';

const contexts: Readonly<Record<string, string>> = {
  'BR-01': '/ubl:Invoice | /cn:CreditNote',
  'BR-21': 'cac:InvoiceLine | cac:CreditNoteLine',
  'DE-R-001':
    '(/ubl-invoice:Invoice | /ubl-creditnote:CreditNote)[$supplierCountryIsDE and $customerCountryIsDE]',
  'UBL-CR-005': '/ubl:Invoice | /cn:CreditNote',
};
const contextOf = (id: string) => contexts[id];

describe('canonicalLocation', () => {
  it('writes SVRL EQName steps with the canonical prefixes', () => {
    expect(
      canonicalLocation(`/Q{${INVOICE}}Invoice[1]/Q{${CAC}}InvoiceLine[2]/Q{${CBC}}ID[1]`),
    ).toBe('/ubl:Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]');
    expect(canonicalLocation(`/Q{${CREDIT_NOTE}}CreditNote[1]`)).toBe('/cn:CreditNote[1]');
  });

  it('adds the implicit first position to the library XPath and maps its credit note root', () => {
    expect(canonicalLocation('/ubl:Invoice/cac:TaxTotal[1]/cbc:TaxAmount/@currencyID')).toBe(
      '/ubl:Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1]/@currencyID',
    );
    expect(canonicalLocation('/ubl:CreditNote/cac:CreditNoteLine[3]')).toBe(
      '/cn:CreditNote[1]/cac:CreditNoteLine[3]',
    );
  });

  it('keeps unknown namespaces, empty namespaces and URIs with slashes whole', () => {
    expect(
      canonicalLocation(`/Q{${INVOICE}}Invoice[1]/Q{http://example.test/a/b}X[1]/Q{}Y[2]/@Q{}z`),
    ).toBe('/ubl:Invoice[1]/Q{http://example.test/a/b}X[1]/Y[2]/@z');
  });
});

describe('isDocumentContext', () => {
  it('recognizes the document element with or without predicates and parentheses', () => {
    expect(isDocumentContext('/ubl:Invoice | /cn:CreditNote')).toBe(true);
    expect(isDocumentContext('ubl-creditnote:CreditNote | ubl-invoice:Invoice')).toBe(true);
    expect(isDocumentContext(contexts['DE-R-001']!)).toBe(true);
    expect(
      isDocumentContext(
        "ubl-creditnote:CreditNote[$SupplierCountry = 'IS'] | ubl-invoice:Invoice[$SupplierCountry = 'IS']",
      ),
    ).toBe(true);
  });

  it('rejects any other context', () => {
    expect(isDocumentContext('cac:InvoiceLine | cac:CreditNoteLine')).toBe(false);
    expect(
      isDocumentContext('/ubl:Invoice/cac:AllowanceCharge[cbc:ChargeIndicator = false()]'),
    ).toBe(false);
    expect(isDocumentContext('//*[not(*) and not(normalize-space())]')).toBe(false);
  });
});

describe('compareDocument', () => {
  const failed = (id: string, location: string, flag = 'fatal') => ({ flag, id, location });
  const issue = (
    id: string,
    xpath: string,
    contextXPath?: string,
    severity: 'fatal' | 'warning' = 'fatal',
  ) => ({
    id,
    severity,
    xpath,
    ...(contextXPath === undefined ? {} : { contextXPath }),
  });

  it('finds no difference when both sides agree, and counts what each side reported', () => {
    const comparison = compareDocument(
      [
        failed('BR-01', `/Q{${INVOICE}}Invoice[1]`),
        failed('BR-21', `/Q{${INVOICE}}Invoice[1]/Q{${CAC}}InvoiceLine[2]`),
      ],
      [
        issue('BR-01', '/ubl:Invoice/cbc:CustomizationID', '/ubl:Invoice'),
        issue('BR-21', '/ubl:Invoice/cac:InvoiceLine[2]/cbc:ID', '/ubl:Invoice/cac:InvoiceLine[2]'),
        issue('EINV-XML-EMPTY', '/ubl:Invoice/cbc:Note', undefined, 'warning'),
      ],
      contextOf,
    );

    expect(comparison.differences).toEqual([]);
    expect([...comparison.oracle]).toEqual([
      ['BR-01', 1],
      ['BR-21', 1],
    ]);
    expect(comparison.ours.get('EINV-XML-EMPTY')).toBe(1);
  });

  it('compares document-element rules as reported or not, whatever the parser points at', () => {
    const comparison = compareDocument(
      [failed('UBL-CR-005', `/Q{${INVOICE}}Invoice[1]`, 'warning')],
      [
        issue('UBL-CR-005', '/ubl:Invoice/cbc:UUID', undefined, 'warning'),
        issue('UBL-CR-005', '/ubl:Invoice/cbc:UUID[2]', undefined, 'warning'),
      ],
      contextOf,
    );

    expect(comparison.differences).toEqual([]);
  });

  it('reports ids only one side has, ignoring the library’s own ids', () => {
    const comparison = compareDocument(
      [failed('BR-01', `/Q{${INVOICE}}Invoice[1]`)],
      [
        issue('BR-21', '/ubl:Invoice/cac:InvoiceLine', '/ubl:Invoice/cac:InvoiceLine'),
        issue('EINV-XML-ORDER', '/ubl:Invoice/cbc:ID'),
      ],
      contextOf,
    );

    expect(comparison.differences).toEqual([
      { id: 'BR-01', kind: 'missing', oracle: ['/ubl:Invoice[1]'], ours: [] },
      { id: 'BR-21', kind: 'unexpected', oracle: [], ours: ['/ubl:Invoice[1]/cac:InvoiceLine[1]'] },
    ]);
  });

  it('compares the location multisets of other rules, and the flags', () => {
    const line = (n: number) => `/Q{${INVOICE}}Invoice[1]/Q{${CAC}}InvoiceLine[${String(n)}]`;
    const comparison = compareDocument(
      [
        failed('BR-21', line(1)),
        failed('BR-21', line(2)),
        failed('UBL-CR-005', `/Q{${INVOICE}}Invoice[1]`, 'warning'),
      ],
      [
        issue('BR-21', '/ubl:Invoice/cac:InvoiceLine[1]/cbc:ID', '/ubl:Invoice/cac:InvoiceLine[1]'),
        issue('BR-21', '/ubl:Invoice/cac:InvoiceLine[1]/cbc:ID', '/ubl:Invoice/cac:InvoiceLine[1]'),
        issue('UBL-CR-005', '/ubl:Invoice/cbc:UUID', undefined, 'fatal'),
      ],
      contextOf,
    );

    expect(comparison.differences).toEqual([
      {
        id: 'BR-21',
        kind: 'location',
        oracle: ['/ubl:Invoice[1]/cac:InvoiceLine[1]', '/ubl:Invoice[1]/cac:InvoiceLine[2]'],
        ours: ['/ubl:Invoice[1]/cac:InvoiceLine[1]', '/ubl:Invoice[1]/cac:InvoiceLine[1]'],
      },
      {
        id: 'UBL-CR-005',
        kind: 'flag',
        oracle: ['/ubl:Invoice[1]'],
        ours: ['/ubl:Invoice[1]/cbc:UUID[1]'],
      },
    ]);
  });

  it('compares the locations of an id the index does not know', () => {
    expect(
      compareDocument(
        [failed('X-1', `/Q{${INVOICE}}Invoice[1]`)],
        [issue('X-1', '/ubl:Invoice/cbc:ID')],
        contextOf,
      ).differences,
    ).toMatchObject([{ id: 'X-1', kind: 'location' }]);
  });
});

describe('onlyInOracle / onlyInOurs', () => {
  it('subtract the location multisets', () => {
    const difference = {
      id: 'BR-21',
      kind: 'location' as const,
      oracle: ['/a[1]', '/a[1]', '/b[1]'],
      ours: ['/a[1]', '/c[1]'],
    };

    expect(onlyInOracle(difference)).toEqual(['/a[1]', '/b[1]']);
    expect(onlyInOurs(difference)).toEqual(['/c[1]']);
  });
});
