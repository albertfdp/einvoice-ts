/**
 * The official OIOUBL 2.1 Schematron of the Danish Business Authority in the oracle.
 *
 * The release ships its Schematron compiled: `Stylesheets/OIOUBL_{Invoice,CreditNote}_Schematron.xsl`
 * (pinned as the `oioubl` spec source) are run through Saxon as published, without a SchXslt2
 * step, so the oracle checks exactly what the official pipeline runs. They do not write SVRL but a
 * report of their own:
 *
 * ```xml
 * <Schematron>
 *   <Information>Checking OIOUBL-2.1 Invoice,2026-05-01, Version 1.17.2.ec0bcd89</Information>
 *   <Error context="Invoice/cbc:DocumentCurrencyCode">
 *     <Pattern>…</Pattern>
 *     <Description>[F-INV012] There is a LineExtensionAmount …</Description>
 *     <Xpath>/Invoice[1]/cbc:DocumentCurrencyCode[1]</Xpath>
 *   </Error>
 * </Schematron>
 * ```
 *
 * The asserts carry no `id` or `flag`: the rule id is the bracketed prefix of each message, and a
 * `W-` id is a warning. An id without the `F-`/`W-` letter (the `OIOUBL-Common-GP*` emission-data
 * rules of release 1.16) counts as fatal, since the stylesheet writes every failed assert as an
 * `<Error>` and only the letter marks a warning. One report, F-INV171's, also writes its message as
 * a stray `<Description>` before its `<Error>`; the oracle skips it.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { OracleDocument, OracleOutcome, OracleStylesheet } from './run.ts';
import type { RunProcess, SaxonRuntime } from './saxon.ts';
import type { FailedAssert } from './svrl.ts';

import { listSpecFiles, readSpecFile, specFile } from '../../scripts/lib/spec-files.ts';
import { sha256 } from './lock.ts';
import { runSchematron } from './run.ts';

/** The compiled stylesheet of each document type, as a path of the `oioubl` spec source. */
export const OIOUBL_STYLESHEETS = {
  CreditNote: 'Stylesheets/OIOUBL_CreditNote_Schematron.xsl',
  Invoice: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
} as const;

/** A document type the OIOUBL stylesheets of the oracle check. */
export type OioublDocumentType = keyof typeof OIOUBL_STYLESHEETS;

/** The UBL namespace of each document type. */
const NAMESPACES: Readonly<Record<OioublDocumentType, string>> = {
  CreditNote: 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
  Invoice: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
};

/** The bracketed rule id a message starts with, e.g. `[F-INV012]`. */
const RULE_ID = /^\s*\[([^\]\s]+)\]/u;

/**
 * Reads the rule id and the flag of a failed assert from its message.
 *
 * @param description - The text of the assert's `<Description>`.
 * @returns The id and `fatal` or `warning`.
 * @throws {Error} When the message does not start with a bracketed id. The error does not quote
 *   the message, which is OIOUBL text and would reach a public CI log (#92).
 */
export function oioublRuleId(description: string): Pick<FailedAssert, 'flag' | 'id'> {
  const id = RULE_ID.exec(description)?.[1];
  if (id === undefined) {
    throw new Error('OIOUBL failed assert without a rule id.');
  }
  return { flag: id.startsWith('W-') ? 'warning' : 'fatal', id };
}

/**
 * The failed asserts of a report of a compiled OIOUBL stylesheet, in report order. Their location
 * is the stylesheet's `<Xpath>`: prefixed steps with positions, `/Invoice[1]/cbc:Note[1]`.
 *
 * @param xml - The report.
 * @returns The failed asserts.
 * @throws {Error} When the document is not such a report, holds an element other than
 *   `<Information>`, `<Error>` and a stray `<Description>`, or an `<Error>` lacks its rule id or
 *   `<Xpath>`.
 */
export function parseOioublReport(xml: string): FailedAssert[] {
  const root = rootElement(xml);
  if (root.name !== 'Schematron') {
    throw new Error(`Not an OIOUBL Schematron report: <${root.name}>.`);
  }
  return elements(root).flatMap((child) => {
    // F-INV171's report writes its message as a `<Description>` of its own, then its `<Error>`.
    if (child.name === 'Information' || child.name === 'Description') {
      return [];
    }
    if (child.name !== 'Error') {
      throw new Error(`Unexpected <${child.name}> in an OIOUBL Schematron report.`);
    }
    const parts = elements(child);
    const { flag, id } = oioublRuleId(
      parts.find((part) => part.name === 'Description')?.text ?? '',
    );
    const location = parts.find((part) => part.name === 'Xpath')?.text.trim() ?? '';
    if (location === '') {
      throw new Error(`OIOUBL failed assert ${id} without an Xpath.`);
    }
    return [{ flag, id, location }];
  });
}

