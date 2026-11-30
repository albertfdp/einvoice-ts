/**
 * What reading XML text as UBL 2.1 gives: the view, the UBL 2.1 structure step's issues, and
 * whether they let the document through. `@einvoice-ts/parser/oioubl` produces it, and
 * `@einvoice-ts/validator/oioubl` runs the OIOUBL rules over the tree it was read from.
 *
 * The result is plain data, so it can be logged as JSON, cloned or posted to a worker. The tree
 * and where each of its nodes is ({@link UblReading}) travel with it on a property that is keyed
 * by a registered symbol (`Symbol.for('einvoice-ts.oioubl.reading')`) and is not enumerable, so
 * that `validateParsed()` can run the rules over the same reading without parsing the XML again,
 * and nothing else sees it. Those types are shared by the packages of this repository and are not
 * exported.
 */
import type { Issue, IssueLocation, ModelPath } from '../issue';
import type { UblNode, UblTree } from '../tree';
import type { UblDocument } from './index';

/**
 * A document read as UBL 2.1: the view, everything wrong with its UBL 2.1 structure, and whether
 * any of it is fatal.
 *
 * @example
 * ```ts
 * import type { UblParseResult } from '@einvoice-ts/core/ubl';
 * import { parse } from 'einvoice-ts/oioubl';
 *
 * const parsed: UblParseResult = parse(xml);
 * parsed.document.kind; // 'Invoice'
 * JSON.stringify(parsed); // plain data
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
}

/**
 * Where a node of a parsed document is.
 *
 * @example
 * ```ts
 * const place: UblPlace = {
 *   location: { column: 5, line: 12, offset: 480 },
 *   path: ['invoiceLine', 0, 'id'],
 *   pathString: 'invoiceLine[0].id',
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
  /** {@link UblPlace.path} as text, as `pathToString()` writes it: `invoiceLine[0].id`. */
  readonly pathString: string;
  /**
   * Its element as the OIOUBL Schematron writes a location: every step its name as written with
   * its position among the siblings of that name, `/Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]`. An
   * attribute is located at its element, the document node at `''`.
   */
  readonly xpath: string;
}

/**
 * What a {@link UblParseResult} was read from, which it carries under the registered symbol: the
 * XML tree, as an XSLT processor sees it, and where each node of it is.
 *
 * @example
 * ```ts
 * const reading = Reflect.get(parse(xml), Symbol.for('einvoice-ts.oioubl.reading')) as UblReading;
 * reading.place(reading.tree.root).xpath; // '/Invoice[1]'
 * ```
 */
export interface UblReading {
  /**
   * Where a node of {@link UblReading.tree} is.
   *
   * @param node - The node.
   * @returns Its location, model path and XPath.
   */
  readonly place: (node: UblNode) => UblPlace;
  /** The XML tree the document was read from. */
  readonly tree: UblTree;
}
