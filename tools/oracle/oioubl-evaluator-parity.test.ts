/**
 * `validate()` of `einvoice-ts/oioubl` against the official pipeline, per document (the `oracle`
 * project, `pnpm test:oracle`, CI's conformance job): xmllint on the pinned UBL 2.1 schemas, then
 * Saxon on the compiled OIOUBL 2.1 stylesheets. On every Invoice and CreditNote example of the
 * release, the two OIOUBL 2.02 fixtures of `packages/einvoice/test/fixtures` and every edit of
 * `oioubl-edits.ts`:
 *
 * - the rules fail exactly the asserts, with the same ids and flags at the same locations, that
 *   the stylesheet fails through Saxon; where Saxon stops at a dynamic error, the first
 *   `EINV-RULE-ERROR` has the code Saxon stops with;
 * - the UBL 2.1 structure step reports an issue exactly where xmllint rejects the document;
 * - the verdict is the official one: valid UBL 2.1, then no fatal assert and no dynamic error.
 *
 * Without a usable Java runtime the suite reports that it did not run, with the reason, unless
 * `ORACLE_REQUIRE_JAVA=1`, as in CI, makes that a failure.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import type { OracleDocument, OracleOutcome } from './run.ts';
import type { SaxonRuntime } from './saxon.ts';

import { detectJava } from './java.ts';
import { ensureArtifacts, readOracleLock } from './lock.ts';
import { oioublEditedDocuments } from './oioubl-edits.ts';
import { runOioublValidate } from './oioubl-evaluator.ts';
import { oioublDocumentType, oioublExamples, oioublStylesheets, runOioubl } from './oioubl.ts';
import { runSaxon } from './saxon.ts';
import { xsdErrors } from './xsd.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

/**
 * The OIOUBL 2.02 fixtures of #80, which the 2.1 stylesheets judge too.
 *
 * @returns The two documents, named by their file.
 */
function fixtures(): OracleDocument[] {
  return ['oioubl-2.02-invoice.xml', 'oioubl-2.02-credit-note.xml'].map((file) => ({
    name: `packages/einvoice/test/fixtures/${file}`,
    xml: readFileSync(
      new URL(`../../packages/einvoice/test/fixtures/${file}`, import.meta.url),
      'utf8',
    ),
  }));
}

describe('validate() of einvoice-ts/oioubl against xmllint and Saxon, per document', () => {
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('examples, fixtures and edits of the pinned release', () => {
    const edits = oioublEditedDocuments();
    // A document Saxon stops on gets no report; the oracle's batch runner reads only SchXslt2's
    // error messages, so those documents run through Saxon one by one.
    const reported = [
      ...oioublExamples(),
      ...fixtures(),
      ...edits.filter((edit) => edit.stops === undefined),
    ];
    const stopping = edits.filter((edit) => edit.stops !== undefined);
    let outcomes = new Map<string, OracleOutcome>();
    let schema = new Map<string, readonly string[]>();
    let runtime: SaxonRuntime;
    let stylesheets: ReturnType<typeof oioublStylesheets>;

    beforeAll(async () => {
      const artifacts = await ensureArtifacts(readOracleLock());
      runtime = { classpath: artifacts.classpath, java: java.found ? java.java : 'java' };
      stylesheets = oioublStylesheets(artifacts.digest);
      outcomes = runOioubl(reported, runtime, stylesheets);
      schema = await xsdErrors([...reported, ...stopping]);
    });

    it('compares the five examples, the two fixtures and every edit', () => {
      expect(oioublExamples()).toHaveLength(5);
      expect(reported.length + stopping.length).toBe(5 + 2 + edits.length);
    });

    it.each(reported.map((document) => [document.name, document] as const))(
      'gives the official rule ids, XPaths and verdict on %s',
      (_name, document) => {
        const run = runOioublValidate(document.xml);
        const saxon = outcomes.get(document.name);
        const asserts = saxon !== undefined && 'asserts' in saxon ? saxon.asserts : undefined;
        const valid = schema.get(document.name)?.length === 0;
        expect({
          asserts: run.asserts.map(({ flag, id, location }) => ({ flag, id, location })),
          errors: run.errors,
          ok: run.ok,
          valid: run.structure.length === 0,
        }).toEqual({
          asserts,
          errors: [],
          ok: valid && asserts?.every((entry) => entry.flag !== 'fatal'),
          valid,
        });
      },
    );

    it.each(stopping.map((document) => [document.name, document] as const))(
      'raises the dynamic error Saxon stops at, and rejects, on %s',
      (_name, document) => {
        const run = runOioublValidate(document.xml);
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
          expect(run.ok).toBe(false);
          expect(run.structure.length === 0).toBe(schema.get(document.name)?.length === 0);
        } finally {
          rmSync(dir, { force: true, recursive: true });
        }
      },
    );
  });
});
