/**
 * What a rule evaluated from each of many siblings reads: the nodes a step keeps from one node
 * are read once for every sibling, not once for each, and a comparison of each sibling with the
 * siblings after it reads every sibling once, so that n siblings cost n reads, not n². The
 * answers stay those of evaluating each afresh, errors included.
 */
import { NS } from '@einvoice-ts/core';
import { describe, expect, it, vi } from 'vitest';

import type { UblNode } from '../../../core/src/tree.ts';
import type { XPathContext } from '../../src/xpath/evaluate.ts';
import type { Item } from '../../src/xpath/values.ts';

import { parseTree } from '../../../parser/src/tree.ts';
import { selectNodes } from '../../src/xpath/axes.ts';
import { evaluateBoolean, evaluateXPath } from '../../src/xpath/evaluate.ts';
import { compileXPath } from '../../src/xpath/syntax.ts';
import { string } from '../../src/xpath/values.ts';
import { NAMESPACES } from './conformance.ts';
import { describeResult } from './describe.ts';

vi.mock('../../src/xpath/axes.ts', async (original) => {
  const actual = await original<typeof import('../../src/xpath/axes.ts')>();
  return { ...actual, selectNodes: vi.fn(actual.selectNodes) };
});

/**
 * Compiles an expression with the conformance table's prefixes and a variable `$v`.
 *
 * @param xpath - The expression.
 * @returns The compiled expression.
 */
function compile(xpath: string): ReturnType<typeof compileXPath> {
  return compileXPath(xpath, NAMESPACES, ['v']);
}

/**
 * An invoice of elements made of a pattern repeated, with whitespace between them.
 *
 * @param pattern - The elements, given their number.
 * @param count - How many.
 * @returns The tree.
 */
function invoice(pattern: (at: number) => string, count: number): ReturnType<typeof parseTree> {
  const body = Array.from({ length: count }, (_, at) => pattern(at)).join('\n  ');
  return parseTree(
    `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">\n  ${body}\n</Invoice>`,
  );
}

/**
 * The element children of the document element.
 *
 * @param tree - The tree.
 * @returns The children.
 */
function elements(tree: ReturnType<typeof parseTree>): UblNode[] {
  return tree.root.children.filter((child) => child.kind === 'element');
}

/**
 * How many times the evaluator selects nodes along an axis while it evaluates a test from every
 * element child of the document element.
 *
 * @param xpath - The test.
 * @param pattern - The children, given their number.
 * @param count - How many.
 * @returns The number of selections.
 */
function selections(xpath: string, pattern: (at: number) => string, count: number): number {
  const expr = compile(xpath);
  const tree = invoice(pattern, count);
  vi.mocked(selectNodes).mockClear();
  for (const item of elements(tree)) {
    expect(evaluateBoolean(expr, { item }).ok).toBe(true);
  }
  return vi.mocked(selectNodes).mock.calls.length;
}

