/**
 * The documents the oracle and the library are compared on, and the ruleset composition each one
 * is validated with.
 *
 * The official corpus is the pinned specification's own documents: the Peppol examples and
 * national examples, the CEN `test/testfiles`, and every `<test>` fragment of every Peppol and CEN
 * testSet. The fixture corpus is this repository's: the serializer's complete documents, builder
 * output, and the Peppol examples round-tripped through the parser and the serializer.
 *
 * Which Schematron files run on a document follows how the official validators run them: the CEN
 * testSets and test files (`tc434-ubl`) against the CEN file alone, everything Peppol against the
 * CEN file and then the Peppol file, which applies its national rules by supplier country.
 */
import type { RulesetComposition } from '@einvoice-ts/validator';

import { createCreditNote, createInvoice } from '@einvoice-ts/core';
import { parse } from '@einvoice-ts/parser';
import { serialize } from '@einvoice-ts/serializer';
import {
  dkRuleset,
  en16931Ruleset,
  peppolRuleset,
  resolveDocumentRuleset,
} from '@einvoice-ts/validator';
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import { creditNoteInput, invoiceInput } from '../../packages/core/test/fixtures.ts';
import { fullCreditNote, fullInvoice } from '../../packages/serializer/test/fixtures.ts';
import { listSpecFiles, readSpecFile } from '../../scripts/lib/spec-files.ts';

/** Where a corpus document comes from. */
export type CorpusPart =
  | 'cen-testfile'
  | 'example'
  | 'fixture'
  | 'mutation'
  | 'national-example'
  | 'probe'
  | 'testset';

/** Which Schematron files run: `cen` the CEN file alone, `peppol` the CEN file and the Peppol one. */
export type SchematronScope = 'cen' | 'peppol';

/** One document of the corpus. */
export interface CorpusDocument {
  /** A unique name: the spec path, with `#<test>` for a testSet fragment. */
  readonly name: string;
  /** Where it comes from. */
  readonly part: CorpusPart;
  /** Which Schematron files run on it. */
  readonly scope: SchematronScope;
  /** The document. */
  readonly xml: string;
}

/** A document of a corpus source that is not compared, with the reason. */
export interface ExcludedDocument {
  /** The name it would have had. */
  readonly name: string;
  /** Why it is not compared. */
  readonly reason: string;
}

/** A corpus: the documents compared, and those left out. */
export interface Corpus {
  /** The documents compared, in a stable order. */
  readonly documents: readonly CorpusDocument[];
  /** What was left out, with reasons. */
  readonly excluded: readonly ExcludedDocument[];
}

/** A ruleset composition, with a short label for reports. */
export interface Composition {
  /** `en16931`, `peppol` or `peppol+dk`. */
  readonly label: string;
  /** The composition. */
  readonly ruleset: RulesetComposition;
}

/** EN 16931 alone: the CEN corpus. */
const EN16931: Composition = { label: 'en16931', ruleset: [en16931Ruleset] };
/** EN 16931 and Peppol: Peppol documents of a non-Danish supplier. */
const PEPPOL: Composition = { label: 'peppol', ruleset: [en16931Ruleset, peppolRuleset] };
/** EN 16931, Peppol and the Danish rules: Peppol documents of a Danish supplier. */
const PEPPOL_DK: Composition = {
  label: 'peppol+dk',
  ruleset: [en16931Ruleset, peppolRuleset, dkRuleset],
};

/** The document elements the library models. */
const DOCUMENT_ROOTS = new Set(['CreditNote', 'Invoice']);

/**
 * The official corpus.
 *
 * @returns The documents, examples first, then the CEN test files, then the testSet fragments.
 */
