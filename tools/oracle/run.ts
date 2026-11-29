/**
 * Runs a compiled Schematron stylesheet over many documents in one JVM: the documents are written
 * to a directory, Saxon transforms the whole directory once (directory mode), and each SVRL report
 * is parsed into its failed asserts.
 *
 * A document the compiled Schematron cannot evaluate - an `xs:decimal` cast of a value that is not
 * a decimal raises a dynamic error, which SchXslt2 turns into a terminating message - gets no
 * report; it is returned as an error with Saxon's reason, and the other documents are unaffected.
 *
 * Results are cached by document sha256 under `.cache/svrl/<stylesheet digest>/`, so a document
 * the stylesheet already saw (the same official fragment, or a mutated document the nightly suite
 * generated before) never reaches Saxon twice. The digest covers the Schematron file and every
 * pinned jar, so a spec or tool bump starts a fresh cache.
 *
 * As a command, prints what the Schematron reports for XML files:
 * `pnpm --filter @einvoice-ts/oracle oracle:run -- <file.xml>... [--cen | --oioubl]` (the CEN and
 * Peppol files by default, the CEN file alone with `--cen`, the official OIOUBL 2.1 stylesheet of
 * each document's type with `--oioubl`).
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { RunProcess, SaxonRuntime } from './saxon.ts';
import type { FailedAssert } from './svrl.ts';

import { CACHE_DIR, sha256 } from './lock.ts';
import { runProcess, runSaxon } from './saxon.ts';
import { parseSvrl } from './svrl.ts';

/** Bumped when the cached shape changes, so old entries are never read back. */
export const SVRL_CACHE_VERSION = 2;

/** A stylesheet the oracle runs: what {@link runSchematron} needs of it. */
export interface OracleStylesheet {
  /** Digest of the stylesheet and the pinned jars; keys the report cache. */
  readonly digest: string;
  /** Absolute path of the XSLT. */
  readonly path: string;
}

/** A document to run. */
export interface OracleDocument {
  /** A unique name, for the result map. */
  readonly name: string;
  /** The document. */
  readonly xml: string;
}

/** What the Schematron said about a document. */
export type OracleOutcome =
  | {
      /** The failed asserts, in report order. */
      readonly asserts: readonly FailedAssert[];
    }
  | {
      /** Why the Schematron could not evaluate the document. */
      readonly error: string;
    };

/**
 * The reason Saxon gives for a document it failed to transform: the message closest before its
 * `While processing <file>` line.
 *
 * @param stderr - Saxon's standard error.
 * @param file - The document's file name.
 * @returns The reason, or a generic one.
 */
export function failureReason(stderr: string, file: string): string {
  const lines = stderr.split('\n');
  const at = lines.findIndex((line) => line.includes(`While processing ${file}`));
  if (at === -1) {
    return `Saxon wrote no report for ${file}`;
  }
  const reason = lines
    .slice(Math.max(0, at - 8), at)
    .reverse()
    .find((line) => line.includes('Reason:') || line.includes('Error code'));
  return (reason ?? lines[at] ?? '').trim();
}

/**
 * Runs a stylesheet over documents.
 *
 * @param documents - The documents; names must be unique.
 * @param stylesheet - The compiled Schematron.
 * @param runtime - Java and the classpath.
 * @param options - Cache location, process runner and report reader.
 * @param options.cacheDir - The cache directory.
 * @param options.parseReport - Reads the failed asserts out of a report; SVRL by default (the
 *   compiled OIOUBL stylesheets write a format of their own).
 * @param options.run - Runs the Java process (injected by tests).
 * @returns What the Schematron said about every document, by name.
 * @throws {Error} When Saxon fails without leaving a failed document to account for it.
 */