describe('a rule evaluated from each of many siblings', () => {
  const totals = (at: number): string =>
    `<cac:TaxTotal><cac:TaxSubtotal><cbc:ID>${at === 0 ? 'VAT' : 'ZZ'}</cbc:ID></cac:TaxSubtotal></cac:TaxTotal>`;
  const lines = (at: number): string =>
    `<cac:InvoiceLine><cbc:ID>${String(at)}</cbc:ID><cac:Item><cbc:ID>S</cbc:ID></cac:Item></cac:InvoiceLine>`;

  // Two kinds of element repeated together: every one with the same ID, or each pair with its own.
  const charges = (id: string): string =>
    `<cac:TaxTotal id="S"><cbc:ID>${id}</cbc:ID></cac:TaxTotal><cac:AllowanceCharge id="S"><cbc:ID>${id}</cbc:ID><cac:Item><cbc:ID>S</cbc:ID></cac:Item><cbc:Amount>1</cbc:Amount></cac:AllowanceCharge>`;
  const same = (): string => charges('a');
  const distinct = (at: number): string => charges(String(at));

  // Each count is linear in the number of siblings: four times the siblings, about four times the
  // selections, where the quadratic evaluation made sixteen times as many.
  it.each([
    ["count(../cac:TaxTotal[cac:TaxSubtotal/cbc:ID = 'VAT']) = 1", totals],
    ['cbc:ID = ./following-sibling::*/cbc:ID', lines],
    ['cac:Item/cbc:ID != ./following-sibling::*/cac:Item/cbc:ID', lines],
    ['preceding-sibling::*/cbc:ID = self::*/cbc:ID', lines],
    ...[same, distinct].flatMap((pattern) =>
      [
        'sum(../cac:AllowanceCharge[cbc:ID = current()/cbc:ID and cac:Item/cbc:ID = current()/@id]/cbc:Amount) = 0',
        'exists(../cac:AllowanceCharge/cac:Item[current()/cbc:Name = cbc:ID])',
        'not(/*/cac:AllowanceCharge[@id][@id != string(current()/..)])',
        '/*/cac:AllowanceCharge[@id != string(current())]',
        "sum(//cac:AllowanceCharge[cbc:ID != 'b']/cbc:Amount) = 0",
        // No string of the first comparison is shared, so the second is never read.
        'exists(../cac:TaxTotal[cbc:Name = current()/cbc:ID and following-sibling::*/cbc:ID = current()/cbc:ID])',
        // The first string of current() decides, so the others are never read.
        'exists(../cac:TaxTotal[@id = current()/../cac:AllowanceCharge/@id])',
      ].map((xpath): [string, (at: number) => string] => [xpath, pattern]),
    ),
  ])('%s reads each sibling once', (xpath, pattern) => {
    const few = selections(xpath, pattern, 200);
    const many = selections(xpath, pattern, 800);

    expect(many / few).toBeLessThan(5);
  });

  it('returns the nodes a step keeps from one node as they are, not a copy for each sibling', () => {
    const tree = invoice(() => '<cbc:Note>n</cbc:Note>', 3);
    const [first, second] = elements(tree);
    const expr = compile('../cbc:Note');
    const a = evaluateXPath(expr, { item: first! });
    const b = evaluateXPath(expr, { item: second! });

    expect(a.ok && b.ok && a.value === b.value).toBe(true);
    expect(
      describeResult(evaluateXPath(compile('count(../cbc:Note)'), { item: tree.root })),
    ).toEqual(['xs:integer 0']);
  });
});

describe('the nodes a step keeps, read again', () => {
  const tree = invoice((at) => `<cbc:Note>${['1', 'x', '2'][at] ?? ''}</cbc:Note>`, 3);
  const [one, bad, two] = elements(tree) as [UblNode, UblNode, UblNode];

  it('reads as far as each reader reads, and raises an error only where a reader reaches it', () => {
    const expr = compile('../cbc:Note[xs:decimal(.) > 0]');

    expect(evaluateBoolean(expr, { item: one })).toEqual({ ok: true, value: true });
    expect(describeResult(evaluateXPath(expr, { item: bad }))).toEqual(['error FORG0001']);
    expect(evaluateBoolean(expr, { item: two })).toEqual({ ok: true, value: true });
    expect(describeResult(evaluateXPath(expr, { item: one }))).toEqual(['error FORG0001']);
    expect(
      describeResult(evaluateXPath(compile('../cbc:Note[xs:decimal(.) > 0][1]'), { item: two })),
    ).toEqual(['element /Invoice[1]/cbc:Note[1]']);
  });

  it('keeps every node once read whole, and positions from the node the step starts from', () => {
    const expr = compile("../cbc:Note[. != 'x']");
    const last = compile('preceding-sibling::cbc:Note[last()]');
    const reversed = compile("preceding-sibling::cbc:Note[. != '']");

    for (const item of [one, bad, two]) {
      expect(describeResult(evaluateXPath(expr, { item }))).toEqual([
        'element /Invoice[1]/cbc:Note[1]',
        'element /Invoice[1]/cbc:Note[3]',
      ]);
    }
    expect(describeResult(evaluateXPath(last, { item: two }))).toEqual([
      'element /Invoice[1]/cbc:Note[1]',
    ]);
    expect(describeResult(evaluateXPath(last, { item: two }))).toEqual([
      'element /Invoice[1]/cbc:Note[1]',
    ]);
    expect(describeResult(evaluateXPath(reversed, { item: two }))).toEqual([
      'element /Invoice[1]/cbc:Note[1]',
      'element /Invoice[1]/cbc:Note[2]',
    ]);
    expect(evaluateBoolean(compile("preceding-sibling::cbc:Note[. = 'x']"), { item: two })).toEqual(
      { ok: true, value: true },
    );
  });

  it('evaluates afresh a step whose predicates read current() or a variable', () => {
    const current = compile('../cbc:Note[. = current()]');
    const variable = compile('../cbc:Note[. = $v]');
    const v =
      (value: string): NonNullable<XPathContext['variable']> =>
      () => ({
        ok: true,
        value: [string(value)],
      });

    expect(describeResult(evaluateXPath(current, { item: one }))).toEqual([
      'element /Invoice[1]/cbc:Note[1]',
    ]);
    expect(describeResult(evaluateXPath(current, { item: two }))).toEqual([
      'element /Invoice[1]/cbc:Note[3]',
    ]);
    expect(describeResult(evaluateXPath(variable, { item: one, variable: v('x') }))).toEqual([
      'element /Invoice[1]/cbc:Note[2]',
    ]);
    expect(describeResult(evaluateXPath(variable, { item: one, variable: v('2') }))).toEqual([
      'element /Invoice[1]/cbc:Note[3]',
    ]);
  });
});

