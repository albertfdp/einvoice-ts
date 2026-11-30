/**
 * Saxon's character tables, asked of the pinned Saxon-HE (the `oracle` project, `pnpm test:oracle`,
 * CI's conformance job): `saxon-unicode.json` must hold Saxon's answers for the categories the
 * pinned Schematrons' regular expressions reach, and `pnpm test:oracle -u` rewrites it when it
 * does not. `pnpm codegen` then writes the evaluator's tables from it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, inject, it } from 'vitest';

import { pinnedRegexCategories } from '../../scripts/codegen/generate-unicode.ts';
import { detectJava } from './java.ts';
import { ensureArtifacts, readOracleLock } from './lock.ts';
import { askSaxon, SAXON_UNICODE_PATH, unicodeFile } from './saxon-unicode.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

/** What a stale file says to do, rather than a diff of ranges. */
const STALE =
  'tools/oracle/saxon-unicode.json is stale: run `pnpm test:oracle -u`, then `pnpm codegen`, and commit both.';

describe("Saxon's character tables", () => {
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('asked of the pinned Saxon', () => {
    let answer = '';

    beforeAll(async () => {
      const lock = readOracleLock();
      const artifacts = await ensureArtifacts(lock);
      const pinned = lock.artifacts.find((artifact) => artifact.name === 'Saxon-HE');
      answer = unicodeFile(
        askSaxon(
          pinnedRegexCategories(),
          { classpath: artifacts.classpath, java: java.found ? java.java : 'java' },
          `Saxon-HE ${pinned?.version ?? ''}`,
        ),
      );
    });

    it('are what saxon-unicode.json holds', () => {
      const current =
        existsSync(SAXON_UNICODE_PATH) && readFileSync(SAXON_UNICODE_PATH, 'utf8') === answer;
      const update = !current && inject('oracleUpdate');
      if (update) {
        writeFileSync(SAXON_UNICODE_PATH, answer);
      }
      expect(current || update ? 'current' : STALE).toBe('current');
    });
  });
});
