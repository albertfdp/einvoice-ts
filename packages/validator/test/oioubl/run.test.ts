/**
 * The rule-table runner over made-up tables: the stylesheet semantics it keeps (first matching
 * rule per pattern, asserts, reports, group checks, `xsl:choose` variables, messages written as
 * Saxon writes them) and the dynamic errors it returns rather than throws. The generated OIOUBL
 * table over the official examples is `oioubl.test.ts`'s.
 */
import { describe, expect, it } from 'vitest';

import type { RuleTables, TableCheck, TableVariable } from '../../src/rule-table.ts';

import { parseTree } from '../../../parser/src/tree.ts';
import { runRuleTable } from '../../src/oioubl/run.ts';

/**
 * A table with one pattern of one rule holding one check.
 *
 * @param context - The rule's context.
 * @param check - Its check.
 * @param lets - Its variables.
 * @returns The tables.
 */
function table(
  context: string,
  check: TableCheck,
  lets: readonly TableVariable[] = [],
): RuleTables<'Invoice'> {
  return {
    checks: [check],
    documents: {
      Invoice: {
        globals: [],
        namespaces: { xs: 'http://www.w3.org/2001/XMLSchema' },
        patterns: [[{ checks: [0], context, lets }]],
        unapplied: [],
      },
    },
    ruleset: 'test@1',
  };
}

/** A report that always fires, with a value in its message. */
const REPORT = {
  id: 'F-X001',
  kind: 'report',
  message: ['Value ', { select: 'xs:double(.)' }],
  severity: 'fatal',
  test: 'true()',
} as const;

/**
 * Runs a table over a document and describes what it found.
 *
 * @param tables - The tables.
 * @param xml - The document.
 * @returns Each finding as `id message` or `id CODE`.
 */
function run(tables: RuleTables<'Invoice'>, xml: string): string[] {
  return runRuleTable(tables, 'Invoice', parseTree(xml)).findings.map((finding) =>
    finding.error === undefined
      ? `${finding.check.id} ${finding.message}`
      : `${finding.check.id} ${finding.error.code}`,
  );
}