describe('a path that leaves the context node, evaluated from another node', () => {
  // Every line differs in what a predicate reads of it: no ID, one, several, repeated or empty, an
  // amount or flag that does not cast, children of the same name under one parent or another.
  const line = (id: string, ids: readonly string[], amount: string, flag: string): string =>
    `<cac:InvoiceLine id="${id}">${ids.map((each) => `<cbc:ID>${each}</cbc:ID>`).join('')}<!--${id}--><cbc:Amount>${amount}</cbc:Amount><cbc:ChargeIndicator>${flag}</cbc:ChargeIndicator><cac:Item><cbc:ID>${id}</cbc:ID></cac:Item><cac:Item><cbc:ID>a</cbc:ID><cbc:Amount>${amount}</cbc:Amount></cac:Item></cac:InvoiceLine>`;
  const { document } = parseTree(
    `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">${[
      line('a', ['a'], '1', 'true'),
      line('b', ['b', 'a'], '2.5', 'false'),
      line('c', [], '4', 'true'),
      line('a', ['a', 'a'], '8', 'maybe'),
      line('d', ['', 'b'], 'x', 'true'),
      line('', ['["a"]', 'a,b'], '16', 'false'),
      line('b', ['b'], '32', 'true'),
    ].join('')}<cbc:Note>a</cbc:Note><cbc:Note>b</cbc:Note></Invoice>`,
  );
  const nodes: UblNode[] = [];
  const walk = (node: UblNode): void => {
    nodes.push(node, ...(node.kind === 'element' ? node.attributes : []));
    if (node.kind === 'element' || node.kind === 'document') {
      node.children.forEach(walk);
    }
  };
  walk(document);

  const steps = [
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine[current()/cbc:ID = cbc:ID and @id = current()/@id]',
    '../cac:InvoiceLine[cbc:ChargeIndicator = true() and cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID and cbc:ChargeIndicator = true()]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID and (xs:decimal(cbc:Amount) > 1 and @id = current()/@id)]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID or @id = current()/@id]',
    '../cac:InvoiceLine[not(cbc:ID = current()/cbc:ID)]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID][2]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID and position() < 4]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID][last()]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID][xs:decimal(cbc:Amount) > 1]',
    '../cac:InvoiceLine[2][cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine[xs:decimal(cbc:Amount) > 1][cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine[cbc:ID != current()/cbc:ID]',
    '../cac:InvoiceLine[cbc:Amount < current()/cbc:Amount]',
    '../cac:InvoiceLine[cbc:Amount = xs:decimal(current()/cbc:Amount)]',
    '../cac:InvoiceLine[@id = string(current())]',
    '../cac:InvoiceLine[@id != string(current())]',
    '../cac:InvoiceLine[comment() = current()/comment()]',
    '../cac:InvoiceLine[starts-with(string(current()), @id)]',
    '../cac:InvoiceLine[string-length(string(current())) > 1 and @id = string(current())]',
    '../cac:InvoiceLine[cbc:ID = current()]',
    '../cac:InvoiceLine[cbc:ID = local-name(current())]',
    '../cac:InvoiceLine[cbc:ID = current()/cbc:ID[1]]',
    '../cac:InvoiceLine[count(current()/cbc:ID) = count(cbc:ID)]',
    '../cac:InvoiceLine[some $id in cbc:ID satisfies $id = current()/cbc:ID]',
    '../*[cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine/cac:Item[cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine/cac:Item[cbc:ID = current()/cbc:ID][1]',
    '../../cac:InvoiceLine/cac:Item[cbc:ID = current()/cbc:ID]',
    './../cac:InvoiceLine[cbc:ID = current()/cbc:ID]',
    '/*/cac:InvoiceLine/cac:Item[cbc:ID = current()/cbc:ID and ../@id = current()/@id]',
    '//cac:Item[cbc:ID = current()/cbc:ID]',
    '//cac:InvoiceLine/cac:Item[cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine[8 = current()/ancestor-or-self::*/cbc:Amount]',
    '../cac:InvoiceLine[cbc:Amount > current()/preceding-sibling::*/xs:decimal(cbc:Amount)]',
    '../cac:InvoiceLine[following-sibling::*/cbc:ID = current()/cbc:ID]',
    'current()/../cac:InvoiceLine[cbc:ID = current()/cbc:ID]',
    'cac:Item[cbc:ID = current()/cbc:ID]',
    'following-sibling::cac:InvoiceLine[cbc:ID = current()/cbc:ID]',
    'preceding-sibling::cac:InvoiceLine[cbc:ID = current()/cbc:ID]',
    '../cac:InvoiceLine',
  ];
  const wraps = [
    (path: string): string => path,
    (path: string): string => `exists(${path})`,
    (path: string): string => `not(${path})`,
    (path: string): string => `boolean(count(${path}))`,
    (path: string): string => `count(${path})`,
    (path: string): string => `sum(${path}/cbc:Amount)`,
    (path: string): string => `sum(${path}/xs:decimal(cbc:Amount))`,
    (path: string): string => `exists(${path}/xs:decimal(cbc:Amount))`,
    (path: string): string => `string(${path}/@id)`,
    (path: string): string => `(${path})[1]`,
    (path: string): string => `${path}/cbc:Amount = '8'`,
  ];

  const answer = (result: ReturnType<typeof evaluateXPath>): readonly string[] =>
    result.ok ? describeResult(result) : [result.error.code, result.error.message];

  // A variable that holds the current node stands for a fresh evaluation: a path that reads a
  // variable is neither remembered nor joined.
  it.each(steps)('%s gives what evaluating it afresh gives', (path) => {
    for (const wrap of wraps) {
      const compiled = compile(wrap(path));
      const fresh = compile(wrap(path.replaceAll('current()', '$v')));
      for (const item of [...nodes, ...[...nodes].reverse()]) {
        const variable: XPathContext['variable'] = () => ({ ok: true, value: [item] });
        const context = { current: item, item, variable };

        expect([wrap(path), item.order, answer(evaluateXPath(compiled, context))]).toEqual([
          wrap(path),
          item.order,
          answer(evaluateXPath(fresh, context)),
        ]);
      }
    }
  });

  it('tells apart two current nodes whose strings are read in another order than the document’s', () => {
    // Saxon reads ancestors nearest first here: 'bad' before 5 from the first line's item, which
    // raises an error, and after it from the second's.
    const { document: root } = parseTree(
      `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}"><cbc:Note/><cac:InvoiceLine><cbc:ID>5</cbc:ID><cac:Item><cbc:ID>bad</cbc:ID><cac:Price/></cac:Item></cac:InvoiceLine><cac:InvoiceLine><cac:Item><cbc:ID>5</cbc:ID><cac:Price/></cac:Item><cbc:ID>bad</cbc:ID></cac:InvoiceLine></Invoice>`,
    );
    const prices = evaluateXPath(compile('//cac:Price'), { item: root });
    const [first, second] = (prices.ok ? prices.value : []) as [UblNode, UblNode];
    const from = (items: readonly UblNode[]): readonly (readonly string[])[] => {
      const expr = compile('count(/*/cbc:Note[5 = current()/ancestor::*/cbc:ID])');
      return items.map((item) => describeResult(evaluateXPath(expr, { item })));
    };

    expect(from([first, second])).toEqual([['error FORG0001'], ['xs:integer 1']]);
    expect(from([second, first])).toEqual([['xs:integer 1'], ['error FORG0001']]);
  });

  it('tells apart two current nodes from one place, and a current item that is no node', () => {
    const expr = compile('count(../cac:InvoiceLine[cbc:ID = current()/cbc:ID])');
    const flag = compile('exists(../cac:InvoiceLine[@id = string(current())])');
    const [first, second, third] = nodes.filter(
      (node): node is UblNode => node.kind === 'element' && node.local === 'InvoiceLine',
    ) as [UblNode, UblNode, UblNode];
    const from = (current: Item, xpath = expr): readonly string[] =>
      describeResult(evaluateXPath(xpath, { current, item: first }));

    expect([from(first), from(second), from(third), from(first)]).toEqual([
      ['xs:integer 3'],
      ['xs:integer 5'],
      ['xs:integer 0'],
      ['xs:integer 3'],
    ]);
    expect(from(string('b'))).toEqual(['error XPTY0019']);
    expect(from(string('b'), flag)).toEqual(['xs:boolean true']);
    expect(from(string('z'), flag)).toEqual(['xs:boolean false']);
  });
});