export function officialCorpus(): Corpus {
  const documents: CorpusDocument[] = [];
  const excluded: ExcludedDocument[] = [];
  const spec = (source: 'en16931' | 'peppol-bis', glob: string) =>
    listSpecFiles(source, glob).map((path) => ({
      name: `${source}/${path}`,
      xml: readSpecFile(source, path),
    }));

  for (const { name, xml } of spec('peppol-bis', 'rules/examples/*.xml')) {
    documents.push({ name, part: 'example', scope: 'peppol', xml });
  }
  for (const { name, xml } of spec('peppol-bis', 'rules/national-examples/**/*.xml')) {
    documents.push({ name, part: 'national-example', scope: 'peppol', xml });
  }
  for (const { name, xml } of spec('en16931', 'test/testfiles/*.xml')) {
    documents.push({ name, part: 'cen-testfile', scope: 'cen', xml });
  }
  const testSets = [
    ...spec('peppol-bis', 'rules/unit-UBL-*/*.xml'),
    ...spec('en16931', 'test/Invoice-unit-UBL/*.xml'),
    ...spec('en16931', 'test/CreditNote-unit-UBL/*.xml'),
  ];
  for (const { name, xml } of testSets) {
    const fragments = testSetFragments(xml, name);
    documents.push(...fragments.documents);
    excluded.push(...fragments.excluded);
  }

  return { documents: withRoots(documents, excluded), excluded };
}

/**
 * The fixture corpus: the serializer's complete documents, builder output and the Peppol
 * examples round-tripped through `parse()` and `serialize()`.
 *
 * @returns The documents.
 */
export function fixtureCorpus(): Corpus {
  const line = {
    id: '1',
    invoicedQuantity: { unitCode: 'DAY', value: 7 },
    item: { classifiedTaxCategory: { id: 'S' as const, percent: 25 }, name: 'Consulting' },
    price: { priceAmount: 400 },
  };
  const creditLine = {
    creditedQuantity: { unitCode: 'DAY', value: 7 },
    id: '1',
    item: { classifiedTaxCategory: { id: 'S' as const, percent: 25 }, name: 'Consulting' },
    price: { priceAmount: 400 },
  };
  const built = [
    { name: 'fixture/serializer/full-invoice.xml', xml: serialize(fullInvoice) },
    { name: 'fixture/serializer/full-credit-note.xml', xml: serialize(fullCreditNote) },
    {
      name: 'fixture/core/create-invoice.xml',
      xml: serialize(createInvoice(invoiceInput({ invoiceLine: [line] }))),
    },
    {
      name: 'fixture/core/create-credit-note.xml',
      xml: serialize(createCreditNote(creditNoteInput({ creditNoteLine: [creditLine] }))),
    },
    ...listSpecFiles('peppol-bis', 'rules/examples/*.xml').map((path) => ({
      name: `fixture/round-trip/${path.slice(path.lastIndexOf('/') + 1)}`,
      xml: serialize(parse(readSpecFile('peppol-bis', path)).document),
    })),
  ];
  return {
    documents: built.map(({ name, xml }) => ({
      name,
      part: 'fixture',
      scope: resolveDocumentRuleset(parse(xml).document).includes(peppolRuleset) ? 'peppol' : 'cen',
      xml,
    })),
    excluded: [],
  };
}

/**
 * The fragments of a testSet, each as a standalone document.
 *
 * A fragment inherits the namespace declarations in scope on its ancestors, as an XSLT copy of
 * the element would, so that it is namespace-well-formed on its own.
 *
 * @param xml - The testSet file.
 * @param name - Its name.
 * @returns The fragments that are invoices or credit notes, and the others as excluded.
 * @throws {Error} When the file is not a testSet, its configuration is unknown, or a test has no
 *   document.
 */
export function testSetFragments(xml: string, name: string): Corpus {
  const { root } = parseXml(xml, { includeOffsets: true });
  if (root?.name !== 'testSet') {
    throw new Error(`${name}: not a testSet.`);
  }
  const configuration = root.attributes['configuration'] ?? '';
  const scope = scopeOfConfiguration(configuration, name);
  const inherited = namespaceDeclarations(root);

  const documents: CorpusDocument[] = [];
  const excluded: ExcludedDocument[] = [];
  elementChildren(root)
    .filter((child) => child.name === 'test')
    .forEach((test, position) => {
      const fragmentName = `${name}#${String(position + 1)}`;
      const element = elementChildren(test).find((child) => child.name !== 'assert');
      if (element === undefined) {
        throw new Error(`${fragmentName}: the test has no document.`);
      }
      const local = element.name.slice(element.name.indexOf(':') + 1);
      if (!DOCUMENT_ROOTS.has(local)) {
        excluded.push({
          name: fragmentName,
          reason: `<${element.name}> is not an invoice or credit note`,
        });
        return;
      }
      documents.push({
        name: fragmentName,
        part: 'testset',
        scope,
        xml: withDeclarations(xml.slice(element.start, element.end), element, {
          ...inherited,
          ...namespaceDeclarations(test),
        }),
      });
    });
  return { documents, excluded };
}