/**
 * Which OIOUBL stylesheet checks a document, read from its root element.
 *
 * @param xml - The document.
 * @returns `Invoice` or `CreditNote`.
 * @throws {Error} When the root is not a UBL Invoice or CreditNote.
 */
export function oioublDocumentType(xml: string): OioublDocumentType {
  const root = rootElement(xml);
  const separator = root.name.indexOf(':');
  const local = root.name.slice(separator + 1);
  const declaration = separator === -1 ? 'xmlns' : `xmlns:${root.name.slice(0, separator)}`;
  const namespace = root.attributes[declaration] ?? '';
  const type = (Object.keys(NAMESPACES) as OioublDocumentType[]).find(
    (candidate) => candidate === local && NAMESPACES[candidate] === namespace,
  );
  if (type === undefined) {
    throw new Error(`Not an OIOUBL Invoice or CreditNote: <Q{${namespace}}${local}>.`);
  }
  return type;
}

/**
 * The pinned compiled stylesheets, each keyed (for the report cache) by a digest of its text and
 * of the pinned jars, so a re-pin or a Saxon bump starts a fresh cache.
 *
 * @param artifactsDigest - The digest of the pinned jars (`OracleArtifacts.digest`).
 * @returns The stylesheet of each document type.
 * @throws {Error} When the `oioubl` source has not been fetched.
 */
export function oioublStylesheets(
  artifactsDigest: string,
): Record<OioublDocumentType, OracleStylesheet> {
  const sheet = (type: OioublDocumentType): OracleStylesheet => ({
    digest: sha256(
      `${sha256(readSpecFile('oioubl', OIOUBL_STYLESHEETS[type]))}\n${artifactsDigest}`,
    ),
    path: specFile('oioubl', OIOUBL_STYLESHEETS[type]),
  });
  return { CreditNote: sheet('CreditNote'), Invoice: sheet('Invoice') };
}

/**
 * The Invoice and CreditNote examples of the pinned release, by their path in it.
 *
 * @returns The documents, sorted by path.
 * @throws {Error} When the `oioubl` source has not been fetched.
 */
export function oioublExamples(): OracleDocument[] {
  return listSpecFiles('oioubl', 'Eksempelfiler/*.xml').map((path) => ({
    name: path,
    xml: readSpecFile('oioubl', path),
  }));
}

/**
 * Runs each document through the OIOUBL stylesheet of its type, one Saxon run per type.
 *
 * @param documents - Invoices and credit notes; names must be unique.
 * @param runtime - Java and the classpath.
 * @param stylesheets - The stylesheet of each document type.
 * @param options - Cache location and process runner, as {@link runSchematron} takes them.
 * @param options.cacheDir - The cache directory.
 * @param options.run - Runs the Java process (injected by tests).
 * @returns What the OIOUBL Schematron said about every document, by name, in document order.
 * @throws {Error} When a document is not an Invoice or CreditNote, or Saxon fails without leaving
 *   a failed document to account for it.
 */
export function runOioubl(
  documents: readonly OracleDocument[],
  runtime: SaxonRuntime,
  stylesheets: Readonly<Record<OioublDocumentType, OracleStylesheet>>,
  options: { cacheDir?: string; run?: RunProcess } = {},
): Map<string, OracleOutcome> {
  const types = documents.map((document) => oioublDocumentType(document.xml));
  const outcomes: [string, OracleOutcome][] = [];
  for (const type of Object.keys(OIOUBL_STYLESHEETS) as OioublDocumentType[]) {
    // A type without documents starts no Saxon run: runSchematron has nothing pending.
    const group = documents.filter((_document, index) => types[index] === type);
    outcomes.push(
      ...runSchematron(group, stylesheets[type], runtime, {
        ...options,
        parseReport: parseOioublReport,
      }),
    );
  }
  const order = documents.map((document) => document.name);
  return new Map(outcomes.toSorted(([a], [b]) => order.indexOf(a) - order.indexOf(b)));
}

/**
 * The root element of a document.
 *
 * @param xml - The document.
 * @returns Its root element.
 * @throws {Error} When the document is not well-formed.
 */
function rootElement(xml: string): XmlElement {
  const { root } = parseXml(xml);
  // parse-xml types `root` as nullable, but a document without a root element fails to parse.
  /* v8 ignore next 3 -- @preserve */
  if (root === null) {
    throw new Error('XML document without a root element.');
  }
  return root;
}

/**
 * The element children of an element.
 *
 * @param element - The parent.
 * @returns Its child elements, in document order.
 */
function elements(element: XmlElement): XmlElement[] {
  return element.children.filter((child): child is XmlElement => child instanceof XmlElement);
}
