/**
 * The CEN Schematron's rule table through the XPath evaluator, without Java: the pinned file
 * compiles into a table whose every expression the evaluator compiles, the table runs with the
 * semantics of the stylesheet SchXslt2 compiles, the official examples fail none of its asserts,
 * and probes fail what Saxon fails (the parity run compares every document of the corpus with
 * Saxon, `parity.test.ts`).
 */
import { NS } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { parseTree } from '../../packages/parser/src/tree.ts';
import {
  cenTable,
  compiledTable,
  CONTEXT_ERROR_ID,
  extractSchematron,
  fnPath,
  runSchematronTable,
} from './cen-evaluator.ts';
import { officialCorpus } from './corpus.ts';
import { probeCorpus } from './probes.ts';

const table = cenTable();

/**
 * A Schematron schema around patterns, with the CEN file's prefixes.
 *
 * @param body - The patterns.
 * @param attributes - Attributes of the schema element.
 * @returns The schema.
 */
const schema = (body: string, attributes = ''): string =>
  `<schema xmlns="http://purl.oclc.org/dsdl/schematron" queryBinding="xslt2"${attributes}><ns prefix="cbc" uri="${NS.cbc}"/><ns prefix="ubl" uri="${NS.invoice}"/>${body}</schema>`;

describe('extractSchematron', () => {
  it('compiles the pinned CEN file into its patterns, rules and asserts', () => {
    const rules = table.patterns.flatMap((entry) => entry.rules);
    expect(table.patterns.map((entry) => [entry.id, entry.rules.length])).toEqual([
      ['UBL-model', 66],
      ['UBL-syntax', 16],
      ['Codesmodel', 22],
    ]);
    expect(rules.flatMap((rule) => rule.asserts)).toHaveLength(979);
    expect(Object.keys(table.namespaces).sort()).toEqual([
      'cac',
      'cbc',
      'cn',
      'ext',
      'qdt',
      'ubl',
      'udt',
      'xs',
    ]);
    expect(compiledTable(table)).toHaveLength(104);
  });

  it('rejects what the table does not hold', () => {
    expect(() => extractSchematron('<schema/>')).toThrow('Not an ISO Schematron schema.');
    expect(() => extractSchematron(schema('', ' defaultPhase="p"'))).toThrow(
      'A default phase is not supported: every pattern runs.',
    );
    expect(() => extractSchematron(schema('<let name="x" value="1"/>'))).toThrow(
      'Unsupported <let> in the schema.',
    );
    expect(() => extractSchematron(schema('<pattern abstract="true"/>'))).toThrow(
      'Abstract patterns are not supported.',
    );
    expect(() => extractSchematron(schema('<pattern is-a="p"/>'))).toThrow(
      'Abstract patterns are not supported.',
    );
    expect(() => extractSchematron(schema('<pattern><let name="x" value="1"/></pattern>'))).toThrow(
      'Unsupported <let> in a pattern.',
    );
    expect(() => extractSchematron(schema('<pattern><rule/></pattern>'))).toThrow(
      'A rule without a context is not supported.',
    );
    expect(() =>
      extractSchematron(
        schema(
          '<pattern><rule context="a"><report id="R" flag="fatal" test="1"/></rule></pattern>',
        ),
      ),
    ).toThrow('Unsupported <report> in the rule for a.');
    expect(() =>
      extractSchematron(schema('<pattern><rule context="a"><assert test="1"/></rule></pattern>')),
    ).toThrow('Unsupported <assert> in the rule for a.');
  });

  it('reads a pattern without an id and a namespace without a prefix as empty', () => {
    const extracted = extractSchematron(
      '<schema xmlns="http://purl.oclc.org/dsdl/schematron"><title>t</title><phase id="p"/><ns/><pattern/></schema>',
    );
    expect(extracted).toEqual({ namespaces: { '': '' }, patterns: [{ id: '', rules: [] }] });
  });
});

