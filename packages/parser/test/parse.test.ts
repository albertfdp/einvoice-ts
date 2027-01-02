import type { Issue, UncheckedInvoice } from '@einvoice-ts/core';

import { DocumentKindError, NS, UnsupportedDocumentError, XmlSyntaxError } from '@einvoice-ts/core';
import { toXPath } from '@einvoice-ts/core/schema';
import { parseXml, XmlError } from '@rgrove/parse-xml';
import { describe, expect, it } from 'vitest';

import { createLocator } from '../src/locations.ts';
import { mapDocument } from '../src/mapper.ts';
import { childScope, EXT_NAMESPACE, ROOT_SCOPE } from '../src/namespaces.ts';
import { parse, parseCreditNote, parseInvoice } from '../src/parse.ts';

/** The nesting limit the README documents, the document element being the first level. */
const MAX_DEPTH = 1000;

/**
 * Wraps a body in a document element that declares the three UBL namespaces.
 *
 * @param body - The children of the document element.
 * @param root - Local name of the document element.
 * @returns The document.
 */
const doc = (body: string, root: 'CreditNote' | 'Invoice' = 'Invoice'): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="${root === 'Invoice' ? NS.invoice : NS.creditNote}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">\n${body}\n</${root}>`;

/** The classified tax category every line needs exactly one of (`UBL-SR-48`). */
const CATEGORY = '<cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID></cac:ClassifiedTaxCategory>';

/**
 * The ids of every diagnostic, empty-element warnings aside.
 *
 * @param diagnostics - The diagnostics of a parse.
 * @returns The ids, in order.
 */
const ids = (diagnostics: readonly Issue[]): string[] =>
  diagnostics.filter((issue) => issue.id !== 'EINV-XML-EMPTY').map((issue) => issue.id);

/**
 * The error a call threw, if it threw one.
 *
 * @param run - The call.
 * @returns The error, or `undefined` when the call returned.
 */
const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
};

/**
 * The one diagnostic with a given id.
 *
 * @param diagnostics - The diagnostics of a parse.
 * @param id - The rule id to look for.
 * @returns The diagnostic.
 */
const only = (diagnostics: readonly Issue[], id: string): Issue => {
  const found = diagnostics.filter((issue) => issue.id === id);
  expect(found).toHaveLength(1);
  return found[0]!;
};

/**
 * Every diagnostic of a parse, as `id xpath`, in document order.
 *
 * @param xml - The document.
 * @returns The lines.
 */
const report = (xml: string): string[] =>
  parse(xml).diagnostics.map((issue) => `${issue.id} ${issue.xpath}`);

describe('parse', () => {
  it('maps a document onto the unchecked model, kind included', () => {
    const result = parse(
      doc(
        [
          '<cbc:CustomizationID>urn:cen.eu:en16931:2017</cbc:CustomizationID>',
          '<cbc:ID>INV-1</cbc:ID>',
          '<cbc:IssueDate>2026-09-10</cbc:IssueDate>',
          '<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>',
          '<cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>',
          '<cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="EUR">100.00</cbc:PayableAmount></cac:LegalMonetaryTotal>',
        ].join('\n'),
      ),
    );

    expect(result.ok).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.document).toEqual({
      customizationId: 'urn:cen.eu:en16931:2017',
      documentCurrencyCode: 'EUR',
      id: 'INV-1',
      invoiceTypeCode: '380',
      issueDate: '2026-09-10',
      kind: 'Invoice',
      legalMonetaryTotal: { payableAmount: { currencyId: 'EUR', value: '100.00' } },
    });
  });

  it('collects a repeated element into an array and nests aggregates', () => {
    const result = parse(
      doc(
        [
          '<cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="C62">2</cbc:InvoicedQuantity></cac:InvoiceLine>',
          '<cac:InvoiceLine><cbc:ID>2</cbc:ID></cac:InvoiceLine>',
        ].join('\n'),
      ),
    );

    expect((result.document as UncheckedInvoice).invoiceLine).toEqual([
      { id: '1', invoicedQuantity: { unitCode: 'C62', value: '2' } },
      { id: '2' },
    ]);
  });

  it('parses the same model whatever prefixes the document uses', () => {
    const prefixed = `<?xml version="1.0"?><n0:Invoice xmlns:n0="${NS.invoice}" xmlns:n1="${NS.cac}" xmlns:n2="${NS.cbc}"><n2:ID>INV-1</n2:ID><n1:InvoiceLine><n2:ID>1</n2:ID></n1:InvoiceLine></n0:Invoice>`;
    const defaulted = doc(
      '<cbc:ID>INV-1</cbc:ID><cac:InvoiceLine><cbc:ID>1</cbc:ID></cac:InvoiceLine>',
    );

    expect(parse(prefixed).document).toEqual(parse(defaulted).document);
  });

  it('keeps leaf text exactly as written and reports an empty element', () => {
    const result = parse(doc('<cbc:Note>  spaced\ttext  </cbc:Note>'));
    const empty = parse(doc('<cbc:Note/>'));

    expect((result.document as UncheckedInvoice).note).toEqual(['  spaced\ttext  ']);
    expect((empty.document as UncheckedInvoice).note).toEqual(['']);
    expect(only(empty.diagnostics, 'EINV-XML-EMPTY')).toMatchObject({
      pathString: 'note[0]',
      severity: 'warning',
      source: 'structure',
      xpath: '/ubl:Invoice/cbc:Note[1]',
    });
  });

  it('reports an element whose text is only whitespace as empty too', () => {
    const result = parse(doc('<cbc:Note>   </cbc:Note>'));

    expect((result.document as UncheckedInvoice).note).toEqual(['   ']);
    expect(only(result.diagnostics, 'EINV-XML-EMPTY').pathString).toBe('note[0]');
  });

  it('counts only space, tab, carriage return and line feed as whitespace, as normalize-space() does', () => {
    const blank = parse(doc('<cbc:Note> \t&#13;\n</cbc:Note>'));

    expect((blank.document as UncheckedInvoice).note).toEqual([' \t\r\n']);
    expect(only(blank.diagnostics, 'EINV-XML-EMPTY').pathString).toBe('note[0]');
    for (const space of ['\u00A0', '\u2028', '\uFEFF', '\u3000']) {
      const result = parse(doc(`<cbc:Note>${space}</cbc:Note>`));

      expect((result.document as UncheckedInvoice).note).toEqual([space]);
      expect(result.diagnostics).toEqual([]);
    }
  });

  it('ignores comments and processing instructions', () => {
    const result = parse(doc('<!-- a --><?target data?><cbc:ID>INV-1</cbc:ID>'));

    expect(result.diagnostics).toEqual([]);
    expect((result.document as UncheckedInvoice).id).toBe('INV-1');
  });

  it('reads a CDATA section as ordinary text', () => {
    const result = parse(doc('<cbc:Note><![CDATA[a & b]]></cbc:Note>'));

    expect((result.document as UncheckedInvoice).note).toEqual(['a & b']);
  });

  it('points a diagnostic at the model path of the closest element it could map', () => {
    const xml = doc('<cac:InvoiceLine><cbc:UUID>x</cbc:UUID></cac:InvoiceLine>');
    const issue = only(parse(xml).diagnostics, 'UBL-CR-515');

    expect(issue).toMatchObject({
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-515/',
      path: ['invoiceLine', 0],
      pathString: 'invoiceLine[0]',
      severity: 'warning',
      source: 'structure',
      // The model has no node for a forbidden element, so the path stops at its parent while the
      // XPath names the element itself.
      xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cbc:UUID',
    });
    expect(issue.location).toEqual({
      column: 18,
      line: 3,
      offset: xml.indexOf('<cbc:UUID>'),
    });
  });

  it('writes the XPath of a mapped element exactly as the core schema does', () => {
    const period = only(parse(doc('<cac:InvoicePeriod/>')).diagnostics, 'EINV-XML-EMPTY');
    const line = only(
      parse(doc('<cac:InvoiceLine><cbc:ID/></cac:InvoiceLine>')).diagnostics,
      'EINV-XML-EMPTY',
    );

    expect(period.xpath).toBe(toXPath(['invoicePeriod'], 'Invoice'));
    expect(line.xpath).toBe(toXPath(['invoiceLine', 0, 'id'], 'Invoice'));
  });
});

describe('unknown elements', () => {
  it('drops the element and names the UBL-CR rule that forbids it', () => {
    const result = parse(doc('<cbc:UUID>x</cbc:UUID>'));

    expect(ids(result.diagnostics)).toEqual(['UBL-CR-005']);
    expect(result.ok).toBe(true);
    expect(result.document).toEqual({ kind: 'Invoice' });
    expect(only(result.diagnostics, 'UBL-CR-005')).toMatchObject({
      data: { element: 'cbc:UUID' },
      message: 'A UBL invoice should not include the UUID',
      severity: 'warning',
      xpath: '/ubl:Invoice/cbc:UUID',
    });
  });

  it('is fatal when no rule is about the element', () => {
    const result = parse(doc('<cbc:Nonsense>x</cbc:Nonsense>'));

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-UNKNOWN-ELEMENT']);
    expect(result.ok).toBe(false);
    expect(only(result.diagnostics, 'EINV-XML-UNKNOWN-ELEMENT')).toMatchObject({
      data: { element: 'cbc:Nonsense' },
      severity: 'fatal',
      xpath: '/ubl:Invoice/cbc:Nonsense',
    });
  });

  it('spells an element of a foreign namespace as the EQName the Schematron reports', () => {
    const result = parse(doc('<x:Thing xmlns:x="urn:acme">1</x:Thing>'));

    expect(only(result.diagnostics, 'EINV-XML-UNKNOWN-ELEMENT')).toMatchObject({
      data: { element: 'Q{urn:acme}Thing' },
      message: 'Element Q{urn:acme}Thing is not part of the Peppol BIS Billing 3.0 syntax.',
      xpath: '/ubl:Invoice/Q{urn:acme}Thing',
    });
  });

  it('never spells a foreign element written with a UBL prefix like the UBL element', () => {
    expect(
      report(doc('<cbc:Note>real</cbc:Note>\n<cbc:Note xmlns:cbc="urn:x">1</cbc:Note>')),
    ).toEqual(['EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{urn:x}Note']);
  });

  it('counts the position of a foreign element among the elements of its namespace', () => {
    expect(
      report(
        doc(
          '<a:Foo xmlns:a="urn:a"/><b:Foo xmlns:b="urn:b"/><c:Foo xmlns:c="urn:a"/><Foo xmlns="http://example.test/a/b"/>',
        ),
      ),
    ).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{urn:a}Foo',
      'EINV-XML-EMPTY /ubl:Invoice/Q{urn:a}Foo',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{urn:b}Foo',
      'EINV-XML-EMPTY /ubl:Invoice/Q{urn:b}Foo',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{urn:a}Foo[2]',
      'EINV-XML-EMPTY /ubl:Invoice/Q{urn:a}Foo[2]',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{http://example.test/a/b}Foo',
      'EINV-XML-EMPTY /ubl:Invoice/Q{http://example.test/a/b}Foo',
    ]);
  });

  it('spells an element in no namespace as an EQName with an empty URI', () => {
    expect(report(doc('<Thing xmlns="">1</Thing><x:Thing>2</x:Thing>'))).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{}Thing',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{}Thing[2]',
    ]);
  });

  it('never takes an unbound prefix before a UBL name for the UBL element', () => {
    expect(report(doc('<q:cac:Signature><cbc:ID>1</cbc:ID></q:cac:Signature>'))).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{}cac:Signature',
    ]);
  });

  it('spells an element below the document element in a document namespace as an EQName', () => {
    expect(report(doc(`<Note>1</Note><cn:Note xmlns:cn="${NS.creditNote}">2</cn:Note>`))).toEqual([
      `EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{${NS.invoice}}Note`,
      `EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{${NS.creditNote}}Note`,
    ]);
  });

  it('reports an element nested in a dropped one only for what the Schematron sees in it', () => {
    expect(report(doc('<cbc:UUID><cbc:Nonsense/></cbc:UUID>'))).toEqual([
      'UBL-CR-005 /ubl:Invoice/cbc:UUID',
      'EINV-XML-EMPTY /ubl:Invoice/cbc:UUID/cbc:Nonsense',
    ]);
  });

  it('matches a rule only on the namespace it names, never on a local name alone', () => {
    expect(report(doc('<x:UUID xmlns:x="urn:x">1</x:UUID><cac:UUID>2</cac:UUID>'))).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{urn:x}UUID',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/cac:UUID',
    ]);
  });

  it('forbids UBLVersionID only when it is not 2.1', () => {
    expect(ids(parse(doc('<cbc:UBLVersionID>2.0</cbc:UBLVersionID>')).diagnostics)).toEqual([
      'UBL-CR-002',
    ]);
    expect(ids(parse(doc('<cbc:UBLVersionID>2.1</cbc:UBLVersionID>')).diagnostics)).toEqual([]);
  });

  it('forbids a payment due date in an invoice and keeps it in a credit note', () => {
    const body =
      '<cac:PaymentMeans><cbc:PaymentDueDate>2026-09-10</cbc:PaymentDueDate></cac:PaymentMeans>';

    expect(ids(parse(doc(body)).diagnostics)).toEqual(['UBL-CR-412']);
    expect(ids(parse(doc(body, 'CreditNote')).diagnostics)).toEqual([]);
  });

  it('forbids an attachment on an invoiced object reference only', () => {
    const reference = (typeCode: string): string =>
      `<cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID><cbc:DocumentTypeCode>${typeCode}</cbc:DocumentTypeCode><cbc:DocumentDescription>d</cbc:DocumentDescription></cac:AdditionalDocumentReference>`;

    expect(ids(parse(doc(reference('130'))).diagnostics)).toEqual(['UBL-CR-673']);
    expect(only(parse(doc(reference('130'))).diagnostics, 'UBL-CR-673').severity).toBe('fatal');
    expect(ids(parse(doc(reference('916'))).diagnostics)).toEqual([]);
    expect(
      ids(
        parse(
          doc(
            '<cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID><x:DocumentTypeCode xmlns:x="urn:x">130</x:DocumentTypeCode><cbc:DocumentDescription>d</cbc:DocumentDescription></cac:AdditionalDocumentReference>',
          ),
        ).diagnostics,
      ),
    ).toEqual(['EINV-XML-UNKNOWN-ELEMENT']);
  });
});

describe('upstream namespace typos', () => {
  const line = (price: string): string =>
    doc(
      `<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Item>${CATEGORY}</cac:Item><cac:Price><cbc:PriceAmount currencyID="EUR">1</cbc:PriceAmount>${price}</cac:Price></cac:InvoiceLine>`,
    );

  it('forbids the validity period and price list of a price, which UBL-CR-629 and 630 misname as cbc', () => {
    // UBL 2.1 declares both only as cac: elements, which the Schematron as written never matches.
    const period = line(
      '<cac:ValidityPeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:ValidityPeriod>',
    );

    expect(report(period)).toEqual([
      'UBL-CR-629 /ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cac:ValidityPeriod',
    ]);
    expect(only(parse(period).diagnostics, 'UBL-CR-629').severity).toBe('warning');
    expect(report(line('<cac:PriceList><cbc:ID>1</cbc:ID></cac:PriceList>'))).toEqual([
      'UBL-CR-630 /ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cac:PriceList',
    ]);
    // The misnamed cbc: element is not UBL at all.
    expect(report(line('<cbc:ValidityPeriod>x</cbc:ValidityPeriod>'))).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:ValidityPeriod',
    ]);
  });
});

describe('cardinality', () => {
  it('drops the extra element and names the UBL-SR rule that caps it', () => {
    const result = parse(
      doc(
        '<cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>' +
          '<cac:InvoicePeriod><cbc:StartDate>2026-02-01</cbc:StartDate></cac:InvoicePeriod>',
      ),
    );

    expect(ids(result.diagnostics)).toEqual(['UBL-SR-08']);
    expect(result.ok).toBe(false);
    expect((result.document as UncheckedInvoice).invoicePeriod).toEqual({
      startDate: '2026-01-01',
    });
    expect(only(result.diagnostics, 'UBL-SR-08')).toMatchObject({
      message: 'Invoice period shall occur maximum once',
      pathString: 'invoicePeriod',
      severity: 'fatal',
    });
  });

  it('falls back to its own code when no rule caps the element', () => {
    const result = parse(
      doc('<cbc:DueDate>2026-01-01</cbc:DueDate><cbc:DueDate>2026-01-02</cbc:DueDate>'),
    );

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-CARDINALITY']);
    expect((result.document as UncheckedInvoice).dueDate).toBe('2026-01-01');
    expect(only(result.diagnostics, 'EINV-XML-CARDINALITY')).toMatchObject({
      data: { max: '1' },
      pathString: 'dueDate',
      severity: 'fatal',
    });
  });

  it('keeps every document-level note, as UBL 2.1 allows, and still caps the line note', () => {
    const notes = parse(doc('<cbc:Note>a</cbc:Note><cbc:Note>b</cbc:Note><cbc:Note>c</cbc:Note>'));
    const lineNotes = parse(
      doc(
        `<cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:Note>a</cbc:Note><cbc:Note>b</cbc:Note><cac:Item>${CATEGORY}</cac:Item></cac:InvoiceLine>`,
      ),
    );

    expect(notes.diagnostics).toEqual([]);
    expect((notes.document as UncheckedInvoice).note).toEqual(['a', 'b', 'c']);
    expect(ids(lineNotes.diagnostics)).toEqual(['UBL-SR-34']);
    expect((lineNotes.document as UncheckedInvoice).invoiceLine).toEqual([
      { id: '1', item: { classifiedTaxCategory: { id: 'S' } }, note: 'a' },
    ]);
  });

  it('picks the rule that matches the charge indicator of the parent', () => {
    const allowance = (indicator: string): string =>
      `<cac:AllowanceCharge>${indicator}` +
      '<cbc:AllowanceChargeReason>a</cbc:AllowanceChargeReason>' +
      '<cbc:AllowanceChargeReason>b</cbc:AllowanceChargeReason></cac:AllowanceCharge>';

    const indicator = (value: string): string =>
      `<cbc:ChargeIndicator>${value}</cbc:ChargeIndicator>`;

    expect(ids(parse(doc(allowance(indicator('false')))).diagnostics)).toEqual(['UBL-SR-30']);
    expect(ids(parse(doc(allowance(indicator('true')))).diagnostics)).toEqual(['UBL-SR-31']);
    expect(
      ids(
        parse(
          doc(
            allowance(
              `<x:ChargeIndicator xmlns:x="urn:x">false</x:ChargeIndicator>${indicator('true')}`,
            ),
          ),
        ).diagnostics,
      ),
    ).toEqual(['EINV-XML-UNKNOWN-ELEMENT', 'UBL-SR-31']);
  });

  it('names the rules the Schematron writes as an exact count', () => {
    const lines = '<cac:AddressLine><cbc:Line>a</cbc:Line></cac:AddressLine>'.repeat(2);
    const postal = `<cac:AccountingSupplierParty><cac:Party><cac:PostalAddress>${lines}</cac:PostalAddress></cac:Party></cac:AccountingSupplierParty>`;
    const delivery = `<cac:Delivery><cac:DeliveryLocation><cac:Address>${lines}</cac:Address></cac:DeliveryLocation></cac:Delivery>`;
    const category = '<cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID></cac:ClassifiedTaxCategory>';
    const line = `<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Item>${category}${category}</cac:Item></cac:InvoiceLine>`;

    // not(cac:AddressLine) or count(cac:AddressLine) = 1
    expect(ids(parse(doc(postal)).diagnostics)).toEqual(['UBL-SR-51']);
    expect(ids(parse(doc(delivery)).diagnostics)).toEqual(['UBL-SR-51']);
    // count(cac:Item/cac:ClassifiedTaxCategory) = 1, over it: once, for the line.
    expect(only(parse(doc(line)).diagnostics, 'UBL-SR-48')).toMatchObject({
      pathString: 'invoiceLine[0].item.classifiedTaxCategory',
      severity: 'fatal',
    });
  });

  it('points the overflow at the model index it would have had, and at its own position', () => {
    const line =
      '<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Item><cbc:Name>a</cbc:Name><cbc:Name>b</cbc:Name></cac:Item></cac:InvoiceLine>';
    const result = parse(doc(line));

    expect(only(result.diagnostics, 'EINV-XML-CARDINALITY')).toMatchObject({
      pathString: 'invoiceLine[0].item.name',
      xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cbc:Name[2]',
    });
  });
});

describe('caps counted over the whole document', () => {
  // `cac:PaymentMeans` may repeat, so these three rules cannot be decided between siblings: the
  // Schematron counts them from the document element.
  const means = (body: string): string => `<cac:PaymentMeans>${body}</cac:PaymentMeans>`;

  it('caps the payment due date of a credit note at one across every payment means', () => {
    const body = means('<cbc:PaymentDueDate>2026-01-01</cbc:PaymentDueDate>');

    expect(ids(parse(doc(body, 'CreditNote')).diagnostics)).toEqual([]);

    const result = parse(doc(body + body, 'CreditNote'));

    expect(ids(result.diagnostics)).toEqual(['UBL-SR-45']);
    expect(result.ok).toBe(false);
    expect(only(result.diagnostics, 'UBL-SR-45')).toMatchObject({
      contextPath: [],
      contextXPath: '/ubl:CreditNote',
      data: { element: 'cbc:PaymentDueDate', max: '1' },
      family: 'UBL-SR',
      pathString: 'paymentMeans[1].paymentDueDate',
      severity: 'fatal',
      xpath: '/ubl:CreditNote/cac:PaymentMeans[2]/cbc:PaymentDueDate',
    });
  });

  it('caps the card account at one across every payment means', () => {
    const body = means(
      '<cac:CardAccount><cbc:PrimaryAccountNumberID>1234</cbc:PrimaryAccountNumberID></cac:CardAccount>',
    );

    expect(ids(parse(doc(body)).diagnostics)).toEqual([]);
    expect(ids(parse(doc(body + body)).diagnostics)).toEqual(['UBL-SR-54']);
    expect(only(parse(doc(body + body)).diagnostics, 'UBL-SR-54')).toMatchObject({
      pathString: 'paymentMeans[1].cardAccount',
      severity: 'fatal',
    });
  });

  it('caps the payment mandate at one across every payment means', () => {
    const body = means('<cac:PaymentMandate><cbc:ID>M1</cbc:ID></cac:PaymentMandate>');

    expect(ids(parse(doc(body)).diagnostics)).toEqual([]);
    expect(ids(parse(doc(body + body)).diagnostics)).toEqual(['UBL-SR-55']);
  });

  it('reports a document-wide cap once, however far past it the document goes', () => {
    const body = means('<cac:PaymentMandate><cbc:ID>M1</cbc:ID></cac:PaymentMandate>');

    expect(ids(parse(doc(body + body + body + body)).diagnostics)).toEqual(['UBL-SR-55']);
  });

  it('does not report a sibling overflow twice', () => {
    // `cbc:PaymentDueDate` is capped at one by UBL-SR-45 *and* by the schema inside one payment
    // means: the sibling overflow is dropped and reported once, never counted again.
    const result = parse(
      doc(
        means(
          '<cbc:PaymentDueDate>2026-01-01</cbc:PaymentDueDate><cbc:PaymentDueDate>2026-02-01</cbc:PaymentDueDate>',
        ),
        'CreditNote',
      ),
    );

    expect(ids(result.diagnostics)).toEqual(['UBL-SR-45']);
  });

  it('counts the elements the parser drops, as the Schematron counts every one', () => {
    const due = (dates: number): string =>
      means('<cbc:PaymentDueDate>2026-01-01</cbc:PaymentDueDate>'.repeat(dates));

    // An invoice has no place for a payment due date (UBL-CR-412), and UBL-SR-45 still counts it.
    expect(ids(parse(doc(due(1) + due(1))).diagnostics)).toEqual([
      'UBL-CR-412',
      'UBL-CR-412',
      'UBL-SR-45',
    ]);
    // A sibling overflow once the document is already past the cap adds nothing.
    expect(ids(parse(doc(due(1) + due(2), 'CreditNote')).diagnostics)).toEqual(['UBL-SR-45']);
  });

  it('counts nothing inside a wrapper that is not the UBL element a rule names', () => {
    const due = '<cbc:PaymentDueDate>2026-02-01</cbc:PaymentDueDate>';
    const real = means('<cbc:PaymentDueDate>2026-01-01</cbc:PaymentDueDate>');
    // A foreign namespace, the cac prefix bound to another namespace, and the wrong UBL namespace:
    // none of them is cac:PaymentMeans, so UBL-SR-45 does not count the date inside.
    const wrappers = [
      `<x:PaymentMeans xmlns:x="urn:x">${due}</x:PaymentMeans>`,
      `<cac:PaymentMeans xmlns:cac="urn:x">${due}</cac:PaymentMeans>`,
      `<cbc:PaymentMeans>${due}</cbc:PaymentMeans>`,
    ];

    for (const wrapper of wrappers) {
      expect(ids(parse(doc(real + wrapper, 'CreditNote')).diagnostics)).toEqual([
        'EINV-XML-UNKNOWN-ELEMENT',
      ]);
    }
    // Nor does UBL-SR-46 count the payment means name inside one.
    const named = (name: string): string =>
      `<cbc:PaymentMeansCode name="${name}">30</cbc:PaymentMeansCode>`;
    expect(
      ids(
        parse(
          doc(`${means(named('a'))}<x:PaymentMeans xmlns:x="urn:x">${named('b')}</x:PaymentMeans>`),
        ).diagnostics,
      ),
    ).toEqual(['EINV-XML-UNKNOWN-ELEMENT']);
  });
});

describe('the buyer VAT identifier cap (UBL-SR-18)', () => {
  const customer = (schemes: string): string =>
    doc(
      `<cac:AccountingCustomerParty><cac:Party>${schemes}</cac:Party></cac:AccountingCustomerParty>`,
    );
  const scheme = (companyIds: readonly string[], taxScheme: string): string =>
    `<cac:PartyTaxScheme>${companyIds.map((id) => `<cbc:CompanyID>${id}</cbc:CompanyID>`).join('')}<cac:TaxScheme><cbc:ID>${taxScheme}</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`;

  it('counts the company ids of every VAT tax scheme, the one over the cap included', () => {
    const result = parse(customer(scheme(['A'], 'VAT') + scheme(['B'], 'vat')));

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-CARDINALITY', 'UBL-SR-18']);
    expect(only(result.diagnostics, 'UBL-SR-18')).toMatchObject({
      contextPath: [],
      contextXPath: '/ubl:Invoice',
      data: { element: 'cbc:CompanyID', max: '1' },
      family: 'UBL-SR',
      message: 'Buyer VAT identifier shall occur maximum once',
      pathString: 'accountingCustomerParty.party.partyTaxScheme.companyId',
      severity: 'fatal',
      xpath:
        '/ubl:Invoice/cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme[2]/cbc:CompanyID',
    });
    expect((result.document as UncheckedInvoice).accountingCustomerParty).toEqual({
      party: { partyTaxScheme: { companyId: 'A', taxScheme: { id: 'VAT' } } },
    });
    expect(ids(parse(customer(scheme(['A', 'B'], 'VAT'))).diagnostics)).toEqual(['UBL-SR-18']);
  });

  it('ignores the company ids of a tax scheme that is not VAT', () => {
    expect(ids(parse(customer(scheme(['A'], 'VAT') + scheme(['B'], 'GST'))).diagnostics)).toEqual([
      'EINV-XML-CARDINALITY',
    ]);
    expect(ids(parse(customer(scheme(['A', 'B'], ' VAT'))).diagnostics)).toEqual([
      'EINV-XML-CARDINALITY',
    ]);
  });
});

describe('inside a dropped element', () => {
  it('reports an empty element inside a forbidden one, once, where it is', () => {
    const xml = doc('<cac:Signature><cbc:ID/></cac:Signature>');
    const result = parse(xml);

    expect(report(xml)).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      'EINV-XML-EMPTY /ubl:Invoice/cac:Signature/cbc:ID',
    ]);
    expect(result.document).toEqual({ kind: 'Invoice' });
    expect(only(result.diagnostics, 'EINV-XML-EMPTY')).toMatchObject({
      data: { element: 'cbc:ID' },
      location: { offset: xml.indexOf('<cbc:ID/>') },
      path: [],
      severity: 'warning',
    });
  });

  it('checks the fraction digits of a forbidden amount on its raw text', () => {
    const allowance = (amount: string): string =>
      `<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:PerUnitAmount currencyID="EUR">${amount}</cbc:PerUnitAmount></cac:AllowanceCharge>`;
    const xml = doc(allowance('1.234'));

    expect(report(xml)).toEqual([
      'UBL-CR-476 /ubl:Invoice/cac:AllowanceCharge[1]/cbc:PerUnitAmount',
      'UBL-DT-01 /ubl:Invoice/cac:AllowanceCharge[1]/cbc:PerUnitAmount',
    ]);
    expect(only(parse(xml).diagnostics, 'UBL-DT-01')).toMatchObject({
      data: { element: 'cbc:PerUnitAmount', value: '1.234' },
      family: 'UBL-DT',
      location: { offset: xml.indexOf('<cbc:PerUnitAmount') },
      message: 'Amounts shall be decimal up to two fraction digits',
      pathString: 'allowanceCharge[0]',
      severity: 'fatal',
    });
    expect(report(doc(allowance('1.23')))).toEqual([
      'UBL-CR-476 /ubl:Invoice/cac:AllowanceCharge[1]/cbc:PerUnitAmount',
    ]);
  });

  it('checks the attributes of a dropped element against the rules that forbid them', () => {
    const xml = doc('<cbc:UUID schemeName="x">1</cbc:UUID>');

    expect(report(xml)).toEqual([
      'UBL-CR-005 /ubl:Invoice/cbc:UUID',
      'UBL-DT-08 /ubl:Invoice/cbc:UUID/@schemeName',
    ]);
    expect(only(parse(xml).diagnostics, 'UBL-DT-08')).toMatchObject({
      data: { attribute: 'schemeName', value: 'x' },
      location: { offset: xml.indexOf('<cbc:UUID') },
      path: [],
      severity: 'warning',
    });
  });

  it('reports each finding once however deep dropped elements nest, and nothing only the model needs', () => {
    // The unknown wrapper is not reported on its own, nor are the text, the sequence and the
    // attribute no rule names inside the forbidden element: the model never holds any of it.
    const xml = doc(
      '<cac:Signature>stray<x:Wrapper xmlns:x="urn:acme" made-up="1" xsi:type="t" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><cbc:Note/><cbc:Name schemeName="s">n</cbc:Name><cbc:ID/></x:Wrapper></cac:Signature>',
    );

    expect(report(xml)).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      'EINV-XML-EMPTY /ubl:Invoice/cac:Signature/Q{urn:acme}Wrapper/cbc:Note',
      'UBL-DT-08 /ubl:Invoice/cac:Signature/Q{urn:acme}Wrapper/cbc:Name/@schemeName',
      'EINV-XML-EMPTY /ubl:Invoice/cac:Signature/Q{urn:acme}Wrapper/cbc:ID',
    ]);
  });

  it('walks an element over its cap with the model paths the model would give it, at its own positions', () => {
    const classification =
      '<cac:CommodityClassification><cbc:ItemClassificationCode listID="STI"/></cac:CommodityClassification>';
    const xml = doc(
      `<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Item><cbc:Name>a</cbc:Name>${CATEGORY}</cac:Item><cac:Item>${classification}${classification}</cac:Item></cac:InvoiceLine>`,
    );
    const result = parse(xml);
    const empty = result.diagnostics.filter((issue) => issue.id === 'EINV-XML-EMPTY');
    const code = (index: number): (number | string)[] => [
      'invoiceLine',
      0,
      'item',
      'commodityClassification',
      index,
      'itemClassificationCode',
    ];

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-CARDINALITY']);
    expect(empty.map((issue) => issue.path)).toEqual([code(0), code(1)]);
    expect(empty.map((issue) => issue.xpath)).toEqual([
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]/cac:CommodityClassification[1]/cbc:ItemClassificationCode',
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]/cac:CommodityClassification[2]/cbc:ItemClassificationCode',
    ]);
    expect(empty.map((issue) => issue.location?.offset)).toEqual([
      xml.indexOf('<cbc:ItemClassificationCode'),
      xml.lastIndexOf('<cbc:ItemClassificationCode'),
    ]);
    expect((result.document as UncheckedInvoice).invoiceLine).toEqual([
      { id: '1', item: { classifiedTaxCategory: { id: 'S' }, name: 'a' } },
    ]);
  });

  it('counts a declared attribute of an element over its cap at the path the model would give it', () => {
    const xml = doc(
      '<cac:PaymentMeans><cbc:PaymentMeansCode name="a">30</cbc:PaymentMeansCode><cbc:PaymentMeansCode name="b">31</cbc:PaymentMeansCode></cac:PaymentMeans>',
    );

    expect(report(xml)).toEqual([
      'UBL-SR-27 /ubl:Invoice/cac:PaymentMeans[1]/cbc:PaymentMeansCode[2]',
      'UBL-SR-46 /ubl:Invoice/cac:PaymentMeans[1]/cbc:PaymentMeansCode[2]/@name',
    ]);
    expect(only(parse(xml).diagnostics, 'UBL-SR-46').pathString).toBe(
      'paymentMeans[0].paymentMeansCode.name',
    );
  });

  it('checks an amount over its cap, but never a price amount or an amount of a price with an allowance', () => {
    const payable = doc(
      '<cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="EUR">1.00</cbc:PayableAmount><cbc:PayableAmount currencyID="EUR">1.005</cbc:PayableAmount></cac:LegalMonetaryTotal>',
    );
    const line = (price: string): string =>
      doc(`<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Price>${price}</cac:Price></cac:InvoiceLine>`);
    const allowance = (amount: string): string =>
      `<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:Amount currencyID="EUR">${amount}</cbc:Amount></cac:AllowanceCharge>`;
    const digits = (xml: string): string[] =>
      parse(xml)
        .diagnostics.filter((issue) => issue.id === 'UBL-DT-01')
        .map((issue) => issue.xpath);

    expect(report(payable)).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount[2]',
      'UBL-DT-01 /ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount[2]',
    ]);
    expect(only(parse(payable).diagnostics, 'UBL-DT-01').pathString).toBe(
      'legalMonetaryTotal.payableAmount',
    );
    // not(ends-with(name(), 'PriceAmount'))
    expect(
      digits(
        line(
          '<cbc:PriceAmount currencyID="EUR">1.00</cbc:PriceAmount><cbc:PriceAmount currencyID="EUR">1.2345</cbc:PriceAmount>',
        ),
      ),
    ).toEqual([]);
    // not(ancestor::cac:Price/cac:AllowanceCharge): any amount under such a price, in the allowance or not.
    expect(digits(line(`${allowance('1.00')}${allowance('1.234')}`))).toEqual([]);
    expect(digits(line(`<cbc:ExtraAmount>1.234</cbc:ExtraAmount>${allowance('1.00')}`))).toEqual(
      [],
    );
    expect(digits(line('<cbc:ExtraAmount>1.234</cbc:ExtraAmount>'))).toEqual([
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:ExtraAmount',
    ]);
    expect(
      digits(line('<cbc:ExtraAmount>1.234</cbc:ExtraAmount><x:AllowanceCharge xmlns:x="urn:x"/>')),
    ).toEqual(['/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:ExtraAmount']);
    // The same, for a cac:Price the parser dropped itself.
    expect(
      digits(doc(`<cac:Signature><cac:Price>${allowance('1.234')}</cac:Price></cac:Signature>`)),
    ).toEqual([]);
    expect(
      digits(
        doc('<cac:Signature><cac:Price><cbc:Amount>1.234</cbc:Amount></cac:Price></cac:Signature>'),
      ),
    ).toEqual(['/ubl:Invoice/cac:Signature/cac:Price/cbc:Amount']);
    expect(
      digits(
        doc(
          '<cac:Signature><cac:Price><cbc:Amount>1.234</cbc:Amount><x:AllowanceCharge xmlns:x="urn:x"/></cac:Price></cac:Signature>',
        ),
      ),
    ).toEqual(['/ubl:Invoice/cac:Signature/cac:Price/cbc:Amount']);
  });

  it('checks the children of an element over its cap as it checks the children of a mapped one', () => {
    // A second invoice period: its forbidden start time is UBL-CR-012, next to UBL-SR-08.
    expect(
      report(
        doc(
          '<cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>' +
            '<cac:InvoicePeriod><cbc:StartDate>2026-02-01</cbc:StartDate><cbc:StartTime>10:00:00</cbc:StartTime></cac:InvoicePeriod>',
        ),
      ),
    ).toEqual([
      'UBL-SR-08 /ubl:Invoice/cac:InvoicePeriod[2]',
      'UBL-CR-012 /ubl:Invoice/cac:InvoicePeriod[2]/cbc:StartTime',
    ]);
    // A second tax representative: its party identification is UBL-CR-302 and its second name
    // UBL-SR-22 (count(cac:PartyName/cbc:Name) <= 1).
    expect(
      report(
        doc(
          '<cac:TaxRepresentativeParty><cac:PartyName><cbc:Name>a</cbc:Name></cac:PartyName></cac:TaxRepresentativeParty>' +
            '<cac:TaxRepresentativeParty><cac:PartyIdentification><cbc:ID>1</cbc:ID></cac:PartyIdentification><cac:PartyName><cbc:Name>b</cbc:Name><cbc:Name>c</cbc:Name></cac:PartyName></cac:TaxRepresentativeParty>',
        ),
      ),
    ).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:TaxRepresentativeParty[2]',
      'UBL-CR-302 /ubl:Invoice/cac:TaxRepresentativeParty[2]/cac:PartyIdentification',
      'UBL-SR-22 /ubl:Invoice/cac:TaxRepresentativeParty[2]/cac:PartyName/cbc:Name[2]',
    ]);
  });

  it('reports a sibling cap inside a dropped element only under a UBL-SR id, and a document-wide one once', () => {
    const item = (names: number, category = ''): string =>
      `<cac:Item>${'<cbc:Name>n</cbc:Name>'.repeat(names)}${category}</cac:Item>`;
    const period = (codes: number): string =>
      `<cac:InvoicePeriod>${'<cbc:DescriptionCode>35</cbc:DescriptionCode>'.repeat(codes)}</cac:InvoicePeriod>`;

    // No rule caps the name of an item, so a second one in a dropped item is not reported at all.
    expect(
      report(
        doc(`<cac:InvoiceLine><cbc:ID>1</cbc:ID>${item(1, CATEGORY)}${item(2)}</cac:InvoiceLine>`),
      ),
    ).toEqual(['EINV-XML-CARDINALITY /ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]']);
    // UBL-SR-49 counts the description codes of every invoice period and is reported once.
    expect(ids(parse(doc(period(1) + period(2))).diagnostics)).toEqual(['UBL-SR-08', 'UBL-SR-49']);
  });

  it('checks the caps and the forbidden elements below an element the schema does not know', () => {
    const lines = '<cac:AddressLine><cbc:Line>a</cbc:Line></cac:AddressLine>'.repeat(2);
    const signature = doc(
      `<cac:Signature><cac:SignatoryParty><cac:PostalAddress>${lines}</cac:PostalAddress></cac:SignatoryParty></cac:Signature>`,
    );

    // UBL-SR-51's context is //cac:PostalAddress, wherever it sits.
    expect(report(signature)).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      'UBL-SR-51 /ubl:Invoice/cac:Signature/cac:SignatoryParty/cac:PostalAddress/cac:AddressLine[2]',
    ]);
    expect(only(parse(signature).diagnostics, 'UBL-SR-51')).toMatchObject({
      contextPath: [],
      contextXPath: '/ubl:Invoice/cac:Signature/cac:SignatoryParty/cac:PostalAddress',
      path: [],
    });
    // not(//cac:FinancialInstitution): a descendant path matches below an unknown element too.
    expect(
      report(
        doc(
          '<cac:Signature><cac:X><cac:FinancialInstitution><cbc:ID>F</cbc:ID></cac:FinancialInstitution></cac:X></cac:Signature>',
        ),
      ),
    ).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      'UBL-CR-664 /ubl:Invoice/cac:Signature/cac:X/cac:FinancialInstitution',
    ]);
  });

  it('walks a dropped subtree thousands of levels deep without growing the call stack', () => {
    // Deeper than parse() accepts, so straight into the mapper: the limit is the XML parser's,
    // never the walk's.
    const depth = 5000;
    const xml = doc(
      `<cac:Signature>${'<cbc:X>'.repeat(depth)}<cbc:ID/>${'</cbc:X>'.repeat(depth)}</cac:Signature>`,
    );
    const root = parseXml(xml, { includeOffsets: true, maxElementDepth: Infinity }).root!;
    const { diagnostics } = mapDocument(
      root,
      childScope(ROOT_SCOPE, root.attributes),
      'Invoice',
      createLocator(xml),
    );

    expect(diagnostics.map((issue) => `${issue.id} ${issue.xpath}`)).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      `EINV-XML-EMPTY /ubl:Invoice/cac:Signature/${'cbc:X/'.repeat(depth)}cbc:ID`,
    ]);
  });
});

describe('the elements the model does not hold, returned as dropped', () => {
  const SELLER = '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party';
  const sellerEntities = (...entities: readonly string[]): string =>
    doc(
      `<cac:AccountingSupplierParty><cac:Party>${entities.map((entity) => `<cac:PartyLegalEntity>${entity}</cac:PartyLegalEntity>`).join('')}</cac:Party></cac:AccountingSupplierParty>`,
    );

  it('keeps a forbidden element with its content, at the XPath of its diagnostic', () => {
    const xml = sellerEntities(
      '<cbc:RegistrationName>Seller</cbc:RegistrationName><cac:RegistrationAddress><cac:Country><cbc:IdentificationCode> XX </cbc:IdentificationCode></cac:Country></cac:RegistrationAddress>',
    );
    const address = `${SELLER}/cac:PartyLegalEntity/cac:RegistrationAddress`;
    const result = parse(xml);

    expect(result.dropped).toEqual([
      {
        attributes: {},
        children: [
          {
            attributes: {},
            children: [
              {
                attributes: {},
                children: [],
                name: 'cbc:IdentificationCode',
                text: ' XX ',
                xpath: `${address}/cac:Country/cbc:IdentificationCode`,
              },
            ],
            name: 'cac:Country',
            xpath: `${address}/cac:Country`,
          },
        ],
        name: 'cac:RegistrationAddress',
        parentPath: ['accountingSupplierParty', 'party', 'partyLegalEntity'],
        xpath: address,
      },
    ]);
    expect(only(result.diagnostics, 'UBL-CR-185').xpath).toBe(address);
    expect(result.locate(`${address}/cac:Country/cbc:IdentificationCode`)).toMatchObject({
      offset: xml.indexOf('<cbc:IdentificationCode>'),
    });
  });

  it('keeps an occurrence over its cap with its true position, in the element the model holds', () => {
    const result = parse(
      sellerEntities(
        '<cbc:RegistrationName>First</cbc:RegistrationName>',
        '<cbc:RegistrationName>Second</cbc:RegistrationName><cbc:CompanyID schemeID="0088">1</cbc:CompanyID>',
      ),
    );
    const second = `${SELLER}/cac:PartyLegalEntity[2]`;

    expect(only(result.diagnostics, 'EINV-XML-CARDINALITY').xpath).toBe(second);
    expect(result.dropped).toEqual([
      {
        attributes: {},
        children: [
          {
            attributes: {},
            children: [],
            name: 'cbc:RegistrationName',
            text: 'Second',
            xpath: `${second}/cbc:RegistrationName`,
          },
          {
            attributes: { schemeID: '0088' },
            children: [],
            name: 'cbc:CompanyID',
            text: '1',
            xpath: `${second}/cbc:CompanyID`,
          },
        ],
        name: 'cac:PartyLegalEntity',
        parentPath: ['accountingSupplierParty', 'party'],
        xpath: second,
      },
    ]);
  });

  it('names an element of another namespace by its EQName, without its text, and keeps the UBL content inside', () => {
    const xml = doc(
      `<ext:UBLExtensions xmlns:ext="${EXT_NAMESPACE}"><ext:UBLExtension><ext:ExtensionContent><x:Signature xmlns:x="urn:x" Id="s1" x:flag="y">signature</x:Signature><cac:Country><cbc:IdentificationCode/></cac:Country></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>`,
    );
    const content = '/ubl:Invoice/ext:UBLExtensions/ext:UBLExtension/ext:ExtensionContent';
    const [extensions] = parse(xml).dropped;
    const [extension] = extensions?.children ?? [];
    const [signature, country] = extension?.children[0]?.children ?? [];

    expect(extensions).toMatchObject({ name: 'ext:UBLExtensions', parentPath: [] });
    expect(signature).toEqual({
      attributes: { Id: 's1' },
      children: [],
      name: 'Q{urn:x}Signature',
      xpath: `${content}/Q{urn:x}Signature`,
    });
    expect(country?.children).toEqual([
      {
        attributes: {},
        children: [],
        name: 'cbc:IdentificationCode',
        text: '',
        xpath: `${content}/cac:Country/cbc:IdentificationCode`,
      },
    ]);
    expect(Object.isFrozen(country?.attributes)).toBe(true);
  });

  it('lists every outermost one in document order, the unknown ones too', () => {
    const result = parse(
      doc('<cbc:UUID>1</cbc:UUID><cbc:Colour>blue</cbc:Colour><cbc:Note>n</cbc:Note>'),
    );

    expect(result.dropped.map((root) => [root.xpath, root.parentPath])).toEqual([
      ['/ubl:Invoice/cbc:UUID', []],
      ['/ubl:Invoice/cbc:Colour', []],
    ]);
    expect(ids(result.diagnostics)).toEqual(['UBL-CR-005', 'EINV-XML-UNKNOWN-ELEMENT']);
  });

  it('is empty when the model holds the whole document', () => {
    expect(parse(doc('<cbc:Note>n</cbc:Note>')).dropped).toEqual([]);
  });
});

describe('the attributes of held elements the model does not hold, returned as droppedAttributes', () => {
  it('keeps each undeclared attribute in no namespace, in document order, at the XPath of its diagnostic', () => {
    const xml = doc(
      `<cbc:InvoiceTypeCode listID="urn:x" listAgencyID="320" name="t">380</cbc:InvoiceTypeCode><cac:AccountingSupplierParty colour="blue"><cac:Party><cac:PartyTaxScheme><cbc:CompanyID schemeID="DK:SE">DK1</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme></cac:Party></cac:AccountingSupplierParty>`,
    );
    const result = parse(xml);
    const company =
      '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[1]/cbc:CompanyID';

    expect(result.droppedAttributes).toEqual([
      {
        name: 'listID',
        path: ['invoiceTypeCode'],
        value: 'urn:x',
        xpath: '/ubl:Invoice/cbc:InvoiceTypeCode/@listID',
      },
      {
        name: 'listAgencyID',
        path: ['invoiceTypeCode'],
        value: '320',
        xpath: '/ubl:Invoice/cbc:InvoiceTypeCode/@listAgencyID',
      },
      {
        name: 'name',
        path: ['invoiceTypeCode'],
        value: 't',
        xpath: '/ubl:Invoice/cbc:InvoiceTypeCode/@name',
      },
      {
        name: 'colour',
        path: ['accountingSupplierParty'],
        value: 'blue',
        xpath: '/ubl:Invoice/cac:AccountingSupplierParty/@colour',
      },
      {
        name: 'schemeID',
        path: ['accountingSupplierParty', 'party', 'partyTaxScheme', 0, 'companyId'],
        value: 'DK:SE',
        xpath: `${company}/@schemeID`,
      },
    ]);
    expect(
      result.droppedAttributes.map(
        (attribute) => result.diagnostics.find((issue) => issue.xpath === attribute.xpath)?.id,
      ),
    ).toEqual(['UBL-CR-656', 'UBL-DT-28', 'UBL-DT-18', 'EINV-XML-UNKNOWN-ATTRIBUTE', 'UBL-CR-652']);
    expect(result.document).toMatchObject({
      accountingSupplierParty: { party: { partyTaxScheme: [{ companyId: 'DK1' }] } },
      invoiceTypeCode: '380',
    });
  });

  it('leaves out declared attributes, namespace declarations, xsi: and namespaced attributes, and those of dropped elements', () => {
    const xml = doc(
      `<cbc:Note xmlns:x="urn:x" x:flag="y" xsi:nil="false" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">n</cbc:Note><cbc:UUID schemeID="u">1</cbc:UUID><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="EUR">1</cbc:PayableAmount></cac:LegalMonetaryTotal>`,
    );

    expect(parse(xml).droppedAttributes).toEqual([]);
  });
});

