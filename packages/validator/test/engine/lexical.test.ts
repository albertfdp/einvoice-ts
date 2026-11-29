import type { UncheckedInvoice } from '@einvoice-ts/core';

import { invoiceSchema, nodeAt } from '@einvoice-ts/core/schema';
import { describe, expect, it } from 'vitest';

import { LexicalError, lexicalIssue, XSD_LEXICAL_ID } from '../../src/engine/issue.ts';
import { isLexical, lexicalPrePass, lexicalSpaceOf } from '../../src/engine/lexical.ts';
import { baseCreditNote, baseInvoice, patch } from '../fixtures/builders.ts';

describe('isLexical()', () => {
  it.each([
    ['1', true],
    ['-1.50', true],
    ['+1', true],
    ['1.', true],
    ['.5', true],
    [' 1.0 ', true],
    ['\t1.0\n', true],
    ['-1E2', false],
    ['1e3', false],
    ['NaN', false],
    ['INF', false],
    ['-INF', false],
    ['', false],
    [' ', false],
    ['abc', false],
    ['1,00', false],
    ['1 0', false],
  ])('judges %j as xs:decimal: %s', (raw, expected) => {
    expect(isLexical('xs:decimal', raw)).toBe(expected);
  });

  it.each([
    ['true', true],
    ['false', true],
    ['1', true],
    ['0', true],
    ['true ', true],
    [' false', true],
    ['TRUE', false],
    ['True', false],
    ['yes', false],
    ['', false],
    ['2', false],
  ])('judges %j as xs:boolean: %s', (raw, expected) => {
    expect(isLexical('xs:boolean', raw)).toBe(expected);
  });

  it.each([
    ['2024-02-29', true],
    ['2024-02-29Z', true],
    ['2024-02-29+14:00', true],
    ['2024-02-29-05:30', true],
    [' 2024-01-01 ', true],
    ['2024-02-30', false],
    ['2023-02-29', false],
    ['2024-13-01', false],
    ['2024-1-1', false],
    ['20240101', false],
    ['2024-01-01T00:00:00', false],
    ['2024-01-01+14:01', false],
    ['', false],
    ['abc', false],
  ])('judges %j as xs:date: %s', (raw, expected) => {
    expect(isLexical('xs:date', raw)).toBe(expected);
  });

  it.each([
    ['', true],
    [' padded\t\r\n', true],
    ['R&D <purchasing> ]]>', true],
    ['\u{1F600} \uFFFD', true],
    ['\u0001', false],
    ['form\u000Cfeed', false],
    ['\uFFFE', false],
    ['half \uD83D', false],
  ])('judges %j as xs:string: %s', (raw, expected) => {
    expect(isLexical('xs:string', raw)).toBe(expected);
  });

  it('rejects a character XML does not allow in every space, not only in xs:string', () => {
    expect(isLexical('xs:decimal', '1\u0000')).toBe(false);
    expect(isLexical('xs:boolean', 'true\u000B')).toBe(false);
    expect(isLexical('xs:date', '2024-01-01\uFFFF')).toBe(false);
  });
});

describe('lexicalSpaceOf()', () => {
  it('maps the decimal, boolean and date representation terms, and every other leaf to xs:string', () => {
    const spaces = new Map<string, string | undefined>();
    const visit = (node: typeof invoiceSchema): void => {
      if (node.type !== undefined) {
        spaces.set(node.type, lexicalSpaceOf(node));
      }
      node.children?.forEach(visit);
    };
    visit(invoiceSchema);

    expect(Object.fromEntries(spaces)).toEqual({
      Amount: 'xs:decimal',
      Binary: 'xs:string',
      Boolean: 'xs:boolean',
      Code: 'xs:string',
      Date: 'xs:date',
      Identifier: 'xs:string',
      Numeric: 'xs:decimal',
      Percent: 'xs:decimal',
      Quantity: 'xs:decimal',
      Text: 'xs:string',
    });
    expect(lexicalSpaceOf(invoiceSchema)).toBeUndefined();
    expect(lexicalSpaceOf(nodeAt(['accountingSupplierParty'], 'Invoice')!)).toBeUndefined();
  });
});

