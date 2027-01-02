/**
 * The OIOUBL rules over a document where two kinds of element repeat together: a rule that
 * compares each element of one kind with every element of the other (F-LIB402 sums the lines and
 * allowances of each tax subtotal's category) reads each once, not once for each of the other
 * kind. The work is counted, not timed, so a slow machine cannot fail the test.
 */
import { describe, expect, it, vi } from 'vitest';

import type { UblElement } from '../../../core/src/tree.ts';

import { readSpecFile } from '../../../../scripts/lib/spec-files.ts';
import { parseTree } from '../../../parser/src/tree.ts';
import { OIOUBL_RULES } from '../../src/generated/oioubl.rules.generated.ts';
import { runRuleTable } from '../../src/oioubl/run.ts';
import { selectNodes } from '../../src/xpath/axes.ts';

vi.mock('../../src/xpath/axes.ts', async (original) => {
  const actual = await original<typeof import('../../src/xpath/axes.ts')>();
  return { ...actual, selectNodes: vi.fn(actual.selectNodes) };
});

/** An allowance in the tax category of the examples' totals. */
const ALLOWANCE =
  '<cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:Amount currencyID="DKK">1.00</cbc:Amount><cac:TaxCategory><cbc:ID>StandardRated</cbc:ID><cac:TaxScheme><cbc:ID>63</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:AllowanceCharge>';

/**
 * The first element at a path of element names below the document element.
 *
 * @param xml - The document.
 * @param path - The path.
 * @returns The element.
 * @throws {Error} When the document has none.
 */
function elementAt(xml: string, path: string): UblElement {
  return path.split('/').reduce<UblElement>((parent, name) => {
    const child = parent.children.find((node) => node.kind === 'element' && node.name === name);
    if (child?.kind !== 'element') {
      throw new Error(`The document has no ${path}.`);
    }
    return child;
  }, parseTree(xml).root);
}

/**
 * How many times the evaluator selects nodes along an axis while the rules run over an example
 * with two of its elements repeated, each copy after the first element.
 *
 * @param type - The document type.
 * @param paths - The path of each element; of one inside the other, the inner one first.
 * @param count - How many of each.
 * @param distinct - Whether each copy has tax scheme IDs of its own.
 * @returns The number of selections.
 */
function selections(
  type: 'CreditNote' | 'Invoice',
  paths: readonly string[],
  count: number,
  distinct: boolean,
): number {
  // Without the byte order mark, which an element's offsets do not count.
  const example = readSpecFile('oioubl', `Eksempelfiler/OIOUBL_${type}_v2p2.xml`)
    .replace(/^\uFEFF/u, '')
    .replace('<cac:TaxTotal>', `${ALLOWANCE}<cac:TaxTotal>`);
  const xml = paths.reduce((text, path) => {
    const { end, start } = elementAt(example, path);
    const copies = Array.from({ length: count - 1 }, (_, at) =>
      example
        .slice(start, end)
        .replaceAll(
          /(<cac:TaxScheme>\s*<cbc:ID[^>]*>)([^<]*)/gu,
          distinct ? `$1$2-${String(at)}` : '$&',
        ),
    );
    const after = elementAt(text, path).end;
    return `${text.slice(0, after)}${copies.join('')}${text.slice(after)}`;
  }, example);
  const tree = parseTree(xml);
  vi.mocked(selectNodes).mockClear();
  const { findings } = runRuleTable(OIOUBL_RULES, type, tree);
  // The rule reads the sums of copies in one category; copies in categories of their own may match
  // no line, which it passes before it adds anything.
  expect(distinct || findings.some((finding) => finding.check.id === 'F-LIB402')).toBe(true);
  return vi.mocked(selectNodes).mock.calls.length;
}

describe('the rules over two kinds of element repeated together', () => {
  const cases = (['Invoice', 'CreditNote'] as const).flatMap((type) => {
    const line = `cac:${type}Line`;
    return [
      ['cac:TaxTotal/cac:TaxSubtotal', 'cac:AllowanceCharge'],
      ['cac:TaxTotal', 'cac:AllowanceCharge'],
      [`${line}/cac:TaxTotal`, 'cac:TaxTotal/cac:TaxSubtotal'],
      ['cac:TaxTotal/cac:TaxSubtotal', `${line}/cac:TaxTotal/cac:TaxSubtotal`],
      ['cac:TaxTotal', `${line}/cac:TaxTotal`],
      ['cac:TaxTotal', `${line}/cac:TaxTotal/cac:TaxSubtotal`],
      [line, 'cac:TaxTotal'],
      [line, 'cac:TaxTotal/cac:TaxSubtotal'],
    ].map((paths) => [type, paths.join(' and '), paths] as const);
  });

  // Four times the elements, about four times the selections; testing each element of one kind
  // for each of the other makes them about sixteen times as many.
  it.each(cases)('%s: %s, each read once', { timeout: 60_000 }, (type, _name, paths) => {
    for (const distinct of [false, true]) {
      const few = selections(type, paths, 100, distinct);
      const many = selections(type, paths, 400, distinct);

      expect(many / few).toBeLessThan(5);
    }
  });
});
