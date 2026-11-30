/**
 * `validateParsed()` of `@einvoice-ts/validator/oioubl`: the generated OIOUBL 2.1 rule table over
 * documents read by `@einvoice-ts/parser/oioubl`, and the issues it makes of what fails. Which
 * rules fail where is held to Saxon in `tools/oracle` (`oioubl-evaluator-parity.test.ts` and the
 * mutants); this checks the issue each failure becomes. Needs `pnpm spec:fetch`.
 */
import { parse } from '@einvoice-ts/parser/oioubl';
import { describe, expect, it } from 'vitest';

import type { UblTree } from '../../../core/src/tree.ts';

import { listSpecFiles, readSpecFile } from '../../../../scripts/lib/spec-files.ts';
import { OIOUBL_RULES } from '../../src/generated/oioubl.rules.generated.ts';
import { OIOUBL_RULESET, validateParsed } from '../../src/oioubl/index.ts';
import { READING } from '../../src/oioubl/reading.ts';
import { runRuleTable } from '../../src/oioubl/run.ts';

/** The invoice example of the pinned release. */
const INVOICE = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml');

/**
 * Replaces one exact piece of the invoice example.
 *
 * @param from - The text, which must occur once.
 * @param to - Its replacement.
 * @returns The edited invoice.
 */
function edited(from: string, to: string): string {
  expect(INVOICE.split(from)).toHaveLength(2);
  return INVOICE.replace(from, to);
}

describe('OIOUBL_RULESET', () => {
  it('names the pinned release, as the rule table does', () => {
    expect(OIOUBL_RULESET).toEqual({
      id: 'oioubl',
      ids: ['oioubl'],
      version: '1.17.2',
      versions: ['1.17.2'],
    });
    expect(`${OIOUBL_RULESET.id}@${OIOUBL_RULESET.version}`).toBe(OIOUBL_RULES.ruleset);
  });
});

describe('validateParsed', () => {
  it.each(listSpecFiles('oioubl', 'Eksempelfiler/*.xml'))(
    'runs every check of its document type on %s and finds nothing',
    (path) => {
      const parsed = parse(readSpecFile('oioubl', path));
      const result = validateParsed(parsed);

      expect(result).toEqual({
        document: parsed.document,
        issues: [],
        ok: true,
        ruleset: OIOUBL_RULESET,
      });
      const { tree } = Reflect.get(parsed, READING) as { readonly tree: UblTree };
      expect(runRuleTable(OIOUBL_RULES, parsed.document.kind, tree).checks).toBeGreaterThan(300);
    },
  );

  it('makes a failed check an issue with its official id, message, location and ruleset', () => {
    const xml = edited(
      '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
      '<cbc:PayableAmount currencyID="DKK">6313.50</cbc:PayableAmount>',
    );

    const [first, second, ...rest] = validateParsed(parse(xml)).issues;

    expect(rest).toEqual([]);
    expect(second?.id).toBe('F-INV134');
    expect(first).toEqual({
      contextXPath: first?.contextXPath,
      definedBy: 'oioubl',
      family: 'F-INV',
      id: 'F-INV133',
      location: {
        column: 5,
        line: xml.split('\n').findIndex((line) => line.includes('<cac:LegalMonetaryTotal>')) + 1,
        offset: xml.indexOf('<cac:LegalMonetaryTotal>'),
      },
      message: first?.message,
      path: ['legalMonetaryTotal'],
      pathString: 'legalMonetaryTotal',
      ruleset: OIOUBL_RULESET,
      severity: 'fatal',
      source: 'rule',
      xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]',
    });
    expect(first?.contextXPath).toContain('LegalMonetaryTotal');
    expect(first?.message).toContain('6313.50');
    expect(first?.message).not.toMatch(/^\[/);
  });

  it('keeps ok on a warning, and gives a W- check the warning severity', () => {
    const xml = edited(
      '<cac:OrderReference>',
      '<cac:InvoicePeriod><cbc:StartDate>2005-11-01</cbc:StartDate><cbc:Description languageID="da">a</cbc:Description><cbc:Description languageID="da">b</cbc:Description></cac:InvoicePeriod><cac:OrderReference>',
    );

    const result = validateParsed(parse(xml));

    expect(result.issues.map((issue) => `${issue.severity} ${issue.id} ${issue.xpath}`)).toEqual([
      'warning W-LIB223 /Invoice[1]/cac:InvoicePeriod[1]/cbc:Description[1]',
    ]);
    expect(result.issues[0]?.path).toEqual(['invoicePeriod', 0, 'description', 0]);
    expect(result.ok).toBe(true);
  });

  it('puts the structure step’s issues first, and fails each check it cannot evaluate', () => {
    const xml = edited(
      '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
      '<cbc:PayableAmount currencyID="DKK">abc</cbc:PayableAmount>',
    );

    const result = validateParsed(parse(xml));

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => `${issue.source} ${issue.id}`)).toEqual([
      'structure EINV-XSD-LEXICAL',
      'rule EINV-RULE-ERROR',
      'rule EINV-RULE-ERROR',
      'rule F-LIB014',
    ]);
    expect(result.issues[1]).toMatchObject({
      data: { code: 'FORG0001', rule: 'F-INV133' },
      family: 'F-INV',
      id: 'EINV-RULE-ERROR',
      severity: 'fatal',
      xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]',
    });
    expect(result.issues[2]?.data?.['rule']).toBe('F-INV134');
    expect(result.issues[1]?.message).toMatch(/^Rule F-INV133 could not be evaluated: FORG0001 /);
  });

  it('runs the CreditNote stylesheet on a credit note', () => {
    const creditNote = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml');
    const xml = creditNote.replace(
      '<cbc:EndpointID schemeID="DK:CVR">DK16356706</cbc:EndpointID>',
      '<cbc:EndpointID schemeID="DK:CVR">QQ16356706</cbc:EndpointID>',
    );

    expect(validateParsed(parse(xml)).issues.map((issue) => `${issue.id} ${issue.xpath}`)).toEqual([
      'F-LIB180 /CreditNote[1]/cac:AccountingSupplierParty[1]/cac:Party[1]',
    ]);
  });

  it('reads the tree parse() keeps under a registered symbol, and refuses a copy without it', () => {
    const parsed = parse(INVOICE);

    expect(READING).toBe(Symbol.for('einvoice-ts.oioubl.reading'));
    expect(() => validateParsed(structuredClone(parsed))).toThrow(
      new TypeError(
        'validateParsed() reads the result of parse() from @einvoice-ts/parser/oioubl as it was returned; a copy of it lacks the tree it was read from.',
      ),
    );
    expect(() => validateParsed({ ...parsed })).toThrow(TypeError);
  });
});