describe('caps counted per Schematron context', () => {
  const line = (body: string, tag: 'CreditNoteLine' | 'InvoiceLine' = 'InvoiceLine'): string =>
    `<cac:${tag}><cbc:ID>1</cbc:ID>${body}</cac:${tag}>`;
  const item = (body: string): string => `<cac:Item>${body}</cac:Item>`;

  it('reports a cap once for its context, however far past it the context goes', () => {
    const xml = doc(line(item(CATEGORY.repeat(3))));

    expect(report(xml)).toEqual([
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cac:ClassifiedTaxCategory[2]',
    ]);
    expect(only(parse(xml).diagnostics, 'UBL-SR-48')).toMatchObject({
      contextPath: ['invoiceLine', 0],
      contextXPath: '/ubl:Invoice/cac:InvoiceLine[1]',
      data: { element: 'cac:ClassifiedTaxCategory', max: '1' },
      location: { offset: xml.indexOf(CATEGORY, xml.indexOf(CATEGORY) + 1) },
      pathString: 'invoiceLine[0].item.classifiedTaxCategory',
      severity: 'fatal',
    });
    // count(cbc:Note) <= 1 on a line, count(cbc:PaymentMeansCode) <= 1 on a payment means.
    expect(report(doc(line(`${'<cbc:Note>n</cbc:Note>'.repeat(3)}${item(CATEGORY)}`)))).toEqual([
      'UBL-SR-34 /ubl:Invoice/cac:InvoiceLine[1]/cbc:Note[2]',
    ]);
    expect(
      report(
        doc(
          `<cac:PaymentMeans>${'<cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>'.repeat(3)}</cac:PaymentMeans>`,
        ),
      ),
    ).toEqual(['UBL-SR-27 /ubl:Invoice/cac:PaymentMeans[1]/cbc:PaymentMeansCode[2]']);
    // Each context is counted on its own.
    expect(report(doc(line(item(CATEGORY.repeat(2))) + line(item(CATEGORY.repeat(2)))))).toEqual([
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cac:ClassifiedTaxCategory[2]',
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[2]/cac:Item/cac:ClassifiedTaxCategory[2]',
    ]);
  });

  it('counts the elements of one context under different parents, dropped ones included', () => {
    // One category in each of two items: the Schematron counts two for the line.
    expect(report(doc(line(item(CATEGORY) + item(CATEGORY))))).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]',
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]/cac:ClassifiedTaxCategory',
    ]);

    // A second tax representative with two party names of one name each: two for that party.
    const representative = (names: readonly string[]): string =>
      `<cac:TaxRepresentativeParty>${names.map((name) => `<cac:PartyName><cbc:Name>${name}</cbc:Name></cac:PartyName>`).join('')}</cac:TaxRepresentativeParty>`;
    const xml = doc(representative(['a']) + representative(['b', 'c']));

    expect(report(xml)).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:TaxRepresentativeParty[2]',
      'UBL-SR-22 /ubl:Invoice/cac:TaxRepresentativeParty[2]/cac:PartyName[2]/cbc:Name',
    ]);
    expect(only(parse(xml).diagnostics, 'UBL-SR-22')).toMatchObject({
      contextPath: ['taxRepresentativeParty'],
      contextXPath: '/ubl:Invoice/cac:TaxRepresentativeParty[2]',
      location: { offset: xml.indexOf('<cbc:Name>c') },
      pathString: 'taxRepresentativeParty.partyName.name',
    });

    // A line the credit note has no place for is a context all the same.
    expect(report(doc(line(item(CATEGORY.repeat(2))), 'CreditNote'))).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:CreditNote/cac:InvoiceLine',
      'UBL-SR-48 /ubl:CreditNote/cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory[2]',
    ]);
  });

  it('requires one classified tax category on every line, counted across its items', () => {
    // None in the first item and one in the second: the Schematron counts one and passes.
    expect(report(doc(line(item('<cbc:Name>a</cbc:Name>') + item(CATEGORY))))).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]',
    ]);

    const xml = doc(line('') + line(item(CATEGORY)) + line('<cbc:Note>n</cbc:Note><cac:Item/>'));

    expect(report(xml)).toEqual([
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[1]',
      'EINV-XML-EMPTY /ubl:Invoice/cac:InvoiceLine[3]/cac:Item',
      'UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[3]',
    ]);
    const required = parse(xml).diagnostics.filter((issue) => issue.id === 'UBL-SR-48');

    expect(required[0]).toMatchObject({
      contextPath: ['invoiceLine', 0],
      contextXPath: '/ubl:Invoice/cac:InvoiceLine[1]',
      data: { min: '1', path: 'cac:Item/cac:ClassifiedTaxCategory' },
      location: { offset: xml.indexOf('<cac:InvoiceLine>') },
      message: 'Invoice lines shall have one and only one classified tax category.',
      path: ['invoiceLine', 0],
      severity: 'fatal',
    });
    expect(required[1]).toMatchObject({
      path: ['invoiceLine', 2],
      xpath: '/ubl:Invoice/cac:InvoiceLine[3]',
    });

    // A credit note line, and an invoice line inside a credit note, which the model drops.
    expect(report(doc(line('', 'CreditNoteLine') + line(''), 'CreditNote'))).toEqual([
      'UBL-SR-48 /ubl:CreditNote/cac:CreditNoteLine[1]',
      'EINV-XML-UNKNOWN-ELEMENT /ubl:CreditNote/cac:InvoiceLine',
      'UBL-SR-48 /ubl:CreditNote/cac:InvoiceLine',
    ]);
  });

  it('counts the payee caps once per payee, identifiers in the SEPA scheme aside', () => {
    const payee = (body: string): string => doc(`<cac:PayeeParty>${body}</cac:PayeeParty>`);
    const name = (value: string): string =>
      `<cac:PartyName><cbc:Name>${value}</cbc:Name></cac:PartyName>`;
    const identifier = (schemeId?: string): string =>
      `<cac:PartyIdentification><cbc:ID${schemeId === undefined ? '' : ` schemeID="${schemeId}"`}>1</cbc:ID></cac:PartyIdentification>`;
    const companyId =
      '<cac:PartyLegalEntity><cbc:CompanyID>1</cbc:CompanyID></cac:PartyLegalEntity>';

    // (count(cac:PartyName/cbc:Name) <= 1) and (...): the validator checks the comparison.
    expect(report(payee(name('a') + name('b')))).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:PayeeParty/cac:PartyName[2]',
      'UBL-SR-19 /ubl:Invoice/cac:PayeeParty/cac:PartyName[2]/cbc:Name',
    ]);
    expect(
      only(
        parse(payee('<cac:PartyName><cbc:Name>a</cbc:Name><cbc:Name>b</cbc:Name></cac:PartyName>'))
          .diagnostics,
        'UBL-SR-19',
      ),
    ).toMatchObject({
      contextPath: ['payeeParty'],
      contextXPath: '/ubl:Invoice/cac:PayeeParty',
      xpath: '/ubl:Invoice/cac:PayeeParty/cac:PartyName/cbc:Name[2]',
    });
    // count(cac:PartyIdentification/cbc:ID[upper-case(@schemeID) != 'SEPA']) <= 1
    expect(ids(parse(payee(identifier('SEPA') + identifier('sepa'))).diagnostics)).toEqual([
      'EINV-XML-CARDINALITY',
    ]);
    expect(report(payee(identifier('SEPA') + identifier() + identifier('0088')))).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:PayeeParty/cac:PartyIdentification[2]',
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:PayeeParty/cac:PartyIdentification[3]',
      'UBL-SR-20 /ubl:Invoice/cac:PayeeParty/cac:PartyIdentification[3]/cbc:ID',
    ]);
    // count(cac:PartyLegalEntity/cbc:CompanyID) <= 1
    expect(report(payee(companyId + companyId))).toEqual([
      'EINV-XML-CARDINALITY /ubl:Invoice/cac:PayeeParty/cac:PartyLegalEntity[2]',
      'UBL-SR-21 /ubl:Invoice/cac:PayeeParty/cac:PartyLegalEntity[2]/cbc:CompanyID',
    ]);
  });

  it('counts every supplier company id UBL-SR-12 and 13 select, in the tax schemes the model drops too', () => {
    const scheme = (companyId: string, taxSchemeIds?: readonly string[]): string =>
      `<cac:PartyTaxScheme><cbc:CompanyID>${companyId}</cbc:CompanyID>${taxSchemeIds === undefined ? '' : `<cac:TaxScheme>${taxSchemeIds.map((id) => `<cbc:ID>${id}</cbc:ID>`).join('')}</cac:TaxScheme>`}</cac:PartyTaxScheme>`;
    const supplier = (schemes: string): string =>
      doc(
        `<cac:AccountingSupplierParty><cac:Party>${schemes}</cac:Party></cac:AccountingSupplierParty>`,
      );
    const schemes = '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme';

    // The model holds two tax schemes; the third, a VAT one over UBL-SR-42's cap, still counts.
    const third = supplier(scheme('A', ['VAT']) + scheme('B', ['FC']) + scheme('C', ['vat']));

    expect(report(third)).toEqual([
      `UBL-SR-42 ${schemes}[3]`,
      `UBL-SR-12 ${schemes}[3]/cbc:CompanyID`,
    ]);
    expect(only(parse(third).diagnostics, 'UBL-SR-12')).toMatchObject({
      contextPath: [],
      contextXPath: '/ubl:Invoice',
      data: { element: 'cbc:CompanyID', max: '1' },
      message: 'Seller VAT identifier shall occur maximum once',
      pathString: 'accountingSupplierParty.party.partyTaxScheme[2].companyId',
      severity: 'fatal',
    });
    expect(ids(parse(supplier(scheme('A', ['VAT']) + scheme('B', ['VAT']))).diagnostics)).toEqual([
      'UBL-SR-12',
    ]);
    // A tax scheme without an id is not VAT: upper-case() of no id is the empty string.
    expect(report(supplier(scheme('A', ['VAT']) + scheme('B', ['FC']) + scheme('C', [])))).toEqual([
      `UBL-SR-42 ${schemes}[3]`,
      `UBL-SR-13 ${schemes}[3]/cbc:CompanyID`,
      `EINV-XML-EMPTY ${schemes}[3]/cac:TaxScheme`,
    ]);
    // A party tax scheme without a tax scheme is neither; one with a VAT id and another is both.
    expect(ids(parse(supplier(scheme('A', ['FC']) + scheme('B'))).diagnostics)).toEqual([]);
    expect(
      ids(parse(supplier(scheme('A', ['VAT', 'FC']) + scheme('B', ['VAT']))).diagnostics),
    ).toEqual(['EINV-XML-CARDINALITY', 'UBL-SR-12']);
  });

  it('counts a supplier tax scheme and its id for UBL-SR-12 and 13 by qualified name, not local name', () => {
    const supplier = (taxScheme: string): string =>
      doc(
        `<cac:AccountingSupplierParty><cac:Party>${`<cac:PartyTaxScheme><cbc:CompanyID>A</cbc:CompanyID>${taxScheme}</cac:PartyTaxScheme>`.repeat(2)}</cac:Party></cac:AccountingSupplierParty>`,
      );
    const caps = (xml: string): string[] =>
      ids(parse(xml).diagnostics).filter(
        (id) => id === 'EINV-XML-UNKNOWN-ELEMENT' || id === 'UBL-SR-12' || id === 'UBL-SR-13',
      );

    const noTaxScheme = ['EINV-XML-UNKNOWN-ELEMENT', 'EINV-XML-UNKNOWN-ELEMENT'];
    expect(caps(supplier('<cbc:TaxScheme><cbc:ID>VAT</cbc:ID></cbc:TaxScheme>'))).toEqual(
      noTaxScheme,
    );
    expect(
      caps(supplier('<x:TaxScheme xmlns:x="urn:x"><cbc:ID>VAT</cbc:ID></x:TaxScheme>')),
    ).toEqual(noTaxScheme);
    const notVat = ['EINV-XML-UNKNOWN-ELEMENT', 'UBL-SR-13', 'EINV-XML-UNKNOWN-ELEMENT'];
    expect(
      caps(supplier('<cac:TaxScheme><x:ID xmlns:x="urn:x">VAT</x:ID></cac:TaxScheme>')),
    ).toEqual(notVat);
    expect(
      caps(supplier('<cac:TaxScheme xmlns:cbc="urn:x"><cbc:ID>VAT</cbc:ID></cac:TaxScheme>')),
    ).toEqual(notVat);
    expect(
      caps(
        supplier(
          `<a:TaxScheme xmlns:a="${NS.cac}"><b:ID xmlns:b="${NS.cbc}">VAT</b:ID></a:TaxScheme>`,
        ),
      ),
    ).toEqual(['UBL-SR-12']);
  });

  it('gives the content of an element over a cap of one its own XPath, next to the model path it maps to', () => {
    const classification =
      '<cac:CommodityClassification><cbc:ItemClassificationCode listID="STI"/></cac:CommodityClassification>';
    const empty = parse(doc(line(item(classification + CATEGORY) + item(classification))))
      .diagnostics.filter((issue) => issue.id === 'EINV-XML-EMPTY')
      .map((issue) => [issue.pathString, issue.xpath]);
    const path = 'invoiceLine[0].item.commodityClassification[0].itemClassificationCode';

    expect(empty).toEqual([
      [
        path,
        '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cac:CommodityClassification[1]/cbc:ItemClassificationCode',
      ],
      [
        path,
        '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item[2]/cac:CommodityClassification[1]/cbc:ItemClassificationCode',
      ],
    ]);
    // Forbidden and unknown siblings are positioned the same way.
    expect(
      report(
        doc(
          '<cac:Signature><cbc:ID>1</cbc:ID></cac:Signature><cac:Signature><cbc:ID>2</cbc:ID></cac:Signature>',
        ),
      ),
    ).toEqual([
      'UBL-CR-137 /ubl:Invoice/cac:Signature',
      'UBL-CR-137 /ubl:Invoice/cac:Signature[2]',
    ]);
  });
});

