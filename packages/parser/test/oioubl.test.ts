/**
 * `parse()` of `@einvoice-ts/parser/oioubl`: the UBL 2.1 structure step's issues, the view it
 * reads, and where it places each node. That the issues fall exactly where xmllint rejects a
 * document is `structure-xmllint.test.ts`'s, over the same cases. Needs `pnpm spec:fetch`.
 */
import { NS, UnsupportedDocumentError, XmlSyntaxError } from '@einvoice-ts/core';
import { parse } from '@einvoice-ts/parser/oioubl';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

import type { UblReading } from '../../core/src/ubl/parsed.ts';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';
import { READING } from '../src/oioubl/reading.ts';
import { stylesheetLocation } from '../src/oioubl/structure.ts';
import { parseTree } from '../src/tree.ts';
import { STRUCTURE_CASES } from './structure-cases.ts';

/** The invoice example of the pinned OIOUBL release. */
const INVOICE = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml');

/**
 * What `parse()` read a document from, which it keeps for `validateParsed()`.
 *
 * @param xml - The document.
 * @returns The tree and where each node of it is.
 */
function readingOf(xml: string): UblReading {
  return Reflect.get(parse(xml), READING) as UblReading;
}

/**
 * A document with notes added after its `cbc:InvoiceTypeCode`, where UBL 2.1 puts them.
 *
 * @param xml - The invoice.
 * @param count - How many notes.
 * @returns The invoice.
 */
function withNotes(xml: string, count: number): string {
  const at = xml.indexOf('</cbc:InvoiceTypeCode>') + '</cbc:InvoiceTypeCode>'.length;
  return `${xml.slice(0, at)}${'<cbc:Note>n</cbc:Note>'.repeat(count)}${xml.slice(at)}`;
}

/**
 * A UBL 2.1 invoice whose line holds sub-lines nested to a depth, the innermost holding what is
 * given; valid when that is.
 *
 * @param depth - How many `cac:SubInvoiceLine` are nested.
 * @param inner - What the innermost holds after its `cbc:ID`.
 * @returns The invoice.
 */
function nested(depth: number, inner: string): string {
  const line = (content: string, sub: string): string =>
    `<cbc:ID>1</cbc:ID>${content}<cbc:LineExtensionAmount currencyID="DKK">1</cbc:LineExtensionAmount><cac:Item/>${sub}`;
  let sub = '';
  for (let level = 0; level < depth; level += 1) {
    sub = `<cac:SubInvoiceLine>${line(level === 0 ? inner : '', sub)}</cac:SubInvoiceLine>`;
  }
  return `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"><cbc:ID>1</cbc:ID><cbc:IssueDate>2020-01-01</cbc:IssueDate><cac:AccountingSupplierParty/><cac:AccountingCustomerParty/><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="DKK">1</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine>${line('', sub)}</cac:InvoiceLine></Invoice>`;
}

/**
 * The invoice example with an extension whose content is one element of a name, holding what is
 * given.
 *
 * @param name - The local name of the element.
 * @param inner - What it holds.
 * @returns The invoice.
 */
function extended(name: string, inner: string): string {
  return INVOICE.replace(
    '<cbc:UBLVersionID>',
    `<ext:UBLExtensions xmlns:ext="${EXT}"><ext:UBLExtension><ext:ExtensionContent><x:${name} xmlns:x="urn:x">${inner}</x:${name}></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions><cbc:UBLVersionID>`,
  );
}

/** The namespace of UBL's extension elements. */
const EXT = 'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2';

/**
 * Collects garbage; the flag that exposes it is set where the tests run, not in the code tested.
 */
const collect = (() => {
  setFlagsFromString('--expose-gc');
  return runInNewContext('gc') as () => void;
})();

/**
 * The heap `parse()`'s result holds once garbage is collected.
 *
 * @param xml - The document.
 * @returns The megabytes held, and how many issues the result has.
 */
