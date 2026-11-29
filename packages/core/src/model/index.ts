/**
 * The typed document model of Peppol BIS Billing 3.0, generated from the specification's
 * structure files in three families:
 *
 * - {@link Invoice} / {@link CreditNote}: the canonical shape of a validated document;
 * - {@link InvoiceInput} / {@link CreditNoteInput}: what the builders accept;
 * - {@link UncheckedInvoice} / {@link UncheckedCreditNote}: what the parser produces.
 *
 * Every property carries the specification's business term, name, description, cardinality,
 * code list, rules and documentation link. There is no runtime code here: the model is types
 * only, and the runtime counterpart is the schema under `@einvoice-ts/core/schema`.
 */
import type {
  CreditNote,
  CreditNoteInput,
  UncheckedCreditNote,
} from './credit-note.types.generated';
import type { Invoice, InvoiceInput, UncheckedInvoice } from './invoice.types.generated';

export type * from './common.types.generated';
export type * from './credit-note.types.generated';
export type * from './invoice.types.generated';
export type * from './paths.generated';

/**
 * A validated document of either kind; narrow on `kind`.
 *
 * @example
 * ```ts
 * import type { Document } from '@einvoice-ts/core';
 *
 * const lines = (document: Document) =>
 *   document.kind === 'Invoice' ? document.invoiceLine : document.creditNoteLine;
 * ```
 */
export type Document = CreditNote | Invoice;

/**
 * Builder input of either kind (the builders decide the kind, so there is no discriminant).
 *
 * @example
 * ```ts
 * import type { DocumentInput } from '@einvoice-ts/core';
 *
 * const currency = (input: DocumentInput) => input.documentCurrencyCode;
 * ```
 */
export type DocumentInput = CreditNoteInput | InvoiceInput;

/**
 * Parser output of either kind; narrow on `kind`.
 *
 * @example
 * ```ts
 * import type { UncheckedDocument } from '@einvoice-ts/core';
 *
 * const id = (document: UncheckedDocument) => document.id;
 * ```
 */
export type UncheckedDocument = UncheckedCreditNote | UncheckedInvoice;

/**
 * The document kinds, as carried by the `kind` discriminant.
 *
 * @example
 * ```ts
 * import type { DocumentKind } from '@einvoice-ts/core';
 *
 * const kind: DocumentKind = 'CreditNote';
 * ```
 */
export type DocumentKind = Document['kind'];
