/**
 * `DocumentView.match()` on parsed documents: the elements a Schematron context names, held by
 * the model or dropped by the parser, and the paths and XPaths their issues carry.
 */
import type { DroppedRoot, Issue } from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { creditNoteSchema, invoiceSchema } from '@einvoice-ts/core/schema';
import { parse } from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

import type { DocumentView, Hit, Verdict } from '../../src/index.ts';

import { readSpecFile } from '../../../../scripts/lib/spec-files.ts';
import { createDocumentView, defineRuleset, rule, validate } from '../../src/index.ts';

const BASE_XML = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');

const SELLER = '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party';
const COUNTRY_CODES = 'cac:Country/cbc:IdentificationCode';
const SELLER_ENTITY = '/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity';
const ADDRESS = `${SELLER}/cac:PartyLegalEntity/cac:RegistrationAddress`;
const SECOND_ENTITY = `${SELLER}/cac:PartyLegalEntity[2]`;
const EXTENSION_CONTENT = '/ubl:Invoice/ext:UBLExtensions/ext:UBLExtension/ext:ExtensionContent';

/**
 * The base example with text inserted after the first occurrence of a marker.
 *
 * @param marker - The text to insert after.
 * @param text - The text to insert.
 * @returns The XML.
 */
function insertAfter(marker: string, text: string): string {
  expect(BASE_XML).toContain(marker);
  return BASE_XML.replace(marker, `${marker}${text}`);
}

/**
 * The base example with a seller registration address, which the Peppol syntax forbids.
 *
 * @param code - The address's country code.
 * @returns The XML.
 */
const withRegistrationCountry = (code: string): string =>
  insertAfter(
    '<cbc:CompanyID>GB983294</cbc:CompanyID>',
    `<cac:RegistrationAddress><cac:Country><cbc:IdentificationCode>${code}</cbc:IdentificationCode></cac:Country></cac:RegistrationAddress>`,
  );

/**
 * The base example with a second seller legal entity, over the model's cap of one.
 *
 * @param entity - The entity's content.
 * @returns The XML.
 */
const withSecondEntity = (entity: string): string =>
  insertAfter('</cac:PartyLegalEntity>', `<cac:PartyLegalEntity>${entity}</cac:PartyLegalEntity>`);

/**
 * The base example with an extension holding one element.
 *
 * @param content - The element.
 * @returns The XML.
 */
const withExtension = (content: string): string =>
  insertAfter(
    'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">',
    `<ext:UBLExtensions xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"><ext:UBLExtension><ext:ExtensionContent>${content}</ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>`,
  );

/**
 * The view of a parsed document, with what the parser dropped.
 *
 * @param xml - The document.
 * @returns The view.
 */
function viewOf(xml: string): DocumentView {
  const { document, dropped } = parse(xml);
  return createDocumentView(document, { dropped });
}

/** A node a probe rule's test reads. */
interface ProbeNode {
  readonly companyLegalForm?: unknown;
  readonly value?: unknown;
}

/**
 * The issues of one custom rule.
 *
 * @param xml - The document.
 * @param context - The rule's context: a pattern for `view.match()`, or the hits themselves.
 * @param test - The rule's test.
 * @returns The issues.
 */
function issuesOf(
  xml: string,
  context: readonly Hit<ProbeNode>[] | string,
  test: (node: ProbeNode) => Verdict,
): readonly Issue[] {
  const probe = defineRuleset({
    id: 'probe',
    rules: [
      rule.custom('PROBE-R-001', {
        context: (view) => (typeof context === 'string' ? view.match<ProbeNode>(context) : context),
        message: 'Probe.',
        severity: 'fatal',
        test,
      }),
    ],
    version: '1.0.0',
  });
  const { diagnostics, document, dropped } = parse(xml);
  return validate(document, { diagnostics, dropped, ruleset: [probe] }).issues;
}

/**
 * The paths and XPaths of the issues of one custom rule.
 *
 * @param xml - The document.
 * @param context - The rule's context: a pattern for `view.match()`, or the hits themselves.
 * @param test - The rule's test.
 * @returns The issues' context path and XPath, path and XPath.
 */
function located(
  xml: string,
  context: readonly Hit<ProbeNode>[] | string,
  test: (node: ProbeNode) => Verdict,
): object[] {
  return issuesOf(xml, context, test).map((issue) => ({
    contextPath: issue.contextPath,
    contextXPath: issue.contextXPath,
    path: issue.path,
    xpath: issue.xpath,
  }));
}

