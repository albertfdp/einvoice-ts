import type { UncheckedCreditNote, UncheckedInvoice } from '@einvoice-ts/core';

import { Decimal, NS } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { serialize } from '../src/index.ts';
import { fullCreditNote, fullInvoice } from './fixtures.ts';

// A minimal unchecked invoice; every test adds only what it is about.
const invoice = (properties: Partial<UncheckedInvoice> = {}): UncheckedInvoice => ({
  kind: 'Invoice',
  ...properties,
});

// The same for a credit note.
const creditNote = (properties: Partial<UncheckedCreditNote> = {}): UncheckedCreditNote => ({
  kind: 'CreditNote',
  ...properties,
});

// Serializes without the declaration and returns the lines, for readable assertions.
const lines = (document: Parameters<typeof serialize>[0]): string[] =>
  serialize(document, { declaration: false }).split('\n');

// Runs `action` and returns what it threw, or `null`.
const captureError = (action: () => unknown): unknown => {
  try {
    action();
  } catch (error) {
    return error;
  }
  return null;
};

describe('serialize: document element', () => {
  it('writes the declaration and the root with exactly three namespace declarations', () => {
    expect(serialize(invoice())).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"/>`,
      ].join('\n'),
    );
  });

  it('uses the CreditNote namespace and root name for a credit note', () => {
    expect(serialize(creditNote(), { declaration: false })).toBe(
      `<CreditNote xmlns="${NS.creditNote}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"/>`,
    );
  });

  it('never writes UBLVersionID or UBLExtensions, and drops the kind discriminant', () => {
    const xml = serialize(fullInvoice);
    expect(xml).not.toContain('UBLVersionID');
    expect(xml).not.toContain('UBLExtensions');
    expect(xml).not.toContain('kind');
  });

  it('ignores properties the schema does not know', () => {
    const document = { ...invoice({ id: 'A' }), notAnElement: 'x' } as UncheckedInvoice;
    expect(lines(document)).toStrictEqual([
      `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">`,
      '  <cbc:ID>A</cbc:ID>',
      '</Invoice>',
    ]);
  });
});

describe('serialize: schema order', () => {
  it('emits elements in schema order, not in object key order', () => {
    const document = invoice({
      customizationId: 'C',
      documentCurrencyCode: 'EUR',
      id: 'A',
      issueDate: '2026-01-15',
      profileId: 'P',
    });
    expect(lines(document).slice(1, -1)).toStrictEqual([
      '  <cbc:CustomizationID>C</cbc:CustomizationID>',
      '  <cbc:ProfileID>P</cbc:ProfileID>',
      '  <cbc:ID>A</cbc:ID>',
      '  <cbc:IssueDate>2026-01-15</cbc:IssueDate>',
      '  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>',
    ]);
  });

  it('emits nested elements in schema order too', () => {
    const document = invoice({
      accountingSupplierParty: {
        party: {
          endpointId: { schemeId: '0088', value: '7300010000001' },
          postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
        },
      },
    });
    expect(lines(document).slice(1, -1)).toStrictEqual([
      '  <cac:AccountingSupplierParty>',
      '    <cac:Party>',
      '      <cbc:EndpointID schemeID="0088">7300010000001</cbc:EndpointID>',
      '      <cac:PostalAddress>',
      '        <cbc:CityName>London</cbc:CityName>',
      '        <cac:Country>',
      '          <cbc:IdentificationCode>GB</cbc:IdentificationCode>',
      '        </cac:Country>',
      '      </cac:PostalAddress>',
      '    </cac:Party>',
      '  </cac:AccountingSupplierParty>',
    ]);
  });

  it('keeps the order of repeated elements', () => {
    const document = invoice({
      billingReference: [
        { invoiceDocumentReference: { id: 'B' } },
        { invoiceDocumentReference: { id: 'A' } },
      ],
    });
    expect(lines(document).filter((line) => line.includes('cbc:ID'))).toStrictEqual([
      '      <cbc:ID>B</cbc:ID>',
      '      <cbc:ID>A</cbc:ID>',
    ]);
  });
});

