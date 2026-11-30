/**
 * The contract every code generator under `scripts/codegen/` implements, and the runner behind
 * `pnpm codegen` / `pnpm codegen:check`.
 *
 * Generated code is **committed**, so a spec bump shows up as a reviewable diff instead of as a
 * surprise at build time. That only works if regeneration is byte-stable, which is what
 * `pnpm codegen:check` verifies in CI: run every generator, then ask git whether anything moved.
 *
 * The exception is output that reproduces a source this repository does not redistribute (the
 * OIOUBL rule table, #92). Its generator is `uncommitted`: the output is gitignored like
 * `spec/vendor`, `pnpm codegen --uncommitted` regenerates it alone (CI's setup does, after the
 * spec fetch), and since git cannot compare it with a committed copy, `pnpm codegen:check`
 * compares it with what was there before the run. Such output carries `NEVER_COMMIT_MARK`: every
 * run fails while git tracks or stages a file holding it, and `pnpm codegen:check` never prints
 * one. Outside a git checkout (a source archive), `pnpm codegen` skips the git checks and says so.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { formatFile } from './format.ts';
import { indexFilesWithMark, indexFilesWithTableText } from './generated-guard.ts';
import { NEVER_COMMIT_MARK } from './generated-paths.ts';
import { REPO_ROOT } from './spec-lock.ts';
import { findTableText, loadTableStrings } from './table-text.ts';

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
  /**
   * Whether the outputs stay out of git. Every run fails before writing anything when one of them
   * is tracked or not gitignored.
   */
  readonly uncommitted?: boolean;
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
 * Formats generated source with the repository's oxfmt configuration, so that generated and
 * hand-written code are indistinguishable to `pnpm lint`.
 *
 * @param path - Repository-relative path the source will be written to (selects the language).
 * @param source - The generated source.
 * @returns The formatted source.
 * @example
 * ```ts
 * await formatGenerated('packages/core/src/codelists/eas.ts', source);
 * ```
 */
