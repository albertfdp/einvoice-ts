/**
 * The XPath conformance table through Saxon-HE (the `oracle` project, `pnpm test:oracle`, CI's
 * conformance job): every case of `packages/validator/test/xpath/conformance.ts`, one stylesheet
 * each, gives the value the table states. The validator's own tests check the evaluator against
 * the same table, so the evaluator agrees with Saxon on every case.
 *
 * Without a usable Java runtime the suite reports that it did not run, with the reason, unless
 * `ORACLE_REQUIRE_JAVA=1`, as in CI, makes that a failure.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import {
  CONFORMANCE,
  DOCUMENTS,
  NAMESPACES,
} from '../../packages/validator/test/xpath/conformance.ts';
import { detectJava } from './java.ts';
import { ensureArtifacts, readOracleLock } from './lock.ts';
import { runXPathCases } from './xpath.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

describe('the XPath conformance table through Saxon', () => {
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('one stylesheet per case, in one JVM', () => {
    let results: string[][] = [];

    beforeAll(async () => {
      const artifacts = await ensureArtifacts(readOracleLock());
      results = runXPathCases(CONFORMANCE, DOCUMENTS, NAMESPACES, {
        classpath: artifacts.classpath,
        java: java.found ? java.java : 'java',
      });
    });

    it.each(
      CONFORMANCE.map(
        (entry, index) =>
          [
            `${entry.xpath} (${entry.document} ${entry.context}${entry.test === true ? ', test' : ''})`,
            entry,
            index,
          ] as const,
      ),
    )('%s', (_name, entry, index) => {
      expect(results[index]).toEqual(entry.expected);
    });
  });
});
