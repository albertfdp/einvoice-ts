/**
 * The OIOUBL 2.1 Schematron's checks through the XPath evaluator, without Java: the generated
 * rule table is the pinned release's, the official examples pass every check of it, and edits of
 * the examples fail the checks Saxon fails (`oioubl-evaluator-parity.test.ts` compares the two
 * through Saxon, in the oracle run).
 */
import { describe, expect, it } from 'vitest';

import type { RuleTables } from '../../packages/validator/src/rule-table.ts';
import type { OioublDocumentType } from './oioubl.ts';

import { parseTree } from '../../packages/parser/src/tree.ts';
import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import { oioublRuleTables } from '../../scripts/codegen/generate-oioubl-rules.ts';
import { OIOUBL_RULES_PATH } from '../../scripts/lib/generated-paths.ts';
import { oioublEditedDocuments } from './oioubl-edits.ts';
import { location, runOioublRules } from './oioubl-evaluator.ts';
import { oioublDocumentType, oioublExamples } from './oioubl.ts';

/**
 * Runs the generated table of a document's type over it.
 *
 * @param xml - The document.
 * @returns What the run found.
 */
const run = (xml: string): ReturnType<typeof runOioublRules> =>
  runOioublRules(oioublDocumentType(xml), xml);

describe('the generated OIOUBL rule table', () => {
  it('is what the generator reads from the pinned release (run `pnpm codegen` when not)', () => {
    expect(
      JSON.stringify(OIOUBL_RULES) === JSON.stringify(oioublRuleTables()),
      `${OIOUBL_RULES_PATH} is stale: run \`pnpm codegen\`.`,
    ).toBe(true);
  });
});