describe('DocumentView.match on the elements the model holds', () => {
  it('selects every place the schema has the element, in document order, with its parent', () => {
    const { document } = parse(BASE_XML);
    const hits = createDocumentView(document).match<string>(COUNTRY_CODES);

    expect(hits.map((hit) => [hit.node, hit.path.join('.')])).toEqual([
      ['GB', 'accountingSupplierParty.party.postalAddress.country.identificationCode'],
      ['SE', 'accountingCustomerParty.party.postalAddress.country.identificationCode'],
      ['SE', 'delivery.deliveryLocation.address.country.identificationCode'],
    ]);
    expect(hits[0]?.parent).toBe(
      document.kind === 'Invoice'
        ? document.accountingSupplierParty?.party?.postalAddress?.country
        : undefined,
    );
  });

  it('anchors a pattern that starts with / at the document element', () => {
    const view = viewOf(BASE_XML);

    expect(view.match(`${SELLER_ENTITY}/cbc:RegistrationName`).map((hit) => hit.node)).toEqual([
      'SupplierOfficialName Ltd',
    ]);
    expect(view.match('cac:PartyLegalEntity/cbc:RegistrationName').map((hit) => hit.node)).toEqual([
      'SupplierOfficialName Ltd',
      'Buyer Official Name',
    ]);
  });

  it('selects the elements of every alternative, in document order', () => {
    expect(
      viewOf(BASE_XML)
        .match('cbc:DueDate | cbc:IssueDate')
        .map((hit) => hit.path),
    ).toEqual([['issueDate'], ['dueDate']]);
  });

  it('remembers the selection of each pattern', () => {
    const view = viewOf(BASE_XML);

    expect(view.match(COUNTRY_CODES)).toBe(view.match(COUNTRY_CODES));
  });
});