export function runSchematron(
  documents: readonly OracleDocument[],
  stylesheet: OracleStylesheet,
  runtime: SaxonRuntime,
  options: {
    cacheDir?: string;
    parseReport?: (xml: string) => FailedAssert[];
    run?: RunProcess;
  } = {},
): Map<string, OracleOutcome> {
  const { cacheDir = CACHE_DIR, parseReport = parseSvrl, run = runProcess } = options;
  const directory = join(
    cacheDir,
    'svrl',
    `v${String(SVRL_CACHE_VERSION)}-${stylesheet.digest.slice(0, 16)}`,
  );
  mkdirSync(directory, { recursive: true });

  const keyed = documents.map((document) => ({ ...document, key: sha256(document.xml) }));
  const pending = new Map<string, string>();
  for (const { key, xml } of keyed) {
    if (!existsSync(join(directory, `${key}.json`))) {
      pending.set(key, xml);
    }
  }

  const errors = new Map<string, string>();
  if (pending.size > 0) {
    const work = mkdtempSync(join(tmpdir(), 'einvoice-oracle-'));
    try {
      const input = join(work, 'in');
      const output = join(work, 'out');
      mkdirSync(input);
      mkdirSync(output);
      for (const [key, xml] of pending) {
        writeFileSync(join(input, `${key}.xml`), xml);
      }
      const { status, stderr } = runSaxon(
        runtime,
        [`-s:${input}`, `-xsl:${stylesheet.path}`, `-o:${output}`],
        run,
      );
      // Saxon exits with 2 when some transformations failed and with 0 when none did; anything
      // else (a killed JVM, no memory, a bad classpath) is an infrastructure failure, never a
      // verdict about a document.
      if (status !== 0 && status !== 2) {
        throw new Error(`Saxon exited with ${String(status)}:\n${stderr}`);
      }
      for (const key of pending.keys()) {
        const report = join(output, `${key}.xml`);
        if (existsSync(report) && statSync(report).size > 0) {
          // Only a report is cached: an error is recomputed on the next run, so a transient
          // failure can never stick to a document.
          const outcome: OracleOutcome = { asserts: parseReport(readFileSync(report, 'utf8')) };
          writeFileSync(join(directory, `${key}.json`), JSON.stringify(outcome));
          continue;
        }
        const reason = failureReason(stderr, `${key}.xml`);
        if (status === 0 || !/Error code: \S+/.test(reason)) {
          throw new Error(
            `Saxon wrote no report for document ${key} (exit ${String(status)}):\n${stderr}`,
          );
        }
        errors.set(key, reason);
      }
    } finally {
      rmSync(work, { force: true, recursive: true });
    }
  }

  return new Map(
    keyed.map(({ key, name }): [string, OracleOutcome] => {
      const error = errors.get(key);
      return [
        name,
        error === undefined
          ? (JSON.parse(readFileSync(join(directory, `${key}.json`), 'utf8')) as OracleOutcome)
          : { error },
      ];
    }),
  );
}

/**
 * What a stylesheet said about each document, as the command prints it: one tab-separated line per
 * failed assert (document, Schematron, flag, rule id, location) or per document it could not
 * evaluate (document, Schematron, `error`, reason).
 *
 * @param label - Which Schematron the outcomes come from.
 * @param outcomes - The outcomes, by document name.
 * @returns The lines.
 */
export function formatOutcomes(
  label: string,
  outcomes: ReadonlyMap<string, OracleOutcome>,
): string[] {
  return [...outcomes].flatMap(([name, outcome]) =>
    'error' in outcome
      ? [`${name}\t${label}\terror\t${outcome.error}`]
      : outcome.asserts.map(
          (failed) => `${name}\t${label}\t${failed.flag}\t${failed.id}\t${failed.location}`,
        ),
  );
}

/**
 * Prints what a stylesheet said about each document.
 *
 * @param label - Which Schematron the outcomes come from.
 * @param outcomes - The outcomes, by document name.
 */
function printOutcomes(label: string, outcomes: ReadonlyMap<string, OracleOutcome>): void {
  for (const line of formatOutcomes(label, outcomes)) {
    console.log(line);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { requireJava } = await import('./java.ts');
  const java = requireJava();
  const files = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const documents = files.map((file) => ({ name: file, xml: readFileSync(file, 'utf8') }));
  if (process.argv.includes('--oioubl')) {
    const { ensureArtifacts, readOracleLock } = await import('./lock.ts');
    const { oioublStylesheets, runOioubl } = await import('./oioubl.ts');
    const artifacts = await ensureArtifacts(readOracleLock());
    const runtime = { classpath: artifacts.classpath, java };
    printOutcomes('oioubl', runOioubl(documents, runtime, oioublStylesheets(artifacts.digest)));
  } else {
    const { prepareOracle } = await import('./compile.ts');
    const { runtime, stylesheets } = await prepareOracle(java);
    const selected = process.argv.includes('--cen')
      ? [stylesheets.cen]
      : [stylesheets.cen, stylesheets.peppol];
    for (const stylesheet of selected) {
      printOutcomes(stylesheet.source, runSchematron(documents, stylesheet, runtime));
    }
  }
}
