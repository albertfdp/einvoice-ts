/**
 * `readUbl()` over the parser: the reproduction of #80, hand-written OIOUBL 2.02 documents, and
 * every document of the pinned corpora.
 *
 * The corpus tests need `pnpm spec:fetch`; CI runs it before the test job.
 */
import type { ModelPath } from 'einvoice-ts';
import type { UblDocument } from 'einvoice-ts/ubl';

import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { NS, parse, validate } from 'einvoice-ts';
import { parse as parseUbl } from 'einvoice-ts/oioubl';
import { walk } from 'einvoice-ts/schema';
import { readUbl } from 'einvoice-ts/ubl';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';

import type { UblXsdChild } from '../../../scripts/codegen/generate-ubl.ts';

import { readUblXsd } from '../../../scripts/codegen/generate-ubl.ts';
import { propertyName } from '../../../scripts/codegen/lib/structure-ir.ts';
import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';

/** The reproduction of #80: an OIOUBL 2.02 invoice whose only due date is on its payment means. */
const REPRODUCTION = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
  <cbc:CustomizationID>OIOUBL-2.02</cbc:CustomizationID>
  <cbc:ID>1001</cbc:ID>
  <cbc:IssueDate>2026-11-01</cbc:IssueDate>
  <cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>31</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>2026-12-01</cbc:PaymentDueDate>
  </cac:PaymentMeans>