describe('runRuleTable', () => {
  it('fires a report where its test holds and an assert where it does not', () => {
    const assert = { ...REPORT, kind: 'assert', message: ['No b'], test: 'b' } as const;

    expect(run(table('a', assert), '<a><b/></a>')).toEqual([]);
    expect(run(table('a', assert), '<a/>')).toEqual(['F-X001 No b']);
    expect(run(table('a', REPORT), '<a>2</a>')).toEqual(['F-X001 Value 2']);
  });

  it('checks a node with the first rule of a pattern whose context matches it', () => {
    const tables: RuleTables<'Invoice'> = {
      checks: [
        { ...REPORT, id: 'F-X001', message: ['first'] },
        { ...REPORT, id: 'F-X002', message: ['second'] },
      ],
      documents: {
        Invoice: {
          globals: [{ name: 'g', select: "'global'" }],
          namespaces: {},
          patterns: [
            [
              { checks: [0], context: 'b[@x]', lets: [] },
              { checks: [1], context: 'b', lets: [] },
            ],
          ],
          unapplied: [],
        },
      },
      ruleset: 'test@1',
    };

    expect(run(tables, '<a><b x="1"/><b/></a>')).toEqual(['F-X001 first', 'F-X002 second']);
  });

  it('matches a path of element names from the node up, by the first rule that matches', () => {
    /**
     * A table of one pattern, a report per rule context naming the rule.
     *
     * @param contexts - The rules' contexts, in priority order.
     * @returns The tables.
     */
    const rules = (...contexts: string[]): RuleTables<'Invoice'> => ({
      checks: contexts.map((context) => ({
        ...REPORT,
        id: context,
        message: ['at ', { select: 'name()' }],
      })),
      documents: {
        Invoice: {
          globals: [],
          namespaces: { p: 'urn:p' },
          patterns: [contexts.map((context, at) => ({ checks: [at], context, lets: [] }))],
          unapplied: [],
        },
      },
      ruleset: 'test@1',
    });
    const xml = '<a xmlns:p="urn:p"><b><c/></b><p:b><c/></p:b><c/><b x="1"/></a>';

    expect(run(rules('b/c', 'c'), xml)).toEqual(['b/c at c', 'c at c', 'c at c']);
    expect(run(rules('p:b/c', 'a/c'), xml)).toEqual(['p:b/c at c', 'a/c at c']);
    expect(run(rules('x/a', 'a'), xml)).toEqual(['a at a']);
    // A rule matched by selecting its nodes keeps its priority over a later path of names.
    expect(run(rules('b[@x]', 'b'), xml)).toEqual(['b at b', 'b[@x] at b']);
    expect(run(rules('b', 'b[@x]'), xml)).toEqual(['b at b', 'b at b']);
    expect(run(rules('*', 'c'), xml).length).toBe(7);
    // Any other context selects its nodes.
    expect(run(rules('*:c', 'p:*', 'a | b'), xml)).toEqual([
      'a | b at a',
      'a | b at b',
      '*:c at c',
      'p:* at p:b',
      '*:c at c',
      '*:c at c',
      'a | b at b',
    ]);
    expect(run(rules('b[@x]', '*'), xml)).toEqual([
      '* at a',
      '* at b',
      '* at c',
      '* at p:b',
      '* at c',
      '* at c',
      'b[@x] at b',
    ]);
    expect(run(rules('/a', 'b/(c)', 'b/self::b'), xml)).toEqual([
      '/a at a',
      'b/self::b at b',
      'b/(c) at c',
      'b/self::b at b',
    ]);
  });

  it('reports the dynamic error a message value raises, and still the failure', () => {
    expect(run(table('a', REPORT), '<a>x</a>')).toEqual(['F-X001 Value', 'F-X001 FORG0001']);
  });

  it('writes a message as Saxon does, the stylesheet’s whitespace collapsed even around an empty value', () => {
    const check = {
      ...REPORT,
      message: [
        { select: 'string(@u)' },
        ' Amount ',
        { select: 'string(@v)' },
        ' is not ',
        { select: 'string(@w)' },
        ' or ',
        { select: 'string(@x)' },
      ],
    };
    const message = (xml: string) => run(table('a', check), xml)[0];

    expect(message('<a u="0" v="1" w="2" x="3"/>')).toBe('F-X001 0 Amount 1 is not 2 or 3');
    // Saxon writes the indentation around an empty value: one run of whitespace, one space.
    expect(message('<a w="2"/>')).toBe('F-X001 Amount is not 2 or');
    expect(message('<a/>')).toBe('F-X001 Amount is not or');
    // A value is written as it is, whitespace and all.
    expect(message('<a v="  1  " w="2" x=" 3"/>')).toBe('F-X001 Amount   1   is not 2 or  3');
  });

  it('gives an xsl:choose variable the text of the first branch that holds, or none', () => {
    const check = { ...REPORT, message: ['[', { select: 'string($v)' }, ']'] };
    const choose = (test: string) =>
      table('a', check, [
        {
          choose: [
            { test, value: ['one'] },
            { test: '. = 2', value: [{ select: '. * 10' }] },
          ],
          name: 'v',
        },
      ]);

    expect([
      run(choose('. = 1'), '<a>1</a>'),
      run(choose('. = 1'), '<a>2</a>'),
      run(choose('. = 1'), '<a>3</a>'),
    ]).toEqual([['F-X001 [one]'], ['F-X001 [20]'], ['F-X001 []']]);
    expect(run(choose('xs:double(.) = 1'), '<a>x</a>')).toEqual(['F-X001 []', 'F-X001 FORG0001']);
    expect(
      run(
        table('a', check, [{ choose: [{ value: [{ select: 'xs:double("y")' }] }], name: 'v' }]),
        '<a>2</a>',
      ),
    ).toEqual(['F-X001 []', 'F-X001 FORG0001']);
  });

  it('fails a group check once per group of more than one node, at its first node', () => {
    const group = (select: string, groupBy: string) =>
      table('a', {
        groupBy,
        id: 'W-X001',
        kind: 'group',
        message: ['Twice: ', { select: 'string(@n)' }],
        select,
        severity: 'warning',
      });
    const xml = '<a><b n="1">1</b><b n="2">1</b><b n="3">2</b></a>';

    expect(run(group('b', '.'), xml)).toEqual(['W-X001 Twice: 1']);
    expect(run(group('b', '@n'), xml)).toEqual([]);
    expect(run(group('xs:double("z")', '.'), xml)).toEqual(['W-X001 FORG0001']);
    expect(run(group('b', 'xs:double("z")'), xml)).toEqual(['W-X001 FORG0001']);
  });

  it('returns a test’s dynamic error as a finding of its check', () => {
    expect(run(table('a', { ...REPORT, test: 'xs:double(.) > 1' }), '<a>x</a>')).toEqual([
      'F-X001 FORG0001',
    ]);
  });

  it('returns a rule context’s dynamic error as a finding of its first check, on the document', () => {
    const tables = table('a[xs:double(.) > 1]', REPORT);
    const { findings } = runRuleTable(tables, 'Invoice', parseTree('<a>x</a>'));

    expect(findings.map((finding) => [finding.error?.code, finding.node.kind])).toEqual([
      ['FORG0001', 'document'],
    ]);
  });

  it('counts the checks it evaluated', () => {
    expect(
      runRuleTable(table('b', REPORT), 'Invoice', parseTree('<a><b>1</b><b>2</b></a>')).checks,
    ).toBe(2);
  });

  // Visiting an element's attributes with an argument spread overflowed V8's stack from about
  // 120,000 attributes; an extension element may carry hundreds of thousands.
  it('visits an element of 200,000 attributes', () => {
    const attributes = Array.from({ length: 200_000 }, (_, at) => ` a${String(at)}="1"`).join('');
    const check = { ...REPORT, message: ['many'], test: 'count(@*) = 200000' } as const;

    expect(run(table('b', check), `<a><b${attributes}/></a>`)).toEqual(['F-X001 many']);
  });

  it('throws when a rule refers to a check the table lacks', () => {
    expect(() =>
      runRuleTable({ ...table('a', REPORT), checks: [] }, 'Invoice', parseTree('<a/>')),
    ).toThrow('Invoice rule 1.1 refers to check 0, which the table lacks.');
  });
});