export async function formatGenerated(path: string, source: string): Promise<string> {
  return formatFile(`${REPO_ROOT}${path}`, source);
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
 * @param root - The repository root, ending with `/`; this repository by default.
 * @returns The repository-relative file paths; empty when the entry does not exist.
 * @example
 * ```ts
 * await listOutputFiles('packages/core/src/schema/invoice.schema.generated.ts');
 * // ['packages/core/src/schema/invoice.schema.generated.ts']
 * ```
 */
export async function listOutputFiles(output: string, root = REPO_ROOT): Promise<string[]> {
  const absolute = `${root}${output}`;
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
    .map((entry) => `${entry.parentPath.slice(root.length)}/${entry.name}`);
}

/**
 * Runs git in the repository and returns its stdout.
 *
 * @param args - Arguments after `git`.
 * @param root - The repository root.
 * @returns Trimmed stdout.
 */
function git(args: readonly string[], root: string): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/**
 * Whether a directory is inside a git checkout that git can read: not so for a source archive,
 * or where git is not installed.
 *
 * @param root - The directory; this repository by default.
 * @returns `true` inside a git work tree.
 * @example
 * ```ts
 * isGitCheckout(); // true in a clone, false in an unpacked source archive
 * ```
 */
export function isGitCheckout(root = REPO_ROOT): boolean {
  try {
    return git(['rev-parse', '--is-inside-work-tree'], root) === 'true';
  } catch {
    return false;
  }
}

/**
 * The outputs of a list of generators that must stay out of git but are tracked or not ignored.
 *
 * @param outputs - Repository-relative files or directories.
 * @param root - The repository root, ending with `/`; this repository by default.
 * @returns Those that git tracks or does not ignore, in the given order.
 * @example
 * ```ts
 * exposedOutputs(['spec/vendor/oioubl', 'package.json']); // ['package.json']
 * ```
 */
export function exposedOutputs(outputs: readonly string[], root = REPO_ROOT): string[] {
  return outputs.filter((output) => {
    if (git(['ls-files', '--', output], root) !== '') {
      return true;
    }
    try {
      git(['check-ignore', '--quiet', '--', output], root);
      return false;
    } catch {
      return true;
    }
  });
}

/**
 * Reads every file an output entry covers.
 *
 * @param outputs - Repository-relative files or directories.
 * @param root - The repository root, ending with `/`; this repository by default.
 * @returns The contents by repository-relative path; a missing entry contributes nothing.
 * @example
 * ```ts
 * await readOutputs(['packages/validator/src/generated/oioubl.rules.generated.ts']);
 * ```
 */
export async function readOutputs(
  outputs: readonly string[],
  root = REPO_ROOT,
): Promise<Map<string, string>> {
  const files = (await Promise.all(outputs.map((output) => listOutputFiles(output, root)))).flat();
  return new Map(
    await Promise.all(
      files.map(async (path) => [path, await readFile(`${root}${path}`, 'utf8')] as const),
    ),
  );
}

/**
 * The files whose staged or working-tree content, the two sides of `git diff`, holds a generated
 * file that is never committed: its mark, or text of the OIOUBL rule table when the table is on
 * disk (a copy without the mark).
 *
 * @param paths - Repository-relative files.
 * @param root - The repository root, ending with `/`.
 * @returns Those that hold it, in the given order.
 */
async function markedFiles(paths: readonly string[], root: string): Promise<string[]> {
  const strings = (await loadTableStrings(root)) ?? [
    { label: 'the never-commit mark', text: NEVER_COMMIT_MARK },
  ];
  const staged = new Set(indexFilesWithTableText(paths, strings, root).map(({ file }) => file));
  const marked = await Promise.all(
    paths.map(
      async (path) =>
        staged.has(path) ||
        findTableText(await readFile(`${root}${path}`, 'utf8').catch(() => ''), strings).length > 0,
    ),
  );
  return paths.filter((_path, index) => marked[index]);
}

/**
 * Runs every generator, prunes what they no longer produce and, in check mode, fails when the
 * result differs from what is committed, or for an uncommitted output from what was there.
 *
 * @param generators - The generators to run, in order.
 * @param options - Run options.
 * @param options.check - Fail instead of leaving the regenerated files in the working tree.
 * @param options.root - The repository root, ending with `/`; this repository by default.
 * @param options.uncommitted - Run only the generators whose outputs stay out of git.
 * @returns Nothing.
 * @throws {Error} Before running anything, when an uncommitted output is tracked or not ignored,
 *   when git tracks or stages a file holding the never-commit mark, or when check mode has
 *   committed outputs to compare and no git checkout to compare them with; in check mode, when
 *   regeneration changed a committed file or an existing uncommitted one.
 * @example
 * ```ts
 * await runGenerators([generateCodeLists], { check: process.argv.includes('--check') });
 * ```
 */
export async function runGenerators(
  generators: readonly Generator[],
  options: { check: boolean; root?: string; uncommitted?: boolean },
): Promise<void> {
  const root = options.root ?? REPO_ROOT;
  const selected =
    options.uncommitted === true
      ? generators.filter((generator) => generator.uncommitted === true)
      : generators;
  assertGeneratorOrder(selected);
  const local = [
    ...new Set(
      selected.flatMap((generator) => (generator.uncommitted === true ? generator.outputs : [])),
    ),
  ];
  if (isGitCheckout(root)) {
    assertOutOfGit(local, root);
  } else if (options.check && selected.some((generator) => generator.uncommitted !== true)) {
    throw new Error(
      '`pnpm codegen:check` compares the generated files with git, so it needs a git checkout. `pnpm codegen` runs without one.',
    );
  } else {
    // A source archive: nothing there can be committed, so the checks below have nothing to guard.
    console.warn(
      'Not a git checkout: skipped the check that git neither tracks nor stages a generated file that is never committed.',
    );
  }
  const before = options.check ? await readOutputs(local, root) : new Map<string, string>();

  const written: string[] = [];
  for (const generator of selected) {
    const files = await generator.run();
    written.push(...files);
    console.log(`${generator.name}: ${String(files.length)} file(s)`);
  }

  // Pruning happens once, over everything: two generators may own the same directory (the
  // validator's `generated/` holds both the rule index and the code-list sets), and pruning per
  // generator would have the first one delete the second one's output.
  const outputs = [...new Set(selected.flatMap((generator) => [...generator.outputs]))];
  const existing = (
    await Promise.all(outputs.map((output) => listOutputFiles(output, root)))
  ).flat();
  const stale = staleOutputs(existing, written);
  await Promise.all(stale.map((path) => rm(`${root}${path}`)));
  if (stale.length > 0) {
    console.log(`removed ${String(stale.length)} stale file(s): ${stale.join(', ')}`);
  }

  if (!options.check) {
    return;
  }

  // Git cannot compare an uncommitted output with a committed copy, so it is compared with what
  // the previous run left: in CI, the setup's run, which makes this a determinism check.
  const after = await readOutputs(local, root);
  const changed = [...before]
    .filter(([path, contents]) => after.get(path) !== contents)
    .map(([path]) => path);
  if (changed.length > 0) {
    throw new Error(
      [
        'Generated files that stay out of git changed when regenerated:',
        ...changed.map((path) => `  - ${path}`),
        '',
        'They are rewritten now. If none of their inputs changed since the last run, a generator',
        'is not deterministic.',
      ].join('\n'),
    );
  }

  const committed = outputs.filter((output) => !local.includes(output));
  const status =
    committed.length === 0
      ? ''
      : git(['status', '--porcelain', '--untracked-files=all', '--', ...committed], root);
  if (status !== '') {
    // A file holding the never-commit mark is named, never shown: the diff goes to a public log.
    const changed = git(['diff', '--name-only', '-z', '--', ...committed], root)
      .split('\0')
      .filter((path) => path !== '');
    const hidden = await markedFiles(changed, root);
    const shown = changed.filter((path) => !hidden.includes(path));
    if (shown.length > 0) {
      console.error(git(['--literal-pathspecs', 'diff', '--', ...shown], root));
    }
    throw new Error(
      [
        'Generated files are out of date:',
        status,
        '',
        ...(hidden.length === 0
          ? []
          : [
              'These hold a generated file that is never committed, so their diff is not shown:',
              ...hidden.map((path) => `  - ${path}`),
              'Remove them from git with `git rm --cached <file>` and delete any copy of the table.',
              '',
            ]),
        'Run `pnpm codegen` and commit the result. Never edit generated files by hand.',
      ].join('\n'),
    );
  }
  console.log('codegen:check: generated files are up to date.');
}

/**
 * Fails when what must stay out of git is in it: an uncommitted output that git tracks or does
 * not ignore, or any tracked or staged file holding the never-commit mark (a copy of the table
 * under another name).
 *
 * @param local - The outputs of the selected uncommitted generators.
 * @param root - The repository root, ending with `/`.
 * @throws {Error} Naming the files, never showing them.
 */
function assertOutOfGit(local: readonly string[], root: string): void {
  const exposed = exposedOutputs(local, root);
  if (exposed.length > 0) {
    throw new Error(
      [
        'Generated files that must stay out of git are tracked or not ignored:',
        ...exposed.map((path) => `  - ${path}`),
        '',
        'List them in .gitignore, and `git rm --cached` any that were committed.',
      ].join('\n'),
    );
  }
  const copies = indexFilesWithMark(undefined, root);
  if (copies.length > 0) {
    throw new Error(
      [
        'Files git tracks or stages hold a generated file that is never committed:',
        ...copies.map((path) => `  - ${path}`),
        '',
        'They reproduce a source this public repository may not redistribute yet (#92). Remove',
        'them from git with `git rm --cached <file>` and delete any copy of the table.',
      ].join('\n'),
    );
  }
}