</Invoice>`;

/**
 * A hand-written OIOUBL 2.02 document of this directory's fixtures.
 *
 * @param kind - `invoice` or `credit-note`.
 * @returns Its XML.
 */
function oioubl(kind: 'credit-note' | 'invoice'): string {
  return readFileSync(new URL(`fixtures/oioubl-2.02-${kind}.xml`, import.meta.url), 'utf8');
}

describe('readUbl() over parse()', () => {
  it('reads the due date an OIOUBL 2.02 invoice states on its payment means', () => {
    const parsed = parse(REPRODUCTION);

    expect(parsed.document.kind === 'Invoice' && parsed.document.dueDate).toBe(undefined);
    expect(readUbl(parsed).paymentMeans?.[0]?.paymentDueDate).toBe('2026-12-01');
  });

  it('reads the attributes the Peppol syntax does not declare on an element the model holds', () => {
    const parsed = parse(
      REPRODUCTION.replace(
        '  <cac:PaymentMeans>',
        `  <cac:AccountingSupplierParty><cac:Party><cac:PartyTaxScheme>
    <cbc:CompanyID schemeID="DK:SE">DK16356706</cbc:CompanyID>
    <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
  </cac:PartyTaxScheme></cac:Party></cac:AccountingSupplierParty>
  <cac:PaymentMeans>`,
      ),
    );

    expect(parsed.diagnostics.map((issue) => issue.id)).toContain('UBL-CR-652');
    expect(readUbl(parsed).accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId).toEqual({
      schemeId: 'DK:SE',
      value: 'DK16356706',
    });
  });

  it.each(['invoice', 'credit-note'] as const)(
    'reads the four facts of #80 from an OIOUBL 2.02 %s, and both of its payment terms',
    (kind) => {
      const ubl = readUbl(parse(oioubl(kind)));
      const lines = ubl.kind === 'Invoice' ? ubl.invoiceLine : ubl.creditNoteLine;

      expect(ubl.paymentMeans?.[0]?.paymentDueDate).toBe('2026-12-01');
      expect(ubl.accountingSupplierParty?.party?.postalAddress?.buildingNumber).toBe('11');
      expect(ubl.accountingCustomerParty?.party?.postalAddress?.buildingNumber).toBe('10');
      expect(lines?.[0]?.taxTotal?.[0]?.taxAmount).toEqual({ currencyId: 'DKK', value: '1250.00' });
      expect(lines?.[0]?.taxTotal?.[0]?.taxSubtotal?.[0]?.taxCategory?.percent).toBe('25');
      expect(ubl.allowanceCharge?.[0]?.taxTotal?.taxAmount).toEqual({
        currencyId: 'DKK',
        value: '12.50',
      });
      expect(ubl.paymentTerms?.map((terms) => terms.id?.value)).toEqual(['1', '2']);
      expect(ubl.paymentTerms?.[1]?.note).toEqual([
        'Second terms, valid in UBL, over the Peppol cap',
      ]);
    },
  );

  it('reads what a Danish FIK payment needs, which the Peppol model drops', () => {
    const means = readUbl(parse(oioubl('invoice'))).paymentMeans?.find(
      (candidate) => candidate.paymentMeansCode?.value === '93',
    );

    expect(means?.paymentChannelCode).toEqual({
      listAgencyId: '320',
      listId: 'urn:oioubl:codelist:paymentchannelcode-1.1',
      value: 'DK:FIK',
    });
    expect(means?.instructionId).toEqual({ value: '000000000095678' });
    expect(means?.paymentId).toEqual([
      { schemeAgencyId: '320', schemeId: 'urn:oioubl:id:paymentid-1.1', value: '71' },
    ]);
    expect(means?.creditAccount?.accountId).toEqual({ value: '87654321' });
  });

  it.each(['invoice', 'credit-note'] as const)(
    'leaves the diagnostics and the validation of an OIOUBL 2.02 %s as they were',
    (kind) => {
      const parsed = parse(oioubl(kind));
      const verdict = () =>
        validate(parsed.document, { diagnostics: parsed.diagnostics, dropped: parsed.dropped });
      const before = {
        parsed: structuredClone({ ...parsed, locate: undefined }),
        verdict: verdict(),
      };

      readUbl(parsed);

      expect({ ...parsed, locate: undefined }).toEqual(before.parsed);
      expect(verdict()).toEqual(before.verdict);
      expect(parsed.ok).toBe(false);
      expect(
        parsed.diagnostics.filter((issue) => issue.severity === 'fatal').map((issue) => issue.id),
      ).toContain('UBL-SR-48');
      expect(parsed.diagnostics.map((issue) => issue.id)).toEqual(
        expect.arrayContaining(['UBL-CR-155', 'UBL-CR-218', 'UBL-CR-488', 'UBL-CR-561']),
      );
    },
  );
});

const xsd = readUblXsd((path) => readSpecFile('ubl-2.1', path));

/**
 * The terms UBL 2.1 reads as text, without the attributes it gives them (`languageID`, `format`),
 * as the view does; every other term is `{ value, ...attributes }`.
 */
const TEXT_TERMS: ReadonlySet<string> = new Set(['Date', 'Indicator', 'Numeric', 'Text', 'Time']);

/** The namespace of the elements each kind of UBL child is in. */
const NAMESPACE_OF: Readonly<Record<UblXsdChild['kind'], string>> = {
  aggregate: NS.cac,
  basic: NS.cbc,
};

/**
 * The children of a UBL type the view reads, from the schemas: every one but `ext:UBLExtensions`.
 *
 * @param type - The type.
 * @returns Its children, in schema order.
 */
function childrenOf(type: string): readonly UblXsdChild[] {
  return (xsd.types.get(type) ?? []).filter((child) => child.prefix !== 'ext');
}

/**
 * The namespaces in scope on an element.
 *
 * @param element - The element.
 * @param outer - The namespaces in scope on its parent.
 * @returns Prefix to URI, `''` for the default namespace.
 */
function scopeOf(element: XmlElement, outer: ReadonlyMap<string, string>): Map<string, string> {
  const scope = new Map(outer);
  for (const [name, value] of Object.entries(element.attributes)) {
    if (name === 'xmlns' || name.startsWith('xmlns:')) {
      scope.set(name.slice('xmlns:'.length), value);
    }
  }
  return scope;
}

/**
 * A leaf as a census entry: `property=text`, then ` attribute=value` for each attribute, sorted.
 *
 * @param prop - Its property.
 * @param value - Its text.
 * @param attributes - Its attributes, as `[property, value]`.
 * @returns The entry.
 */
function entryOf(prop: string, value: string, attributes: readonly [string, string][]): string {
  return [`${prop}=${value}`, ...attributes.map(([name, text]) => `${name}=${text}`).sort()].join(
    ' ',
  );
}

/**
 * Every leaf a document states where UBL 2.1 defines it, as `property=text` with each attribute
 * UBL 2.1 gives a valued leaf's term, sorted: what a reader of UBL 2.1 finds in the XML. Where UBL
 * has an element once, only its first occurrence counts; an element outside the UBL namespaces,
 * or not defined where it stands, is not counted.
 *
 * @param root - The document element.
 * @returns The entries.
 */
function censusOfXml(root: XmlElement): string[] {
  const entries: string[] = [];
  const visit = (
    element: XmlElement,
    scope: ReadonlyMap<string, string>,
    children: readonly UblXsdChild[],
  ): void => {
    const seen = new Set<UblXsdChild>();
    for (const node of element.children) {
      if (!(node instanceof XmlElement)) {
        continue;
      }
      const inner = scopeOf(node, scope);
      const colon = node.name.indexOf(':');
      const local = node.name.slice(colon + 1);
      const namespace = inner.get(colon === -1 ? '' : node.name.slice(0, colon));
      const child = children.find(
        (candidate) => candidate.local === local && NAMESPACE_OF[candidate.kind] === namespace,
      );
      if (child === undefined || (!child.repeats && seen.has(child))) {
        continue;
      }
      seen.add(child);
      if (child.kind === 'aggregate') {
        visit(node, inner, childrenOf(child.type));
      } else if (!node.children.some((grandchild) => grandchild instanceof XmlElement)) {
        const attributes = TEXT_TERMS.has(child.term)
          ? []
          : (xsd.terms.get(child.term)?.attributes ?? []).map((attribute) => attribute.name);
        entries.push(
          entryOf(
            propertyName(local),
            node.text,
            attributes.flatMap((name): [string, string][] => {
              const value = node.attributes[name];
              return value === undefined ? [] : [[propertyName(name), value]];
            }),
          ),
        );
      }
    }
  };
  visit(root, scopeOf(root, new Map()), childrenOf(root.name.slice(root.name.indexOf(':') + 1)));
  return entries.sort();
}

/**
 * Every leaf of a view, as `property=value` with its attributes, sorted, and every property of it
 * that its type does not declare.
 *
 * @param view - The view.
 * @returns The entries and the undeclared properties.
 */
function censusOfView(view: UblDocument): { entries: string[]; undeclared: string[] } {
  const entries: string[] = [];
  const undeclared: string[] = [];
  const visit = (node: object, children: readonly UblXsdChild[]) => {
    const props = new Set(children.map((child) => propertyName(child.local)));
    undeclared.push(...Object.keys(node).filter((key) => key !== 'kind' && !props.has(key)));
    for (const child of children) {
      const prop = propertyName(child.local);
      const value = (node as Readonly<Record<string, unknown>>)[prop];
      const items: readonly unknown[] =
        value === undefined ? [] : Array.isArray(value) ? value : [value];
      for (const item of items) {
        if (child.kind === 'aggregate') {
          visit(item as object, childrenOf(child.type));
        } else {
          const { value: text, ...attributes } = valued(item) as Readonly<Record<string, string>>;
          entries.push(entryOf(prop, text ?? '', Object.entries(attributes)));
        }
      }
    }
  };
  visit(view, childrenOf(view.kind));
  return { entries: entries.sort(), undeclared };
}

/**
 * The view's value at a model path. Where UBL 2.1 lets an element repeat that the model holds
 * once, the model's occurrence is the view's first.
 *
 * @param view - The view.
 * @param path - A model path.
 * @returns The value there.
 */
function viewAt(view: unknown, path: ModelPath): unknown {
  let at = view;
  for (const segment of path) {
    if (Array.isArray(at) && typeof segment === 'string') {
      at = at[0];
    }
    at = (at as Readonly<Record<number | string, unknown>>)[segment];
  }
  return Array.isArray(at) ? at[0] : at;
}

/**
 * Whether the view's leaf has the value and every attribute of the model's: the view may carry
 * attributes the model has no place for.
 *
 * @param viewed - The view's leaf.
 * @param held - The model's leaf.
 * @returns Whether it does.
 */
function holds(viewed: unknown, held: unknown): boolean {
  const actual = valued(viewed) as Readonly<Record<string, unknown>> | undefined;
  return Object.entries(valued(held) as Readonly<Record<string, unknown>>).every(
    ([key, value]) => actual?.[key] === value,
  );
}

/**
 * A leaf as `{ value, ...attributes }`, whether it is text or valued.
 *
 * @param leaf - The leaf.
 * @returns The object.
 */
function valued(leaf: unknown): unknown {
  return typeof leaf === 'string' ? { value: leaf } : leaf;
}

/**
 * The UBL documents of the pinned corpora: the Peppol examples and every invoice or credit note of
 * the two official test suites.
 *
 * @returns `[name, document element, source]` per document.
 */
function corpus(): [string, XmlElement, string][] {
  const documents: [string, XmlElement, string][] = [];
  const files = [
    ...listSpecFiles('peppol-bis', 'rules/examples/*.xml').map((path) => ['peppol-bis', path]),
    ...listSpecFiles('peppol-bis', 'rules/national-examples/**/*.xml').map((path) => [
      'peppol-bis',
      path,
    ]),
    ...listSpecFiles('peppol-bis', 'rules/unit-UBL-*/*.xml').map((path) => ['peppol-bis', path]),
    ...listSpecFiles('en16931', 'test/CreditNote-unit-UBL/*.xml').map((path) => ['en16931', path]),
    ...listSpecFiles('en16931', 'test/Invoice-unit-UBL/*.xml').map((path) => ['en16931', path]),
  ] as ['en16931' | 'peppol-bis', string][];
  for (const [source, path] of files) {
    const xml = readSpecFile(source, path);
    const visit = (element: XmlElement): void => {
      const local = element.name.slice(element.name.indexOf(':') + 1);
      if (local === 'Invoice' || local === 'CreditNote') {
        documents.push([
          `${path}#${String(documents.length)}`,
          element,
          xml.slice(element.start, element.end),
        ]);
        return;
      }
      for (const child of element.children) {
        if (child instanceof XmlElement) {
          visit(child);
        }
      }
    };
    visit(parseXml(xml, { includeOffsets: true }).root!);
  }
  return documents;
}

