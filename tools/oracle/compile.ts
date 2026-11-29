/**
 * Prepares the oracle: downloads and verifies the pinned jars (`oracle.lock.json`), then compiles
 * each of the two pinned Schematron files once, with SchXslt2's `transpile.xsl`, into an XSLT 3.0
 * stylesheet under `.cache/xsl/`. A stylesheet is named by a digest of its Schematron file and of
 * every pinned jar, so it is rebuilt exactly when one of them changes.
 *
 * As a command (`pnpm --filter @einvoice-ts/oracle run compile`), prints the stylesheet paths.
 */
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { SchSource } from '../../scripts/codegen/lib/sch.ts';
import type { OracleArtifacts } from './lock.ts';
import type { RunProcess, SaxonRuntime } from './saxon.ts';

import { SCH_FILES, SCH_SOURCES } from '../../scripts/codegen/lib/sch.ts';
import { readSpecFile, specFile } from '../../scripts/lib/spec-files.ts';
import { CACHE_DIR, ensureArtifacts, readOracleLock, sha256 } from './lock.ts';
import { runProcess, saxon } from './saxon.ts';

/** A compiled Schematron file. */
export interface Stylesheet {
  /** Digest of the Schematron file and the pinned jars; keys the SVRL cache. */
  readonly digest: string;
  /** Absolute path of the XSLT. */
  readonly path: string;
  /** Which Schematron file it was compiled from. */
  readonly source: SchSource;
}

/** Everything the oracle needs to run. */
export interface PreparedOracle {
  /** Java and the classpath. */
  readonly runtime: SaxonRuntime;
  /** The compiled CEN and Peppol Schematron files. */
  readonly stylesheets: Readonly<Record<SchSource, Stylesheet>>;
}

/**
 * Compiles the pinned Schematron files, reusing stylesheets already compiled from the same
 * inputs.
 *
 * @param runtime - Java and the classpath.
 * @param artifacts - The verified artefacts (the transpiler and the lock digest).
 * @param options - Cache location, process runner and Schematron reader.
 * @param options.cacheDir - The cache directory; stylesheets go to `<cacheDir>/xsl`.
 * @param options.readSchematron - Reads a Schematron file's text and path (injected by tests).
 * @param options.run - Runs the Java process (injected by tests).
 * @returns The stylesheets.
 * @throws {Error} When Saxon fails to compile a file.
 */
export function compileSchematron(
  runtime: SaxonRuntime,
  artifacts: Pick<OracleArtifacts, 'digest' | 'transpiler'>,
  options: {
    cacheDir?: string;
    readSchematron?: (source: SchSource) => { path: string; text: string };
    run?: RunProcess;
  } = {},
): Record<SchSource, Stylesheet> {
  const { cacheDir = CACHE_DIR, readSchematron = pinnedSchematron, run = runProcess } = options;
  const directory = join(cacheDir, 'xsl');
  mkdirSync(directory, { recursive: true });

  const compiled = SCH_SOURCES.map((source): Stylesheet => {
    const { path: schematron, text } = readSchematron(source);
    const digest = sha256(`${sha256(text)}\n${artifacts.digest}`);
    const path = join(directory, `${source}-${digest.slice(0, 16)}.xsl`);
    if (!existsSync(path)) {
      // Written aside and renamed, so an interrupted run never leaves a truncated stylesheet
      // that later runs would take as compiled.
      const partial = `${path}.partial`;
      saxon(runtime, [`-s:${schematron}`, `-xsl:${artifacts.transpiler}`, `-o:${partial}`], run);
      renameSync(partial, path);
    }
    return { digest, path, source };
  });
  return Object.fromEntries(compiled.map((sheet) => [sheet.source, sheet])) as Record<
    SchSource,
    Stylesheet
  >;
}

/**
 * Downloads what is missing and compiles what is stale.
 *
 * @param java - The Java executable.
 * @returns The runtime and the stylesheets.
 */
export async function prepareOracle(java: string): Promise<PreparedOracle> {
  const artifacts = await ensureArtifacts(readOracleLock());
  const runtime = { classpath: artifacts.classpath, java };
  return { runtime, stylesheets: compileSchematron(runtime, artifacts) };
}

/**
 * A pinned Schematron file of the Peppol release.
 *
 * @param source - Which file.
 * @returns Its absolute path and text.
 */
function pinnedSchematron(source: SchSource): { path: string; text: string } {
  return {
    path: specFile('peppol-bis', SCH_FILES[source]),
    text: readSpecFile('peppol-bis', SCH_FILES[source]),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { requireJava } = await import('./java.ts');
  const { stylesheets } = await prepareOracle(requireJava());
  for (const sheet of Object.values(stylesheets)) {
    console.log(`${sheet.source}: ${sheet.path}`);
  }
}
