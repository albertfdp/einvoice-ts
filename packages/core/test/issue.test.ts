import { createIssue, isFatal, isWarning, pathToString } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

describe('pathToString', () => {
  it.each([
    {
      expected: 'invoiceLine[2].price.priceAmount',
      path: ['invoiceLine', 2, 'price', 'priceAmount'],
    },
    { expected: 'legalMonetaryTotal.payableAmount', path: ['legalMonetaryTotal', 'payableAmount'] },
    { expected: 'invoiceLine[0]', path: ['invoiceLine', 0] },
    {
      expected: 'taxTotal[0].taxSubtotal[1].taxCategory',
      path: ['taxTotal', 0, 'taxSubtotal', 1, 'taxCategory'],
    },
    { expected: 'matrix[0][1]', path: ['matrix', 0, 1] },
    { expected: '[3].id', path: [3, 'id'] },
    { expected: 'id', path: ['id'] },
    { expected: '', path: [] },
  ])('renders $path as $expected', ({ expected, path }) => {
    expect(pathToString(path)).toBe(expected);
  });
});

describe('createIssue', () => {
  it('derives pathString from the model path', () => {
    const issue = createIssue({
      id: 'BR-CO-10',
      message: 'Sum of Invoice line net amount must equal the sum of the line amounts.',
      path: ['legalMonetaryTotal', 'lineExtensionAmount'],
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cac:LegalMonetaryTotal/cbc:LineExtensionAmount',
    });

    expect(issue).toStrictEqual({
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/',
      id: 'BR-CO-10',
      message: 'Sum of Invoice line net amount must equal the sum of the line amounts.',
      path: ['legalMonetaryTotal', 'lineExtensionAmount'],
      pathString: 'legalMonetaryTotal.lineExtensionAmount',
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cac:LegalMonetaryTotal/cbc:LineExtensionAmount',
    });
  });

  it('keeps an explicitly supplied pathString', () => {
    const issue = createIssue({
      id: 'EINV-XML-ORDER',
      message: 'Element out of sequence.',
      path: ['invoiceLine', 1],
      pathString: 'invoiceLine[1] (cbc:ID)',
      severity: 'fatal',
      source: 'structure',
      xpath: '/*/cac:InvoiceLine[2]/cbc:ID',
    });

    expect(issue.pathString).toBe('invoiceLine[1] (cbc:ID)');
  });

  it('resolves the documentation URL from the rule id', () => {
    const issue = createIssue({
      id: 'PEPPOL-EN16931-R001',
      message: 'Business process MUST be provided.',
      path: ['profileId'],
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cbc:ProfileID',
    });

    expect(issue.docsUrl).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R001/',
    );
  });

  it('keeps a documentation URL supplied by the caller', () => {
    const issue = createIssue({
      docsUrl: 'https://example.test/rules/ACME-R-001',
      id: 'ACME-R-001',
      message: 'Purchase order reference is mandatory.',
      path: ['orderReference', 'id'],
      severity: 'warning',
      source: 'rule',
      xpath: '/*/cac:OrderReference/cbc:ID',
    });

    expect(issue.docsUrl).toBe('https://example.test/rules/ACME-R-001');
  });

  it('omits the documentation URL for ids without an upstream page', () => {
    const issue = createIssue({
      id: 'ACME-R-001',
      message: 'Purchase order reference is mandatory.',
      path: ['orderReference', 'id'],
      severity: 'warning',
      source: 'rule',
      xpath: '/*/cac:OrderReference/cbc:ID',
    });

    expect(issue).not.toHaveProperty('docsUrl');
  });

  it('passes every optional field through untouched', () => {
    const input = {
      bt: ['BT-112', 'BT-109'],
      contextPath: ['taxTotal', 0],
      contextXPath: '/*/cac:TaxTotal',
      data: { actual: '100.00', expected: '99.00' },
      definedBy: 'peppol',
      family: 'BR-CO',
      id: 'BR-CO-13',
      location: { column: 5, line: 42, offset: 1234 },
      message: 'Invoice total amount without VAT must equal the sum.',
      path: ['legalMonetaryTotal', 'taxExclusiveAmount'],
      ruleset: {
        id: 'en16931+peppol',
        ids: ['en16931', 'peppol'],
        version: '1.3.15+3.0.21',
        versions: ['1.3.15', '3.0.21'],
      },
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount',
    } as const;

    expect(createIssue(input)).toStrictEqual({
      ...input,
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-13/',
      pathString: 'legalMonetaryTotal.taxExclusiveAmount',
    });
  });

  it('does not mutate the input', () => {
    const input = {
      id: 'BR-01',
      message: 'An Invoice shall have a Specification identifier.',
      path: ['customizationId'],
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cbc:CustomizationID',
    } as const;

    createIssue(input);

    expect(input).not.toHaveProperty('pathString');
    expect(input).not.toHaveProperty('docsUrl');
  });
});

describe('isFatal and isWarning', () => {
  const fatal = createIssue({
    id: 'BR-01',
    message: 'An Invoice shall have a Specification identifier.',
    path: ['customizationId'],
    severity: 'fatal',
    source: 'rule',
    xpath: '/*/cbc:CustomizationID',
  });
  const warning = createIssue({
    id: 'UBL-CR-001',
    message: 'A UBL invoice should not include the UBLVersionID.',
    path: [],
    severity: 'warning',
    source: 'structure',
    xpath: '/*/cbc:UBLVersionID',
  });

  it('recognises fatal issues', () => {
    expect(isFatal(fatal)).toBe(true);
    expect(isFatal(warning)).toBe(false);
  });

  it('recognises warnings', () => {
    expect(isWarning(warning)).toBe(true);
    expect(isWarning(fatal)).toBe(false);
  });
});