describe('= and != of the siblings of the context node', () => {
  // Lines with IDs a, b, a, c, c, one without an ID, text and a comment between them, and an
  // attribute on each line.
  const ids = ['a', 'b', 'a', undefined, 'c', 'c'];
  const tree = parseTree(
    `<Invoice xmlns="${NS.invoice}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">x<!--c-->${ids
      .map(
        (id, at) =>
          `<cac:InvoiceLine languageID="${at % 2 === 0 ? 'da' : 'en'}">${id === undefined ? '' : `<cbc:ID>${id}</cbc:ID>`}<cbc:Note>${at < 2 ? 'a' : 'n'}</cbc:Note><cbc:Note>n</cbc:Note></cac:InvoiceLine>`,
      )
      .join('y')}<!--d--></Invoice>`,
  );
  /** Every node of the tree, attributes included. */
  const nodes: UblNode[] = [];
  const walk = (node: UblNode): void => {
    nodes.push(node);
    if (node.kind === 'element') {
      nodes.push(...node.attributes);
    }
    if (node.kind === 'element' || node.kind === 'document') {
      node.children.forEach(walk);
    }
  };
  walk(tree.document);

  const sides = [
    'following-sibling::*/cbc:ID',
    './following-sibling::cac:InvoiceLine/cbc:Note',
    'preceding-sibling::*/cbc:ID',
    'preceding-sibling::*/@languageID',
    'following-sibling::text()',
    'preceding-sibling::comment()',
    'following-sibling::node()',
  ];
  const others = ['cbc:ID', 'cbc:Note', 'self::*/@languageID', "'a'", "'n'", "'x'", '.'];

  it.each(sides.flatMap((side) => others.map((other) => [side, other] as const)))(
    '%s against %s gives what reading every pair gives',
    (side, other) => {
      for (const operator of ['=', '!=']) {
        const pairs = compile(
          `some $a in (${other}) satisfies (some $b in (${side}) satisfies $a ${operator} $b)`,
        );
        for (const expr of [`${other} ${operator} ${side}`, `${side} ${operator} ${other}`]) {
          const compiled = compile(expr);
          for (const item of nodes) {
            expect([expr, item.order, evaluateBoolean(compiled, { item })]).toEqual([
              expr,
              item.order,
              evaluateBoolean(pairs, { item }),
            ]);
          }
        }
      }
    },
  );

  it('answers from the values of each line', () => {
    const lines = tree.root.children.filter((child) => child.kind === 'element');
    const test = (xpath: string): boolean[] =>
      lines.map((item) => {
        const result = evaluateBoolean(compile(xpath), { item });
        return result.ok && result.value;
      });

    expect(test('cbc:ID = following-sibling::*/cbc:ID')).toEqual([
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(test('cbc:ID != following-sibling::*/cbc:ID')).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(test("'c' != preceding-sibling::*/cbc:ID")).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it('raises the error of an atomic context item, as a path from it does', () => {
    expect(
      describeResult(
        evaluateXPath(compile('cbc:ID = following-sibling::*/cbc:ID'), { item: string('a') }),
      ),
    ).toEqual(['error XPTY0020']);
  });

  it.each([
    ['cbc:ID < following-sibling::*/cbc:ID', [true, true, true, false, false, false]],
    ['cbc:ID = following-sibling::*[1]/cbc:ID', [false, false, false, false, true, false]],
    ['cbc:ID = following-sibling::*/cbc:ID[1]', [true, false, false, false, true, false]],
    ['cbc:ID = following-sibling::*/string(cbc:ID)', [true, false, false, false, true, false]],
    ['cbc:ID = child::*', [true, true, true, false, true, true]],
    [
      '1 = following-sibling::*/cbc:ID',
      ['FORG0001', 'FORG0001', 'FORG0001', 'FORG0001', 'FORG0001', false],
    ],
    ['$v = following-sibling::*/cbc:ID', [true, true, true, true, true, false]],
    ['$v/cbc:ID = following-sibling::*/cbc:ID', Array.from({ length: 6 }, () => 'XPTY0019')],
    ['/*/cbc:ID = following-sibling::*/cbc:ID', [false, false, false, false, false, false]],
    ['(cbc:ID) = following-sibling::*/cbc:ID', [true, false, false, false, true, false]],
  ])('evaluates %s pair by pair, as it is not of strings only', (xpath, expected) => {
    const lines = tree.root.children.filter((child) => child.kind === 'element');
    const variable = (): ReturnType<NonNullable<XPathContext['variable']>> => ({
      ok: true,
      value: [string('c')],
    });

    expect(
      lines.map((item) => {
        const result = evaluateBoolean(compile(xpath), { item, variable });
        return result.ok ? result.value : result.error.code;
      }),
    ).toEqual(expected);
  });
});
