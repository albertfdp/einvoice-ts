/**
 * The official OIOUBL 2.1 Schematron on its own examples (the `oracle` project, `pnpm test:oracle`,
 * CI's conformance job): the compiled Invoice and CreditNote stylesheets of the pinned release run
 * through Saxon-HE on every Invoice and CreditNote example the release ships, and accept each one.
 * Two edits of the examples prove the run reads the stylesheets' reports: each must fail exactly
 * the rules the edit breaks.
 *
 * Without a usable Java runtime the suite reports that it did not run, with the reason, unless
 * `ORACLE_REQUIRE_JAVA=1`, as in CI, makes that a failure.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import type { OracleOutcome } from './run.ts';
import type { SaxonRuntime } from './saxon.ts';

import { detectJava } from './java.ts';
import { ensureArtifacts, readOracleLock } from './lock.ts';
import { oioublExamples, oioublStylesheets, runOioubl } from './oioubl.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

/**
 * Replaces one exact piece of an example, failing when it is not there exactly once.
 *
 * @param xml - The example.
 * @param from - The text to replace.
 * @param to - Its replacement.
 * @returns The edited document.
 */
function edit(xml: string, from: string, to: string): string {
  expect(xml.split(from)).toHaveLength(2);
  return xml.replace(from, to);
}

describe('the OIOUBL 2.1 Schematron on its examples', () => {
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('compiled stylesheets of the pinned release, through Saxon', () => {
    const examples = oioublExamples();
    const byName = new Map(examples.map((example) => [example.name, example.xml]));
    const invoice = byName.get('Eksempelfiler/OIOUBL_Invoice_v2p2.xml') ?? '';
    const creditNote = byName.get('Eksempelfiler/OIOUBL_CreditNote_v2p2.xml') ?? '';
    let outcomes: Map<string, OracleOutcome>;

    beforeAll(async () => {
      const artifacts = await ensureArtifacts(readOracleLock());
      const runtime: SaxonRuntime = {
        classpath: artifacts.classpath,
        java: java.found ? java.java : 'java',
      };
      outcomes = runOioubl(
        [
          ...examples,
          {
            name: 'invoice with an unknown currency',
            xml: edit(
              invoice,
              '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
              '<cbc:DocumentCurrencyCode>XXX</cbc:DocumentCurrencyCode>',
            ),
          },
          {
            name: 'credit note with a malformed supplier CVR number',
            xml: edit(
              creditNote,
              '<cbc:EndpointID schemeID="DK:CVR">DK16356706</cbc:EndpointID>',
              '<cbc:EndpointID schemeID="DK:CVR">QQ16356706</cbc:EndpointID>',
            ),
          },
        ],
        runtime,
        oioublStylesheets(artifacts.digest),
      );
    });

    it('accepts every Invoice and CreditNote example of the release', () => {
      expect(examples).toHaveLength(5);
      const names = examples.map((example) => example.name);
      expect(Object.fromEntries(names.map((name) => [name, outcomes.get(name)]))).toEqual(
        Object.fromEntries(names.map((name) => [name, { asserts: [] }])),
      );
    });

    it('reports the currency rules an unknown document currency breaks, with ids and locations', () => {
      expect(outcomes.get('invoice with an unknown currency')).toEqual({
        asserts: ['F-INV012', 'F-INV013', 'F-INV014', 'F-LIB298'].map((id) => ({
          flag: 'fatal',
          id,
          location: '/Invoice[1]/cbc:DocumentCurrencyCode[1]',
        })),
      });
    });

    it('runs a credit note through the CreditNote stylesheet', () => {
      expect(outcomes.get('credit note with a malformed supplier CVR number')).toEqual({
        asserts: [
          {
            flag: 'fatal',
            id: 'F-LIB180',
            location: '/CreditNote[1]/cac:AccountingSupplierParty[1]/cac:Party[1]',
          },
        ],
      });
    });
  });
});
