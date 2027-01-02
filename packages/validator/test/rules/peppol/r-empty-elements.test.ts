/**
 * Tests for `PEPPOL-EN16931-R008` (`rules/peppol/r-empty-elements.ts`): the empty elements the
 * model walk finds, reconciled with the `EINV-XML-EMPTY` diagnostics the parser reports for the
 * same document, passed in through `validate(document, { diagnostics })`.
 */
import type { UncheckedDocument } from '@einvoice-ts/core';

import { createIssue } from '@einvoice-ts/core';
import { parse } from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

import type { ValidateOptions } from '../../../src/index.ts';

import { validate } from '../../../src/index.ts';
import { baseInvoice, fail, mismatches, pass, patch } from '../../fixtures/builders.ts';
import { PEPPOL } from '../../fixtures/rulesets.ts';

const R008 = 'PEPPOL-EN16931-R008';

/**
 * An invoice whose only content is the given body.
 *
 * @param body - The elements under the document element.
 * @returns The XML.
 */
const invoiceXml = (body: string): string =>
  `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
    xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
    xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">${body}</Invoice>`;

/**
 * The `R008` issues of a result, as `[pathString, element, xpath]` triples.
 *
 * @param document - The document.
 * @param options - Whether to pass the diagnostics along.
 * @returns The triples, in report order.
 */
const reported = (
  document: UncheckedDocument,
  options: ValidateOptions = {},
): [string, string | undefined, string | undefined][] =>
  validate(document, { ruleset: PEPPOL, ...options })
    .issues.filter((issue) => issue.id === R008)
    .map((issue) => [issue.pathString, issue.data?.['element'], issue.data?.['xpath']]);

/**
 * The `R008` issues of a parsed body, with and without its parser diagnostics.
 *
 * @param body - The elements under the document element.
 * @returns The triples with the diagnostics passed, and with the model walk alone.
 */
function parsed(body: string): {
  alone: ReturnType<typeof reported>;
  reconciled: ReturnType<typeof reported>;
} {
  const { diagnostics, document } = parse(invoiceXml(body));
  return { alone: reported(document), reconciled: reported(document, { diagnostics }) };
}

