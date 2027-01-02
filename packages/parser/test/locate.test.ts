import type { IssueLocation } from '@einvoice-ts/core';

import { NS } from '@einvoice-ts/core';
import { parseXml } from '@rgrove/parse-xml';
import { describe, expect, it } from 'vitest';

import { readSpecFile } from '../../../scripts/lib/spec-files.ts';
import { createLocator } from '../src/locations.ts';
import { mapDocument } from '../src/mapper.ts';
import { childScope, ROOT_SCOPE } from '../src/namespaces.ts';
import { parse, parseCreditNote, parseInvoice } from '../src/parse.ts';

const BASE = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
const GREEK = readSpecFile('peppol-bis', 'rules/national-examples/GR/GR-base-example-correct.xml');
const NORWEGIAN = readSpecFile('peppol-bis', 'rules/national-examples/NO/Norwegian-example-1.xml');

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

/**
 * Where a piece of text occurs, counted without the parser: the line is one more than the line
 * feeds before it, the column one more than the characters since the last of them.
 *
 * @param xml - The document, with `\n` line breaks.
 * @param needle - The text; it must occur.
 * @param occurrence - Which occurrence, from 1.
 * @returns Its position.
 */
function positionOf(xml: string, needle: string, occurrence = 1): IssueLocation {
  let offset = -1;
  for (let seen = 0; seen < occurrence; seen += 1) {
    offset = xml.indexOf(needle, offset + 1);
    if (offset === -1) {
      throw new Error(`\`${needle}\` does not occur ${String(occurrence)} time(s).`);
    }
  }
  const before = xml.slice(0, offset);
  return {
    column: offset - (before.lastIndexOf('\n') + 1) + 1,
    line: before.split('\n').length,
    offset,
  };
}

describe('ParseResult.locate on the official base example', () => {
  const { locate } = parse(BASE);

  it('resolves an element to where its start tag begins', () => {
    expect(locate('/ubl:Invoice/cbc:IssueDate')).toEqual(positionOf(BASE, '<cbc:IssueDate>'));
    expect(locate('/ubl:Invoice/cbc:IssueDate')).toMatchObject({ column: 5, line: 8 });
    expect(locate('/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount')).toEqual(
      positionOf(BASE, '<cbc:PayableAmount'),
    );
  });

  it('resolves the document element', () => {
    expect(locate('/ubl:Invoice')).toEqual(positionOf(BASE, '<Invoice'));
  });

  it('resolves a repeated element by its position', () => {
    expect(locate('/ubl:Invoice/cac:InvoiceLine[2]/cac:Item/cbc:Name')).toEqual(
      positionOf(BASE, '<cbc:Name>item name 2</cbc:Name>'),
    );
  });

  it('treats an omitted [1] as [1], wherever the step is', () => {
    const first = positionOf(BASE, '<cbc:Name>item name</cbc:Name>');

    expect(locate('/ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cbc:Name')).toEqual(first);
    expect(locate('/ubl:Invoice/cac:InvoiceLine/cac:Item/cbc:Name')).toEqual(first);
    expect(locate('/ubl:Invoice[1]/cac:InvoiceLine[1]/cac:Item[1]/cbc:Name[1]')).toEqual(first);
    expect(locate('/ubl:Invoice/cbc:IssueDate[1]')).toEqual(locate('/ubl:Invoice/cbc:IssueDate'));
  });

  it('resolves an attribute to the element that carries it', () => {
    expect(locate('/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount/@currencyID')).toEqual(
      positionOf(BASE, '<cbc:PayableAmount'),
    );
  });

  it.each([
    ['an element the document does not have', '/ubl:Invoice/cbc:TaxPointDate'],
    ['a position past the last occurrence', '/ubl:Invoice/cbc:IssueDate[2]'],
    ['a line the document does not have', '/ubl:Invoice/cac:InvoiceLine[3]'],
    ['the other document element', '/ubl:CreditNote/cbc:IssueDate'],
    ['a relative path', 'cbc:IssueDate'],
    ['an attribute step that is not the last', '/ubl:Invoice/@id/cbc:IssueDate'],
    ['the empty string', ''],
    ['an attribute of no element', '/@id'],
    ['a descendant path', '//cbc:IssueDate'],
  ])('returns undefined for %s', (_, xpath) => {
    expect(locate(xpath)).toBeUndefined();
  });
});