describe('ordering', () => {
  it('is fatal when a sibling comes before one the schema puts earlier', () => {
    const result = parse(doc('<cbc:ID>INV-1</cbc:ID><cbc:CustomizationID>x</cbc:CustomizationID>'));

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-ORDER']);
    expect(result.ok).toBe(false);
    expect(only(result.diagnostics, 'EINV-XML-ORDER')).toMatchObject({
      data: { after: 'cbc:ID', element: 'cbc:CustomizationID' },
      pathString: 'customizationId',
      severity: 'fatal',
    });
    expect((result.document as UncheckedInvoice).customizationId).toBe('x');
  });

  it('accepts repeated siblings and a document in schema order', () => {
    const result = parse(
      doc(
        '<cbc:CustomizationID>x</cbc:CustomizationID><cbc:ID>INV-1</cbc:ID>' +
          `<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Item>${CATEGORY}</cac:Item></cac:InvoiceLine>` +
          `<cac:InvoiceLine><cbc:ID>2</cbc:ID><cac:Item>${CATEGORY}</cac:Item></cac:InvoiceLine>`,
      ),
    );

    expect(result.diagnostics).toEqual([]);
  });

  it('indexes a repeated element that is out of sequence, so its path stays addressable', () => {
    const reference =
      '<cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID></cac:AdditionalDocumentReference>';
    const result = parse(
      doc(
        '<cac:AccountingCustomerParty><cac:Party><cbc:EndpointID schemeID="0088">1</cbc:EndpointID></cac:Party></cac:AccountingCustomerParty>' +
          reference +
          reference,
      ),
    );
    const out = result.diagnostics.filter((issue) => issue.id === 'EINV-XML-ORDER');

    expect(out.map((issue) => issue.pathString)).toEqual([
      'additionalDocumentReference[0]',
      'additionalDocumentReference[1]',
    ]);
    expect(out.map((issue) => issue.xpath)).toEqual([
      toXPath(['additionalDocumentReference', 0], 'Invoice'),
      toXPath(['additionalDocumentReference', 1], 'Invoice'),
    ]);
  });
});

