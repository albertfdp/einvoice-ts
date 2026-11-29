/**
 * The entry points of the parser: XML in, an `Unchecked*` document and its structural
 * diagnostics out.
 *
 * Parsing never reports a rule violation by throwing: a document that is well-formed XML and has
 * a UBL document element always yields a model, however wrong its contents. The three errors that
 * are thrown - malformed XML, an unsupported root, the wrong document kind - are things the
 * caller has to fix in code before any of this makes sense.
 */
import type {
  DocumentKind,
  DroppedAttribute,
  DroppedRoot,
  Issue,
  IssueLocation,
  UncheckedCreditNote,
  UncheckedDocument,
  UncheckedInvoice,
} from '@einvoice-ts/core';

import {
  DocumentKindError,
  isFatal,
  NS,
  UnsupportedDocumentError,
  XmlSyntaxError,
} from '@einvoice-ts/core';
import { parseXml, XmlError } from '@rgrove/parse-xml';

import { createElementLocator, createLocator } from './locations';
import { mapDocument } from './mapper';
import { childScope, resolveElement, ROOT_SCOPE } from './namespaces';

/**
 * What a parse produced: the model, everything wrong with the document's structure, whether any
 * of it is fatal, and a way to find an element of the source by its XPath.
 *
 * `document` is always present. A document with fatal diagnostics is still mapped as far as it
 * could be, which is what makes a parse plus a validation report every problem at once instead of
 * stopping at the first.
 *
 * @example
 * ```ts
 * import { parseInvoice } from '@einvoice-ts/parser';
 *
 * const result: ParseResult<UncheckedInvoice> = parseInvoice(xml);
 * if (!result.ok) console.error(result.diagnostics.map((issue) => issue.id));
 * ```
 */
export interface ParseResult<T> {
  /** Every structural problem found, in document order. */
  readonly diagnostics: readonly Issue[];
  /** The model, mapped as far as the document allowed. */
  readonly document: T;
  /**
   * Every element the model has no place for, outermost first, in document order, each with its
   * content: an element the Peppol syntax forbids (a `UBL-CR-*` warning), one UBL does not define
   * there, or an occurrence over the cap the model puts on it. Empty when the model holds the
   * whole document. Pass it to `validate()`, with `diagnostics`, so that the rules check this
   * content too, as the Schematron does.
   *
   * @example
   * ```ts
   * import { parse, validate } from 'einvoice-ts';
   *
   * const { diagnostics, document, dropped } = parse(xml);
   * dropped.map((element) => element.xpath); // ['/ubl:Invoice/cac:AccountingSupplierParty/...']
   * validate(document, { diagnostics, dropped });
   * ```
   */
  readonly dropped: readonly DroppedRoot[];
  /**
   * Every attribute in no namespace of an element the model holds that the Peppol syntax does not
   * declare there, in document order, each with the model path of its element: the attributes the
   * model has no place for, such as OIOUBL's `schemeID="DK:SE"` on a `cbc:CompanyID`. Empty when
   * there is none. Namespace declarations, `xsi:` attributes and attributes in a namespace are
   * left out, and so are the attributes of a dropped element, which its record in `dropped` keeps.
   * The diagnostics report them as before; `readUbl()` reads them, and the validator does not.
   *
   * @example
   * ```ts
   * import { parse } from 'einvoice-ts';
   *
   * const { droppedAttributes } = parse(xml); // an OIOUBL 2.02 invoice
   * droppedAttributes[0]; // { name: 'schemeAgencyID', path: ['profileId'], value: '320', xpath: '/ubl:Invoice/cbc:ProfileID/@schemeAgencyID' }
   * ```
   */
  readonly droppedAttributes: readonly DroppedAttribute[];
  /**
   * Where in the source XML the element an XPath names starts, as the diagnostics' `location`
   * gives it: the line and column of its start tag.
   *
   * The XPath is spelled as the parser's diagnostics and the validator's issues spell it:
   * `/ubl:Invoice/cac:InvoiceLine[2]/cbc:ID`, with the canonical `ubl`, `cac` and `cbc` prefixes
   * whatever prefixes the document uses. A step without a position is the first occurrence, as
   * `[1]` is (`cac:InvoiceLine/cbc:ID` is `cac:InvoiceLine[1]/cbc:ID`), and an XPath that ends in
   * an attribute (`cbc:PayableAmount/@currencyID`) names the element that carries it. Elements
   * the model dropped can be found too, at the XPath their diagnostic reports
   * (`/ubl:Invoice/cbc:DueDate[2]`), and so can elements of any other namespace, spelled as the
   * EQName `Q{uri}local` whatever prefix the document gives them (`<cbc:Note xmlns:cbc="urn:x"/>`
   * is `/ubl:Invoice/Q{urn:x}Note`).
   *
   * The index behind it is built on the first call, so a parse that never calls it does not pay
   * for it.
   *
   * @param xpath - The XPath of an element or of one of its attributes.
   * @returns The position, or `undefined` when no element of the document has that XPath.
   * @example
   * ```ts
   * import { parse, validate } from 'einvoice-ts';
   *
   * const { document, locate } = parse(xml);
   * for (const issue of validate(document).fatal) {
   *   const where = locate(issue.xpath); // { column: 9, line: 144, offset: 6552 }
   *   console.log(`${issue.id} at line ${String(where?.line)}`);
   * }
   * ```
   */
  readonly locate: (xpath: string) => IssueLocation | undefined;
  /** Whether no diagnostic is fatal. */
  readonly ok: boolean;
}

