/**
 * EN 16931 VAT category rules for the Italian split payment category (`BR-B-*`, category `B`):
 * `BR-B-01` allows it only when every country code in the document is `IT`, `BR-B-02` forbids
 * mixing it with the standard rated category.
 *
 * Both asserts compare `cbc:ID` as written (no `normalize-space()`, no `cac:TaxScheme` filter).
 */
import type { ModelPath } from '@einvoice-ts/core';

import { walk } from '@einvoice-ts/core/schema';

import type { Rule } from '../../../engine/rule';
import type { DocumentView } from '../../../engine/view';
import type { CategoryMatch } from './template';

import { rule } from '../../../engine/rule';
import { documentCategories, lineCategories, subtotalCategories } from './template';

/** `cbc:ID = code`, whatever the scheme. */
const EXACT: CategoryMatch = Object.freeze({ id: 'exact', scheme: 'any' });

/**
 * `//cac:TaxCategory/cbc:ID = code or //cac:ClassifiedTaxCategory/cbc:ID = code`: a breakdown, a
 * document allowance or charge (whatever its indicator) or a line carries the category.
 *
 * @param view - The document view.
 * @param code - The category code.
 * @returns `true` when something carries it.
 */
function carries(view: DocumentView, code: string): boolean {
  return (
    subtotalCategories(view, code, EXACT).length > 0 ||
    documentCategories(view, code, EXACT).length > 0 ||
    lineCategories(view, code, EXACT).length > 0
  );
}

/**
 * `//cbc:IdentificationCode != 'IT'`: the first country code of the document (the parties',
 * the tax representative's and the delivery addresses, the items' origin countries) that is
 * not `IT`.
 *
 * @param view - The document view.
 * @returns Its model path, or `undefined` when every code is `IT`.
 */
function nonItalianCountry(view: DocumentView): ModelPath | undefined {
  let offender: ModelPath | undefined;
  walk(view.root, view.kind, (node, value, path) => {
    if (
      offender === undefined &&
      node.name === 'IdentificationCode' &&
      typeof value === 'string' &&
      value !== 'IT'
    ) {
      offender = path;
    }
  });
  return offender;
}

/** The rules of this family. */
export const rules: readonly Rule[] = Object.freeze([
  rule('BR-B-01', {
    at: 'document',
    test: (_document, ctx) => {
      if (!carries(ctx.view, 'B')) {
        return true;
      }
      const offender = nonItalianCountry(ctx.view);
      return offender === undefined || ctx.fail({ at: offender });
    },
  }),
  rule('BR-B-02', {
    at: 'document',
    // The assert's breakdown term for `S` reads `cac:TaxTotal/cac:TaxSubtotal/cbc:ID = 'S'`, a
    // child a breakdown never has, so only allowances, charges and lines can carry the `S`.
    test: (_document, ctx) =>
      !carries(ctx.view, 'B') ||
      (documentCategories(ctx.view, 'S', EXACT).length === 0 &&
        lineCategories(ctx.view, 'S', EXACT).length === 0),
  }),
]);
