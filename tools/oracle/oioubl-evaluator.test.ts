/**
 * The OIOUBL 2.1 Schematron's checks through the XPath evaluator, without Java: every check of
 * the compiled stylesheets is extracted, the official examples pass them all, and edits of the
 * examples fail the checks Saxon fails (`oioubl-evaluator-parity.test.ts` compares the two
 * through Saxon, in the oracle run).
 */
import { describe, expect, it } from 'vitest';

import { parseTree } from '../../packages/parser/src/tree.ts';
import { oioublEditedDocuments } from './oioubl-edits.ts';
import { extractOioublRules, location, oioublRules, runOioublRules } from './oioubl-evaluator.ts';
import { oioublDocumentType, oioublExamples } from './oioubl.ts';

const rules = oioublRules();

describe('extractOioublRules', () => {
  it('extracts one check per <Error> site of each compiled stylesheet', () => {
    expect(rules.Invoice.counts).toEqual({ checks: 2298, errorSites: 2298, unapplied: 2 });
    expect(rules.CreditNote.counts).toEqual({ checks: 1600, errorSites: 1600, unapplied: 0 });
    expect([rules.Invoice.patterns.length, rules.CreditNote.patterns.length]).toEqual([33, 26]);
  });

  it('rejects a stylesheet construct it does not know', () => {
    const xsl = (body: string): string =>
      `<xsl:stylesheet xmlns:xsl="http://www.w3.org/1999/XSL/Transform"><xsl:template match="/"><xsl:apply-templates select="/" mode="M1"/></xsl:template><xsl:template match="a" priority="10" mode="M1">${body}</xsl:template></xsl:stylesheet>`;
    expect(() => extractOioublRules(xsl('<xsl:for-each select="b"/>'))).toThrow(
      'Unsupported <xsl:for-each> in the rule for a.',
    );
    expect(() => extractOioublRules('<!-- nothing -->')).toThrow();
  });
});

describe('runOioublRules', () => {
  it('refuses a document with an internal DTD subset, which the tree does not model', () => {
    const invoice = '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>';
    expect(() =>
      runOioublRules(
        rules.Invoice,
        `<!DOCTYPE Invoice [<!ATTLIST Invoice a CDATA "b">]>${invoice}`,
      ),
    ).toThrow('internal DTD subset');
    expect(() => runOioublRules(rules.Invoice, `<!DOCTYPE Invoice []>${invoice}`)).toThrow(
      'internal DTD subset',
    );
    expect(
      runOioublRules(rules.Invoice, `<!DOCTYPE Invoice SYSTEM "x.dtd">${invoice}`).checks,
    ).toBe(runOioublRules(rules.Invoice, invoice).checks);
  });

  it.each(oioublExamples().map((example) => [example.name, example] as const))(
    'passes every check on %s',
    (_name, example) => {
      const run = runOioublRules(rules[oioublDocumentType(example.xml)], example.xml);
      expect({ asserts: run.asserts, errors: run.errors }).toEqual({ asserts: [], errors: [] });
      expect(run.checks).toBeGreaterThan(300);
    },
  );

  it('fails the checks each edit breaks, where Saxon fails them', () => {
    const results = Object.fromEntries(
      oioublEditedDocuments().map((document) => {
        const run = runOioublRules(rules[oioublDocumentType(document.xml)], document.xml);
        return [
          document.name,
          [
            ...run.asserts.map((entry) => `${entry.id} ${entry.location}`),
            ...run.errors.map((entry) => `${entry.id} ${entry.code}`),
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
