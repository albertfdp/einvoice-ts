/**
 * The contract every code generator under `scripts/codegen/` implements, and the runner behind
 * `pnpm codegen` / `pnpm codegen:check`.
 *
 * Generated code is **committed**, so a spec bump shows up as a reviewable diff instead of as a
 * surprise at build time. That only works if regeneration is byte-stable, which is what
 * `pnpm codegen:check` verifies in CI: run every generator, then ask git whether anything moved.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { format, resolveConfig } from 'prettier';

import { REPO_ROOT } from './spec-lock.ts';

/** A code generator, as `scripts/codegen.ts` runs it. */
export interface Generator {
  /** Short name, used in the runner's output. */
  readonly name: string;
  /**
   * Repository-relative directories (or single files) the generator owns: anything in them that
   * no generator writes is deleted, so a code list (or rule, or type) that disappears upstream
   * cannot survive as a stale module. Two generators may share a directory; a generator whose
   * files sit next to hand-written ones lists the files themselves.
   */
  readonly outputs: readonly string[];
  /**
   * Repository-relative files the generator reads that another generator writes. The runner
   * fails before running anything when such a file's generator comes later in the list, so a
   * generator never reads last run's output.
   */
  readonly reads?: readonly string[];
  /**
   * Writes the generated files.
   *
   * @returns The repository-relative paths that were written.
   */
  run: () => Promise<readonly string[]>;
}

/**
 * Checks that every generator runs after the generators whose output it reads (`reads`): a file
 * is written by the generator whose `outputs` names it or a directory containing it.
 *
 * @param generators - The generators, in run order.
 * @throws {Error} When a generator reads a file that a later generator writes.
 * @example
 * ```ts
 * assertGeneratorOrder([generateRuleIndex, generateRuleCoverage]);
 * ```
 */
export function assertGeneratorOrder(generators: readonly Generator[]): void {
  // Two generators may share a directory, so the writer of a file is the one whose output names
  // it most specifically: the file itself before its directory.
  const specificity = (generator: Generator, path: string) =>
    Math.max(
      -1,
      ...generator.outputs
        .filter((output) => path === output || path.startsWith(`${output}/`))
        .map((output) => output.length),
    );
  generators.forEach((generator, index) => {
    for (const path of generator.reads ?? []) {
      const best = Math.max(...generators.map((candidate) => specificity(candidate, path)));
      const writer =
        best < 0 ? -1 : generators.findIndex((candidate) => specificity(candidate, path) === best);
      if (writer >= index) {
        throw new Error(
          `Generator "${generator.name}" reads ${path}, which "${generators[writer]?.name ?? ''}" writes, so it must run after it.`,
        );
      }
    }
  });
}

/**
 * Formats generated source with the repository's prettier configuration, so that generated and
 * hand-written code are indistinguishable to `pnpm lint`.
 *
 * @param path - Repository-relative path the source will be written to (selects the parser).
 * @param source - The generated source.
 * @returns The formatted source.
 * @example
 * ```ts
 * await formatGenerated('packages/core/src/codelists/eas.ts', source);
 * ```
 */
export async function formatGenerated(path: string, source: string): Promise<string> {
  const absolute = `${REPO_ROOT}${path}`;
  const options = await resolveConfig(absolute);
  return format(source, { ...options, filepath: absolute });
}

/**
 * Writes a generated file, creating its directory.
 *
 * @param path - Repository-relative path.
 * @param contents - The formatted source.
 * @returns Nothing.
 * @example
 * ```ts
 * await writeGenerated('packages/core/src/codelists/eas.ts', formatted);
 * ```
 */
export async function writeGenerated(path: string, contents: string): Promise<void> {
  const absolute = `${REPO_ROOT}${path}`;
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, contents, 'utf8');
}

/**
 * The files of a generator's output directories that this run did not write.
 *
 * @param existing - Repository-relative paths currently in the output directories.
 * @param written - Repository-relative paths the generator wrote.
 * @returns The stale paths, sorted.
 * @example
 * ```ts
 * staleOutputs(['a/x.ts', 'a/gone.ts'], ['a/x.ts']); // ['a/gone.ts']
 * ```
 */
export function staleOutputs(existing: readonly string[], written: readonly string[]): string[] {
  const kept = new Set(written);
  return existing.filter((path) => !kept.has(path)).sort();
}

/**
 * Lists the files an output entry currently covers: the entry itself when it is a file, the files
 * of the directory (recursively) when it is a directory.
 *
 * @param output - Repository-relative directory or file.
 * @returns The repository-relative file paths; empty when the entry does not exist.
 * @example
 * ```ts
 * await listOutputFiles('packages/core/src/schema/invoice.schema.generated.ts');
 * // ['packages/core/src/schema/invoice.schema.generated.ts']
 * ```
 */
export async function listOutputFiles(output: string): Promise<string[]> {
  const absolute = `${REPO_ROOT}${output}`;
  const info = await stat(absolute).catch(() => undefined);
  if (info === undefined) {
    return [];
  }
  if (info.isFile()) {
    return [output];
  }

  const entries = await readdir(absolute, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath.slice(REPO_ROOT.length)}/${entry.name}`);
}

/**
 * Runs git in the repository and returns its stdout.
 *
 * @param args - Arguments after `git`.
 * @returns Trimmed stdout.
 */
function git(args: readonly string[]): string {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
}

/**
 * Runs every generator, prunes what they no longer produce and, in check mode, fails when the
 * result differs from what is committed.
 *
 * @param generators - The generators to run, in order.
 * @param options - Run options.
 * @param options.check - Fail instead of leaving the regenerated files in the working tree.
 * @returns Nothing.
 * @throws {Error} In check mode, when regeneration changed a committed file.
 * @example
 * ```ts
 * await runGenerators([generateCodeLists], { check: process.argv.includes('--check') });
 * ```
 */
export async function runGenerators(
  generators: readonly Generator[],
  options: { check: boolean },
): Promise<void> {
  assertGeneratorOrder(generators);
  const written: string[] = [];
  for (const generator of generators) {
    const files = await generator.run();
    written.push(...files);
    console.log(`${generator.name}: ${String(files.length)} file(s)`);
  }

  // Pruning happens once, over everything: two generators may own the same directory (the
  // validator's `generated/` holds both the rule index and the code-list sets), and pruning per
  // generator would have the first one delete the second one's output.
  const outputs = [...new Set(generators.flatMap((generator) => [...generator.outputs]))];
  const existing = (await Promise.all(outputs.map(listOutputFiles))).flat();
  const stale = staleOutputs(existing, written);
  await Promise.all(stale.map((path) => rm(`${REPO_ROOT}${path}`)));
  if (stale.length > 0) {
    console.log(`removed ${String(stale.length)} stale file(s): ${stale.join(', ')}`);
  }

  if (!options.check) {
    return;
  }

  const status = git(['status', '--porcelain', '--untracked-files=all', '--', ...outputs]);
  if (status !== '') {
    console.error(git(['diff', '--', ...outputs]));
    throw new Error(
      [
        'Generated files are out of date:',
        status,
        '',
        'Run `pnpm codegen` and commit the result. Never edit generated files by hand.',
      ].join('\n'),
    );
  }
  console.log('codegen:check: generated files are up to date.');
}