describe('rule families', () => {
  it('names the family of every diagnostic', () => {
    const family = (xml: string, id: string): string | undefined =>
      only(parse(xml).diagnostics, id).family;

    expect(family(doc('<cbc:UUID>x</cbc:UUID>'), 'UBL-CR-005')).toBe('UBL-CR');
    expect(family(doc('<cbc:Note languageID="en">a</cbc:Note>'), 'UBL-DT-19')).toBe('UBL-DT');
    expect(
      family(
        doc(
          '<cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>'.repeat(
            2,
          ),
        ),
        'UBL-SR-08',
      ),
    ).toBe('UBL-SR');
    expect(family(doc('<cbc:Nonsense>x</cbc:Nonsense>'), 'EINV-XML-UNKNOWN-ELEMENT')).toBe('xml');
    expect(family(doc('<cbc:ID made-up="42">1</cbc:ID>'), 'EINV-XML-UNKNOWN-ATTRIBUTE')).toBe(
      'xml',
    );
    expect(family(doc('<cbc:Note/>'), 'EINV-XML-EMPTY')).toBe('xml');
    expect(
      family(
        doc('<cbc:DueDate>2026-01-01</cbc:DueDate><cbc:DueDate>2026-01-02</cbc:DueDate>'),
        'EINV-XML-CARDINALITY',
      ),
    ).toBe('xml');
    expect(
      family(
        doc('<cbc:ID>INV-1</cbc:ID><cbc:CustomizationID>x</cbc:CustomizationID>'),
        'EINV-XML-ORDER',
      ),
    ).toBe('xml');
    expect(
      family(
        doc(
          '<cac:InvoicePeriod>stray<cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>',
        ),
        'EINV-XML-MIXED-CONTENT',
      ),
    ).toBe('xml');
  });
});

