/**
 * Peppol inferred-cardinality rules (`PEPPOL-EN16931-R140`..`R276`): the Schematron pattern
 * `inferred-mandatory-cardinality`, which requires exactly one occurrence of each element the
 * structure declares mandatory, below each element that holds it.
 *
 * Every assert is `count(child) = 1` in a context that is a path from the document element, so
 * the rules are rows of a generated table (`INFERRED_CARDINALITY`), evaluated alike: the context
 * elements are the model's, and the child is counted in the model plus the occurrences the parser
 * dropped over the model's cap. A dropped occurrence is reported by the parser at its own XPath,
 * `<context>/<child>[n]`, and implies the kept first one, so any such diagnostic fails the rule.
 * The contexts are disjoint, so the pattern's first-match semantics change nothing.
 *
 * Model gap: a context element the parser dropped (a second `cac:AccountingSupplierParty`, say)
 * is not in the model, so nothing below it is counted, where the Schematron counts it too.
 */
import type { Issue } from '@einvoice-ts/core';

import { toXPath } from '@einvoice-ts/core/schema';

import type { Rule } from '../../engine/rule';
import type { InferredCardinalityRule } from '../../generated/inferred-cardinality.generated';

import { rule } from '../../engine/rule';
import { INFERRED_CARDINALITY } from '../../generated/inferred-cardinality.generated';
import { occurrences } from './r-document';

/** `[n]`: the position step of an XPath. */
const POSITION = /^\[\d+\]$/;

/**
 * Whether a parser diagnostic is about an occurrence of a child element that the model does not
 * hold: an element at `<context>/<child>[n]`.
 *
 * @param diagnostic - The diagnostic.
 * @param prefix - `<context XPath>/<child>`.
 * @returns `true` for a dropped occurrence of the child.
 */
function isDroppedOccurrence(diagnostic: Issue, prefix: string): boolean {
  return (
    diagnostic.xpath.startsWith(prefix) && POSITION.test(diagnostic.xpath.slice(prefix.length))
  );
}

/**
 * The rule of one table row.
 *
 * @param row - The row.
 * @returns The rule.
 */
function cardinalityRule(row: InferredCardinalityRule): Rule {
  return rule(row.id, {
    context: (view) => (view.kind === row.document ? view.select(row.context) : []),
    test: (node, ctx, hit) => {
      const prefix = `${toXPath(hit.path, ctx.view.kind)}/${row.element}`;
      return (
        (occurrences((node as Readonly<Record<string, unknown>>)[row.prop]).length === 1 &&
          !ctx.diagnostics.some((diagnostic) => isDroppedOccurrence(diagnostic, prefix))) ||
        ctx.fail()
      );
    },
  });
}

/** The rules of this family. */
export const rules: readonly Rule[] = INFERRED_CARDINALITY.map(cardinalityRule);