describe('lexicalPrePass()', () => {
  it('finds nothing in the official base examples', () => {
    expect(lexicalPrePass(baseInvoice(), 'Invoice').issues).toEqual([]);
    expect(lexicalPrePass(baseCreditNote(), 'CreditNote').issues).toEqual([]);
  });

  it('reports one fatal issue per invalid leaf, in schema order, with the leaf path and XPath', () => {
    const document = patch(
      patch(
        patch(baseInvoice(), 'invoiceLine[2].price.priceAmount.value', '-1E2'),
        'allowanceCharge[0].chargeIndicator',
        'TRUE',
      ),
      'dueDate',
      '2017-02-30',
    );
    const { issues } = lexicalPrePass(document, 'Invoice');

    expect(issues).toEqual([
      {
        bt: ['BT-9'],
        data: { expected: 'xs:date', value: '2017-02-30' },
        family: 'xsd',
        id: 'EINV-XSD-LEXICAL',
        message: 'cbc:DueDate value `2017-02-30` is not in the lexical space of xs:date.',
        path: ['dueDate'],
        pathString: 'dueDate',
        severity: 'fatal',
        source: 'structure',
        xpath: '/ubl:Invoice/cbc:DueDate',
      },
      expect.objectContaining({
        data: { expected: 'xs:boolean', value: 'TRUE' },
        id: XSD_LEXICAL_ID,
        path: ['allowanceCharge', 0, 'chargeIndicator'],
        xpath: '/ubl:Invoice/cac:AllowanceCharge[1]/cbc:ChargeIndicator',
      }),
      expect.objectContaining({
        bt: ['BT-146'],
        data: { expected: 'xs:decimal', value: '-1E2' },
        path: ['invoiceLine', 2, 'price', 'priceAmount'],
        xpath: '/ubl:Invoice/cac:InvoiceLine[3]/cac:Price/cbc:PriceAmount',
      }),
    ]);
    expect(issues[0]).not.toHaveProperty('ruleset');
    expect(issues[0]).not.toHaveProperty('definedBy');
    expect(issues[0]).not.toHaveProperty('docsUrl');
  });

  it('uses the credit note tree for credit notes', () => {
    const { issues } = lexicalPrePass(
      patch(baseCreditNote(), 'creditNoteLine[1].creditedQuantity.value', 'NaN'),
      'CreditNote',
    );

    expect(issues.map((issue) => issue.xpath)).toEqual([
      '/ubl:CreditNote/cac:CreditNoteLine[2]/cbc:CreditedQuantity',
    ]);
  });

  it('checks bare strings and leaf objects alike, and ignores what is not text', () => {
    const document = {
      allowanceCharge: [{ chargeIndicator: 'maybe' }, { chargeIndicator: 'false' }],
      issueDate: '',
      kind: 'Invoice',
      legalMonetaryTotal: {
        payableAmount: 'abc',
        payableRoundingAmount: { currencyId: 'EUR' },
        prepaidAmount: { currencyId: 'EUR', value: 1 },
        taxExclusiveAmount: { currencyId: 'EUR', value: ' 1.0 ' },
        taxInclusiveAmount: 42,
      },
      note: [{ value: 'held in an object\u0001' }, { value: null }],
    } as unknown as UncheckedInvoice;
    const { issues } = lexicalPrePass(document, 'Invoice');

    expect(issues.map((issue) => [issue.pathString, issue.data?.['value']])).toEqual([
      ['issueDate', ''],
      ['note[0]', 'held in an object\u0001'],
      ['allowanceCharge[0].chargeIndicator', 'maybe'],
      ['legalMonetaryTotal.payableAmount', 'abc'],
    ]);
  });

  it('reports a character XML does not allow in any text and any attribute value, at its path', () => {
    const document = patch(
      patch(
        patch(
          patch(baseInvoice(), 'note', ['First', 'Pasted\u0001']),
          'legalMonetaryTotal.payableAmount.currencyId',
          'EU\u000BR',
        ),
        'accountingSupplierParty.party.endpointId.value',
        '\uD800',
      ),
      'invoiceLine[0].price.priceAmount.value',
      '1\u0000',
    );
    const { issues } = lexicalPrePass(document, 'Invoice');

    expect(issues).toEqual([
      {
        bt: ['BT-22'],
        data: { expected: 'xs:string', value: 'Pasted\u0001' },
        family: 'xsd',
        id: 'EINV-XSD-LEXICAL',
        message:
          'cbc:Note[2] value holds U+0001, which is not an XML character, so it is not in the lexical space of xs:string.',
        path: ['note', 1],
        pathString: 'note[1]',
        severity: 'fatal',
        source: 'structure',
        xpath: '/ubl:Invoice/cbc:Note[2]',
      },
      expect.objectContaining({
        data: { expected: 'xs:string', value: '\uD800' },
        path: ['accountingSupplierParty', 'party', 'endpointId'],
      }),
      {
        data: { expected: 'xs:string', value: 'EU\u000BR' },
        family: 'xsd',
        id: 'EINV-XSD-LEXICAL',
        message:
          'cbc:PayableAmount/@currencyID value holds U+000B, which is not an XML character, so it is not in the lexical space of xs:string.',
        path: ['legalMonetaryTotal', 'payableAmount', 'currencyId'],
        pathString: 'legalMonetaryTotal.payableAmount.currencyId',
        severity: 'fatal',
        source: 'structure',
        xpath: '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID',
      },
      expect.objectContaining({
        data: { expected: 'xs:decimal', value: '1\u0000' },
        path: ['invoiceLine', 0, 'price', 'priceAmount'],
      }),
    ]);
  });

  it('leaves text and attribute values alone that XML allows, whatever else they hold', () => {
    const document = patch(
      patch(baseInvoice(), 'note', ['  R&D <x> ]]>\r\n', '', '\u{1F600}']),
      'legalMonetaryTotal.payableAmount.currencyId',
      ' not a currency\t',
    );

    expect(lexicalPrePass(document, 'Invoice').issues).toEqual([]);
  });

  it('covers exactly the lexical errors about values it reported, in the same space', () => {
    const findings = lexicalPrePass(
      patch(baseInvoice(), 'invoiceLine[0].price.priceAmount.value', 'abc'),
      'Invoice',
    );

    expect(findings.covers(new LexicalError('abc', 'xs:decimal'))).toBe(true);
    // A rule casting some other leaf whose text happens to match is not covered.
    expect(findings.covers(new LexicalError('abc', 'xs:date'))).toBe(false);
    expect(findings.covers(new LexicalError('abc', 'xs:boolean'))).toBe(false);
    expect(findings.covers(new LexicalError('xyz', 'xs:decimal'))).toBe(false);
    expect(findings.covers(new TypeError('abc'))).toBe(false);
    expect(findings.covers('abc')).toBe(false);
    expect(lexicalPrePass(baseInvoice(), 'Invoice').covers(new LexicalError('1', 'xs:date'))).toBe(
      false,
    );
  });
});

