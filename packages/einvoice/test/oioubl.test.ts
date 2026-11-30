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

describe('validate() on large and hostile values', () => {
  /**
   * The invoice example with an attachment.
   *
   * @param base64 - The attachment's content.
   * @returns The invoice.
   */
  const attached = (base64: string): string =>
    INVOICE.replace(
      '<cac:AccountingSupplierParty>',
      `<cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID><cbc:IssueDate>2005-11-20</cbc:IssueDate><cbc:DocumentType>Bilag</cbc:DocumentType><cac:Attachment><cbc:EmbeddedDocumentBinaryObject mimeCode="application/pdf">${base64}</cbc:EmbeddedDocumentBinaryObject></cac:Attachment></cac:AdditionalDocumentReference><cac:AccountingSupplierParty>`,
    );

  it('accepts an attachment of 11 MiB of base64, as the official pipeline does', () => {
    const result = validate(attached('QUJD'.repeat(3_000_000)));

    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it.each([
    [
      'an amount',
      '<cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>',
      '/Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]',
    ],
    ['a date', '<cbc:IssueDate>2005-11-20</cbc:IssueDate>', '/Invoice[1]/cbc:IssueDate[1]'],
    [
      'an indicator',
      '<cbc:CopyIndicator>false</cbc:CopyIndicator>',
      '/Invoice[1]/cbc:CopyIndicator[1]',
    ],
  ])('rejects a run of whitespace inside %s in linear time', (_what, leaf, xpath) => {
    const xml = INVOICE.replace(leaf, leaf.replace('</', `${' '.repeat(120_000)}x</`));
    const start = performance.now();
    const result = validate(xml);

    expect(performance.now() - start).toBeLessThan(3000);
    expect(result.ok).toBe(false);
    expect(result.issues[0]).toMatchObject({ id: 'EINV-XSD-LEXICAL', xpath });
  });
});
