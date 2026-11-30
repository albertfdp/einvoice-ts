/**
 * `einvoice-ts/oioubl`: Danish OIOUBL 2.1 invoices and credit notes, judged as the official
 * pipeline judges them: valid UBL 2.1 first, then the OIOUBL 2.1 Schematron of the Danish
 * Business Authority, with no EN 16931 or Peppol BIS rule.
 *
 * `parse()` reads a document as UBL 2.1 (`@einvoice-ts/parser/oioubl`), and `validate()` runs the
 * OIOUBL rules over that reading (`@einvoice-ts/validator/oioubl`). Both report with the
 * library's `Issue` and throw its `XmlSyntaxError` and `UnsupportedDocumentError`, as the Peppol
 * BIS entry points do.
 *
 * @module
 */
import type { OioublValidationResult } from '@einvoice-ts/validator/oioubl';

import { parse } from '@einvoice-ts/parser/oioubl';
import { validateParsed } from '@einvoice-ts/validator/oioubl';

export type {
  UblCreditNote,
  UblDocument,
  UblInvoice,
  UblParseResult,
  UblPlace,
} from '@einvoice-ts/core/ubl';
export { parse } from '@einvoice-ts/parser/oioubl';
export type { OioublValidationResult } from '@einvoice-ts/validator/oioubl';
export { OIOUBL_RULESET } from '@einvoice-ts/validator/oioubl';

/**
 * Validates an OIOUBL 2.1 invoice or credit note and returns the official verdict.
 *
 * The document is read as UBL 2.1 by {@link parse}: the UBL 2.1 structure step, generated from
 * the pinned OASIS schemas, reports where the document is not valid UBL 2.1 (`EINV-XML-*`,
 * `EINV-XSD-LEXICAL`). Then the OIOUBL 2.1 Schematron runs over it, as the official stylesheets
 * run it, and reports each failed check under its official id (`F-INV133`), `warning` for a `W-`
 * id and `fatal` otherwise, with its message, the `xpath` the stylesheet reports and the line and
 * column in `xml`. A check the stylesheet cannot evaluate on the document is a fatal
 * `EINV-RULE-ERROR`. `issues` holds the structure step's issues first, then the rules'; `ok` is
 * true when none is fatal.
 *
 * @param xml - The document, as text.
 * @returns The verdict, the document read as UBL 2.1, every issue and the OIOUBL release.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels.
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a UBL
 *   CreditNote.
 * @example
 * ```ts
 * import { validate } from 'einvoice-ts/oioubl';
 *
 * const result = validate(xml); // an OIOUBL 2.1 invoice whose payable amount is off by one
 * result.ok; // false
 * result.issues.map((issue) => `${issue.id} ${issue.xpath}`);
 * // ['F-INV133 /Invoice[1]/cac:LegalMonetaryTotal[1]', 'F-INV134 /Invoice[1]/cac:LegalMonetaryTotal[1]']
 * ```
 */
export function validate(xml: string): OioublValidationResult {
  return validateParsed(parse(xml));
}