describe('serialize: absent values', () => {
  it('skips undefined properties', () => {
    expect(lines(invoice({ id: undefined as unknown as string }))).toHaveLength(1);
  });

  it('skips null properties', () => {
    const document = invoice({ id: null as unknown as string });
    expect(lines(document)).toHaveLength(1);
  });

  it('skips null entries inside a repeated element', () => {
    const document = invoice({
      billingReference: [null as never, { invoiceDocumentReference: { id: 'A' } }],
    });
    expect(lines(document).filter((line) => line.includes('BillingReference'))).toStrictEqual([
      '  <cac:BillingReference>',
      '  </cac:BillingReference>',
    ]);
  });

  it('writes an empty repeated element as nothing at all', () => {
    expect(lines(invoice({ billingReference: [] }))).toHaveLength(1);
  });

  it('writes an aggregate without any present child as an empty element', () => {
    expect(lines(invoice({ orderReference: {} })).slice(1, -1)).toStrictEqual([
      '  <cac:OrderReference/>',
    ]);
  });

  it('writes a leaf without a value as an empty element, keeping its attributes', () => {
    const document = invoice({ legalMonetaryTotal: { payableAmount: { currencyId: 'EUR' } } });
    expect(lines(document).slice(1, -1)).toStrictEqual([
      '  <cac:LegalMonetaryTotal>',
      '    <cbc:PayableAmount currencyID="EUR"/>',
      '  </cac:LegalMonetaryTotal>',
    ]);
  });

  it('writes an empty string leaf as an empty element', () => {
    expect(lines(invoice({ note: [''] })).slice(1, -1)).toStrictEqual(['  <cbc:Note/>']);
  });

  it('writes every document-level note, in order', () => {
    expect(lines(invoice({ note: ['First', 'Second'] })).slice(1, -1)).toStrictEqual([
      '  <cbc:Note>First</cbc:Note>',
      '  <cbc:Note>Second</cbc:Note>',
    ]);
  });

  it('skips a null attribute and a null leaf value', () => {
    const document = invoice({
      legalMonetaryTotal: {
        payableAmount: { currencyId: null as unknown as string, value: null as unknown as string },
      },
    });
    expect(lines(document).slice(1, -1)).toStrictEqual([
      '  <cac:LegalMonetaryTotal>',
      '    <cbc:PayableAmount/>',
      '  </cac:LegalMonetaryTotal>',
    ]);
  });

  it('writes an empty leaf object as an empty element', () => {
    const document = invoice({ legalMonetaryTotal: { payableAmount: {} } });
    expect(lines(document).slice(1, -1)).toStrictEqual([
      '  <cac:LegalMonetaryTotal>',
      '    <cbc:PayableAmount/>',
      '  </cac:LegalMonetaryTotal>',
    ]);
  });
});

describe('serialize: leaves and attributes', () => {
  it('writes attributes in schema order, not in object key order', () => {
    const document = invoice({
      invoiceLine: [
        {
          item: {
            commodityClassification: [
              { itemClassificationCode: { listId: 'MP', listVersionId: '2.1', value: '654' } },
            ],
          },
        },
      ],
    });
    expect(lines(document).filter((line) => line.includes('ItemClassificationCode'))).toStrictEqual(
      [
        '        <cbc:ItemClassificationCode listID="MP" listVersionID="2.1">654</cbc:ItemClassificationCode>',
      ],
    );
  });

  it('omits optional attributes that are absent', () => {
    const document = invoice({
      invoiceLine: [
        {
          item: {
            commodityClassification: [{ itemClassificationCode: { listId: 'MP', value: '654' } }],
          },
        },
      ],
    });
    expect(lines(document).filter((line) => line.includes('ItemClassificationCode'))).toStrictEqual(
      ['        <cbc:ItemClassificationCode listID="MP">654</cbc:ItemClassificationCode>'],
    );
  });

  it('accepts the object form for a leaf that has no attributes', () => {
    const document = invoice({ id: { value: 'A' } as unknown as string });
    expect(lines(document).slice(1, -1)).toStrictEqual(['  <cbc:ID>A</cbc:ID>']);
  });

  it('escapes element content', () => {
    expect(lines(invoice({ note: ['a & b < c > d'] })).slice(1, -1)).toStrictEqual([
      '  <cbc:Note>a &amp; b &lt; c &gt; d</cbc:Note>',
    ]);
  });

  it('escapes attribute values', () => {
    const document = invoice({
      accountingSupplierParty: { party: { endpointId: { schemeId: 'a"b\tc', value: 'x' } } },
    });
    expect(lines(document).filter((line) => line.includes('EndpointID'))).toStrictEqual([
      '      <cbc:EndpointID schemeID="a&quot;b&#9;c">x</cbc:EndpointID>',
    ]);
  });
});