describe('DocumentView.match on the elements the parser dropped', () => {
  it('selects them by their names and their ancestors, after the held ones, each at its XPath in the element the model holds', () => {
    const hits = viewOf(withRegistrationCountry('XX')).match<string>(COUNTRY_CODES);

    expect(hits.map((hit) => hit.node)).toEqual(['GB', 'SE', 'SE', 'XX']);
    expect(hits.map((hit) => hit.xpath)).toEqual([
      undefined,
      undefined,
      undefined,
      expect.any(String),
    ]);
    expect(hits[3]).toEqual({
      node: 'XX',
      parent: { identificationCode: 'XX' },
      path: ['accountingSupplierParty', 'party', 'partyLegalEntity'],
      xpath: `${ADDRESS}/cac:Country/cbc:IdentificationCode`,
    });
  });

  it('selects an occurrence over its cap, shaped as the model holds the first, in the element the model holds', () => {
    const entity =
      '<cbc:RegistrationName>SupplierOfficialName Ltd</cbc:RegistrationName><cbc:CompanyID>GB983294</cbc:CompanyID>';
    const [held, dropped, ...rest] = viewOf(withSecondEntity(entity)).match(SELLER_ENTITY);

    expect(rest).toEqual([]);
    expect(dropped?.path).toEqual(['accountingSupplierParty', 'party']);
    expect(dropped?.xpath).toBe(SECOND_ENTITY);
    expect(dropped?.node).toEqual(held?.node);
    expect(dropped?.parent).toBe(held?.parent);
  });

  it('shapes an aggregate with the schema node the pattern names, leaving out what it does not know', () => {
    const lineTaxTotal =
      '<cac:TaxTotal><cbc:TaxAmount currencyID="EUR">1</cbc:TaxAmount><cac:TaxSubtotal><cbc:TaxableAmount currencyID="EUR">4</cbc:TaxableAmount><cbc:TaxAmount currencyID="EUR">1</cbc:TaxAmount><cac:TaxCategory><cbc:ID>S</cbc:ID><cbc:Bogus>b</cbc:Bogus><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:TaxSubtotal></cac:TaxTotal>';
    const subtotal = {
      taxableAmount: { currencyId: 'EUR', value: '4' },
      taxAmount: { currencyId: 'EUR', value: '1' },
      taxCategory: { id: 'S', taxScheme: { id: 'VAT' } },
    };
    const hits = viewOf(insertAfter('<cbc:ID>1</cbc:ID>', lineTaxTotal)).match(
      'cac:TaxTotal/cac:TaxSubtotal',
    );

    expect(hits.map((hit) => [hit.path, hit.xpath])).toEqual([
      [['taxTotal', 0, 'taxSubtotal', 0], undefined],
      [['invoiceLine', 0], '/ubl:Invoice/cac:InvoiceLine[1]/cac:TaxTotal/cac:TaxSubtotal'],
    ]);
    expect(hits[1]?.node).toEqual(subtotal);
    expect(hits[1]?.parent).toEqual({
      taxAmount: { currencyId: 'EUR', value: '1' },
      taxSubtotal: [subtotal],
    });
  });

  it('gives a dropped element the parent only a pattern of two steps or more names', () => {
    const [code] = viewOf(withRegistrationCountry('XX'))
      .match('cbc:IdentificationCode')
      .filter((hit) => hit.node === 'XX');

    expect(code).toEqual({
      node: 'XX',
      path: ['accountingSupplierParty', 'party', 'partyLegalEntity'],
      xpath: `${ADDRESS}/cac:Country/cbc:IdentificationCode`,
    });
  });

  it('finds an element inside an extension, but never one of another namespace', () => {
    const country = (prefix: string): string =>
      `<${prefix}:Country xmlns:x="urn:x"><cbc:IdentificationCode>XX</cbc:IdentificationCode></${prefix}:Country>`;
    const codes = (xml: string): unknown[] =>
      viewOf(xml)
        .match<string>(COUNTRY_CODES)
        .slice(3)
        .map((hit) => [hit.path, hit.xpath]);

    expect(codes(withExtension(country('cac')))).toEqual([
      [[], `${EXTENSION_CONTENT}/cac:Country/cbc:IdentificationCode`],
    ]);
    expect(codes(withExtension(country('x')))).toEqual([]);
  });

  it('keeps as many occurrences of a child as the model holds', () => {
    const scheme = (id: string): string =>
      `<cac:PartyTaxScheme><cbc:CompanyID>${id}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`;
    const xml = insertAfter(
      '</cac:Party>',
      `<cac:Party>${scheme('A')}${scheme('B')}${scheme('C')}</cac:Party>`,
    );
    const [, second] = viewOf(xml).match<{
      readonly partyTaxScheme?: readonly { readonly companyId?: string }[];
    }>('/cac:AccountingSupplierParty/cac:Party');

    expect(second?.path).toEqual(['accountingSupplierParty']);
    expect(second?.xpath).toBe('/ubl:Invoice/cac:AccountingSupplierParty/cac:Party[2]');
    expect(second?.node.partyTaxScheme?.map((each) => each.companyId)).toEqual(['A', 'B']);
  });

  it('leaves out the parent of a dropped element whose held parent the document lacks, and reads no text as empty', () => {
    const xpath = '/ubl:Invoice/cac:Delivery/cac:DeliveryLocation/cac:Address/cac:Country[2]';
    const country: DroppedRoot = {
      attributes: {},
      children: [
        {
          attributes: {},
          children: [],
          name: 'cbc:IdentificationCode',
          xpath: `${xpath}/cbc:IdentificationCode`,
        },
      ],
      name: 'cac:Country',
      parentPath: ['delivery', 'deliveryLocation', 'address'],
      xpath,
    };
    const view = createDocumentView({ kind: 'Invoice' }, { dropped: [country] });

    expect(view.match('cac:Address/cac:Country')).toEqual([
      {
        node: { identificationCode: '' },
        path: ['delivery', 'deliveryLocation', 'address'],
        xpath,
      },
    ]);
  });

  it('refuses a dropped element whose parent path the schema does not have', () => {
    const view = createDocumentView(
      { kind: 'Invoice' },
      {
        dropped: [
          {
            attributes: {},
            children: [],
            name: 'cac:Country',
            parentPath: ['nowhere'],
            xpath: '/x',
          },
        ],
      },
    );

    expect(() => view.match('cac:Country')).toThrow(RangeError);
  });
});

describe('DocumentView.match refuses a pattern it cannot serve on any document', () => {
  const view = createDocumentView({ kind: 'Invoice' });

  it('when an alternative names no element of either syntax', () => {
    expect(() => view.match('cac:Contry/cbc:IdentificationCode')).toThrow(RangeError);
    expect(() => view.match('cbc:IssueDate | cbc:IsueDate')).toThrow(RangeError);
    expect(() => view.match(`/${COUNTRY_CODES}`)).toThrow(RangeError);
  });

  it('but not when only the other document has it', () => {
    expect(view.match('cac:CreditNoteLine/cbc:ID')).toEqual([]);
    expect(createDocumentView({ kind: 'CreditNote' }).match('cac:InvoiceLine/cbc:ID')).toEqual([]);
  });

  it('when the places an alternative names differ in shape, so that a test could meet two', () => {
    expect(() => view.match('cbc:ID')).toThrow(RangeError);
    expect(() => view.match('cac:Party')).toThrow(RangeError);
    expect(() => view.match('cac:Party/cbc:EndpointID')).toThrow(RangeError);
    expect(view.match('cac:PartyIdentification/cbc:ID')).toEqual([]);
  });
});