describe('readUbl() over the pinned corpora', () => {
  const documents = corpus();

  it('covers the examples and every fragment of the test suites', () => {
    expect(documents).toHaveLength(13 + 1805);
  });

  it('reads every value the model holds at the same path, with the same value and attributes', () => {
    const misplaced = documents.flatMap(([name, , source]) => {
      const parsed = parse(source);
      const view = readUbl(parsed);
      const differences: string[] = [];
      walk(parsed.document, parsed.document.kind, (node, value, path) => {
        if (node.kind === 'text' && !holds(viewAt(view, path), value)) {
          differences.push(`${name} ${path.join('.')}`);
        }
      });
      return differences;
    });

    expect(misplaced).toEqual([]);
  });

  it('reads every leaf the document states where UBL 2.1 defines it, with its attributes, and nothing else', () => {
    const lost = documents.flatMap(([name, element, source]) => {
      const { entries, undeclared } = censusOfView(readUbl(parse(source)));
      const expected = censusOfXml(element);
      return [
        ...(isDeepStrictEqual(entries, expected)
          ? []
          : [`${name}: ${difference(expected, entries)}`]),
        ...undeclared.map((prop) => `${name}: undeclared ${prop}`),
      ];
    });

    expect(lost).toEqual([]);
  });

  it('reads every document into the view parse() of einvoice-ts/oioubl reads from its XML', () => {
    const differing = documents.flatMap(([name, , source]) =>
      isDeepStrictEqual(parseUbl(source).document, readUbl(parse(source))) ? [] : [name],
    );

    expect(differing).toEqual([]);
  });
});

/**
 * What two sorted censuses do not share, for a readable failure.
 *
 * @param expected - The XML's census.
 * @param actual - The view's census.
 * @returns The entries missing from the view and the ones it has in excess.
 */
function difference(expected: readonly string[], actual: readonly string[]): string {
  const rest = [...actual];
  const missing = expected.filter((entry) => {
    const index = rest.indexOf(entry);
    if (index === -1) {
      return true;
    }
    rest.splice(index, 1);
    return false;
  });
  return `missing ${JSON.stringify(missing)}, extra ${JSON.stringify(rest)}`;
}