describe('serialize: options', () => {
  it('indents with two spaces by default', () => {
    expect(serialize(invoice({ orderReference: { id: 'A' } }), { declaration: false })).toBe(
      [
        `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">`,
        '  <cac:OrderReference>',
        '    <cbc:ID>A</cbc:ID>',
        '  </cac:OrderReference>',
        '</Invoice>',
      ].join('\n'),
    );
  });

  it('indents with the given number of spaces', () => {
    const xml = serialize(invoice({ orderReference: { id: 'A' } }), {
      declaration: false,
      indent: 4,
    });
    expect(xml).toContain('\n        <cbc:ID>A</cbc:ID>');
  });

  it('indents with a given string', () => {
    const xml = serialize(invoice({ orderReference: { id: 'A' } }), {
      declaration: false,
      indent: '\t',
    });
    expect(xml).toContain('\n\t\t<cbc:ID>A</cbc:ID>');
  });

  it('writes one line when indentation is off', () => {
    expect(serialize(invoice({ id: 'A' }), { declaration: false, indent: false })).toBe(
      `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"><cbc:ID>A</cbc:ID></Invoice>`,
    );
  });

  it('keeps the declaration on the same line when indentation is off', () => {
    expect(serialize(invoice(), { indent: false })).toBe(
      `<?xml version="1.0" encoding="UTF-8"?><Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"/>`,
    );
  });

  it('is deterministic: the same document always yields the same bytes', () => {
    expect(serialize(fullInvoice)).toBe(serialize(fullInvoice));
    expect(serialize(fullCreditNote)).toBe(serialize(fullCreditNote));
  });
});

describe('serialize: TypeError on shapes the model forbids', () => {
  it('rejects a document without a known kind', () => {
    const error = captureError(() => serialize({ kind: 'Order' } as unknown as UncheckedInvoice));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'serialize() expects an Invoice or CreditNote document, got `kind` "Order".',
    );
  });

  it('rejects a document without a kind at all', () => {
    const error = captureError(() => serialize({} as unknown as UncheckedInvoice));
    expect((error as TypeError).message).toBe(
      'serialize() expects an Invoice or CreditNote document, got `kind` undefined.',
    );
  });

  it('rejects null', () => {
    const error = captureError(() => serialize(null as unknown as UncheckedInvoice));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'serialize() expects an Invoice or CreditNote document, got null.',
    );
  });

  it('rejects undefined', () => {
    const error = captureError(() => serialize(undefined as unknown as UncheckedInvoice));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'serialize() expects an Invoice or CreditNote document, got undefined.',
    );
  });

  it('rejects a string', () => {
    const error = captureError(() => serialize('<Invoice/>' as unknown as UncheckedInvoice));
    expect((error as TypeError).message).toBe(
      'serialize() expects an Invoice or CreditNote document, got string.',
    );
  });

  it('rejects a number in a leaf and points at createInvoice()', () => {
    const error = captureError(() =>
      serialize(invoice({ invoiceTypeCode: 380 as unknown as string })),
    );
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string or an object at `/ubl:Invoice/cbc:InvoiceTypeCode`, got number: use createInvoice() to normalize input.',
    );
  });

  it('names createCreditNote() when serializing a credit note', () => {
    const error = captureError(() =>
      serialize(creditNote({ creditNoteTypeCode: 381 as unknown as string })),
    );
    expect((error as TypeError).message).toContain('use createCreditNote() to normalize input.');
  });

  it('rejects a boolean in a leaf', () => {
    const error = captureError(() =>
      serialize(
        invoice({ invoiceLine: [{ allowanceCharge: [{ chargeIndicator: true as never }] }] }),
      ),
    );
    expect((error as TypeError).message).toContain(
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:AllowanceCharge[1]/cbc:ChargeIndicator',
    );
  });

  it('rejects a non-string attribute value', () => {
    const error = captureError(() =>
      serialize(
        invoice({
          legalMonetaryTotal: { payableAmount: { currencyId: 978 as never, value: '1' } },
        }),
      ),
    );
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string at `/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID`, got number: use createInvoice() to normalize input.',
    );
  });

  it('rejects a non-object where the schema has an aggregate', () => {
    const error = captureError(() => serialize(invoice({ orderReference: 'PO-1' as never })));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected an object at `/ubl:Invoice/cac:OrderReference`, got string.',
    );
  });

  it('rejects a single value where the schema repeats', () => {
    const error = captureError(() => serialize(invoice({ invoiceLine: { id: '1' } as never })));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected an array at `/ubl:Invoice/cac:InvoiceLine`, which occurs 1..* times, got object.',
    );
  });

  it('rejects an array where the schema does not repeat', () => {
    const error = captureError(() =>
      serialize(invoice({ orderReference: [{ id: 'A' }] as never })),
    );
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a single value at `/ubl:Invoice/cac:OrderReference`, which occurs at most once, got an array.',
    );
  });

  it('reports the upper bound of an element that occurs at most twice', () => {
    const error = captureError(() => serialize(invoice({ taxTotal: {} as never })));
    expect((error as TypeError).message).toBe(
      'Expected an array at `/ubl:Invoice/cac:TaxTotal`, which occurs 1..2 times, got object.',
    );
  });

  it('rejects an array as an entry of a repeated element', () => {
    const error = captureError(() => serialize(invoice({ billingReference: [[] as never] })));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected an object at `/ubl:Invoice/cac:BillingReference[1]`, got an array.',
    );
  });

  it('rejects a non-string `value` inside a leaf object', () => {
    const error = captureError(() =>
      serialize(invoice({ invoiceTypeCode: { value: 380 } as never })),
    );
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string at `/ubl:Invoice/cbc:InvoiceTypeCode`, got number: use createInvoice() to normalize input.',
    );
  });

  it('rejects a leaf object whose properties the schema does not know', () => {
    const document = invoice({
      legalMonetaryTotal: { payableAmount: { amount: '100.00' } as never },
    });
    const error = captureError(() => serialize(document));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string or an object at `/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount`, got an object with no `value` and no known attribute: use createInvoice() to normalize input.',
    );
  });

  it('rejects a class instance such as a Decimal in a leaf', () => {
    const document = invoice({
      legalMonetaryTotal: { payableAmount: Decimal.from('100.00') as never },
    });
    const error = captureError(() => serialize(document));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string or an object at `/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount`, got a Decimal: use createInvoice() to normalize input.',
    );
  });

  it('rejects a Date in a leaf', () => {
    const document = invoice({ issueDate: new Date('2026-01-15') as never });
    const error = captureError(() => serialize(document));
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toBe(
      'Expected a string or an object at `/ubl:Invoice/cbc:IssueDate`, got a Date: use createInvoice() to normalize input.',
    );
  });
});