/**
 * The composition a document is validated with: EN 16931 alone for the CEN scope; EN 16931 and
 * Peppol for Peppol documents, plus the Danish rules when the supplier's address country is `DK`
 * (the Peppol Schematron's `$DKSupplierCountry`), because the official validator applies national
 * rules by supplier country while this library makes them opt-in.
 *
 * @param document - The document.
 * @returns The composition.
 */
export function compositionFor(document: Pick<CorpusDocument, 'scope' | 'xml'>): Composition {
  if (document.scope === 'cen') {
    return EN16931;
  }
  return supplierAddressCountry(document.xml) === 'DK' ? PEPPOL_DK : PEPPOL;
}

/**
 * The supplier's postal address country code, as the Peppol Schematron's `$DKSupplierCountry`
 * reads it: the text of the first
 * `cac:AccountingSupplierParty/cac:Party/cac:PostalAddress/cac:Country/cbc:IdentificationCode`.
 *
 * @param xml - The document.
 * @returns The code, or `undefined` when there is none.
 */
export function supplierAddressCountry(xml: string): string | undefined {
  let element: undefined | XmlElement = parseXml(xml).root ?? undefined;
  for (const step of ['AccountingSupplierParty', 'Party', 'PostalAddress', 'Country']) {
    element = elementChildren(element).find(
      (child) => child.name.endsWith(`:${step}`) || child.name === step,
    );
  }
  const code = elementChildren(element).find(
    (child) => child.name.endsWith(':IdentificationCode') || child.name === 'IdentificationCode',
  );
  return code?.text;
}

/**
 * Maps a testSet `configuration` to the Schematron files it runs.
 *
 * @param configuration - The attribute.
 * @param name - The testSet, for the error.
 * @returns The scope.
 * @throws {Error} For an unknown configuration.
 */
function scopeOfConfiguration(configuration: string, name: string): SchematronScope {
  if (configuration === 'tc434-ubl') {
    return 'cen';
  }
  if (configuration.startsWith('peppolbis-')) {
    return 'peppol';
  }
  throw new Error(`${name}: unknown testSet configuration \`${configuration}\`.`);
}

/**
 * Moves documents whose root the library does not model into `excluded`.
 *
 * @param documents - The candidates.
 * @param excluded - Receives what is left out.
 * @returns The documents kept.
 */
function withRoots(documents: CorpusDocument[], excluded: ExcludedDocument[]): CorpusDocument[] {
  return documents.filter((document) => {
    const root = parseXml(document.xml).root?.name ?? '';
    const local = root.slice(root.indexOf(':') + 1);
    if (DOCUMENT_ROOTS.has(local)) {
      return true;
    }
    excluded.push({ name: document.name, reason: `<${root}> is not an invoice or credit note` });
    return false;
  });
}

/**
 * The element children of an element.
 *
 * @param element - The element, if any.
 * @returns Its element children.
 */
function elementChildren(element: undefined | XmlElement): XmlElement[] {
  return (element?.children ?? []).filter(
    (child): child is XmlElement => child instanceof XmlElement,
  );
}

/**
 * The namespace declarations an element carries.
 *
 * @param element - The element.
 * @returns `xmlns` / `xmlns:<prefix>` attributes and their values.
 */
function namespaceDeclarations(element: XmlElement): Record<string, string> {
  return Object.fromEntries(
    Object.entries(element.attributes).filter(
      ([name]) => name === 'xmlns' || name.startsWith('xmlns:'),
    ),
  );
}

/**
 * Adds the inherited namespace declarations the fragment's root does not redeclare.
 *
 * @param fragment - The fragment's text.
 * @param element - The fragment's root, as parsed in the testSet.
 * @param inherited - The declarations in scope on its ancestors.
 * @returns The standalone fragment.
 */
function withDeclarations(
  fragment: string,
  element: XmlElement,
  inherited: Readonly<Record<string, string>>,
): string {
  const missing = Object.entries(inherited).filter(([name]) => !(name in element.attributes));
  if (missing.length === 0) {
    return fragment;
  }
  const declarations = missing
    .map(
      ([name, value]) => ` ${name}="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`,
    )
    .join('');
  return `<${element.name}${declarations}${fragment.slice(element.name.length + 1)}`;
}
