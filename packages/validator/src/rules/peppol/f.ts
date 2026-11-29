/**
 * Peppol format rule `PEPPOL-EN16931-F001`, from the "Restricted code lists and formatting"
 * pattern: context `cbc:IssueDate | cbc:DueDate | cbc:TaxPointDate | cbc:StartDate |
 * cbc:EndDate | cbc:ActualDeliveryDate`, wherever they are in the document.
 *
 * The test `string-length(text()) = 10 and (string(.) castable as xs:date)` wraps the shared
 * `xs:date` cast (`engine/dates.ts`) with the length check: the cast alone accepts timezones,
 * longer years and surrounding whitespace, which the ten characters rule out.
 */
import { walk } from '@einvoice-ts/core/schema';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { xsDateInstant } from '../../engine/dates';
import { rule } from '../../engine/rule';

/** The date elements of F001's context, by local name. */
const DATE_ELEMENTS: ReadonlySet<string> = new Set([
  'ActualDeliveryDate',
  'DueDate',
  'EndDate',
  'IssueDate',
  'StartDate',
  'TaxPointDate',
]);

/**
 * Every date element of the context, in schema order.
 *
 * @param view - The document view.
 * @returns The dates, with their text as the node.
 */
function dates(view: DocumentView): Hit<string>[] {
  const hits: Hit<string>[] = [];
  walk(view.root, view.kind, (node, value, path) => {
    if (DATE_ELEMENTS.has(node.name) && typeof value === 'string') {
      hits.push({ node: value, path });
    }
  });
  return hits;
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // string-length(text()) = 10 and (string(.) castable as xs:date)
  rule('PEPPOL-EN16931-F001', {
    context: dates,
    test: (date, ctx) => (date.length === 10 && xsDateInstant(date) !== undefined) || ctx.fail(),
  }),
];