describe('mixed content', () => {
  it('is fatal when an aggregate carries text of its own', () => {
    const result = parse(
      doc('<cac:InvoicePeriod>stray<cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>'),
    );

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-MIXED-CONTENT']);
    expect(only(result.diagnostics, 'EINV-XML-MIXED-CONTENT')).toMatchObject({
      data: { text: 'stray' },
      pathString: 'invoicePeriod',
      severity: 'fatal',
    });
  });

  it('ignores the whitespace that indents an aggregate', () => {
    expect(
      parse(
        doc(
          '<cac:InvoicePeriod>\n \t&#13;<cbc:StartDate>2026-01-01</cbc:StartDate>\n</cac:InvoicePeriod>',
        ),
      ).diagnostics,
    ).toEqual([]);
  });

  it('reports text an aggregate carries that only XPath would not call whitespace', () => {
    for (const space of ['\u00A0', '\u2028', '\uFEFF', '\u3000']) {
      const result = parse(
        doc(
          `<cac:InvoicePeriod>\n ${space}\t<cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod>`,
        ),
      );

      expect(only(result.diagnostics, 'EINV-XML-MIXED-CONTENT')).toMatchObject({
        data: { text: space },
        pathString: 'invoicePeriod',
        severity: 'fatal',
      });
    }
  });
});

