/**
 * Peppol document-level rules: the asserts whose Schematron context is the document root
 * (`ubl-creditnote:CreditNote | ubl-invoice:Invoice`: `PEPPOL-EN16931-R001`..`R004`, `R007`),
 * the credit note root (`ubl-creditnote:CreditNote`: `R080`), and the document-level children
 * that have no family file of their own: `cbc:TaxCurrencyCode` (`R005`) and direct debit
 * payment means (`cac:PaymentMeans[...49 59...]`: `R061`).
 *
 * The tax total counts of the same root context (`R053`..`R055`) live in `r-currency.ts`;
 * `R008` (empty elements) lives in `r-empty-elements.ts`.
 *
 * `exists`-style tests (`cbc:ProfileID`, `cbc:BuyerReference`) are presence in the model: an
 * empty element exists.
 */
import type { ModelPath } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Rule } from '../../engine/rule';

import { rule } from '../../engine/rule';

/** What R004 requires the specification identifier to start with. */
const PEPPOL_CUSTOMIZATION_PREFIX =
  'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0';

/** R061's `tokenize('49 59', '\s')`: the direct debit payment means codes. */
const DIRECT_DEBIT_CODES: ReadonlySet<string> = new Set(['49', '59']);

/**
 * The occurrences of an element: none, every item of a repeated element, or the one value of an
 * element the model maps to a single value (or that a leniently built document carries as a
 * single value). `count()` asserts on single-valued elements (`R100`) add
 * {@link droppedOccurrences} to the result's length.
 *
 * @param value - The model value.
 * @returns The occurrences, in document order.
 * @example
 * ```ts
 * import { occurrences } from './r-document';
 *
 * occurrences(undefined); // []
 * occurrences('A note'); // ['A note']
 * occurrences(['First', 'Second']).length; // 2
 * ```
 */
export function occurrences<T>(value: readonly T[] | T | undefined): readonly T[] {
  if (value === undefined) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]) as readonly T[];
}

/**
 * Whether two model paths are the same path.
 *
 * @param a - One path.
 * @param b - The other path.
 * @returns `true` when every segment matches.
 */
function samePath(a: ModelPath, b: ModelPath): boolean {
  return a.length === b.length && a.every((segment, index) => segment === b[index]);
}

/**
 * The occurrences of an element the parser dropped over its cardinality cap: the parser
 * diagnostics passed to `validate(document, { diagnostics })` with one of the given ids at
 * exactly the element's model path. The id matters as much as the path: an empty extra
 * occurrence is also reported as `EINV-XML-EMPTY` at the same path, and is not counted twice.
 * A document built in JavaScript has no diagnostics, so this is zero.
 *
 * @param ctx - The rule context, which carries the parser diagnostics.
 * @param ids - The diagnostic ids that report a dropped occurrence of the element.
 * @param path - The element's model path.
 * @returns How many occurrences the parser dropped.
 * @example
 * ```ts
 * import { droppedOccurrences } from './r-document';
 *
 * // 1 for a second cac:DocumentReference on the first line
 * droppedOccurrences(ctx, new Set(['EINV-XML-CARDINALITY']), ['invoiceLine', 0, 'documentReference']);
 * ```
 */
export function droppedOccurrences(
  ctx: RuleContext,
  ids: ReadonlySet<string>,
  path: ModelPath,
): number {
  return ctx.diagnostics.filter(
    (diagnostic) => ids.has(diagnostic.id) && samePath(diagnostic.path, path),
  ).length;
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // cbc:ProfileID (the element exists; an empty one satisfies R001 and fails R007 instead)
  rule('PEPPOL-EN16931-R001', {
    at: 'document',
    test: (document, ctx) => document.profileId !== undefined || ctx.fail({ at: ['profileId'] }),
  }),
  // count(cbc:Note) <= 1 or ($supplierCountryIsDE and $customerCountryIsDE), both by address.
  // cbc:Note is repeatable in the model (UBL 2.1), so the parser keeps every note and the count
  // is the model's; reported at the second note
  rule('PEPPOL-EN16931-R002', {
    at: 'document',
    test: (document, ctx) =>
      occurrences(document.note).length <= 1 ||
      (ctx.country.supplierAddress === 'DE' && ctx.country.customerAddress === 'DE') ||
      ctx.fail({ at: ['note', 1] }),
  }),
  // cbc:BuyerReference or cac:OrderReference/cbc:ID
  rule('PEPPOL-EN16931-R003', {
    at: 'document',
    test: (document, ctx) =>
      document.buyerReference !== undefined ||
      document.orderReference?.id !== undefined ||
      ctx.fail({ at: ['buyerReference'] }),
  }),
  // starts-with(normalize-space(cbc:CustomizationID/text()), '...billing:3.0')
  //   and not(contains(normalize-space(cbc:CustomizationID/text()), '::'))
  rule('PEPPOL-EN16931-R004', {
    at: 'document',
    test: (document, ctx) => {
      const id = ctx.normSpace(document.customizationId);
      return (
        (id.startsWith(PEPPOL_CUSTOMIZATION_PREFIX) && !id.includes('::')) ||
        ctx.fail({ at: ['customizationId'] })
      );
    },
  }),
  // context cbc:TaxCurrencyCode:
  // not(normalize-space(text()) = normalize-space(../cbc:DocumentCurrencyCode/text()))
  rule('PEPPOL-EN16931-R005', {
    context: (view) => {
      const code = view.root.taxCurrencyCode;
      return code === undefined
        ? []
        : [{ node: code, parent: view.root, path: ['taxCurrencyCode'] }];
    },
    test: (code, ctx) =>
      ctx.normSpace(code) !== ctx.normSpace(ctx.documentCurrencyCode) || ctx.fail(),
  }),
  // $profile != 'Unknown'
  rule('PEPPOL-EN16931-R007', {
    at: 'document',
    test: (_document, ctx) => ctx.profile !== 'Unknown' || ctx.fail({ at: ['profileId'] }),
  }),
  // context cac:PaymentMeans[some $code in tokenize('49 59', '\s')
  //   satisfies normalize-space(cbc:PaymentMeansCode) = $code]: cac:PaymentMandate/cbc:ID
  rule('PEPPOL-EN16931-R061', {
    at: 'paymentMeans[]',
    test: (means, ctx) =>
      !DIRECT_DEBIT_CODES.has(ctx.normSpace(means.paymentMeansCode?.value)) ||
      means.paymentMandate?.id !== undefined ||
      ctx.fail({ at: ['paymentMandate'] }),
  }),
  // context ubl-creditnote:CreditNote:
  // count(cac:AdditionalDocumentReference[cbc:DocumentTypeCode='50']) <= 1
  rule('PEPPOL-EN16931-R080', {
    context: (view) => (view.root.kind === 'CreditNote' ? [{ node: view.root, path: [] }] : []),
    test: (creditNote, ctx) => {
      const projects = (creditNote.additionalDocumentReference ?? []).flatMap((reference, index) =>
        reference.documentTypeCode === '50' ? [index] : [],
      );
      const second = projects[1];
      return second === undefined || ctx.fail({ at: ['additionalDocumentReference', second] });
    },
  }),
];
