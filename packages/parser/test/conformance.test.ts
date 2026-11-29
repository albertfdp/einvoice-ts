/**
 * The parser against the specification's own files: every Peppol example document, every national
 * example and every `<test>` fragment of the two official test suites.
 *
 * These need `pnpm spec:fetch`; CI runs it before the test job.
 */
import type { DocumentKind, UncheckedDocument } from '@einvoice-ts/core';

import { toXPath, walk } from '@einvoice-ts/core/schema';
import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { describe, expect, it } from 'vitest';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';
import { localNameOf } from '../src/namespaces.ts';
import { parse } from '../src/parse.ts';

/**
 * Every leaf element and every attribute of a document, as `name=value` entries, sorted.
 *
 * Comparing the census of the XML with the census of the model says that the parser kept every
 * value the document carries, put none of them twice and invented none: the property the round
 * trip through the serializer will assert once `@einvoice-ts/serializer` lands.
 *
 * @param xml - The document, as text.
 * @returns The entries, sorted.
 */
function censusOfXml(xml: string): string[] {
  const entries: string[] = [];
  const visit = (element: XmlElement): void => {
    const local = localNameOf(element.name);
    for (const [name, value] of Object.entries(element.attributes)) {
      if (!name.startsWith('xmlns') && !name.startsWith('xsi:')) {
        entries.push(`${local}@${name}=${value}`);
      }
    }
    const children = element.children.filter((child) => child instanceof XmlElement);
    if (children.length === 0) {
      entries.push(`${local}=${element.text}`);
      return;
    }
    for (const child of children) {
      visit(child);
    }
  };
  visit(parseXml(xml).root!);
  return entries.sort();
}

/**
 * The same census, taken from the model the parser produced.
 *
 * @param document - The parsed document.
 * @param kind - Which document it is.
 * @returns The entries, sorted.
 */
function censusOfModel(document: UncheckedDocument, kind: DocumentKind): string[] {
  const entries: string[] = [];
  walk(document, kind, (node, value) => {
    if (node.kind !== 'text') {
      return;
    }
    if (typeof value === 'string') {
      entries.push(`${node.name}=${value}`);
      return;
    }
    for (const [prop, text] of Object.entries(value as Record<string, string>)) {
      const attribute = node.attrs?.find((candidate) => candidate.prop === prop);
      entries.push(
        attribute === undefined ? `${node.name}=${text}` : `${node.name}@${attribute.name}=${text}`,
      );
    }
  });
  return entries.sort();
}

/**
 * The UBL documents a `<testSet>` file holds, as the source text of each fragment.
 *
 * Every fragment declares its own namespaces on its document element, so slicing it out of the
 * source with the offsets the parser recorded yields a document that stands on its own.
 *
 * @param xml - The test set, as text.
 * @returns One document per `<test>`.
 */
function fragmentsOf(xml: string): string[] {
  const fragments: string[] = [];
  const visit = (element: XmlElement): void => {
    const local = localNameOf(element.name);
    if (local === 'Invoice' || local === 'CreditNote') {
      fragments.push(xml.slice(element.start, element.end));
      return;
    }
    for (const child of element.children) {
      if (child instanceof XmlElement) {
        visit(child);
      }
    }
  };
  visit(parseXml(xml, { includeOffsets: true }).root!);
  return fragments;
}

const examples = listSpecFiles('peppol-bis', 'rules/examples/*.xml');
const nationalExamples = listSpecFiles('peppol-bis', 'rules/national-examples/**/*.xml');
const testSets = [
  ...listSpecFiles('peppol-bis', 'rules/unit-UBL-*/*.xml').map((path) => ['peppol-bis', path]),
  ...listSpecFiles('en16931', 'test/CreditNote-unit-UBL/*.xml').map((path) => ['en16931', path]),
  ...listSpecFiles('en16931', 'test/Invoice-unit-UBL/*.xml').map((path) => ['en16931', path]),
] as ['en16931' | 'peppol-bis', string][];