describe('attributes', () => {
  it('maps a declared attribute onto its property', () => {
    const result = parse(
      doc(
        '<cac:AccountingSupplierParty><cac:Party><cbc:EndpointID schemeID="0088">1</cbc:EndpointID></cac:Party></cac:AccountingSupplierParty>',
      ),
    );

    expect(result.diagnostics).toEqual([]);
    expect((result.document as UncheckedInvoice).accountingSupplierParty).toEqual({
      party: { endpointId: { schemeId: '0088', value: '1' } },
    });
  });

  it('ignores namespace declarations and the XML Schema instance attributes', () => {
    const result = parse(
      `<?xml version="1.0"?><Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:x x.xsd"><cbc:ID>1</cbc:ID></Invoice>`,
    );

    expect(result.diagnostics).toEqual([]);
  });

  it('checks an attribute of the document element against the rules', () => {
    expect(
      report(doc('<cbc:ID>1</cbc:ID>').replace('<Invoice ', '<Invoice schemeName="x" ')),
    ).toEqual(['UBL-DT-08 /ubl:Invoice/@schemeName']);
  });

  it('names the UBL-CR rule that forbids an attribute on one element', () => {
    const result = parse(doc('<cbc:CustomizationID schemeID="x">1</cbc:CustomizationID>'));

    expect(ids(result.diagnostics)).toEqual(['UBL-CR-648']);
    expect((result.document as UncheckedInvoice).customizationId).toBe('1');
  });

  it('names the UBL-DT rule that forbids an attribute everywhere', () => {
    const result = parse(doc('<cbc:Note languageID="en">a</cbc:Note>'));

    expect(ids(result.diagnostics)).toEqual(['UBL-DT-19']);
    expect(only(result.diagnostics, 'UBL-DT-19')).toMatchObject({
      data: { attribute: 'languageID', value: 'en' },
      severity: 'warning',
      xpath: '/ubl:Invoice/cbc:Note[1]/@languageID',
    });
  });

  it('keeps the name attribute UBL-DT-18 allows on a payment means code', () => {
    const result = parse(
      doc(
        '<cac:PaymentMeans><cbc:PaymentMeansCode name="Credit transfer">30</cbc:PaymentMeansCode></cac:PaymentMeans>',
      ),
    );

    expect(result.diagnostics).toEqual([]);
    expect((result.document as UncheckedInvoice).paymentMeans).toEqual([
      { paymentMeansCode: { name: 'Credit transfer', value: '30' } },
    ]);
  });

  it('keeps the value of an attribute no rule knows in the diagnostic', () => {
    const result = parse(doc('<cbc:ID made-up="42">1</cbc:ID>'));

    expect(ids(result.diagnostics)).toEqual(['EINV-XML-UNKNOWN-ATTRIBUTE']);
    expect(only(result.diagnostics, 'EINV-XML-UNKNOWN-ATTRIBUTE')).toMatchObject({
      data: { attribute: 'made-up', value: '42' },
      message: 'Attribute made-up of cbc:ID is not part of the Peppol BIS Billing 3.0 syntax.',
      severity: 'warning',
      xpath: '/ubl:Invoice/cbc:ID/@made-up',
    });
  });

  describe('only an unprefixed attribute is the UBL one', () => {
    const XSI = 'http://www.w3.org/2001/XMLSchema-instance';
    const amount = '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount';
    const payable = (attributes: string) => {
      const result = parse(
        doc(
          `<cac:LegalMonetaryTotal><cbc:PayableAmount ${attributes}>1</cbc:PayableAmount></cac:LegalMonetaryTotal>`,
        ).replace('<Invoice ', `<Invoice xmlns:x="http://example.test/a" xmlns:xsi="${XSI}" `),
      );
      return {
        amount: (result.document as UncheckedInvoice).legalMonetaryTotal?.payableAmount,
        result,
      };
    };
    const EUR = { currencyId: 'EUR', value: '1' };

    it.each([
      ['x:currencyID', 'Q{http://example.test/a}currencyID'],
      ['zz:currencyID', 'zz:currencyID'],
      [':currencyID', ':currencyID'],
      ['xml:currencyID', 'xml:currencyID'],
    ])('reads currencyID beside %s, in either order, and reports %s', (written, reported) => {
      for (const attributes of [
        `currencyID="EUR" ${written}="USD"`,
        `${written}="USD" currencyID="EUR"`,
      ]) {
        const read = payable(attributes);

        expect(read.amount).toEqual(EUR);
        expect(read.result.diagnostics).toEqual([
          expect.objectContaining({
            data: { attribute: reported, value: 'USD' },
            id: 'EINV-XML-UNKNOWN-ATTRIBUTE',
            message: `Attribute ${reported} of cbc:PayableAmount is not part of the Peppol BIS Billing 3.0 syntax.`,
            pathString: 'legalMonetaryTotal.payableAmount',
            severity: 'warning',
            xpath: `${amount}/@${reported}`,
          }),
        ]);
        expect(read.result.locate(`${amount}/@${reported}`)).toEqual(read.result.locate(amount));
      }
    });

    it.each(['x:currencyID', 'zz:currencyID', 'xml:currencyID'])(
      'reads no currency from %s alone',
      (written) => {
        const read = payable(`${written}="EUR"`);

        expect(read.amount).toEqual({ value: '1' });
        expect(ids(read.result.diagnostics)).toEqual(['EINV-XML-UNKNOWN-ATTRIBUTE']);
      },
    );

    it('ignores an XML Schema instance attribute and reports xml:lang, whatever their local name', () => {
      const read = payable('currencyID="EUR" xsi:currencyID="USD" xsi:type="t" xml:lang="en"');

      expect(read.amount).toEqual(EUR);
      expect(
        read.result.diagnostics.map((issue) => `${issue.id} ${issue.xpath.slice(amount.length)}`),
      ).toEqual(['EINV-XML-UNKNOWN-ATTRIBUTE /@xml:lang']);
    });

    it('keeps an attribute with an undeclared prefix under its whole name, and no foreign one', () => {
      const { result } = payable('currencyID="EUR" x:schemeID="a" zz:schemeID="b"');

      expect(result.droppedAttributes).toEqual([
        {
          name: 'zz:schemeID',
          path: ['legalMonetaryTotal', 'payableAmount'],
          value: 'b',
          xpath: `${amount}/@zz:schemeID`,
        },
      ]);
    });

    it('matches no rule that forbids or counts an attribute, on held and dropped elements', () => {
      const note = (prefix: string) =>
        report(
          doc(
            `<cbc:Note ${prefix}schemeName="s">n</cbc:Note><cac:Signature><cbc:ID ${prefix}schemeName="s">1</cbc:ID></cac:Signature>`,
          ).replace('<Invoice ', '<Invoice xmlns:x="urn:x" '),
        );

      expect(note('')).toEqual([
        'UBL-DT-08 /ubl:Invoice/cbc:Note[1]/@schemeName',
        'UBL-CR-137 /ubl:Invoice/cac:Signature',
        'UBL-DT-08 /ubl:Invoice/cac:Signature/cbc:ID/@schemeName',
      ]);
      expect(note('x:')).toEqual([
        'EINV-XML-UNKNOWN-ATTRIBUTE /ubl:Invoice/cbc:Note[1]/@Q{urn:x}schemeName',
        'UBL-CR-137 /ubl:Invoice/cac:Signature',
      ]);
      expect(note('zz:')).toEqual([
        'EINV-XML-UNKNOWN-ATTRIBUTE /ubl:Invoice/cbc:Note[1]/@zz:schemeName',
        'UBL-CR-137 /ubl:Invoice/cac:Signature',
      ]);
    });

    it('records the attributes of a dropped element under the same names', () => {
      const { dropped } = parse(
        doc('<cbc:UUID schemeID="a" x:schemeID="b" zz:schemeID="c">1</cbc:UUID>').replace(
          '<Invoice ',
          '<Invoice xmlns:x="urn:x" ',
        ),
      );

      expect(dropped[0]?.attributes).toEqual({ schemeID: 'a', 'zz:schemeID': 'c' });
    });
  });

  it.each(['constructor', '__proto__', 'toString', 'hasOwnProperty'])(
    'reports the attribute %s like any other the syntax does not have',
    (name) => {
      const xml = (attribute: string): string =>
        doc(
          `<cbc:ID ${attribute}="a">1</cbc:ID><cbc:Note xmlns:x="urn:x" x:${attribute}="b">n</cbc:Note><cbc:UUID ${attribute}="c">2</cbc:UUID>`,
        ).replace('<Invoice ', `<Invoice ${attribute}="d" `);
      const result = parse(xml(name));
      // As long as the name, so that the locations are the same.
      const ordinary = 'u'.repeat(name.length);

      expect(JSON.stringify(result)).toBe(
        JSON.stringify(parse(xml(ordinary))).replaceAll(ordinary, name),
      );
      expect(result.droppedAttributes.map((attribute) => attribute.name)).toEqual([name, name]);
      expect(Object.entries(result.dropped[0]!.attributes)).toEqual([[name, 'c']]);
    },
  );

  it.each(['constructor', '__proto__', 'toString', 'hasOwnProperty'])(
    'reports the element %s like any other the syntax does not have',
    (name) => {
      const xml = (element: string): string =>
        doc(
          `<cbc:${element}/><cac:${element}><cbc:${element}>1</cbc:${element}></cac:${element}><${element}/><${element}:a xmlns:${element}="urn:x"/>`,
        );
      const ordinary = 'u'.repeat(name.length);

      expect(JSON.stringify(parse(xml(name)))).toBe(
        JSON.stringify(parse(xml(ordinary))).replaceAll(ordinary, name),
      );
    },
  );

  it('forbids the scheme identifier of a document reference that is not an invoiced object', () => {
    const reference = (typeCode: string): string =>
      `<cac:AdditionalDocumentReference><cbc:ID schemeID="ABZ">1</cbc:ID><cbc:DocumentTypeCode>${typeCode}</cbc:DocumentTypeCode></cac:AdditionalDocumentReference>`;

    expect(ids(parse(doc(reference('130'))).diagnostics)).toEqual([]);
    expect(ids(parse(doc(reference('916'))).diagnostics)).toEqual(['UBL-CR-665']);
  });

  it('caps how often a counted attribute may appear', () => {
    const means = (name: string): string =>
      `<cac:PaymentMeans><cbc:PaymentMeansCode name="${name}">30</cbc:PaymentMeansCode></cac:PaymentMeans>`;
    const result = parse(doc(means('a') + means('b')));

    expect(ids(result.diagnostics)).toEqual(['UBL-SR-46']);
    expect(only(result.diagnostics, 'UBL-SR-46')).toMatchObject({
      pathString: 'paymentMeans[1].paymentMeansCode.name',
      severity: 'fatal',
    });
  });
});

