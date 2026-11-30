/**
 * `einvoice-ts/oioubl`: the reproduction of #104. A valid OIOUBL 2.1 document gets the official
 * verdict, valid UBL 2.1 and then the OIOUBL Schematron, with no EN 16931 or Peppol rule; an edited
 * one fails exactly the rules the official stylesheet fails through Saxon
 * (`tools/oracle/oioubl-evaluator-parity.test.ts` compares the two per document).
 *
 * Needs `pnpm spec:fetch`; CI runs it before the test job.
 */
import { validateXml } from 'einvoice-ts';
import { validate } from 'einvoice-ts/oioubl';
import { describe, expect, it } from 'vitest';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';

/** The Invoice and CreditNote examples of the pinned OIOUBL 2.1 release, by path. */
const EXAMPLES = listSpecFiles('oioubl', 'Eksempelfiler/*.xml').map(
  (path) => [path, readSpecFile('oioubl', path)] as const,
);

/** The invoice example. */
const INVOICE = readSpecFile('oioubl', 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml');

describe('validate() from einvoice-ts/oioubl', () => {
  it.each(EXAMPLES)('accepts the official example %s, with no issue', (_path, xml) => {
    const result = validate(xml);

    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
    // validateXml() judges the same document by the EN 16931 and Peppol BIS rules.
    expect(
      validateXml(xml).fatal.filter((issue) => issue.id.startsWith('BR-')).length,
    ).toBeGreaterThan(10);
  });

  it('fails exactly the rules the official stylesheet fails on an edited invoice', () => {
    const edited = INVOICE.replace(
      '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
      '<cbc:PayableAmount currencyID="DKK">6313.50</cbc:PayableAmount>',
    );

    const result = validate(edited);

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => `${issue.severity} ${issue.id} ${issue.xpath}`)).toEqual([
      'fatal F-INV133 /Invoice[1]/cac:LegalMonetaryTotal[1]',
      'fatal F-INV134 /Invoice[1]/cac:LegalMonetaryTotal[1]',
    ]);
  });
});