describe('the Peppol example documents', () => {
  it('is the complete set of them', () => {
    expect(examples).toHaveLength(10);
    expect(nationalExamples).toHaveLength(3);
  });

  it.each(examples)('%s parses with nothing to report', (path) => {
    const result = parse(readSpecFile('peppol-bis', path));

    expect(result.diagnostics).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it.each(examples)('%s keeps every value the document carries', (path) => {
    const xml = readSpecFile('peppol-bis', path);
    const { document } = parse(xml);

    expect(censusOfModel(document, document.kind)).toEqual(censusOfXml(xml));
  });

  it('reads both document kinds off the document element', () => {
    const kinds = examples.map((path) => parse(readSpecFile('peppol-bis', path)).document.kind);

    expect(new Set(kinds)).toEqual(new Set(['CreditNote', 'Invoice']));
  });
});

describe('the national example documents', () => {
  it.each(nationalExamples.filter((path) => path.includes('/GR/')))(
    '%s keeps every value the document carries',
    (path) => {
      const xml = readSpecFile('peppol-bis', path);
      const { document } = parse(xml);

      expect(censusOfModel(document, document.kind)).toEqual(censusOfXml(xml));
    },
  );

  it('drops from the Norwegian example only what the UBL subset forbids', () => {
    const xml = readSpecFile('peppol-bis', 'rules/national-examples/NO/Norwegian-example-1.xml');
    const { document } = parse(xml);
    const kept = censusOfModel(document, document.kind);
    const dropped = censusOfXml(xml).filter((entry) => {
      const at = kept.indexOf(entry);
      if (at === -1) {
        return true;
      }
      kept.splice(at, 1);
      return false;
    });

    expect(dropped).toEqual(Array.from({ length: 4 }, () => 'ID@schemeID=UNCL5305'));
    expect(kept).toEqual([]);
  });

  it('points each out-of-sequence element of the Greek example at its own index', () => {
    const { diagnostics } = parse(
      readSpecFile('peppol-bis', 'rules/national-examples/GR/GR-base-example-correct.xml'),
    );
    const out = diagnostics.filter((issue) => issue.id === 'EINV-XML-ORDER');

    expect(out.map((issue) => issue.pathString)).toEqual([
      'additionalDocumentReference[0]',
      'additionalDocumentReference[1]',
    ]);
    expect(out.map((issue) => issue.xpath)).toEqual([
      toXPath(['additionalDocumentReference', 0], 'Invoice'),
      toXPath(['additionalDocumentReference', 1], 'Invoice'),
    ]);
    expect(new Set(out.map((issue) => issue.family))).toEqual(new Set(['xml']));
  });

  it('reports the Greek examples as out of sequence and the Norwegian one as a warning', () => {
    // The two Greek examples put cac:AdditionalDocumentReference after the customer party, which
    // the UBL sequence does not allow; the Norwegian one spells out the tax category scheme.
    const report = (path: string): string[] => [
      ...new Set(parse(readSpecFile('peppol-bis', path)).diagnostics.map((issue) => issue.id)),
    ];

    expect(report('rules/national-examples/GR/GR-base-example-correct.xml')).toEqual([
      'EINV-XML-ORDER',
    ]);
    expect(report('rules/national-examples/GR/GR-base-example-TaxRepresentative.xml')).toEqual([
      'EINV-XML-ORDER',
    ]);
    expect(report('rules/national-examples/NO/Norwegian-example-1.xml')).toEqual(['UBL-CR-679']);
  });
});

describe('the official test suites', () => {
  it('holds every test set of both suites', () => {
    expect(testSets).toHaveLength(436);
  });

  it.each(testSets)('every fragment of %s/%s parses', (source, path) => {
    const fragments = fragmentsOf(readSpecFile(source, path));

    for (const fragment of fragments) {
      expect(() => parse(fragment)).not.toThrow();
    }
  });

  it('reports UBL-SR-18 on the official fragments exactly where the testSet expects it', () => {
    // Test #2 repeats the buyer's VAT tax scheme, which the model holds once: only the parser can
    // count the second company id.
    const [single, repeated, ...rest] = fragmentsOf(
      readSpecFile('en16931', 'test/Invoice-unit-UBL/UBL-SR-18.xml'),
    ).map((fragment) => parse(fragment).diagnostics.filter((issue) => issue.id === 'UBL-SR-18'));

    expect(rest).toEqual([]);
    expect(single).toEqual([]);
    expect(repeated?.map((issue) => issue.severity)).toEqual(['fatal']);
  });

  it('reports UBL-SR-12 on the official fragments exactly where the testSet expects it', () => {
    // Test #2 gives the seller two VAT tax schemes. The parser decides UBL-SR-12 for a parsed
    // document, counting the company ids of every one of them, the ones the model drops included.
    const [single, repeated, ...rest] = fragmentsOf(
      readSpecFile('en16931', 'test/Invoice-unit-UBL/UBL-SR-12.xml'),
    ).map((fragment) => parse(fragment).diagnostics.filter((issue) => issue.id === 'UBL-SR-12'));

    expect(rest).toEqual([]);
    expect(single).toEqual([]);
    expect(repeated?.map((issue) => [issue.severity, issue.contextXPath])).toEqual([
      ['fatal', '/ubl:Invoice'],
    ]);
  });

  it.each(['test/Invoice-unit-UBL/UBL-SR-42.xml', 'test/CreditNote-unit-UBL/UBL-SR-42.xml'])(
    'reports UBL-SR-13 next to UBL-SR-42 on the third supplier tax scheme of %s',
    (path) => {
      // Test #2 adds a third tax scheme, which the model drops, to a VAT and a TAX one: two company
      // ids under a scheme that is not VAT, which the Schematron reports as UBL-SR-13 as well.
      const reports = fragmentsOf(readSpecFile('en16931', path)).map((fragment) =>
        parse(fragment)
          .diagnostics.filter((issue) => issue.id === 'UBL-SR-13' || issue.id === 'UBL-SR-42')
          .map((issue) => `${issue.id} ${issue.xpath}`),
      );
      const schemes = `/${path.includes('CreditNote') ? 'ubl:CreditNote' : 'ubl:Invoice'}/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[3]`;

      expect(reports).toEqual([[], [`UBL-SR-42 ${schemes}`, `UBL-SR-13 ${schemes}/cbc:CompanyID`]]);
    },
  );

  it('covers 1837 fragments, all but one set holding invoices or credit notes', () => {
    const counts = testSets.map(
      ([source, path]) => [path, fragmentsOf(readSpecFile(source, path)).length] as const,
    );

    expect(counts.reduce((total, [, count]) => total + count, 0)).toBe(1837);
    // The only test set built on another UBL document type: it checks an organisation number on
    // a `ubl:Order`, which this library does not parse.
    expect(counts.filter(([, count]) => count === 0).map(([path]) => path)).toEqual([
      'rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R041.xml',
    ]);
  });
});
