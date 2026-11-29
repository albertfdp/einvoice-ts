/**
 * `readUbl()`: the UBL 2.1 view of a parsed document, derived from the model and the elements
 * the parser dropped from it.
 */
import type { UncheckedDocument } from '../model';
import type { UblOf, UblSource } from './index';

/**
 * Reads everything a parsed document states into the UBL 2.1 model: the elements the Peppol
 * model holds and the ones the parser dropped, each on the element it belongs to.
 *
 * @param parsed - What `parse()` returned, or a document with its dropped elements.
 * @returns The view: so far, only the `kind` of the document.
 * @example
 * ```ts
 * import { parse } from 'einvoice-ts';
 * import { readUbl } from 'einvoice-ts/ubl';
 *
 * readUbl(parse(xml)).paymentMeans?.[0]?.paymentDueDate; // '2026-12-01'
 * ```
 */
export function readUbl<T extends UncheckedDocument>(parsed: UblSource<T>): UblOf<T> {
  return { kind: parsed.document.kind } as UblOf<T>;
}