describe('documents the parser refuses', () => {
  it('wraps a syntax error, with the position it happened at', () => {
    expect(() => parse('<Invoice>')).toThrow(XmlSyntaxError);

    const error = thrown(() => parse('<a>\n<b></a>'));

    expect(error).toBeInstanceOf(XmlSyntaxError);
    expect(error).toMatchObject({ code: 'EINV-XML-SYNTAX', line: 2 });
    expect((error as XmlSyntaxError).cause).toBeInstanceOf(Error);
  });

  it('refuses a root element that is not a UBL invoice or credit note', () => {
    expect(() => parse(`<Order xmlns="${NS.invoice}"/>`)).toThrow(UnsupportedDocumentError);
    expect(() => parse('<Invoice/>')).toThrow(UnsupportedDocumentError);
    expect(thrown(() => parse('<Invoice/>'))).toMatchObject({
      namespace: '',
      rootName: 'Invoice',
    });
  });

  it('refuses the wrong kind at a kind-specific entry point', () => {
    expect(() => parseInvoice(doc('', 'CreditNote'))).toThrow(DocumentKindError);
    expect(() => parseCreditNote(doc(''))).toThrow(DocumentKindError);
    // The `kind` spelling, as the validator's DocumentKindError uses.
    expect(thrown(() => parseInvoice(doc('', 'CreditNote')))).toMatchObject({
      actual: 'CreditNote',
      expected: 'Invoice',
      message: 'Document kind mismatch: expected Invoice, found CreditNote.',
    });
    expect(thrown(() => parseCreditNote(doc('')))).toMatchObject({
      actual: 'Invoice',
      expected: 'CreditNote',
    });
  });

  it('parses elements nested as deep as the limit allows', () => {
    // The document element is the first level.
    const depth = MAX_DEPTH - 1;
    const xml = doc(`${'<cac:X>'.repeat(depth)}${'</cac:X>'.repeat(depth)}`);

    expect(report(xml)).toEqual([
      'EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/cac:X',
      `EINV-XML-EMPTY /ubl:Invoice/${'cac:X/'.repeat(depth - 1)}cac:X`,
    ]);
  });

  it('reads markup inside an entity value as part of the document type declaration', () => {
    const doctype = `<!DOCTYPE Invoice [<!ENTITY e "]>${'<a>'.repeat(MAX_DEPTH + 1)}">]>`;
    const xml = doc('<cbc:ID>1</cbc:ID>').replace('?>\n', `?>\n${doctype}\n`);

    expect(parse(xml).document.kind).toBe('Invoice');
  });

  it('counts an empty element at its own level', () => {
    const nested = (depth: number): string =>
      doc(`${'<cac:X>'.repeat(depth)}<cac:Y/>${'</cac:X>'.repeat(depth)}`);

    expect(() => parse(nested(MAX_DEPTH - 2))).not.toThrow();
    expect(thrown(() => parse(nested(MAX_DEPTH - 1)))).toMatchObject({
      code: 'EINV-XML-SYNTAX',
      column: 1 + '<cac:X>'.length * (MAX_DEPTH - 1),
      line: 3,
    });
  });

  it('refuses elements nested deeper than the limit as a syntax error, at the tag past it', () => {
    const depth = MAX_DEPTH;
    const xml = doc(`${'<cac:X>'.repeat(depth)}${'</cac:X>'.repeat(depth)}`);
    const error = thrown(() => parse(xml));

    expect(error).toBeInstanceOf(XmlSyntaxError);
    expect(error).toMatchObject({
      code: 'EINV-XML-SYNTAX',
      column: 1 + '<cac:X>'.length * (depth - 1),
      line: 3,
    });
    expect((error as XmlSyntaxError).message).toMatch(/\b1000\b.*\(line 3, column 6994\)/);
    expect((error as XmlSyntaxError).excerpt).toContain('<cac:X><cac:X>');
    expect((error as XmlSyntaxError).cause).toBeInstanceOf(XmlError);
    // A byte order mark shifts nothing.
    expect(thrown(() => parse(`\uFEFF${xml}`))).toMatchObject({ column: 6994, line: 3 });
  });

  it('refuses 20,000 nested elements with a syntax error, not a stack overflow', () => {
    const depth = 20_000;
    const xml = doc(`${'<cac:X>'.repeat(depth)}${'</cac:X>'.repeat(depth)}`);
    const error = thrown(() => parse(xml));

    expect(error).not.toBeInstanceOf(RangeError);
    expect(error).toBeInstanceOf(XmlSyntaxError);
    expect(() => parseInvoice(xml)).toThrow(XmlSyntaxError);
    expect(() => parseCreditNote(xml)).toThrow(XmlSyntaxError);
  });

  it('never expands an entity a document type declaration defines', () => {
    const xxe = `<?xml version="1.0"?><!DOCTYPE Invoice [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}"><cbc:ID>&xxe;</cbc:ID></Invoice>`;

    expect(() => parse(xxe)).toThrow(XmlSyntaxError);
  });

  it('ignores a document type declaration that defines nothing', () => {
    const declared = `<?xml version="1.0"?><!DOCTYPE Invoice><Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}"><cbc:ID>1</cbc:ID></Invoice>`;

    expect((parse(declared).document as UncheckedInvoice).id).toBe('1');
  });
});