describe('ParseResult.locate', () => {
  it('tells [1] from [10] and [11]', () => {
    const line = (id: number): string =>
      `<cac:InvoiceLine><cbc:ID>${String(id)}</cbc:ID></cac:InvoiceLine>`;
    const xml = doc(Array.from({ length: 11 }, (_, index) => line(index + 1)).join('\n'));
    const { locate } = parse(xml);

    expect(locate('/ubl:Invoice/cac:InvoiceLine[1]/cbc:ID')).toEqual(positionOf(xml, '<cbc:ID>1<'));
    expect(locate('/ubl:Invoice/cac:InvoiceLine[10]/cbc:ID')).toEqual(
      positionOf(xml, '<cbc:ID>10<'),
    );
    expect(locate('/ubl:Invoice/cac:InvoiceLine[11]')).toEqual(
      positionOf(xml, '<cac:InvoiceLine>', 11),
    );
  });

  it("resolves every diagnostic's XPath to the diagnostic's own location", () => {
    const dropped = doc(
      [
        '<cbc:ID>1</cbc:ID>',
        '<cbc:IssueDate>2026-09-10</cbc:IssueDate>',
        '<cbc:DueDate>2026-10-10</cbc:DueDate>',
        '<cbc:DueDate/>',
        '<cac:Foo><cbc:Bar/><cac:Baz><cbc:QuxAmount currencyID="EUR" schemeID="x">1.001</cbc:QuxAmount></cac:Baz></cac:Foo>',
        '<cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:Note/></cac:InvoiceLine>',
      ].join('\n'),
    );

    for (const xml of [dropped, GREEK, NORWEGIAN]) {
      const { diagnostics, locate } = parse(xml);
      // Mixed content is reported at the text, not at the element its XPath names.
      const located = diagnostics.filter((issue) => issue.id !== 'EINV-XML-MIXED-CONTENT');

      expect(located.length).toBeGreaterThan(0);
      expect(located.map((issue) => locate(issue.xpath))).toEqual(
        located.map((issue) => issue.location),
      );
    }
  });

  it('resolves the second occurrence of a single element, which the model drops', () => {
    const xml = doc(
      '<cbc:ID>1</cbc:ID>\n<cbc:DueDate>2026-10-10</cbc:DueDate>\n<cbc:DueDate>2026-10-11</cbc:DueDate>',
    );
    const { locate } = parse(xml);

    expect(locate('/ubl:Invoice/cbc:DueDate')).toEqual(positionOf(xml, '<cbc:DueDate>'));
    expect(locate('/ubl:Invoice/cbc:DueDate[2]')).toEqual(positionOf(xml, '<cbc:DueDate>', 2));
  });

  it('tells a foreign element its prefix spells like a UBL one from the UBL element', () => {
    const foreign = (element: string): string =>
      `<cbc:${element} xmlns:cbc="urn:x">foreign</cbc:${element}>`;
    const single = doc(`${foreign('IssueDate')}\n<cbc:IssueDate>2026-09-10</cbc:IssueDate>`);
    const repeated = doc(
      '<cac:InvoiceLine xmlns:cac="urn:x"><cbc:ID>foreign</cbc:ID></cac:InvoiceLine>\n<cac:InvoiceLine><cbc:ID>1</cbc:ID></cac:InvoiceLine>',
    );

    expect(parse(single).locate('/ubl:Invoice/cbc:IssueDate')).toEqual(
      positionOf(single, '<cbc:IssueDate>2026'),
    );
    expect(parse(single).locate('/ubl:Invoice/Q{urn:x}IssueDate')).toEqual(
      positionOf(single, '<cbc:IssueDate xmlns'),
    );
    expect(parse(repeated).locate('/ubl:Invoice/cac:InvoiceLine/cbc:ID')).toEqual(
      positionOf(repeated, '<cbc:ID>1<'),
    );
    expect(parse(repeated).locate('/ubl:Invoice/Q{urn:x}InvoiceLine/cbc:ID')).toEqual(
      positionOf(repeated, '<cbc:ID>foreign<'),
    );
  });

  it('resolves foreign elements of the same name by namespace, a URI with slashes included', () => {
    const xml = doc(
      '<x:Foo xmlns:x="urn:a"/>\n<x:Foo xmlns:x="http://example.test/a/@b"><x:Bar z="1"/></x:Foo>\n<y:Foo xmlns:y="urn:a"/>',
    );
    const { locate } = parse(xml);

    expect(locate('/ubl:Invoice/Q{urn:a}Foo')).toEqual(positionOf(xml, '<x:Foo'));
    expect(locate('/ubl:Invoice/Q{urn:a}Foo[2]')).toEqual(positionOf(xml, '<y:Foo'));
    expect(locate('/ubl:Invoice/Q{http://example.test/a/@b}Foo')).toEqual(
      positionOf(xml, '<x:Foo', 2),
    );
    expect(
      locate('/ubl:Invoice/Q{http://example.test/a/@b}Foo/Q{http://example.test/a/@b}Bar/@z'),
    ).toEqual(positionOf(xml, '<x:Bar'));
    expect(
      locate('/ubl:Invoice/Q{http://example.test/a/@b}Foo/@Q{http://example.test/a/@b}z'),
    ).toEqual(positionOf(xml, '<x:Foo', 2));
    expect(locate('/ubl:Invoice/x:Foo')).toBeUndefined();
  });

  it('never lets a dropped element shadow a held one, whatever names the document uses', () => {
    const xml = doc(
      '<q:cbc:Note>x</q:cbc:Note>\n<cbc:Note/>\n<Foo/>\n<cn:Foo xmlns:cn="' + NS.creditNote + '"/>',
    );
    const { locate } = parse(xml);

    expect(locate('/ubl:Invoice/cbc:Note')).toEqual(positionOf(xml, '<cbc:Note/>'));
    expect(locate('/ubl:Invoice/Q{}cbc:Note')).toEqual(positionOf(xml, '<q:cbc:Note>'));
    expect(locate(`/ubl:Invoice/Q{${NS.invoice}}Foo`)).toEqual(positionOf(xml, '<Foo/>'));
    expect(locate(`/ubl:Invoice/Q{${NS.creditNote}}Foo`)).toEqual(positionOf(xml, '<cn:Foo'));
  });

  it('spells the steps with the canonical prefixes, whatever prefixes the document uses', () => {
    const prefixed = BASE.replaceAll('xmlns:cac=', 'xmlns:a=')
      .replaceAll('xmlns:cbc=', 'xmlns:b=')
      .replaceAll('cac:', 'a:')
      .replaceAll('cbc:', 'b:');

    expect(prefixed).not.toMatch(/(?:cac|cbc)[:=]/);
    expect(parse(prefixed).diagnostics).toEqual([]);
    expect(parse(prefixed).locate('/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount')).toEqual(
      positionOf(prefixed, '<b:PayableAmount'),
    );
    expect(
      parse(prefixed).locate('/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount'),
    ).toMatchObject({ column: 9, line: 144 });
  });

  it('resolves an element written in a default namespace', () => {
    const xml = BASE.replace(
      '<cbc:IssueDate>2017-11-13</cbc:IssueDate>',
      `<IssueDate xmlns="${NS.cbc}">2017-11-13</IssueDate>`,
    );

    expect(parse(xml).locate('/ubl:Invoice/cbc:IssueDate')).toEqual(positionOf(xml, '<IssueDate'));
    expect(parse(xml).locate('/ubl:Invoice/cbc:IssueDate')).toMatchObject({ column: 5, line: 8 });
  });

  it('resolves the deepest element of a subtree the model drops, at the depth limit', () => {
    // The document element and cac:Foo are the first two levels.
    const depth = MAX_DEPTH - 2;
    const xml = doc(`<cac:Foo>${'<cbc:X>'.repeat(depth)}${'</cbc:X>'.repeat(depth)}</cac:Foo>`);
    const { diagnostics, locate } = parse(xml);
    const deepest = `/ubl:Invoice/cac:Foo${'/cbc:X'.repeat(depth)}`;

    expect(locate(deepest)).toEqual(positionOf(xml, '<cbc:X></cbc:X>'));
    expect(locate(`${deepest}/cbc:X`)).toBeUndefined();
    expect(diagnostics.find((issue) => issue.xpath === deepest)?.location).toEqual(locate(deepest));
  });

  it('records no XPath for the index, only qualified names, however deep the walk goes', () => {
    // The regression guard for the cost of `locate`: a record that carried an element's XPath,
    // or any path built from its parent's, made the first call quadratic in time and memory on
    // deep subtrees the model drops (1.5 MB of nesting, +250 MB).
    const depth = 2000;
    const xml = doc(`<cac:Foo>${'<cbc:X>'.repeat(depth)}${'</cbc:X>'.repeat(depth)}</cac:Foo>`);
    const root = parseXml(xml, { includeOffsets: true, maxElementDepth: Infinity }).root!;
    const { starts } = mapDocument(
      root,
      childScope(ROOT_SCOPE, root.attributes),
      'Invoice',
      createLocator(xml),
    );
    const strings = starts.flatMap((record) =>
      record.filter((field): field is string => typeof field === 'string'),
    );

    expect(starts).toHaveLength(depth + 2);
    expect(strings).toHaveLength(depth + 2);
    expect(
      strings.filter((field) => field.includes('/') || field.length > 'ubl:Invoice'.length),
    ).toEqual([]);
  });

  it('resolves a credit note', () => {
    const xml = doc('<cbc:ID>1</cbc:ID>', 'CreditNote');

    expect(parseCreditNote(xml).locate('/ubl:CreditNote/cbc:ID')).toEqual(
      positionOf(xml, '<cbc:ID>'),
    );
    expect(parseCreditNote(xml).locate('/ubl:Invoice/cbc:ID')).toBeUndefined();
  });

  it('counts positions without the byte order mark, as the diagnostics do', () => {
    expect(parseInvoice(`\uFEFF${BASE}`).locate('/ubl:Invoice/cbc:IssueDate')).toEqual(
      parseInvoice(BASE).locate('/ubl:Invoice/cbc:IssueDate'),
    );
  });
});