describe('runOioublRules', () => {
  it('refuses a document with an internal DTD subset, which the tree does not model', () => {
    const invoice = '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>';
    expect(() =>
      runOioublRules('Invoice', `<!DOCTYPE Invoice [<!ATTLIST Invoice a CDATA "b">]>${invoice}`),
    ).toThrow('internal DTD subset');
    expect(() => runOioublRules('Invoice', `<!DOCTYPE Invoice []>${invoice}`)).toThrow(
      'internal DTD subset',
    );
    expect(runOioublRules('Invoice', `<!DOCTYPE Invoice SYSTEM "x.dtd">${invoice}`).checks).toBe(
      runOioublRules('Invoice', invoice).checks,
    );
  });

  it.each(oioublExamples().map((example) => [example.name, example] as const))(
    'passes every check on %s',
    (_name, example) => {
      const result = run(example.xml);
      // Ids and locations only: a failure must not print the messages, which are OIOUBL text.
      expect({
        asserts: result.asserts.map(({ id, location }) => `${id} ${location}`),
        errors: result.errors.map(({ code, id }) => `${id} ${code}`),
      }).toEqual({ asserts: [], errors: [] });
      expect(result.checks).toBeGreaterThan(300);
    },
  );

  // Each edited document through the whole table: about 5 s under coverage on CI.
  it('fails the checks each edit breaks, where Saxon fails them', { timeout: 30_000 }, () => {
    const results = Object.fromEntries(
      oioublEditedDocuments().map((document) => {
        const result = run(document.xml);
        return [
          document.name,
          [
            ...result.asserts.map((entry) => `${entry.id} ${entry.location}`),
            ...result.errors.map((entry) => `${entry.id} ${entry.code}`),
          ],
        ];
      }),
    );
    expect(results).toEqual({
      'blank invoice number': ['F-INV009 /Invoice[1]'],
      'credit note with a malformed supplier CVR number': [
        'F-LIB180 /CreditNote[1]/cac:AccountingSupplierParty[1]/cac:Party[1]',
      ],
      'invoice period with two Danish descriptions': [
        'W-LIB223 /Invoice[1]/cac:InvoicePeriod[1]/cbc:Description[1]',
      ],
      'invoice with an unknown currency': [
        'F-INV012 /Invoice[1]/cbc:DocumentCurrencyCode[1]',
        'F-INV013 /Invoice[1]/cbc:DocumentCurrencyCode[1]',
        'F-INV014 /Invoice[1]/cbc:DocumentCurrencyCode[1]',
        'F-LIB298 /Invoice[1]/cbc:DocumentCurrencyCode[1]',
      ],
      'line amount in another currency': ['F-INV012 /Invoice[1]/cbc:DocumentCurrencyCode[1]'],
      'non-numeric payable amount': [
        'F-LIB014 /Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]',
        'F-INV133 FORG0001',
        'F-INV134 FORG0001',
      ],
      'payable amount off by one': [
        'F-INV133 /Invoice[1]/cac:LegalMonetaryTotal[1]',
        'F-INV134 /Invoice[1]/cac:LegalMonetaryTotal[1]',
      ],
      'tax currency SEK without an exchange rate': [
        'F-INV016 /Invoice[1]/cbc:TaxCurrencyCode[1]',
        'F-INV018 /Invoice[1]/cbc:TaxCurrencyCode[1]',
      ],
      'tax total off by a cent': ['F-LIB385 /Invoice[1]/cac:TaxTotal[1]'],
      'two invoice periods': ['F-INV004 /Invoice[1]'],
      'UBL version 2.2': ['F-LIB001 /Invoice[1]'],
      'unknown currency on the document taxable amount': [
        'F-LIB403 /Invoice[1]/cac:TaxTotal[1]/cac:TaxSubtotal[1]/cbc:TaxableAmount[1]',
      ],
    });
  });

  it('fills in the values of each failed check’s message', { timeout: 30_000 }, () => {
    const failures = oioublEditedDocuments().flatMap((document) =>
      run(document.xml).asserts.map((entry) => ({ document: document.name, ...entry })),
    );
    expect(failures.every((entry) => entry.message.trim() !== '')).toBe(true);
    expect(failures.some((entry) => entry.message.startsWith('['))).toBe(false);
    const payable = failures.find(
      (entry) => entry.document === 'payable amount off by one' && entry.id === 'F-INV133',
    );
    // Booleans, so that a failure prints no message, which is OIOUBL text.
    expect(payable?.message.includes('6313.50')).toBe(true);
    expect(payable?.message.includes('6312.50')).toBe(true);
    const group = failures.find((entry) => entry.id === 'W-LIB223');
    expect(group?.message.includes('da')).toBe(true);
  });

  describe('over a made-up table', () => {
    const table = (
      context: string,
      check: RuleTables<OioublDocumentType>['checks'][number],
      lets: RuleTables<OioublDocumentType>['documents']['Invoice']['globals'] = [],
    ): RuleTables<OioublDocumentType> => {
      const document = {
        globals: [],
        namespaces: { xs: 'http://www.w3.org/2001/XMLSchema' },
        patterns: [[{ checks: [0], context, lets }]],
        unapplied: [],
      };
      return {
        checks: [check],
        documents: { CreditNote: document, Invoice: document },
        ruleset: 'test@1',
      };
    };
    const report = {
      id: 'F-X001',
      kind: 'report',
      message: ['Value ', { select: 'xs:double(.)' }],
      severity: 'fatal',
      test: 'true()',
    } as const;

    it('reports the dynamic error a message value raises, and still the failure', () => {
      const result = runOioublRules('Invoice', '<a>x</a>', table('a', report));
      expect(result.asserts).toEqual([
        { flag: 'fatal', id: 'F-X001', location: '/a[1]', message: '' },
      ]);
      expect(result.errors.map((entry) => entry.code)).toEqual(['FORG0001']);
      expect(runOioublRules('Invoice', '<a>2</a>', table('a', report)).asserts[0]?.message).toBe(
        'Value 2',
      );
    });

    it('writes a message as Saxon does, the stylesheet’s whitespace collapsed even around an empty value', () => {
      const check = {
        ...report,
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
      const message = (xml: string) =>
        runOioublRules('Invoice', xml, table('a', check)).asserts[0]?.message;
      expect(message('<a u="0" v="1" w="2" x="3"/>')).toBe('0 Amount 1 is not 2 or 3');
      // Saxon writes the indentation around an empty value: one run of whitespace, one space.
      expect(message('<a w="2"/>')).toBe('Amount is not 2 or');
      expect(message('<a/>')).toBe('Amount is not or');
      // A value is written as it is, whitespace and all.
      expect(message('<a v="  1  " w="2" x=" 3"/>')).toBe('Amount   1   is not 2 or  3');
    });

    it('gives an xsl:choose variable the text of the first branch that holds, or none', () => {
      const check = { ...report, message: ['[', { select: 'string($v)' }, ']'] };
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
      const message = (xml: string, test = '. = 1') =>
        runOioublRules('Invoice', xml, choose(test)).asserts[0]?.message;
      expect([message('<a>1</a>'), message('<a>2</a>'), message('<a>3</a>')]).toEqual([
        '[one]',
        '[20]',
        '[]',
      ]);
      expect(runOioublRules('Invoice', '<a>1</a>', choose('xs:double(.) = 1')).errors).toEqual([]);
      expect(
        runOioublRules('Invoice', '<a>x</a>', choose('xs:double(.) = 1')).errors.map(
          (entry) => entry.code,
        ),
      ).toEqual(['FORG0001']);
      expect(
        runOioublRules(
          'Invoice',
          '<a>2</a>',
          table('a', check, [{ choose: [{ value: [{ select: 'xs:double("y")' }] }], name: 'v' }]),
        ).errors.map((entry) => entry.code),
      ).toEqual(['FORG0001']);
    });

    it('reports the dynamic error of a group check’s selection or key', () => {
      const group = (select: string, groupBy: string) =>
        table('a', {
          groupBy,
          id: 'W-X001',
          kind: 'group',
          message: ['Twice'],
          select,
          severity: 'warning',
        });
      const codes = (select: string, groupBy: string) =>
        runOioublRules('Invoice', '<a><b>1</b><b>1</b></a>', group(select, groupBy)).errors.map(
          (entry) => entry.code,
        );
      expect(codes('b', '.')).toEqual([]);
      expect(codes('xs:double("z")', '.')).toEqual(['FORG0001']);
      expect(codes('b', 'xs:double("z")')).toEqual(['FORG0001']);
    });

    it('throws when a rule refers to a check the table lacks', () => {
      expect(() =>
        runOioublRules('Invoice', '<a/>', { ...table('a', report), checks: [] }),
      ).toThrow('Invoice rule 1.1 refers to check 0, which the table lacks.');
    });

    it('throws when a rule context cannot be evaluated', () => {
      expect(() => runOioublRules('Invoice', '<a/>', table('$missing', report))).toThrow();
    });
  });
});

describe('location', () => {
  it('locates a node at its element ancestors, as the compiled stylesheets do', () => {
    const { document, root } = parseTree('<a><b/><c x="1"/><c/></a>');
    const [, c1, c2] = root.children;
    expect([location(document), location(root), c1 && location(c1), c2 && location(c2)]).toEqual([
      '',
      '/a[1]',
      '/a[1]/c[1]',
      '/a[1]/c[2]',
    ]);
    expect(c1?.kind === 'element' && c1.attributes[0] ? location(c1.attributes[0]) : '').toBe(
      '/a[1]/c[1]',
    );
  });
});
