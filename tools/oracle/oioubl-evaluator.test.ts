/**
 * The OIOUBL 2.1 Schematron through `validate()` of `einvoice-ts/oioubl`, without Java: the
 * generated rule table is the pinned release's, the official examples pass every check of it, and
 * edits of the examples fail the checks Saxon fails (`oioubl-evaluator-parity.test.ts` compares the
 * two through Saxon, in the oracle run). The runner's semantics over made-up tables are the
 * validator's tests (`packages/validator/test/oioubl/run.test.ts`).
 */
import { describe, expect, it } from 'vitest';

import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import { oioublRuleTables } from '../../scripts/codegen/generate-oioubl-rules.ts';
import { OIOUBL_RULES_PATH } from '../../scripts/lib/generated-paths.ts';
import { oioublEditedDocuments } from './oioubl-edits.ts';
import { runOioublValidate } from './oioubl-evaluator.ts';
import { oioublExamples } from './oioubl.ts';

/** `validate()` over a document, in the oracle's terms. */
const run = runOioublValidate;

describe('the generated OIOUBL rule table', () => {
  it('is what the generator reads from the pinned release (run `pnpm codegen` when not)', () => {
    expect(
      JSON.stringify(OIOUBL_RULES) === JSON.stringify(oioublRuleTables()),
      `${OIOUBL_RULES_PATH} is stale: run \`pnpm codegen\`.`,
    ).toBe(true);
  });
});

describe('runOioublValidate', () => {
  it('refuses a document with an internal DTD subset, which the tree does not model', () => {
    const invoice = readExample('Eksempelfiler/OIOUBL_Invoice_v2p2.xml').replace(
      /^<\?xml[^>]*>/u,
      '',
    );
    expect(() =>
      runOioublValidate(`<!DOCTYPE Invoice [<!ATTLIST Invoice a CDATA "b">]>${invoice}`),
    ).toThrow('internal DTD subset');
    expect(() => runOioublValidate(`<!DOCTYPE Invoice []>${invoice}`)).toThrow(
      'internal DTD subset',
    );
    expect(runOioublValidate(`<!DOCTYPE Invoice SYSTEM "x.dtd">${invoice}`)).toEqual(
      runOioublValidate(invoice),
    );
  });

  it.each(oioublExamples().map((example) => [example.name, example] as const))(
    'passes every check on %s',
    (_name, example) => {
      expect(run(example.xml)).toEqual({ asserts: [], errors: [], ok: true, structure: [] });
    },
  );

  // Each edited document through validate(): about 5 s under coverage on CI.
  it(
    'fails the checks each edit breaks, where Saxon fails them, and the XSD where xmllint does',
    { timeout: 30_000 },
    () => {
      const results = Object.fromEntries(
        oioublEditedDocuments().map((document) => {
          const result = run(document.xml);
          return [
            document.name,
            [
              ...result.structure.map((issue) => `${issue.id} ${issue.xpath}`),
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
          'EINV-XML-ORDER /Invoice[1]/cbc:AccountingCost[1]',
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
          'EINV-XSD-LEXICAL /Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]',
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
        'two invoice periods': [
          'EINV-XML-ORDER /Invoice[1]/cbc:AccountingCost[1]',
          'F-INV004 /Invoice[1]',
        ],
        'UBL version 2.2': ['F-LIB001 /Invoice[1]'],
        'unknown currency on the document taxable amount': [
          'F-LIB403 /Invoice[1]/cac:TaxTotal[1]/cac:TaxSubtotal[1]/cbc:TaxableAmount[1]',
        ],
      });
    },
  );

  it('fills in the values of each failed check’s message', { timeout: 30_000 }, () => {
    const failures = oioublEditedDocuments().flatMap((document) =>
      run(document.xml).asserts.map((entry) => ({ document: document.name, ...entry })),
    );
    expect(failures.every((entry) => entry.message.trim() !== '')).toBe(true);
    expect(failures.some((entry) => entry.message.startsWith('['))).toBe(false);
    const payable = failures.find(
      (entry) => entry.document === 'payable amount off by one' && entry.id === 'F-INV133',
    );
    expect(payable?.message).toContain('6313.50');
    expect(payable?.message).toContain('6312.50');
    const group = failures.find((entry) => entry.id === 'W-LIB223');
    expect(group?.message).toContain('da');
  });
});

/**
 * An example of the pinned release.
 *
 * @param path - Its path in the release.
 * @returns Its XML.
 */
function readExample(path: string): string {
  return oioublExamples().find((example) => example.name === path)?.xml ?? '';
}