describe('source positions', () => {
  it('reports the same positions with and without a byte order mark', () => {
    const xml = doc('<cbc:Nonsense/>');
    const marked = '﻿' + xml;

    expect(marked.codePointAt(0)).toBe(0xfeff);
    expect(parse(marked).diagnostics[0]?.location).toEqual(parse(xml).diagnostics[0]?.location);
  });

  it('counts a CRLF pair as one line break', () => {
    const result = parse(doc('<cbc:UUID>x</cbc:UUID>').replaceAll('\n', '\r\n'));

    expect(only(result.diagnostics, 'UBL-CR-005').location).toMatchObject({ column: 1, line: 3 });
  });
});

describe('parseInvoice and parseCreditNote', () => {
  it('narrow the document to the kind they were asked for', () => {
    expect(parseInvoice(doc('<cbc:ID>1</cbc:ID>')).document).toEqual({
      id: '1',
      kind: 'Invoice',
    });
    expect(parseCreditNote(doc('<cbc:ID>1</cbc:ID>', 'CreditNote')).document).toEqual({
      id: '1',
      kind: 'CreditNote',
    });
  });

  it('report ok only when nothing fatal was found', () => {
    expect(parseInvoice(doc('<cbc:UUID>x</cbc:UUID>')).ok).toBe(true);
    expect(parseInvoice(doc('<cbc:Nonsense/>')).ok).toBe(false);
  });
});