describe('runSchematronTable', () => {
  const rules = extractSchematron(
    schema(
      [
        '<pattern id="first">',
        '<rule context="/ubl:Invoice | cbc:Note"><assert id="A-1" flag="fatal" test="false()">a</assert></rule>',
        '<rule context="cbc:Note"><assert id="A-2" flag="fatal" test="false()">b</assert></rule>',
        '<rule context="@languageID"><assert id="A-3" flag="warning" test=". = \'da\'">c</assert></rule>',
        '<rule context="/"><assert id="A-4" flag="fatal" test="false()">d</assert></rule>',
        '</pattern>',
        '<pattern id="second">',
        '<rule context="cbc:Note[2]"><assert id="B-1" flag="warning" test="false()">e</assert><assert id="B-2" flag="fatal" test="xs:decimal(.) > 0">f</assert></rule>',
        '<rule context="plain | @ubl:lang"><assert id="B-3" flag="fatal" test="false()">g</assert></rule>',
        '</pattern>',
      ].join(''),
    ).replace(
      '<ns prefix="ubl"',
      '<ns prefix="xs" uri="http://www.w3.org/2001/XMLSchema"/><ns prefix="ubl"',
    ),
  );
  const xml = `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}" xmlns:u="${NS.invoice}"><cbc:Note languageID="en">one</cbc:Note><cbc:Note languageID="da" u:lang="x">two</cbc:Note><plain xmlns=""/></Invoice>`;
  const invoice = `Q{${NS.invoice}}Invoice[1]`;
  const note = (n: number): string => `/${invoice}/Q{${NS.cbc}}Note[${String(n)}]`;

  it('fires the first matching rule of each pattern on each node, in document order', () => {
    const run = runSchematronTable(rules, xml);
    expect(run.asserts).toEqual([
      { flag: 'fatal', id: 'A-4', location: '/' },
      { flag: 'fatal', id: 'A-1', location: `/${invoice}` },
      { flag: 'fatal', id: 'A-1', location: note(1) },
      { flag: 'warning', id: 'A-3', location: `${note(1)}/@languageID` },
      { flag: 'fatal', id: 'A-1', location: note(2) },
      { flag: 'warning', id: 'B-1', location: note(2) },
      { flag: 'fatal', id: 'B-3', location: `${note(2)}/@Q{${NS.invoice}}lang` },
      { flag: 'fatal', id: 'B-3', location: `/${invoice}/Q{}plain[1]` },
    ]);
    expect(run.checks).toBe(10);
    expect(run.errors).toEqual([
      {
        code: 'FORG0001',
        id: 'B-2',
        location: note(2),
        message: 'Cannot cast "two" to xs:decimal.',
      },
    ]);
  });

  it('records a dynamic error in a rule context, before the tests', () => {
    const broken = extractSchematron(
      schema(
        '<pattern id="p"><rule context="cbc:Note[xs:decimal(.) > 0]"><assert id="C-1" flag="fatal" test="false()">h</assert></rule></pattern>',
      ).replace(
        '<ns prefix="ubl"',
        '<ns prefix="xs" uri="http://www.w3.org/2001/XMLSchema"/><ns prefix="ubl"',
      ),
    );
    expect(runSchematronTable(broken, xml)).toEqual({
      asserts: [],
      checks: 0,
      errors: [
        {
          code: 'FORG0001',
          id: CONTEXT_ERROR_ID,
          location: '/',
          message: 'cbc:Note[xs:decimal(.) > 0]: Cannot cast "one" to xs:decimal.',
        },
      ],
    });
  });

  it('compiles every expression of a table before it runs one', () => {
    const outside = extractSchematron(
      schema(
        '<pattern><rule context="cbc:Note"><assert id="D-1" flag="fatal" test="for $x in . return $x">i</assert></rule></pattern>',
      ),
    );
    expect(() => runSchematronTable(outside, xml)).toThrow('The for expression is outside');
  });

  it('fails no assert of the CEN file on the official Peppol examples', () => {
    const examples = officialCorpus().documents.filter((document) => document.part === 'example');
    expect(examples.length).toBeGreaterThan(5);
    for (const example of examples) {
      const run = runSchematronTable(table, example.xml);
      expect({ asserts: run.asserts, errors: run.errors }).toEqual({ asserts: [], errors: [] });
      expect(run.checks).toBeGreaterThan(800);
    }
  });

  it('fails on the probes what Saxon fails, and stops where Saxon stops', () => {
    const probes = new Map(probeCorpus().documents.map((document) => [document.name, document]));
    const run = (name: string): ReturnType<typeof runSchematronTable> =>
      runSchematronTable(table, probes.get(`probe/${name}`)?.xml ?? '');
    const line = `/Q{${NS.invoice}}Invoice[1]/Q{${NS.cac}}InvoiceLine[1]`;
    expect(run('line-price-negative-zero').asserts).toEqual([
      { flag: 'fatal', id: 'BR-27', location: line },
    ]);
    expect(run('seller-second-registration-name').errors.map((error) => error.code)).toEqual([
      'XPTY0004',
    ]);
    expect(run('line-allowance-empty-charge-indicator').errors[0]).toMatchObject({
      code: 'FORG0001',
      id: CONTEXT_ERROR_ID,
    });
  });
});

describe('fnPath', () => {
  it('locates the document node, elements and attributes as fn:path() does', () => {
    const tree = parseTree(`<a xmlns="urn:a"><b/><c/><b x="1"/></a>`);
    const [, , third] = tree.root.children;
    expect(fnPath(tree.document)).toBe('/');
    expect(fnPath(tree.root)).toBe('/Q{urn:a}a[1]');
    expect(third?.kind === 'element' ? fnPath(third) : undefined).toBe(
      '/Q{urn:a}a[1]/Q{urn:a}b[2]',
    );
    expect(third?.kind === 'element' ? fnPath(third.attributes[0] ?? tree.root) : undefined).toBe(
      '/Q{urn:a}a[1]/Q{urn:a}b[2]/@x',
    );
  });

  it('has no location for the nodes no rule context selects', () => {
    const tree = parseTree('<a>text</a>');
    const [text] = tree.root.children;
    expect(() => fnPath(text ?? tree.root)).toThrow('No location for a text node.');
  });
});