describe('LexicalError', () => {
  it('names the value and the lexical space it is not in', () => {
    const error = new LexicalError(' -1E2 ', 'xs:decimal');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LexicalError');
    expect(error.value).toBe(' -1E2 ');
    expect(error.expected).toBe('xs:decimal');
    expect(error.message).toBe('Value ` -1E2 ` is not in the lexical space of xs:decimal.');
  });
});

describe('lexicalIssue()', () => {
  it('builds the issue, with the business terms of the leaf when the schema has them', () => {
    expect(
      lexicalIssue({
        expected: 'xs:decimal',
        kind: 'Invoice',
        path: ['legalMonetaryTotal', 'payableAmount'],
        value: 'INF',
      }),
    ).toEqual({
      bt: ['BT-115'],
      data: { expected: 'xs:decimal', value: 'INF' },
      family: 'xsd',
      id: 'EINV-XSD-LEXICAL',
      message: 'cbc:PayableAmount value `INF` is not in the lexical space of xs:decimal.',
      path: ['legalMonetaryTotal', 'payableAmount'],
      pathString: 'legalMonetaryTotal.payableAmount',
      severity: 'fatal',
      source: 'structure',
      xpath: '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount',
    });
    expect(
      lexicalIssue({
        expected: 'xs:boolean',
        kind: 'CreditNote',
        path: ['allowanceCharge', 0, 'chargeIndicator'],
        value: 'TRUE',
      }),
    ).not.toHaveProperty('bt');
  });

  it('names the code point XML does not allow instead of writing it into the message', () => {
    const issue = lexicalIssue({
      expected: 'xs:date',
      kind: 'Invoice',
      path: ['dueDate'],
      value: '2024-01-01\u{10FFFF}\uFFFF',
    });

    expect(issue.message).toBe(
      'cbc:DueDate value holds U+FFFF, which is not an XML character, so it is not in the lexical space of xs:date.',
    );
    expect(issue.data).toEqual({ expected: 'xs:date', value: '2024-01-01\u{10FFFF}\uFFFF' });
  });

  it('names an attribute with its element, and gives it no business terms of the element', () => {
    const issue = lexicalIssue({
      expected: 'xs:string',
      kind: 'CreditNote',
      path: ['creditNoteLine', 1, 'creditedQuantity', 'unitCode'],
      value: '\u001F',
    });

    expect(issue).toMatchObject({
      message:
        'cbc:CreditedQuantity/@unitCode value holds U+001F, which is not an XML character, so it is not in the lexical space of xs:string.',
      xpath: '/ubl:CreditNote/cac:CreditNoteLine[2]/cbc:CreditedQuantity/@unitCode',
    });
    expect(issue).not.toHaveProperty('bt');
  });
});