/** The document element each kind is recognised by, matched on the namespace URI. */
const ROOTS: readonly { kind: DocumentKind; local: string; namespace: string }[] = [
  { kind: 'Invoice', local: 'Invoice', namespace: NS.invoice },
  { kind: 'CreditNote', local: 'CreditNote', namespace: NS.creditNote },
];

/** The byte order mark a document may start with. */
const BOM = '﻿';

/**
 * How deep elements may nest, the document element counting as the first level and an empty
 * element counting at its own level.
 *
 * A UBL invoice nests fewer than 20 levels, and `@rgrove/parse-xml` overflows the call stack of
 * Node 24 between 5,000 and 8,000.
 */
const MAX_DEPTH = 1000;

/**
 * Parses the XML, translating the underlying parser's failure into this library's error.
 *
 * `@rgrove/parse-xml` never expands an entity and never fetches an external one: a document type
 * declaration is discarded, and a reference to an entity it defines is a syntax error rather than
 * a door into the file system. It recurses once per element and stops at `MAX_DEPTH` levels rather
 * than its default of 256, so a deeper document is a syntax error, never a stack overflow.
 *
 * @param xml - The source text, without its byte order mark.
 * @returns The parsed tree, with the offset of every node.
 * @throws {XmlSyntaxError} When the document is not well-formed, or its elements nest deeper than
 *   `MAX_DEPTH` levels.
 */
function parseTree(xml: string): ReturnType<typeof parseXml> {
  try {
    return parseXml(xml, { includeOffsets: true, maxElementDepth: MAX_DEPTH });
  } catch (error) {
    /* v8 ignore next 3 -- @preserve: parseXml throws nothing but XmlError; rethrow anything else. */
    if (!(error instanceof XmlError)) {
      throw error;
    }
    throw new XmlSyntaxError(
      error.message,
      { column: error.column, excerpt: error.excerpt, line: error.line },
      { cause: error },
    );
  }
}

/**
 * Parses a UBL document of either kind.
 *
 * @param xml - The document, as text.
 * @param expected - The kind the caller asked for, when it asked for one.
 * @returns The model and its diagnostics.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels (the document element is the first).
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @throws {DocumentKindError} When the document is not of the expected kind.
 */
function parseUnchecked(xml: string, expected?: DocumentKind): ParseResult<UncheckedDocument> {
  const source = xml.startsWith(BOM) ? xml.slice(BOM.length) : xml;
  const root = parseTree(source).root;
  /* v8 ignore next 3 -- @preserve: parseXml rejects a document without a document element. */
  if (root === null) {
    throw new UnsupportedDocumentError({ namespace: '', rootName: '' });
  }

  const scope = childScope(ROOT_SCOPE, root.attributes);
  const { local, namespace } = resolveElement(scope, root.name);
  const matched = ROOTS.find((entry) => entry.namespace === namespace && entry.local === local);
  if (matched === undefined) {
    throw new UnsupportedDocumentError({ namespace, rootName: local });
  }
  if (expected !== undefined && matched.kind !== expected) {
    throw new DocumentKindError({ actual: matched.kind, expected });
  }

  const locator = createLocator(source);
  const { diagnostics, document, dropped, droppedAttributes, starts } = mapDocument(
    root,
    scope,
    matched.kind,
    locator,
  );
  return {
    diagnostics,
    document: document as unknown as UncheckedDocument,
    dropped,
    droppedAttributes,
    locate: createElementLocator(starts, locator),
    ok: !diagnostics.some(isFatal),
  };
}

/**
 * Parses a UBL invoice or credit note, whichever the document element says it is.
 *
 * @param xml - The document, as text.
 * @returns The model, the structural diagnostics and whether any of them is fatal.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels (the document element is the first).
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @example
 * ```ts
 * import { parse } from '@einvoice-ts/parser';
 *
 * const { document, ok } = parse(xml);
 * if (document.kind === 'Invoice') console.log(document.invoiceLine?.length);
 * ```
 */
export function parse(xml: string): ParseResult<UncheckedDocument> {
  return parseUnchecked(xml);
}

/**
 * Parses a UBL invoice.
 *
 * @param xml - The document, as text.
 * @returns The model, the structural diagnostics and whether any of them is fatal.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels (the document element is the first).
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @throws {DocumentKindError} When the document is a credit note.
 * @example
 * ```ts
 * import { parseInvoice } from '@einvoice-ts/parser';
 *
 * const { diagnostics, document } = parseInvoice(xml);
 * document.id; // string | undefined
 * ```
 */
export function parseInvoice(xml: string): ParseResult<UncheckedInvoice> {
  return parseUnchecked(xml, 'Invoice') as ParseResult<UncheckedInvoice>;
}

/**
 * Parses a UBL credit note.
 *
 * @param xml - The document, as text.
 * @returns The model, the structural diagnostics and whether any of them is fatal.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels (the document element is the first).
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @throws {DocumentKindError} When the document is an invoice.
 * @example
 * ```ts
 * import { parseCreditNote } from '@einvoice-ts/parser';
 *
 * const { diagnostics, document } = parseCreditNote(xml);
 * document.creditNoteLine?.length; // number | undefined
 * ```
 */
export function parseCreditNote(xml: string): ParseResult<UncheckedCreditNote> {
  return parseUnchecked(xml, 'CreditNote') as ParseResult<UncheckedCreditNote>;
}
