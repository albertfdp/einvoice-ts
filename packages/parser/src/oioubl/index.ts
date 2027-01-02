/**
 * `@einvoice-ts/parser/oioubl`: XML read as UBL 2.1, as the OIOUBL 2.1 profile reads it. The
 * document is checked against the UBL 2.1 grammar generated from the pinned OASIS schemas (the
 * XSD step of the official pipeline) and read whole into the UBL 2.1 view of
 * `@einvoice-ts/core/ubl`, with no Peppol BIS diagnostic. `einvoice-ts/oioubl` re-exports it and
 * adds `validate()`, which runs the OIOUBL Schematron over the same reading.
 *
 * @module
 */
import type { UblParseResult } from '@einvoice-ts/core/ubl';

import { isFatal, NS, UnsupportedDocumentError } from '@einvoice-ts/core';

import type { UblElement, UblNode } from '../../../core/src/tree';
import type { UblPlace, UblReading } from '../../../core/src/ubl/parsed';
import type { PathLink } from './structure';

import { createLocator } from '../locations';
import { parseTree } from '../tree';
import { withoutBom } from '../xml';
import { READING } from './reading';
import { modelPath, pathText, readStructure, stylesheetLocation } from './structure';

/** The document element of each kind, matched on the namespace URI. */
const KINDS = [
  { kind: 'Invoice', namespace: NS.invoice },
  { kind: 'CreditNote', namespace: NS.creditNote },
] as const;

/**
 * Reads a UBL 2.1 invoice or credit note: the UBL 2.1 structure step checks it against the UBL 2.1
 * grammar, which is generated from the pinned OASIS schemas, and reads it into the UBL 2.1 view,
 * in one walk of its XML tree.
 *
 * The view holds every element UBL 2.1 defines where it stands, under the `Ubl*` types: a
 * property is a list wherever UBL 2.1 lets the element repeat, an amount, quantity, measure,
 * identifier, code or binary object is `{ value, ...attributes }`, and any other element its text,
 * as written. Nothing is left out because a profile does not use it, and no Peppol BIS diagnostic
 * is reported. What an extension states (`ext:UBLExtensions`) is not in the view.
 *
 * `issues` holds what UBL 2.1 rejects, in document order, under the library's own ids:
 * `EINV-XML-UNKNOWN-ELEMENT`, `EINV-XML-ORDER`, `EINV-XML-CARDINALITY` (past the one occurrence
 * allowed, or a required element or attribute missing), `EINV-XML-UNKNOWN-ATTRIBUTE`,
 * `EINV-XML-MIXED-CONTENT` and `EINV-XSD-LEXICAL`. Each is fatal, as an XSD error is, and the
 * document is still read as far as it goes. An issue's `xpath` is written as the OIOUBL
 * Schematron writes a location (`/Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]`, names as written),
 * with `/@name` for an attribute, and its `location` is the line and column in `xml`.
 *
 * A document type declaration is dropped and its entities are never expanded, as `parse()` of
 * `@einvoice-ts/parser` does. The content of an extension is checked only where UBL 2.1's own
 * grammar declares its element: the signature schemas UBL 2.1 imports are not part of it.
 *
 * The result is plain data (`document`, `issues`, `ok`), which JSON and structured cloning keep
 * whole. It also carries, on a property that is neither enumerable nor copied, the tree it was read
 * from, which `validateParsed()` of `@einvoice-ts/validator/oioubl` runs the OIOUBL rules over.
 *
 * @param xml - The document, as text.
 * @returns The view, the issues and whether none is fatal.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels.
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @example
 * ```ts
 * import { parse } from '@einvoice-ts/parser/oioubl';
 *
 * const { document, issues, ok } = parse(xml); // an OIOUBL 2.1 invoice
 * ok; // true: valid UBL 2.1
 * document.kind === 'Invoice' && document.paymentTerms?.length; // 2, as UBL 2.1 allows
 * issues.map((issue) => `${issue.id} ${issue.xpath}`); // []
 * ```
 */
export function parse(xml: string): UblParseResult {
  const source = withoutBom(xml);
  const tree = parseTree(source);
  const { root } = tree;
  const kind = KINDS.find(
    (candidate) => candidate.kind === root.local && candidate.namespace === root.namespace,
  )?.kind;
  if (kind === undefined) {
    throw new UnsupportedDocumentError({ namespace: root.namespace, rootName: root.local });
  }
  const locate = createLocator(source);
  const { document, issues, paths } = readStructure(tree, kind, locate);
  const place = (node: UblNode): UblPlace => {
    const element =
      node.kind === 'element'
        ? node
        : node.kind === 'document' || node.parent.kind === 'document'
          ? root
          : node.parent;
    const link = pathOf(element, paths);
    return {
      location: locate(element.start),
      path: modelPath(link),
      pathString: pathText(link),
      xpath: stylesheetLocation(node),
    };
  };
  const result: UblParseResult = {
    document: { kind, ...document },
    issues,
    ok: !issues.some(isFatal),
  };
  const reading: UblReading = { place, tree };
  return Object.defineProperty(result, READING, { value: reading });
}

/**
 * The model path of an element: its own, or, for one the walk did not enter (inside an element
 * UBL 2.1 does not define where it stands, or in an extension), that of its nearest ancestor the
 * walk entered.
 *
 * @param element - The element.
 * @param paths - The paths the walk gave.
 * @returns The path.
 */
function pathOf(element: UblElement, paths: ReadonlyMap<UblElement, PathLink>): PathLink {
  // The walk gives the document element a path, so the walk up stops at an element.
  return paths.get(element) ?? pathOf(element.parent as UblElement, paths);
}