function heldBy(xml: string): { issues: number; megabytes: number } {
  collect();
  const before = process.memoryUsage().heapUsed;
  const result = parse(xml);
  collect();
  const megabytes = (process.memoryUsage().heapUsed - before) / 1_048_576;
  return { issues: result.issues.length, megabytes };
}

describe('parse', () => {
  it.each(listSpecFiles('oioubl', 'Eksempelfiler/*.xml'))(
    'reads the OIOUBL 2.1 example %s as valid UBL 2.1',
    (path) => {
      const result = parse(readSpecFile('oioubl', path));

      expect(result.issues).toEqual([]);
      expect(result.ok).toBe(true);
      expect(result.document.kind).toBe(path.includes('CreditNote') ? 'CreditNote' : 'Invoice');
    },
  );

  it.each(STRUCTURE_CASES.map((entry) => [entry.name, entry] as const))(
    'reports what UBL 2.1 rejects in %s',
    (_name, { issues, xml }) => {
      const result = parse(xml);

      expect(result.issues.map((issue) => `${issue.id} ${issue.xpath}`)).toEqual(issues);
      expect(result.ok).toBe(issues.length === 0);
    },
  );

  it('reports each issue as a fatal structure issue, with its message, data, path and location', () => {
    const xml = INVOICE.replace(
      '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
      '<cbc:PayableAmount currencyID="DKK" foo="1">6312.50</cbc:PayableAmount><cbc:PayableAmount currencyID="DKK">1e2</cbc:PayableAmount>',
    );
    const line = (text: string) => xml.slice(0, xml.indexOf(text)).split('\n').length;

    expect(parse(xml).issues).toEqual([
      {
        data: { attribute: 'foo', element: 'cbc:PayableAmount' },
        family: 'xml',
        id: 'EINV-XML-UNKNOWN-ATTRIBUTE',
        location: {
          column: 9,
          line: line('<cbc:PayableAmount'),
          offset: xml.indexOf('<cbc:PayableAmount'),
        },
        message: 'Attribute foo of cbc:PayableAmount is not part of UBL 2.1.',
        path: ['legalMonetaryTotal', 'payableAmount'],
        pathString: 'legalMonetaryTotal.payableAmount',
        severity: 'fatal',
        source: 'structure',
        xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]/@foo',
      },
      expect.objectContaining({
        data: { element: 'cbc:PayableAmount', max: '1' },
        id: 'EINV-XML-CARDINALITY',
        message: 'Element cbc:PayableAmount may appear at most once in cac:LegalMonetaryTotal.',
        path: ['legalMonetaryTotal', 'payableAmount'],
        xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[2]',
      }),
      expect.objectContaining({
        data: { expected: 'xs:decimal', value: '1e2' },
        family: 'xsd',
        id: 'EINV-XSD-LEXICAL',
        message: 'cbc:PayableAmount value `1e2` is not in the lexical space of xs:decimal.',
        xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[2]',
      }),
    ]);
  });

  it('names an element outside the UBL namespaces by its expanded name', () => {
    const [issue] = parse(
      INVOICE.replace(
        '<cbc:ID>A00095678</cbc:ID>',
        '<cbc:ID>A00095678</cbc:ID><x:Foo xmlns:x="urn:x"/>',
      ),
    ).issues;

    expect(issue?.message).toBe('Element Q{urn:x}Foo is not part of UBL 2.1 in ubl:Invoice.');
  });

  it('reads the document whole into the UBL 2.1 view, lists where UBL 2.1 repeats', () => {
    const { document } = parse(INVOICE);

    expect(document.kind === 'Invoice' && document.paymentTerms).toEqual([
      {
        amount: { currencyId: 'DKK', value: '6312.50' },
        id: { value: '1' },
        paymentMeansId: [{ value: '1' }],
      },
    ]);
    expect(document.kind === 'Invoice' && document.legalMonetaryTotal?.payableAmount).toEqual({
      currencyId: 'DKK',
      value: '6312.50',
    });
    expect(document.kind === 'Invoice' && document.invoiceLine?.length).toBe(2);
  });

  it('keeps the first occurrence of an element UBL 2.1 has once, and leaves out what it does not define', () => {
    const xml = INVOICE.replace(
      '<cbc:IssueDate>2005-11-20</cbc:IssueDate>',
      '<cbc:IssueDate>2005-11-20</cbc:IssueDate><cbc:IssueDate>2005-11-21</cbc:IssueDate><cbc:Foo>1</cbc:Foo>',
    );
    const { document } = parse(xml);

    expect(document.kind === 'Invoice' && document.issueDate).toBe('2005-11-20');
    expect(Object.keys(document)).not.toContain('foo');
  });

  it('leaves the extension out of the view', () => {
    const { document } = parse(
      readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_UBLExtensions_v2p2.xml'),
    );

    expect(Object.keys(document)).not.toContain('ublExtensions');
    expect(Object.keys(document)[0]).toBe('kind');
  });

  it('returns plain data, which JSON and structured cloning keep whole', () => {
    const result = parse(INVOICE.replace('</cbc:ID>', '</cbc:ID><cbc:Foo/>'));
    const plain = { document: result.document, issues: result.issues, ok: result.ok };

    expect(Object.keys(result).sort()).toEqual(['document', 'issues', 'ok']);
    expect(JSON.parse(JSON.stringify(result))).toEqual(JSON.parse(JSON.stringify(plain)));
    expect(structuredClone(result)).toEqual(plain);
    expect(Object.getOwnPropertySymbols(result)).toEqual([READING]);
    expect(Object.getOwnPropertyDescriptor(result, READING)).toMatchObject({
      enumerable: false,
      writable: false,
    });
  });

  it('places each node: its element’s location, model path and stylesheet XPath', () => {
    const xml = INVOICE.replace(
      '<cbc:ID>A00095678</cbc:ID>',
      '<cbc:ID>A00095678</cbc:ID><cbc:Foo><cbc:Bar/></cbc:Foo>',
    );
    const { place, tree } = readingOf(xml);
    const elements = (node: { readonly children: readonly unknown[] }) =>
      node.children.filter(
        (child): child is (typeof tree)['root'] => (child as { kind?: string }).kind === 'element',
      );
    const [, , , , foo] = elements(tree.root);
    const line = elements(tree.root).find((element) => element.local === 'InvoiceLine');
    const quantity = line === undefined ? undefined : elements(line)[1];
    const unit = quantity?.attributes[0];
    const text = quantity?.children[0];
    const bar = foo === undefined ? undefined : elements(foo)[0];

    expect(place(tree.root)).toEqual({
      location: {
        column: 1,
        line: xml.slice(0, xml.indexOf('<Invoice')).split('\n').length,
        offset: xml.indexOf('<Invoice'),
      },
      path: [],
      pathString: '',
      xpath: '/Invoice[1]',
    });
    expect(place(tree.document)).toMatchObject({ path: [], xpath: '' });
    expect(quantity && place(quantity)).toMatchObject({
      path: ['invoiceLine', 0, 'invoicedQuantity'],
      pathString: 'invoiceLine[0].invoicedQuantity',
      xpath: '/Invoice[1]/cac:InvoiceLine[1]/cbc:InvoicedQuantity[1]',
    });
    expect(unit && place(unit)).toEqual(quantity && place(quantity));
    expect(text && place(text)).toEqual(
      quantity && { ...place(quantity), xpath: place(quantity).xpath },
    );
    expect(bar && place(bar)).toMatchObject({
      path: [],
      xpath: '/Invoice[1]/cbc:Foo[1]/cbc:Bar[1]',
    });
  });

  it('places a comment before the document element at the document element', () => {
    const { place, tree } = readingOf(`<!-- c -->${INVOICE.replace(/^<\?xml[^>]*>\s*/u, '')}`);
    const [comment] = tree.document.children;

    expect(comment && place(comment)).toMatchObject({ path: [], xpath: '' });
    expect(comment && place(comment).location).toEqual(place(tree.root).location);
  });

  it('places the content of an extension at the document', () => {
    const { place, tree } = readingOf(
      readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_UBLExtensions_v2p2.xml'),
    );
    let deepest = tree.root;
    for (
      let next = deepest.children.find((child) => child.kind === 'element');
      next?.kind === 'element';
      next = next.children.find((child) => child.kind === 'element')
    ) {
      deepest = next;
    }

    expect(place(deepest).path).toEqual([]);
    expect(place(deepest).xpath).toMatch(/^\/Invoice\[1\]\/ext:UBLExtensions\[1\]\//u);
  });

  it.each([
    ['unknown elements', '<cbc:Bogus/>', 'EINV-XML-UNKNOWN-ELEMENT /Invoice[1]/cbc:Bogus[80000]'],
    [
      'notes with an unknown attribute',
      '<cbc:Note x="1">n</cbc:Note>',
      'EINV-XML-UNKNOWN-ATTRIBUTE /Invoice[1]/cbc:Note[80000]/@x',
    ],
  ])('reports 80,000 sibling %s in linear time', { timeout: 60_000 }, (_what, sibling, last) => {
    const xml = INVOICE.replace(
      '<cbc:DocumentCurrencyCode>',
      `${sibling.repeat(80_000)}<cbc:DocumentCurrencyCode>`,
    );
    const start = performance.now();
    const { issues } = parse(xml);

    // Counting the preceding siblings for every issue took 13 s to 19 s here.
    expect(performance.now() - start).toBeLessThan(10_000);
    expect(issues).toHaveLength(80_000);
    expect(`${issues.at(-1)?.id ?? ''} ${issues.at(-1)?.xpath ?? ''}`).toBe(last);
  });

  it('reads a credit note, a byte order mark and all', () => {
    const creditNote = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml');

    expect(parse(`﻿${creditNote}`).document.kind).toBe('CreditNote');
  });

  it('throws on XML that is not well-formed', () => {
    expect(() => parse('<Invoice>')).toThrow(XmlSyntaxError);
  });

  it.each([
    ['an undeclared prefix on an element', '<y:Foo/>', 'The prefix y of y:Foo is not declared.'],
    [
      'an undeclared prefix on an attribute',
      '<cbc:Note y:a="1">n</cbc:Note>',
      'The prefix y of y:a is not declared.',
    ],
    [
      'the xmlns prefix on an element',
      '<xmlns:Foo/>',
      'The prefix xmlns of xmlns:Foo is not declared.',
    ],
    [
      'a prefix declared empty',
      '<cbc:Note xmlns:z="">n</cbc:Note>',
      'xmlns:z declares the prefix z with no namespace.',
    ],
    [
      'the xml prefix bound elsewhere',
      '<cbc:Note xmlns:xml="urn:x">n</cbc:Note>',
      'xmlns:xml binds the prefix xml to another namespace than its own.',
    ],
    [
      'another prefix bound to the xml namespace',
      '<cbc:Note xmlns:z="http://www.w3.org/XML/1998/namespace">n</cbc:Note>',
      'xmlns:z binds the namespace of the prefix xml to another prefix.',
    ],
    [
      'the default namespace bound to the xml namespace',
      '<cbc:Note xmlns="http://www.w3.org/XML/1998/namespace">n</cbc:Note>',
      'xmlns binds the namespace of the prefix xml to another prefix.',
    ],
    [
      'the xmlns prefix declared',
      '<cbc:Note xmlns:xmlns="urn:x">n</cbc:Note>',
      'xmlns:xmlns declares the prefix xmlns, which is reserved.',
    ],
    [
      'a prefix bound to the xmlns namespace',
      '<cbc:Note xmlns:z="http://www.w3.org/2000/xmlns/">n</cbc:Note>',
      'xmlns:z binds the namespace reserved for xmlns.',
    ],
    [
      'two attributes of one expanded name',
      '<cbc:Note xmlns:a="urn:a" xmlns:b="urn:a" a:x="1" b:x="2">n</cbc:Note>',
      'b:x is a second attribute {urn:a}x of cbc:Note.',
    ],
    ['a name with two colons', '<a:b:c xmlns:a="urn:a"/>', 'a:b:c is not a qualified name.'],
    ['a name with an empty prefix', '<:c/>', ':c is not a qualified name.'],
    ['a name with an empty local part', '<a: xmlns:a="urn:a"/>', 'a: is not a qualified name.'],
    [
      'a local part starting with a digit',
      '<a:1b xmlns:a="urn:a"/>',
      'a:1b is not a qualified name.',
    ],
    [
      'an attribute name with an empty prefix',
      '<cbc:Note :a="1">n</cbc:Note>',
      ':a is not a qualified name.',
    ],
    [
      'a declaration with two colons',
      '<cbc:Note xmlns:a:b="urn:a">n</cbc:Note>',
      'xmlns:a:b is not a qualified name.',
    ],
    [
      'a declaration of an empty prefix',
      '<cbc:Note xmlns:="urn:a">n</cbc:Note>',
      'xmlns: is not a qualified name.',
    ],
    ['an undeclared prefix inside an extension', '', 'The prefix y of y:Bar is not declared.'],
  ])('throws on XML that is not namespace-well-formed: %s', (_what, element, message) => {
    const xml =
      element === ''
        ? readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_UBLExtensions_v2p2.xml').replace(
            /<ext:ExtensionContent>/u,
            '<ext:ExtensionContent><x:Foo xmlns:x="urn:x"><y:Bar/></x:Foo>',
          )
        : INVOICE.replace('<cbc:ID>A00095678</cbc:ID>', `<cbc:ID>A00095678</cbc:ID>${element}`);

    expect(() => parse(xml)).toThrow(XmlSyntaxError);
    expect(() => parse(xml)).toThrow(message);
  });

  it('places a namespace error at its element, as the parser places a syntax error', () => {
    const xml = INVOICE.replace('<cbc:ID>A00095678</cbc:ID>', '<cbc:ID>A00095678</cbc:ID><y:Foo/>');
    const offset = xml.indexOf('<y:Foo/>');
    const line = xml.slice(0, offset).split('\n').length;
    const column = offset - xml.lastIndexOf('\n', offset - 1);

    expect(() => parse(xml)).toThrow(
      expect.objectContaining({
        code: 'EINV-XML-SYNTAX',
        column,
        excerpt: expect.stringContaining('<y:Foo/>') as string,
        line,
        message: `The prefix y of y:Foo is not declared. (line ${String(line)}, column ${String(column)})`,
      }) as Error,
    );
  });

  it('places a namespace error on the last line', () => {
    expect(() => parse(`<Invoice xmlns="${NS.invoice}" xmlns:z=""/>`)).toThrow(
      expect.objectContaining({
        column: 1,
        excerpt: `<Invoice xmlns="${NS.invoice}" xmlns:z=""/>`,
        line: 1,
      }) as Error,
    );
  });

  it('reads the namespace declarations XML allows', () => {
    const xml = INVOICE.replace(
      '<cbc:ID>A00095678</cbc:ID>',
      '<cbc:ID xmlns:xml="http://www.w3.org/XML/1998/namespace" xmlns:a="urn:a" xmlns:b="urn:a" a:x="1" x="2">A00095678</cbc:ID>',
    );

    expect(parse(xml).issues.map((issue) => `${issue.id} ${issue.xpath}`)).toEqual([
      'EINV-XML-UNKNOWN-ATTRIBUTE /Invoice[1]/cbc:ID[1]/@a:x',
      'EINV-XML-UNKNOWN-ATTRIBUTE /Invoice[1]/cbc:ID[1]/@x',
    ]);
  });

  it('does not check what the signature schemas declare in an extension, the documented gap', () => {
    const ds = 'xmlns:ds="http://www.w3.org/2000/09/xmldsig#"';
    const sig =
      'xmlns:sig="urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2"';
    const contents = [
      `<ds:Signature ${ds}/>`,
      `<x:Foo xmlns:x="urn:x" ${ds}><ds:Signature><ds:Bogus/></ds:Signature></x:Foo>`,
      `<sig:UBLDocumentSignatures ${sig}><x:y xmlns:x="urn:x"/></sig:UBLDocumentSignatures>`,
    ];

    expect(
      contents.map(
        (content) =>
          parse(
            INVOICE.replace(
              '<cbc:UBLVersionID>',
              `<ext:UBLExtensions xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"><ext:UBLExtension><ext:ExtensionContent>${content}</ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions><cbc:UBLVersionID>`,
            ),
          ).issues,
      ),
    ).toEqual([[], [], []]);
  });

  // An argument spread of an element's children overflowed V8's stack at about 124,000 of them,
  // and at about 60,000 under 990 levels of nesting, where the recursion shares the stack.
  it.each([
    ['400,000 notes in the document element', withNotes(INVOICE, 400_000)],
    [
      '130,000 comments in the document element',
      INVOICE.replace('<cbc:UBLVersionID>', `${'<!--c-->'.repeat(130_000)}<cbc:UBLVersionID>`),
    ],
    ['100,000 notes under 990 nested lines', nested(990, '<cbc:Note>n</cbc:Note>'.repeat(100_000))],
  ])('reads %s without overflowing the stack', { timeout: 60_000 }, (_what, xml) => {
    const result = parse(xml);

    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  // Each issue's XPath was written from the document element, its model path rendered whole, and
  // each element the view holds copied its parent's model path: a 578 KB valid invoice held
  // 524 MB, and 618 KB of unknown elements 990 levels down ran the heap out.
  it.each([
    [
      '20,000 notes and 5,000 unknown elements 990 levels down',
      nested(990, `${'<cbc:Note>n</cbc:Note>'.repeat(20_000)}${'<cbc:Bogus/>'.repeat(5000)}`),
      nested(2, `${'<cbc:Note>n</cbc:Note>'.repeat(20_000)}${'<cbc:Bogus/>'.repeat(5000)}`),
    ],
    [
      '2,000 invalid dates in an extension element of a 100,000-character name',
      extended('A'.repeat(100_000), '<cbc:IssueDate>bad</cbc:IssueDate>'.repeat(2000)),
      extended('A', '<cbc:IssueDate>bad</cbc:IssueDate>'.repeat(2000)),
    ],
  ])(
    'holds memory in proportion to the document with %s, not to its issues times their depth',
    { timeout: 60_000 },
    (_what, deep, shallow) => {
      const near = heldBy(shallow);
      const far = heldBy(deep);

      expect(far.issues).toBe(near.issues);
      expect(far.megabytes).toBeLessThan(2 * near.megabytes + 3 * (deep.length / 1_048_576) + 16);
    },
  );

  it('throws on a document element that is not a UBL Invoice or CreditNote', () => {
    expect(() => parse(`<Order xmlns="${NS.invoice}"/>`)).toThrow(UnsupportedDocumentError);
    expect(() => parse('<Invoice xmlns="urn:x"/>')).toThrow(UnsupportedDocumentError);
    expect(() => parse(`<Invoice xmlns="${NS.creditNote}"/>`)).toThrow(UnsupportedDocumentError);
  });
});

describe('stylesheetLocation', () => {
  it('locates a node at its element ancestors, as the compiled stylesheets do', () => {
    const { document, root } = parseTree('<a><b/><c x="1"/><c/></a>');
    const [, c1, c2] = root.children;

    expect([
      stylesheetLocation(document),
      stylesheetLocation(root),
      c1 && stylesheetLocation(c1),
      c2 && stylesheetLocation(c2),
    ]).toEqual(['', '/a[1]', '/a[1]/c[1]', '/a[1]/c[2]']);
    expect(
      c1?.kind === 'element' && c1.attributes[0] ? stylesheetLocation(c1.attributes[0]) : '',
    ).toBe('/a[1]/c[1]');
  });
});
