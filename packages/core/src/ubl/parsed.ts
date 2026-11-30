/**
 * What reading XML text as UBL 2.1 gives: the view, the UBL 2.1 structure step's issues, and the
 * tree they were read from, with where each node of it is. `@einvoice-ts/parser/oioubl` produces
 * it; `@einvoice-ts/validator/oioubl` runs the OIOUBL rules over its tree.
 */
import type { Issue, IssueLocation, ModelPath } from '../issue';
import type { UblNode, UblTree } from '../tree';
import type { UblDocument } from './index';

/**
 * Where a node of a parsed document is.
 *
 * @example
 * ```ts
 * import type { UblPlace } from '@einvoice-ts/core/ubl';
 *
 * const place: UblPlace = {
 *   location: { column: 5, line: 12, offset: 480 },
 *   path: ['invoiceLine', 0, 'id'],
 *   xpath: '/Invoice[1]/cac:InvoiceLine[1]/cbc:ID[1]',
 * };
 * ```
 */
export interface UblPlace {
  /** Where its element starts in the source: an attribute's element, a text's parent. */
  readonly location: IssueLocation;
  /**
   * Its model path in the view: the path of its element, or of the nearest ancestor the view
   * holds when the view does not hold the element itself (an element UBL 2.1 does not define
   * there, an extension's content).
   */
  readonly path: ModelPath;
  /**
   * Its element as the OIOUBL Schematron writes a location: every step its name as written with
   * its position among the siblings of that name, `/Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]`. An
   * attribute is located at its element, the document node at `''`.
   */
  readonly xpath: string;
}

/**
 * A document read as UBL 2.1: the view, everything wrong with its UBL 2.1 structure, whether any
 * of it is fatal, and the tree it was read from.
 *
 * @example
 * ```ts
 * import type { UblParseResult } from '@einvoice-ts/core/ubl';
 * import { parse } from 'einvoice-ts/oioubl';
 *
 * const parsed: UblParseResult = parse(xml);
 * parsed.document.kind; // 'Invoice'
 * parsed.place(parsed.tree.root).xpath; // '/Invoice[1]'
 * ```
 */
export interface UblParseResult {
  /** The document, read whole into the UBL 2.1 view: every element UBL 2.1 defines where it is. */
  readonly document: UblDocument;
  /**
   * The UBL 2.1 structure step's issues, in document order: an element UBL 2.1 does not define
   * where it is, one out of sequence, one over or under the occurrences UBL 2.1 allows, an
   * attribute UBL 2.1 does not give it or one it requires, text where only elements may be, and a
   * value outside the lexical space of its XSD type. Each is fatal: UBL 2.1 rejects the document.
   */
  readonly issues: readonly Issue[];
  /** Whether no issue is fatal: the document is valid UBL 2.1. */
  readonly ok: boolean;
  /**
   * Where a node of {@link UblParseResult.tree} is.
   *
   * @param node - The node.
   * @returns Its location, model path and XPath.
   */
  readonly place: (node: UblNode) => UblPlace;
  /** The XML tree the document was read from, as an XSLT processor sees it. */
  readonly tree: UblTree;
}