describe('the issues about a dropped element', () => {
  const companyIds = 'cac:PartyLegalEntity/cbc:CompanyID';
  const xml = withSecondEntity(
    '<cbc:RegistrationName>Second Ltd</cbc:RegistrationName><cbc:CompanyID schemeID="0088">X1</cbc:CompanyID>',
  );

  it('carry its XPath, refined to an attribute, and the path of the element the model holds', () => {
    const issues = located(xml, companyIds, (id) => id.value !== 'X1' || { at: ['schemeId'] });

    expect(issues).toEqual([
      {
        contextPath: ['accountingSupplierParty', 'party'],
        contextXPath: `${SECOND_ENTITY}/cbc:CompanyID`,
        path: ['accountingSupplierParty', 'party'],
        xpath: `${SECOND_ENTITY}/cbc:CompanyID/@schemeID`,
      },
    ]);
  });

  it('point at a child it lacks, next to the issue on the element the model holds', () => {
    const issues = located(
      xml,
      SELLER_ENTITY,
      (entity) => entity.companyLegalForm !== undefined || { at: ['companyLegalForm'] },
    );

    expect(issues.map((issue) => (issue as { xpath: string }).xpath)).toEqual([
      `${SELLER}/cac:PartyLegalEntity/cbc:CompanyLegalForm`,
      `${SECOND_ENTITY}/cbc:CompanyLegalForm`,
    ]);
  });
});

describe('the issues about a hit that carries its own XPath', () => {
  const entity: Hit<ProbeNode> = {
    node: { value: 'X1' },
    path: ['accountingSupplierParty', 'party'],
    xpath: `${SECOND_ENTITY}/cbc:CompanyID`,
  };

  it('render a refinement below that XPath, and keep the hit path as theirs', () => {
    expect(located(BASE_XML, [entity], () => ({ at: ['schemeId'] }))).toEqual([
      {
        contextPath: ['accountingSupplierParty', 'party'],
        contextXPath: `${SECOND_ENTITY}/cbc:CompanyID`,
        path: ['accountingSupplierParty', 'party'],
        xpath: `${SECOND_ENTITY}/cbc:CompanyID/@schemeID`,
      },
    ]);
  });

  it('render indexes and the steps of an element the hit does not hold yet', () => {
    const lineTaxTotal =
      '<cac:TaxTotal><cbc:TaxAmount currencyID="EUR">1</cbc:TaxAmount></cac:TaxTotal>';
    const xml = insertAfter('<cbc:ID>1</cbc:ID>', lineTaxTotal);
    const xpaths = located(xml, 'cac:TaxTotal', () => ({
      at: ['taxSubtotal', 1, 'taxAmount', 'currencyId'],
    })).map((issue) => (issue as { xpath: string }).xpath);

    expect(xpaths.at(-1)).toBe(
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:TaxTotal/cac:TaxSubtotal[2]/cbc:TaxAmount/@currencyID',
    );
  });

  it('report the rule as broken for a step the syntax does not have there, or anything below an attribute or a value', () => {
    const broken = (at: readonly (number | string)[]): unknown[] =>
      issuesOf(BASE_XML, [entity], () => ({ at })).map((issue) => [
        issue.id,
        issue.data?.['error'],
      ]);

    expect(broken(['bogus'])).toEqual([
      [
        'EINV-RULE-ERROR',
        '`bogus` is neither a child nor an attribute of cbc:CompanyID in the syntax.',
      ],
    ]);
    expect(broken(['value', 'x'])).toEqual([
      [
        'EINV-RULE-ERROR',
        `Nothing follows an attribute or \`value\` in ${SECOND_ENTITY}/cbc:CompanyID.`,
      ],
    ]);
    expect(broken(['schemeId', 0])).toEqual([
      [
        'EINV-RULE-ERROR',
        `Nothing follows an attribute or \`value\` in ${SECOND_ENTITY}/cbc:CompanyID/@schemeID.`,
      ],
    ]);
  });
});

describe('the syntax a path into a dropped element is resolved with', () => {
  it('gives a property under an element of one name one XPath step, wherever it is', () => {
    const steps = new Map<string, Set<string>>();
    const add = (key: string, step: string): void => {
      steps.set(key, (steps.get(key) ?? new Set()).add(step));
    };
    const visit = (node: SchemaNode): void => {
      const name = `${node.ns}:${node.name}`;
      for (const attribute of node.attrs ?? []) {
        add(`${name} ${attribute.prop}`, `/@${attribute.name}`);
      }
      for (const child of node.children ?? []) {
        add(`${name} ${child.prop}`, `/${child.ns}:${child.name}`);
        visit(child);
      }
    };
    visit(invoiceSchema);
    visit(creditNoteSchema);

    expect(steps.size).toBeGreaterThan(200);
    expect([...steps].filter(([, found]) => found.size > 1)).toEqual([]);
  });
});
