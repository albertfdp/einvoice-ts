/**
 * The mutation suite (the `oracle-mutation` project, `pnpm test:mutation`; CI nightly, on demand
 * and on pull requests labelled `oracle-full`): deterministic mutations of the official Peppol
 * examples (`mutate.ts`), compared with the XSD and the Schematron like the parity corpus. Every
 * difference must be a known difference, and the verdicts must agree unless one allows otherwise;
 * unlike the parity test, a known difference need not occur here. The shadow run of the CEN
 * Schematron through the XPath evaluator (`cen-shadow.ts`) must agree with Saxon on every mutation,
 * as on the parity corpus.
 *
 * Reports that it did not run without a usable Java runtime, unless `ORACLE_REQUIRE_JAVA=1`.
 */
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import type { ShadowRun } from './cen-shadow.ts';
import type { Corpus } from './corpus.ts';
import type { Classification, ParityDocument } from './parity.ts';

import { cenTable } from './cen-evaluator.ts';
import {
  formatShadowDisagreement,
  shadowDocuments,
  shadowRun,
  writeShadowReport,
} from './cen-shadow.ts';
import { prepareOracle } from './compile.ts';
import { detectJava } from './java.ts';
import { KNOWN_ORACLE_DIFFERENCES } from './known-oracle-differences.ts';
import { CACHE_DIR } from './lock.ts';
import { mutationCorpus } from './mutate.ts';
import { classify, runParity, unallowedMismatches, verdictMismatches } from './parity.ts';
import { formatDifference, formatMismatch, writeReport } from './report.ts';

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

if (missing !== undefined) {
  process.stderr.write(
    `\n[oracle] Mutation suite SKIPPED: no usable Java runtime (${missing}).\n[oracle] Install a JDK 17 or later (for example \`brew install --cask temurin@21\`) or set JAVA_HOME.\n\n`,
  );
}

describe('Schematron oracle mutation suite', () => {
  // Registered only without Java, so that a run with Java lists no skipped guard.
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('over mutations of the official examples', () => {
    let corpus: Corpus;
    let documents: ParityDocument[];
    let classification: Classification;
    let shadow: ShadowRun;

    beforeAll(async () => {
      const oracle = await prepareOracle(java.found ? java.java : 'java');
      corpus = mutationCorpus();
      documents = await runParity(corpus, oracle);
      classification = classify(documents, KNOWN_ORACLE_DIFFERENCES);
      writeReport(join(CACHE_DIR, 'reports', 'mutation.json'), 'Schematron oracle mutation suite', {
        classification,
        corpus,
        documents,
        known: KNOWN_ORACLE_DIFFERENCES,
      });
      shadow = shadowRun(cenTable(), shadowDocuments(documents));
      writeShadowReport(join(CACHE_DIR, 'reports', 'cen-evaluator-mutation.json'), shadow);
    });

    it('mutates the official examples into about 2,000 distinct documents', () => {
      expect(documents.length).toBeGreaterThan(1900);
      expect(new Set(documents.map((document) => document.name)).size).toBe(documents.length);
    });

    it('explains every difference between the official pipeline and validateXml()', () => {
      expect(classification.unexplained.map(formatDifference)).toEqual([]);
    });

    it('accepts and rejects what the official pipeline does, unless a known difference allows otherwise', () => {
      expect(
        unallowedMismatches(verdictMismatches(documents, classification)).map(formatMismatch),
      ).toEqual([]);
    });

    it('runs the CEN Schematron through the XPath evaluator as Saxon does on every mutation', () => {
      expect(shadow.documents).toBe(documents.length);
      expect(shadow.disagreements.map(formatShadowDisagreement)).toEqual([]);
    });
  });
});
