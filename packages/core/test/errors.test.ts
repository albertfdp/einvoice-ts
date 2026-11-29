import type { Issue, RulesetInfo } from '@einvoice-ts/core';

import {
  createIssue,
  DocumentKindError,
  EInvoiceError,
  InvalidDecimalError,
  RulesetError,
  UnsupportedDocumentError,
  ValidationError,
  XmlSyntaxError,
} from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

const ruleset: RulesetInfo = {
  id: 'en16931+peppol',
  ids: ['en16931', 'peppol'],
  version: '1.3.15+3.0.21',
  versions: ['1.3.15', '3.0.21'],
};

const issue = (id: string, severity: Issue['severity']): Issue =>
  createIssue({
    id,
    message: `${id} failed`,
    path: ['customizationId'],
    severity,
    source: 'rule',
    xpath: '/*/cbc:CustomizationID',
  });

describe('EInvoiceError', () => {
  it('is an Error carrying a machine-readable code', () => {
    const error = new EInvoiceError('EINV-CUSTOM', 'Something went wrong.');

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('EINV-CUSTOM');
    expect(error.message).toBe('Something went wrong.');
    expect(error.name).toBe('EInvoiceError');
  });

  it('forwards the error cause', () => {
    const cause = new Error('boom');
    const error = new EInvoiceError('EINV-CUSTOM', 'Something went wrong.', { cause });

    expect(error.cause).toBe(cause);
  });
});

describe('XmlSyntaxError', () => {
  const error = new XmlSyntaxError('Missing end tag.', {
    column: 12,
    excerpt: '<cbc:ID>INV-1',
    line: 3,
  });

  it('is an EInvoiceError with the XML syntax code', () => {
    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-XML-SYNTAX');
    expect(error.name).toBe('XmlSyntaxError');
  });

  it('keeps the message verbatim and reports where the document broke', () => {
    expect(error.message).toBe('Missing end tag.');
    expect(error.line).toBe(3);
    expect(error.column).toBe(12);
    expect(error.excerpt).toBe('<cbc:ID>INV-1');
  });

  it('forwards the error cause', () => {
    const cause = new Error('XmlError');
    const wrapped = new XmlSyntaxError(
      'Missing end tag.',
      { column: 12, excerpt: '<cbc:ID>INV-1', line: 3 },
      { cause },
    );

    expect(wrapped.cause).toBe(cause);
  });
});

describe('UnsupportedDocumentError', () => {
  const error = new UnsupportedDocumentError({
    namespace: 'urn:oasis:names:specification:ubl:schema:xsd:Order-2',
    rootName: 'Order',
  });

  it('is an EInvoiceError naming the root element it found', () => {
    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-UNSUPPORTED-DOCUMENT');
    expect(error.name).toBe('UnsupportedDocumentError');
    expect(error.rootName).toBe('Order');
    expect(error.namespace).toBe('urn:oasis:names:specification:ubl:schema:xsd:Order-2');
  });

  it('describes the root element in Clark notation', () => {
    expect(error.message).toBe(
      'Unsupported document root {urn:oasis:names:specification:ubl:schema:xsd:Order-2}Order: expected a UBL Invoice or CreditNote.',
    );
  });
});

describe('DocumentKindError', () => {
  const error = new DocumentKindError({ actual: 'CreditNote', expected: 'Invoice' });

  it('is an EInvoiceError naming both document kinds', () => {
    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-DOCUMENT-KIND');
    expect(error.name).toBe('DocumentKindError');
    expect(error.expected).toBe('Invoice');
    expect(error.actual).toBe('CreditNote');
    expect(error.message).toBe('Document kind mismatch: expected Invoice, found CreditNote.');
  });
});

describe('InvalidDecimalError', () => {
  const error = new InvalidDecimalError('1e3');

  it('is an EInvoiceError quoting the rejected input', () => {
    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-INVALID-DECIMAL');
    expect(error.name).toBe('InvalidDecimalError');
    expect(error.input).toBe('1e3');
    expect(error.message).toBe('Invalid decimal: "1e3" is not a lexical XSD decimal.');
  });
});

describe('RulesetError', () => {
  const error = new RulesetError('Unknown rule id BR-99 in disable.', 'acme-cius');

  it('is an EInvoiceError naming the ruleset at fault', () => {
    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-RULESET');
    expect(error.name).toBe('RulesetError');
    expect(error.rulesetId).toBe('acme-cius');
    expect(error.message).toBe('Unknown rule id BR-99 in disable.');
  });
});

describe('ValidationError', () => {
  it('is an EInvoiceError carrying the issues and the ruleset', () => {
    const issues = [issue('BR-01', 'fatal'), issue('UBL-CR-001', 'warning')];
    const error = new ValidationError(issues, ruleset);

    expect(error).toBeInstanceOf(EInvoiceError);
    expect(error.code).toBe('EINV-VALIDATION');
    expect(error.name).toBe('ValidationError');
    expect(error.issues).toStrictEqual(issues);
    expect(error.ruleset).toBe(ruleset);
  });

  it('keeps a copy of the issues, so later changes to the caller array cannot reach it', () => {
    const issues = [issue('BR-01', 'fatal')];
    const error = new ValidationError(issues, ruleset);

    issues.push(issue('BR-02', 'fatal'));

    expect(error.issues).not.toBe(issues);
    expect(error.issues).toHaveLength(1);
  });

  it('summarises the fatal issues in its message', () => {
    const error = new ValidationError(
      [issue('BR-01', 'fatal'), issue('BR-02', 'fatal'), issue('UBL-CR-001', 'warning')],
      ruleset,
    );

    expect(error.message).toBe(
      'Validation against en16931+peppol@1.3.15+3.0.21 failed with 2 fatal issue(s): BR-01, BR-02.',
    );
  });

  it('says so when there is no fatal issue at all', () => {
    const error = new ValidationError([issue('UBL-CR-001', 'warning')], ruleset);

    expect(error.message).toBe(
      'Validation against en16931+peppol@1.3.15+3.0.21 failed with no fatal issues.',
    );
  });
});
