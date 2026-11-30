/**
 * `@einvoice-ts/core/ubl`: UBL 2.1 itself, generated from the pinned OASIS UBL 2.1 schemas.
 *
 * - The view: a document read whole into the UBL 2.1 model, typed by the `Ubl*` types, one per
 *   complex type, named as the schemas name it. `parse()` maps a document into the Peppol BIS
 *   model and drops the elements it has no place for; `readUbl()` puts the two back together, so
 *   that a document in another UBL customization, such as Danish OIOUBL, can be read whole.
 *   `parse()` of `@einvoice-ts/parser/oioubl` reads the XML into the view directly.
 * - The grammar the view and the UBL 2.1 structure step follow: `childrenOf()`, `wildcardOf()`.
 * - The XML tree a document is read from (`UblTree` and its nodes) and the result of reading one
 *   (`UblParseResult`).
 */
import type { DroppedAttribute, DroppedRoot } from '../dropped';
import type { UncheckedDocument } from '../model';
import type { UblCreditNote, UblInvoice } from './ubl.types.generated';

export type * from '../tree';
export type { UblParticle, UblPrefix, UblTerm, UblTermAttribute, UblTypeName } from './grammar';
export { childrenOf, UBL_NAMESPACE_URIS, wildcardOf } from './grammar';
export type { UblParseResult, UblPlace } from './parsed';
export { readUbl } from './read';
export type * from './ubl.types.generated';

/**
 * What `readUbl()` reads: a parsed document with the elements and attributes the parser dropped
 * from it. A `ParseResult` is one. They travel as one value, so a document is not read with what
 * was dropped from another.
 *
 * @example
 * ```ts
 * import type { UblSource } from '@einvoice-ts/core/ubl';
 *
 * const built: UblSource = { document: createInvoice(input), dropped: [] };
 * ```
 */
export interface UblSource<T extends UncheckedDocument = UncheckedDocument> {
  /** The model `parse()` returned, or a document that was built. */
  readonly document: T;
  /** The elements `parse()` dropped from that model; `[]` for a document that was built. */
  readonly dropped: readonly DroppedRoot[];
  /**
   * The attributes `parse()` did not put in that model, on the elements it holds. A document that
   * was built has none, so it can leave this out.
   */
  readonly droppedAttributes?: readonly DroppedAttribute[];
}

/**
 * The view of a model type: `UblInvoice` for an invoice, `UblCreditNote` for a credit note, and
 * their union for either.
 *
 * @example
 * ```ts
 * import type { UncheckedInvoice } from '@einvoice-ts/core';
 * import type { UblOf } from '@einvoice-ts/core/ubl';
 *
 * type View = UblOf<UncheckedInvoice>; // UblInvoice
 * ```
 */
export type UblOf<T extends UncheckedDocument> = T extends { readonly kind: 'Invoice' }
  ? UblInvoice
  : UblCreditNote;

/**
 * A view of either kind; narrow on `kind`.
 *
 * @example
 * ```ts
 * import type { UblDocument } from '@einvoice-ts/core/ubl';
 *
 * const lines = (view: UblDocument) =>
 *   view.kind === 'Invoice' ? view.invoiceLine : view.creditNoteLine;
 * ```
 */
export type UblDocument = UblCreditNote | UblInvoice;