describe('serialize: RangeError on characters XML does not allow', () => {
  it.each([
    ['\u0000', 'U+0000'],
    ['\u0001', 'U+0001'],
    ['\u000B', 'U+000B'],
    ['\uFFFE', 'U+FFFE'],
    ['\uD800', 'U+D800'],
  ])('rejects %j in element text, naming the XPath and %s', (character, codePoint) => {
    const error = captureError(() => serialize(invoice({ note: ['fine', `pasted ${character}`] })));
    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toBe(
      `Cannot write ${codePoint} at \`/ubl:Invoice/cbc:Note[2]\`: XML 1.0 does not allow the character, not even as a character reference.`,
    );
  });

  it.each([
    ['\u0000', 'U+0000'],
    ['\u0001', 'U+0001'],
    ['\u000B', 'U+000B'],
    ['\uFFFE', 'U+FFFE'],
    ['\uD800', 'U+D800'],
  ])('rejects %j in an attribute value, naming the XPath and %s', (character, codePoint) => {
    const document = invoice({
      legalMonetaryTotal: { payableAmount: { currencyId: `EUR${character}`, value: '1' } },
    });
    const error = captureError(() => serialize(document));
    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toBe(
      `Cannot write ${codePoint} at \`/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID\`: XML 1.0 does not allow the character, not even as a character reference.`,
    );
  });

  it('rejects the value of a leaf object, at the element', () => {
    const document = creditNote({
      creditNoteLine: [{ creditedQuantity: { unitCode: 'C62', value: '1\u000C' } }],
    });
    expect(() => serialize(document)).toThrow(
      new RangeError(
        'Cannot write U+000C at `/ubl:CreditNote/cac:CreditNoteLine[1]/cbc:CreditedQuantity`: XML 1.0 does not allow the character, not even as a character reference.',
      ),
    );
  });

  it('writes tab, line feed, carriage return, U+FFFD and a surrogate pair', () => {
    const text = 'a\u0009b\u000Ac\u000Dd\uFFFD\u{1F600}';
    const document = invoice({
      accountingSupplierParty: { party: { endpointId: { schemeId: text, value: text } } },
    });
    expect(lines(document).filter((line) => line.includes('EndpointID'))).toStrictEqual([
      '      <cbc:EndpointID schemeID="a&#9;b&#10;c&#13;d\uFFFD\u{1F600}">a\u0009b',
      'c&#13;d\uFFFD\u{1F600}</cbc:EndpointID>',
    ]);
  });
});
