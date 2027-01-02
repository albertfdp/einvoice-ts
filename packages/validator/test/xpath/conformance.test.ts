import { describe, expect, it } from 'vitest';

/**
 * The evaluator on the conformance table: every case gives the value Saxon gives it (the oracle
 * checks the table against Saxon, `tools/oracle/xpath-conformance.test.ts`), but a known
 * difference, which gives the evaluator's stated value.
 */
import type { UblTree } from '../../../core/src/tree.ts';

import { parseTree } from '../../../parser/src/tree.ts';
import { XPathStaticError } from '../../src/xpath/errors.ts';
import { evaluateBoolean, evaluateXPath } from '../../src/xpath/evaluate.ts';
import { compileXPath } from '../../src/xpath/syntax.ts';
import { CONFORMANCE, DOCUMENTS, NAMESPACES } from './conformance.ts';
import { describeResult } from './describe.ts';

const trees = Object.fromEntries(
  Object.entries(DOCUMENTS).map(([name, xml]) => [name, parseTree(xml)]),
) as Record<keyof typeof DOCUMENTS, ReturnType<typeof parseTree>>;

/**
 * Runs a case through the evaluator.
 *
 * @param xpath - The expression.
 * @param tree - The document.
 * @param context - An expression selecting the context node.
 * @param test - Whether the expression is evaluated as a test.
 * @returns The result as the table writes it.
 */
function run(xpath: string, tree: UblTree, context: string, test: boolean): string[] {
  const focus = evaluateXPath(compileXPath(context, NAMESPACES), { item: tree.document });
  if (!focus.ok || focus.value.length !== 1 || focus.value[0] === undefined) {
    throw new Error(`The context ${context} does not select one node.`);
  }
  const item = focus.value[0];
  let expr;
  try {
    expr = compileXPath(xpath, NAMESPACES);
  } catch (error) {
    if (error instanceof XPathStaticError) {
      return [`error ${error.code}`];
    }
    throw error;
  }
  if (test) {
    const result = evaluateBoolean(expr, { current: item, item });
    return [result.ok ? `xs:boolean ${String(result.value)}` : `error ${result.error.code}`];
  }
  return describeResult(evaluateXPath(expr, { current: item, item }));
}

describe('the XPath conformance table', () => {
  it('has distinct cases', () => {
    const keys = CONFORMANCE.map(
      ({ context, document, test, xpath }) =>
        `${document} ${context} ${xpath}${test === true ? ' (test)' : ''}`,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each(
    CONFORMANCE.map(
      (entry) =>
        [
          `${entry.xpath} (${entry.document} ${entry.context}${entry.test === true ? ', test' : ''})`,
          entry,
        ] as const,
    ),
  )(
    '%s',
    (_name, entry) => {
      expect(run(entry.xpath, trees[entry.document], entry.context, entry.test === true)).toEqual(
        entry.evaluator ?? entry.expected,
      );
    },
    // A pattern that reaches Saxon's backtracking limit takes 10,000,000 steps.
    60_000,
  );

  it('says why each known difference differs, and it differs', () => {
    const differences = CONFORMANCE.filter(
      (entry) => entry.evaluator !== undefined || entry.difference !== undefined,
    );
    expect(differences.length).toBeGreaterThan(0);
    for (const entry of differences) {
      expect(entry.difference).toMatch(/\S/u);
      expect(entry.evaluator).not.toEqual(entry.expected);
    }
  });
});
