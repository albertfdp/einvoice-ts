/**
 * Schematron oracle parity (the `oracle` project, `pnpm test:oracle`, CI's conformance job): the
 * pinned UBL 2.1 XSDs (xmllint) and CEN and Peppol Schematron files (SchXslt2, Saxon-HE) against
 * `validateXml()` over the official corpus, the repository's fixtures and the probes. Every
 * difference must be a known difference, every known difference must still occur, the verdicts
 * must agree except where a known difference allows it, and `parity-summary.json` must be current.
 *
 * Over the same corpus and Saxon's same reports, the shadow run (`cen-shadow.ts`): the CEN
 * Schematron, compiled at test time into a rule table and run by the validator's XPath evaluator,
 * must fail exactly what Saxon fails, where Saxon fails it, and stop where Saxon stops.
 *
 * Without a usable Java runtime (17 or later; the macOS `/usr/bin/java` stub does not count) the
 * suite reports that it did not run, with the reason, unless `ORACLE_REQUIRE_JAVA=1`, as in CI,
 * makes that a failure.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, inject, it } from 'vitest';

import type { ShadowRun } from './cen-shadow.ts';
import type { Corpus } from './corpus.ts';
import type { Classification, ParityDocument } from './parity.ts';

import { formatFile } from '../../scripts/lib/format.ts';
import { cenTable } from './cen-evaluator.ts';
import {
  formatShadowDisagreement,
  shadowDocuments,
  shadowRun,
  writeShadowReport,
} from './cen-shadow.ts';
import { prepareOracle } from './compile.ts';
import { fixtureCorpus, officialCorpus } from './corpus.ts';
import { detectJava } from './java.ts';
import { KNOWN_ORACLE_DIFFERENCES } from './known-oracle-differences.ts';
import { CACHE_DIR, ORACLE_DIR } from './lock.ts';
import { classify, runParity, unallowedMismatches, verdictMismatches } from './parity.ts';
import { probeCorpus } from './probes.ts';
import { formatDifference, formatMismatch, paritySummary, writeReport } from './report.ts';

declare module 'vitest' {
  export interface ProvidedContext {
    /** Whether the run was started with `-u`: rewrite the summary instead of failing on it. */
    oracleUpdate: boolean;
  }
}

/** What to do when the committed summary is stale. */
const STALE_SUMMARY = [
  'tools/oracle/parity-summary.json is stale.',
  'With Java 17 or later: run `pnpm test:oracle -u`, then `pnpm codegen`, and commit both changed files.',
  "Without Java: download parity-summary.json from the conformance job's parity-report artifact, copy it to tools/oracle/, run `pnpm codegen`, and commit both (see CONTRIBUTING.md).",
].join('\n');

const java = detectJava();
const missing = java.found ? undefined : java.reason;
const required = process.env['ORACLE_REQUIRE_JAVA'] === '1';

if (missing !== undefined) {
  process.stderr.write(
    `\n[oracle] Schematron parity SKIPPED: no usable Java runtime (${missing}).\n[oracle] Install a JDK 17 or later (for example \`brew install --cask temurin@21\`) or set JAVA_HOME; CI's conformance job runs it.\n\n`,
  );
}

describe('Schematron oracle parity', () => {
  // Registered only without Java, so that a run with Java lists no skipped guard.
  if (missing !== undefined) {
    it.runIf(required)('needs Java, as ORACLE_REQUIRE_JAVA=1 says', () => {
      expect.fail(`No usable Java runtime: ${missing}`);
    });

    it.runIf(!required)(`did not run: no usable Java runtime (${missing})`, () => {
      expect(missing).toBeDefined();
    });
  }

  describe.runIf(java.found)('over the official corpus, the fixtures and the probes', () => {
    let corpus: Corpus;
    let documents: ParityDocument[];
    let classification: Classification;
    let shadow: ShadowRun;

    beforeAll(async () => {
      const oracle = await prepareOracle(java.found ? java.java : 'java');
      const parts = [officialCorpus(), fixtureCorpus(), probeCorpus()];
      corpus = {
        documents: parts.flatMap((part) => part.documents),
        excluded: parts.flatMap((part) => part.excluded),
      };
      documents = await runParity(corpus, oracle);
      classification = classify(documents, KNOWN_ORACLE_DIFFERENCES);
      writeReport(join(CACHE_DIR, 'reports', 'parity.json'), 'Schematron oracle parity', {
        classification,
        corpus,
        documents,
        known: KNOWN_ORACLE_DIFFERENCES,
      });
      shadow = shadowRun(cenTable(), shadowDocuments(documents));
      writeShadowReport(join(CACHE_DIR, 'reports', 'cen-evaluator.json'), shadow);
    });

    it('compares every invoice and credit note of the corpus, and says why it leaves the rest out', () => {
      expect(documents.length).toBeGreaterThan(1850);
      expect([...new Set(documents.map((document) => document.part))].sort()).toEqual([
        'cen-testfile',
        'example',
        'fixture',
        'national-example',
        'probe',
        'testset',
      ]);
      expect(
        corpus.excluded.filter(
          (entry) => !entry.reason.endsWith('is not an invoice or credit note'),
        ),
      ).toEqual([]);
    });

    it('explains every difference between the official pipeline and validateXml()', () => {
      expect(classification.unexplained.map(formatDifference)).toEqual([]);
    });

    it('still observes every known difference', () => {
      expect(
        KNOWN_ORACLE_DIFFERENCES.filter(
          (entry) => (classification.explained.get(entry)?.length ?? 0) === 0,
        ).map((entry) => entry.title),
      ).toEqual([]);
    });

    it('accepts and rejects what the official pipeline does, unless a known difference allows otherwise', () => {
      expect(
        unallowedMismatches(verdictMismatches(documents, classification)).map(formatMismatch),
      ).toEqual([]);
    });

    it('accepts every official Peppol example, as the official pipeline does', () => {
      expect(
        documents
          .filter((document) => document.part === 'example')
          .filter(
            (document) =>
              document.verdicts.library !== 'accept' || document.verdicts.official !== 'accept',
          )
          .map((document) => document.name),
      ).toEqual([]);
    });

    describe('the XPath evaluator on the CEN Schematron, against Saxon', () => {
      it('runs the rule table over every document of the corpus', () => {
        expect(shadow.documents).toBe(documents.length);
        expect(shadow.rules.length).toBeGreaterThan(600);
      });

      it('fails what Saxon fails, where it fails it, and stops where Saxon stops', () => {
        expect(shadow.disagreements.map(formatShadowDisagreement)).toEqual([]);
      });
    });

    it('keeps parity-summary.json current', async () => {
      const committed = join(ORACLE_DIR, 'parity-summary.json');
      // The summary has always been written 80 columns wide, Prettier's default width.
      const summary = await formatFile(
        committed,
        JSON.stringify(paritySummary(documents, classification, corpus.excluded.length)),
        { printWidth: 80 },
      );
      // The would-be file, which CI uploads with the parity report for contributors without Java.
      mkdirSync(join(CACHE_DIR, 'reports'), { recursive: true });
      writeFileSync(join(CACHE_DIR, 'reports', 'parity-summary.json'), summary);

      const current = existsSync(committed) && readFileSync(committed, 'utf8') === summary;
      const update = !current && inject('oracleUpdate');
      if (update) {
        writeFileSync(committed, summary);
      }

      // On a stale summary the failure shows what to do, not a JSON diff.
      expect(current || update ? 'current' : STALE_SUMMARY).toBe('current');
    });
  });
});
