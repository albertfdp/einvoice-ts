/**
 * The XPath evaluator against Saxon on the official OIOUBL 2.1 Schematron (the `oracle` project,
 * `pnpm test:oracle`, CI's conformance job): the generated rule table, read from the compiled
 * stylesheets by `pnpm codegen` and run by the evaluator, fails exactly the asserts, at exactly
 * the locations, that the stylesheets fail through Saxon, on every example and every edit of
 * `oioubl-edits.ts`. Where Saxon stops at a dynamic error, the evaluator's first error has the
 * code Saxon stops with.
 *
 * Without a usable Java runtime the suite reports that it did not run, with the reason, unless
 * `ORACLE_REQUIRE_JAVA=1`, as in CI, makes that a failure.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import type { OracleOutcome } from './run.ts';
import type { SaxonRuntime } from './saxon.ts';

import { detectJava } from './java.ts';
import { ensureArtifacts, readOracleLock } from './lock.ts';
import { oioublEditedDocuments } from './oioubl-edits.ts';
import { runOioublRules } from './oioubl-evaluator.ts';
import { oioublDocumentType, oioublExamples, oioublStylesheets, runOioubl } from './oioubl.ts';
import { runSaxon } from './saxon.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

describe('the XPath evaluator on the OIOUBL 2.1 Schematron, against Saxon', () => {
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('examples and edits of the pinned release', () => {
    const edits = oioublEditedDocuments();
    // A document Saxon stops on gets no report; the oracle's batch runner reads only SchXslt2's
    // error messages, so those documents run through Saxon one by one.
    const reported = [...oioublExamples(), ...edits.filter((edit) => edit.stops === undefined)];
    const stopping = edits.filter((edit) => edit.stops !== undefined);
    let outcomes = new Map<string, OracleOutcome>();
    let runtime: SaxonRuntime;
    let stylesheets: ReturnType<typeof oioublStylesheets>;

    beforeAll(async () => {
      const artifacts = await ensureArtifacts(readOracleLock());
      runtime = { classpath: artifacts.classpath, java: java.found ? java.java : 'java' };
      stylesheets = oioublStylesheets(artifacts.digest);
      outcomes = runOioubl(reported, runtime, stylesheets);
    });

    it.each(reported.map((document) => [document.name, document] as const))(
      'fails what Saxon fails on %s',
      (_name, document) => {
        const run = runOioublRules(oioublDocumentType(document.xml), document.xml);
        expect({
          asserts: run.asserts.map(({ flag, id, location }) => ({ flag, id, location })),
          errors: run.errors,
        }).toEqual({
          asserts: (outcomes.get(document.name) as undefined | { asserts: unknown })?.asserts,
          errors: [],
        });
      },
    );

    it.each(stopping.map((document) => [document.name, document] as const))(
      'raises the dynamic error Saxon stops at on %s',
      (_name, document) => {
        const run = runOioublRules(oioublDocumentType(document.xml), document.xml);
        const dir = mkdtempSync(join(tmpdir(), 'einvoice-oioubl-'));
        try {
          writeFileSync(join(dir, 'in.xml'), document.xml);
          const { status, stderr } = runSaxon(runtime, [
            `-s:${join(dir, 'in.xml')}`,
            `-xsl:${stylesheets[oioublDocumentType(document.xml)].path}`,
            `-o:${join(dir, 'out.xml')}`,
          ]);
          const first = run.errors[0];
          expect(first).toBeDefined();
          expect(status).toBe(2);
          expect(stderr).toMatch(new RegExp(`^\\s+${first?.code ?? '-'}\\s`, 'mu'));
        } finally {
          rmSync(dir, { force: true, recursive: true });
        }
      },
    );
  });
});