describe('PEPPOL-EN16931-R008 (no empty elements)', () => {
  it('reports every empty leaf and aggregate the model holds', () => {
    const emptyLeaf = patch(baseInvoice(), 'invoiceLine[1].item.name', '  ');
    const emptyAggregate = patch(baseInvoice(), 'paymentTerms', {});

    expect(mismatches(validate(baseInvoice()), [pass('PEPPOL-EN16931-R008')])).toEqual([]);
    expect(
      mismatches(validate(emptyLeaf), [
        fail('PEPPOL-EN16931-R008', { at: 'invoiceLine[1].item.name' }),
      ]),
    ).toEqual([]);
    expect(reported(emptyAggregate)).toEqual([
      ['paymentTerms', 'cac:PaymentTerms', '/ubl:Invoice/cac:PaymentTerms'],
    ]);
    expect(reported({ kind: 'CreditNote' })).toEqual([['', 'ubl:CreditNote', '/ubl:CreditNote']]);
  });

  it('does not report a model element the parser saw content in', () => {
    const droppedChild = parsed('<cac:PaymentTerms><cbc:ID>1</cbc:ID></cac:PaymentTerms>');
    const text = parsed('<cac:PaymentTerms>text</cac:PaymentTerms>');
    const attribute = parsed('<cbc:Note schemeID="x"/>');

    expect(droppedChild.alone).toEqual([
      ['paymentTerms', 'cac:PaymentTerms', '/ubl:Invoice/cac:PaymentTerms'],
    ]);
    expect(droppedChild.reconciled).toEqual([]);
    expect(text.reconciled).toEqual([]);
    expect(attribute.reconciled).toEqual([['note[0]', 'cbc:Note', '/ubl:Invoice/cbc:Note[1]']]);
  });

  it('reports an element both sources see once, and every other parser diagnostic on its own', () => {
    const mixed = parsed('<cbc:ID>1</cbc:ID><cbc:Note/><cbc:UUID/><cbc:Foo/>');
    const twins = parsed('<cbc:DueDate/><cbc:DueDate/>');
    const rootWithUnknown = parsed('<cbc:UUID/>');

    expect(mixed.alone).toEqual([['note[0]', 'cbc:Note', '/ubl:Invoice/cbc:Note[1]']]);
    expect(mixed.reconciled).toEqual([
      ['note[0]', 'cbc:Note', '/ubl:Invoice/cbc:Note[1]'],
      ['', 'cbc:UUID', '/ubl:Invoice/cbc:UUID'],
      ['', 'cbc:Foo', '/ubl:Invoice/cbc:Foo'],
    ]);
    // The second due date is over its cap: the model path it maps to, its own XPath.
    expect(twins.reconciled).toEqual([
      ['dueDate', 'cbc:DueDate', '/ubl:Invoice/cbc:DueDate'],
      ['dueDate', 'cbc:DueDate', '/ubl:Invoice/cbc:DueDate[2]'],
    ]);
    expect(rootWithUnknown.alone).toEqual([['', 'ubl:Invoice', '/ubl:Invoice']]);
    expect(rootWithUnknown.reconciled).toEqual([['', 'cbc:UUID', '/ubl:Invoice/cbc:UUID']]);
  });

  it('ignores diagnostics that are not about empty elements, and keeps distinct ones apart', () => {
    const other = createIssue({
      id: 'EINV-XML-UNKNOWN-ELEMENT',
      message: 'm',
      path: [],
      severity: 'fatal',
      source: 'structure',
      xpath: '/ubl:Invoice/cbc:Foo',
    });
    const foo = createIssue({
      id: 'EINV-XML-EMPTY',
      message: 'm',
      path: ['invoiceLine', 0],
      severity: 'warning',
      source: 'structure',
      xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cbc:Foo',
    });
    const bar = { ...foo, xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cbc:Bar' };

    expect(reported(baseInvoice(), { diagnostics: [other] })).toEqual([]);
    expect(reported(baseInvoice(), { diagnostics: [foo, bar] })).toEqual([
      ['invoiceLine[0]', 'cbc:Foo', '/ubl:Invoice/cac:InvoiceLine[1]/cbc:Foo'],
      ['invoiceLine[0]', 'cbc:Bar', '/ubl:Invoice/cac:InvoiceLine[1]/cbc:Bar'],
    ]);
  });

  it('names a foreign element by its XPath when the diagnostic does not name it', () => {
    const xpath = '/ubl:Invoice/Q{http://example.test/a}Foo';
    const unnamed = createIssue({
      id: 'EINV-XML-EMPTY',
      message: 'm',
      path: [],
      severity: 'warning',
      source: 'structure',
      xpath,
    });

    expect(reported({ kind: 'Invoice' }, { diagnostics: [unnamed] })).toEqual([
      ['', 'Q{http://example.test/a}Foo', xpath],
    ]);
  });

  it('reports two diagnostics at one XPath once each, and cancels the earliest against the model', () => {
    // The parser gives every occurrence its own positional XPath, but `diagnostics` is caller
    // input: two reports of one element must still be two issues, and a model element that is
    // empty at that XPath takes the earliest of them.
    const xpath = '/ubl:Invoice/cac:PaymentTerms';
    const earlier = createIssue({
      id: 'EINV-XML-EMPTY',
      message: 'm',
      path: ['paymentTerms'],
      severity: 'warning',
      source: 'structure',
      xpath,
    });
    const later = { ...earlier, path: [], pathString: '' };

    expect(reported(baseInvoice(), { diagnostics: [earlier, later] })).toEqual([
      ['paymentTerms', 'cac:PaymentTerms', xpath],
      ['', 'cac:PaymentTerms', xpath],
    ]);
    expect(
      reported(patch(baseInvoice(), 'paymentTerms', {}), { diagnostics: [earlier, later] }),
    ).toEqual([
      ['paymentTerms', 'cac:PaymentTerms', xpath],
      ['', 'cac:PaymentTerms', xpath],
    ]);
    expect(
      reported(patch(baseInvoice(), 'paymentTerms', {}), { diagnostics: [later, earlier] }),
    ).toEqual([
      ['paymentTerms', 'cac:PaymentTerms', xpath],
      ['paymentTerms', 'cac:PaymentTerms', xpath],
    ]);
  });

  it('reports an empty element inside a dropped occurrence at its own XPath, with the model path it would have had', () => {
    // The second `<test>` of the Peppol unit fragment PEPPOL-EN16931-CL006.xml: the model holds
    // the first invoice period, and the parser drops the other two.
    const { diagnostics, document } = parse(
      invoiceXml(
        [
          '<cac:InvoicePeriod><cbc:DescriptionCode>ZZZ</cbc:DescriptionCode></cac:InvoicePeriod>',
          '<cac:InvoicePeriod><cbc:DescriptionCode>50</cbc:DescriptionCode></cac:InvoicePeriod>',
          '<cac:InvoicePeriod><cbc:DescriptionCode></cbc:DescriptionCode></cac:InvoicePeriod>',
        ].join(''),
      ),
    );
    const xpath = '/ubl:Invoice/cac:InvoicePeriod[3]/cbc:DescriptionCode';

    expect(
      validate(document, { diagnostics, ruleset: PEPPOL })
        .issues.filter((issue) => issue.id === R008)
        .map((issue) => [issue.pathString, issue.xpath, issue.contextXPath, issue.data]),
    ).toEqual([
      ['invoicePeriod.descriptionCode', xpath, xpath, { element: 'cbc:DescriptionCode', xpath }],
    ]);
  });

  it('reconciles a large document one issue per empty element, in order', () => {
    const lines = 1000;
    const dropped = 10;
    const line = (index: number): string =>
      `<cac:InvoiceLine><cbc:ID>${String(index + 1)}</cbc:ID><cbc:Note/><cac:Signature>${'<cbc:ID/>'.repeat(dropped)}</cac:Signature><cac:Item><cbc:Name/></cac:Item><cac:Item><cbc:Name/></cac:Item></cac:InvoiceLine>`;
    const { reconciled } = parsed(
      Array.from({ length: lines }, (_, index) => line(index)).join(''),
    );
    const at = (index: number): string => `/ubl:Invoice/cac:InvoiceLine[${String(index + 1)}]`;
    const indexes = Array.from({ length: lines }, (_, index) => index);

    // The model's empty note and first item name per line, then per line the parser's ten
    // dropped IDs, each at its own position, and the over-cap item's name, which shares its path
    // with the first item's but not its XPath.
    expect(reconciled).toEqual([
      ...indexes.flatMap((index) => [
        [`invoiceLine[${String(index)}].note`, 'cbc:Note', `${at(index)}/cbc:Note`],
        [`invoiceLine[${String(index)}].item.name`, 'cbc:Name', `${at(index)}/cac:Item/cbc:Name`],
      ]),
      ...indexes.flatMap((index) => [
        ...Array.from({ length: dropped }, (_, position) => [
          `invoiceLine[${String(index)}]`,
          'cbc:ID',
          `${at(index)}/cac:Signature/cbc:ID${position === 0 ? '' : `[${String(position + 1)}]`}`,
        ]),
        [
          `invoiceLine[${String(index)}].item.name`,
          'cbc:Name',
          `${at(index)}/cac:Item[2]/cbc:Name`,
        ],
      ]),
    ]);
  });

  it.each([
    'http://example.test/a/b',
    'http://example.test/a/@b',
    'urn:a}b/c',
    'urn:{a/b}/cbc:ID',
    'urn:a/Q{b',
    'urn:Q{a}b/',
    '/',
  ])('finds the parents of an element of namespace %s, whatever its URI holds', (uri) => {
    const { reconciled } = parsed(
      `<cac:PaymentTerms><f:Foo xmlns:f="${uri}"><cbc:ID/></f:Foo><f:Bar xmlns:f="${uri}"/></cac:PaymentTerms><cac:Delivery/>`,
    );
    const terms = '/ubl:Invoice/cac:PaymentTerms';

    // `cac:PaymentTerms` has content, which the model dropped; `cac:Delivery` has none.
    expect(reconciled).toEqual([
      ['delivery', 'cac:Delivery', '/ubl:Invoice/cac:Delivery'],
      ['paymentTerms', 'cbc:ID', `${terms}/Q{${uri}}Foo/cbc:ID`],
      ['paymentTerms', `Q{${uri}}Bar`, `${terms}/Q{${uri}}Bar`],
    ]);
  });

  it.each(['@colour', '@Q{http://example.test/a/b}colour', '@Q{urn:a}b/cbc:ID/@c}colour'])(
    'does not count the attribute %s as content of its element',
    (step) => {
      const terms = '/ubl:Invoice/cac:PaymentTerms';
      const attribute = createIssue({
        id: 'EINV-XML-UNKNOWN-ATTRIBUTE',
        message: 'm',
        path: ['paymentTerms'],
        severity: 'warning',
        source: 'structure',
        xpath: `${terms}/${step}`,
      });

      // The attribute's element is empty; the document element, which holds that element, is not.
      expect(reported({ kind: 'Invoice', paymentTerms: {} }, { diagnostics: [attribute] })).toEqual(
        [['paymentTerms', 'cac:PaymentTerms', terms]],
      );
      expect(reported({ kind: 'Invoice' }, { diagnostics: [attribute] })).toEqual([]);
    },
  );

  describe('takes time in proportion to the diagnostics, whatever their namespace URI', () => {
    /**
     * How long a validation with many diagnostics takes: the fastest of a few runs, so that a
     * pause in one does not matter.
     *
     * @param count - How many diagnostics.
     * @param xpathAt - The XPath of each.
     * @returns The time, in milliseconds.
     */
    const fastest = (count: number, xpathAt: (index: number) => string): number => {
      const diagnostics = Array.from({ length: count }, (_, index) =>
        createIssue({
          data: { element: 'foo' },
          id: 'EINV-XML-EMPTY',
          message: 'm',
          path: [],
          severity: 'warning',
          source: 'structure',
          xpath: xpathAt(index + 1),
        }),
      );
      return Math.min(
        ...Array.from({ length: 3 }, () => {
          const start = performance.now();
          validate({ kind: 'Invoice' }, { diagnostics, ruleset: PEPPOL });
          return performance.now() - start;
        }),
      );
    };

    // Each limit is a multiple of what a plain URI takes on the same machine, so that the speed of
    // the runner does not matter.
    it.each(['', '@'])('when the URI holds separators (%sQ{uri}foo)', { timeout: 60_000 }, (at) => {
      const line = (char: string) => (index: number) =>
        `/ubl:Invoice/cac:InvoiceLine[${String(index)}]/${at}Q{${char.repeat(3000)}}foo`;

      expect(fastest(200, line('/'))).toBeLessThan(10 * fastest(200, line('a')) + 50);
    });

    it('when the URI is long', { timeout: 60_000 }, () => {
      const sibling = (length: number) => (index: number) =>
        `/ubl:Invoice/Q{${'a'.repeat(length)}}foo[${String(index)}]`;

      expect(fastest(1500, sibling(20_000))).toBeLessThan(10 * fastest(1500, sibling(20)) + 50);
    });
  });
});
