/**
 * The conditional `UBL-CR` rules that would need the model rather than the element path. None at
 * the pinned release: the audit of every active `UBL-CR` assert whose test is more than a plain
 * `not(path)` found each one expressed faithfully by the parser's generated tables.
 *
 * - `UBL-CR-002` allows `cbc:UBLVersionID` only when it says `2.1`. The model does not hold the
 *   element, so only the parser can compare its text (`ubl-version`). Edge case: with two
 *   `cbc:UBLVersionID` elements the XPath `=` is an existential comparison and passes as soon as
 *   one says `2.1`, while the parser judges each occurrence on its own and warns for the other;
 *   the document is malformed either way.
 * - `UBL-CR-412` allows `cac:PaymentMeans/cbc:PaymentDueDate` in a credit note only. The invoice
 *   model does not hold the element, so only the parser can see it there (`payment-due-date`).
 * - `UBL-CR-665`, `666` and `673` depend on the `cbc:DocumentTypeCode` of the enclosing
 *   `cac:AdditionalDocumentReference`, which the parser reads from the element tree before it
 *   walks the children (`document-type-code-130` / `document-type-code-not-130`). Edge case:
 *   the parser reads the first `cbc:DocumentTypeCode` only, where the XPath predicate is
 *   existential over all of them; a second one is already a fatal `EINV-XML-CARDINALITY`.
 * - `UBL-CR-515` to `647` are plain `not(path)` over the `(cac:InvoiceLine|cac:CreditNoteLine)`
 *   union, which the generator expands into one row per document type.
 *
 * A future release that adds an assert the tables cannot express goes on `BESPOKE_CR` in
 * `scripts/codegen/generate-structural.ts` and is implemented here.
 */
import type { Rule } from '../../engine/rule';

/** The rules of this family. */
export const rules: readonly Rule[] = [];
