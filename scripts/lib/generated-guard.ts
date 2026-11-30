/**
 * Pure helpers behind the pre-commit generated-file guard (`scripts/check-generated-untouched.ts`).
 *
 * Generated files are never edited by hand: they may only change together with the code
 * generators (`scripts/codegen/`) or the spec lock (`spec/spec.lock.json`) they are derived from.
 * Two conventions mark them, both recognised here:
 *
 * - the `<name>.generated.<ext>` file-name suffix;
 * - directories a generator owns entirely, whose files keep their natural names because they are
 *   public subpath exports (`@einvoice-ts/core/codelists/tax-category` would read badly as
 *   `tax-category.generated`) or documentation pages (`docs/reference/generated/rules-index.md`,
 *   `docs/reference/generated/codelists/unit.md`). Every file in such a directory carries an
 *   `AUTO-GENERATED` header, `codelists/code-list.ts` and `codelists/index.ts` included.
 *
 * A few generated files are never committed at all (`UNCOMMITTED_GENERATED_FILES`): they reproduce
 * a source whose licence does not allow it yet (#92). The guard rejects them whatever else is
 * staged, and `ALLOW_GENERATED=1` does not override that. It also rejects any staged file holding
 * their mark (`NEVER_COMMIT_MARK`), whatever it is called, such as an editor's backup of the table
 * ({@link indexFilesWithMark}), and any staged file holding the table's text without the mark
 * ({@link indexFilesWithTableText}): a copy with the mark lines removed, part of the table, a JSON
 * dump of its data or a vitest snapshot of its checks. Those two helpers read git rather than a list
 * of paths.
 *
 * The text is found as text, in the forms `scripts/lib/table-text.ts` knows (as written, escaped in
 * a JavaScript or JSON string, inside HTML). An encoded copy, gzipped or in base64, holds none of
 * the table's strings, so nothing here finds it, and nothing tries to.
 */
import { execFileSync } from 'node:child_process';

import type { TableString } from './table-text.ts';

import { NEVER_COMMIT_MARK, UNCOMMITTED_GENERATED_FILES } from './generated-paths.ts';
import { REPO_ROOT } from './spec-lock.ts';
import { findTableText } from './table-text.ts';

const GENERATED_FILE = /\.generated\.[^/]+$/;
const GENERATED_DIRECTORIES: readonly RegExp[] = [
  /^docs\/reference\/generated\/(?:codelists\/)?[^/]+\.md$/,
  /^packages\/core\/src\/codelists\/[^/]+\.ts$/,
];
const GENERATOR_SOURCES: readonly RegExp[] = [/^scripts\/codegen\//, /^spec\/spec\.lock\.json$/];

/** What the rule coverage data is derived from, outside `scripts/codegen/`. */
const RULE_COVERAGE_INPUTS: readonly RegExp[] = [
  /^packages\/validator\/src\/rules\//,
  /^packages\/validator\/test\/intentional-differences\.ts$/,
  /^tools\/oracle\/parity-summary\.json$/,
];

/**
 * Generated files derived from committed inputs outside `scripts/codegen/`, with those inputs: the
 * file may be staged with any of them. The rule coverage data changes whenever a rule moves, the
 * coverage gate's exceptions change or the oracle's summary is refreshed, and the rule index
 * renders it, so ordinary rule and oracle pull requests commit both without `ALLOW_GENERATED=1`.
 * The evaluator's character tables change when the oracle refreshes Saxon's answers.
 */
const GENERATED_INPUTS: readonly { inputs: readonly RegExp[]; output: RegExp }[] = [
  {
    inputs: RULE_COVERAGE_INPUTS,
    output: /^docs\/reference\/generated\/rule-coverage\.generated\.json$/,
  },
  {
    inputs: [
      ...RULE_COVERAGE_INPUTS,
      /^docs\/reference\/generated\/rule-coverage\.generated\.json$/,
    ],
    output: /^docs\/reference\/generated\/rules-index\.md$/,
  },
  {
    inputs: [/^tools\/oracle\/saxon-unicode\.json$/],
    output: /^packages\/validator\/src\/xpath\/unicode\.generated\.ts$/,
  },
];

/**
 * Whether a repository path is a generated artefact: either `*.generated.<ext>` or a file inside a
 * directory a generator owns entirely.
 *
 * @param path - Path relative to the repository root, `/`-separated (as git reports it).
 * @returns `true` for generated files.
 */
export function isGeneratedFile(path: string): boolean {
  return GENERATED_FILE.test(path) || GENERATED_DIRECTORIES.some((pattern) => pattern.test(path));
}

/**
 * Whether a repository path is an input generated files are derived from: a code generator under
 * `scripts/codegen/` or the spec lock `spec/spec.lock.json`.
 *
 * @param path - Path relative to the repository root, `/`-separated.
 * @returns `true` for generator sources.
 */
export function isGeneratorSource(path: string): boolean {
  return GENERATOR_SOURCES.some((pattern) => pattern.test(path));
}

/**
 * Finds the staged generated files that are not justified by a staged generator or spec-lock
 * change, or by a staged input of that file (`GENERATED_INPUTS`: the rule coverage data with a
 * validator rule module, the coverage gate's exceptions or the oracle's parity summary), i.e. the
 * ones that look hand-edited.
 *
 * @param stagedFiles - Paths of all staged files, relative to the repository root.
 * @returns The generated files to reject; empty when the commit is fine.
 */
export function findUnjustifiedGeneratedFiles(stagedFiles: readonly string[]): string[] {
  const generated = stagedFiles.filter(isGeneratedFile);
  if (generated.length === 0 || stagedFiles.some(isGeneratorSource)) {
    return [];
  }
  return generated.filter(
    (path) =>
      !GENERATED_INPUTS.some(
        ({ inputs, output }) =>
          output.test(path) &&
          stagedFiles.some((staged) => inputs.some((input) => input.test(staged))),
      ),
  );
}

/**
 * Finds the staged files that are generated but never committed (`UNCOMMITTED_GENERATED_FILES`),
 * which no generator change justifies.
 *
 * @param stagedFiles - Paths of all staged files, relative to the repository root.
 * @returns The files to reject; empty when the commit is fine.
 */
export function findUncommittedGeneratedFiles(stagedFiles: readonly string[]): string[] {
  return stagedFiles.filter((path) => UNCOMMITTED_GENERATED_FILES.includes(path));
}

/**
 * Whether a text holds the mark of a generated file that is never committed.
 *
 * @param text - The text.
 * @returns `true` when it holds the mark.
 */
export function holdsNeverCommitMark(text: string): boolean {
  return text.includes(NEVER_COMMIT_MARK);
}

/**
 * The files whose staged content, the git index, holds the mark of a generated file that is never
 * committed: the table itself, or a copy of it under any name.
 *
 * @param paths - Repository-relative paths to look at; the whole index when omitted.
 * @param cwd - The repository; this one by default.
 * @returns The paths that hold it, sorted; empty when none does or no path is given.
 * @throws {Error} When git fails for another reason than finding nothing.
 */
export function indexFilesWithMark(paths?: readonly string[], cwd = REPO_ROOT): string[] {
  if (paths?.length === 0) {
    return [];
  }
  try {
    const found = execFileSync(
      'git',
      [
        '--literal-pathspecs',
        'grep',
        '--cached',
        '--files-with-matches',
        '--fixed-strings',
        '-z',
        '-e',
        NEVER_COMMIT_MARK,
        ...(paths === undefined ? [] : ['--', ...paths]),
      ],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return found
      .split('\0')
      .filter((path) => path !== '')
      .sort();
  } catch (error) {
    // `git grep` exits with 1 when nothing matches.
    if ((error as { status?: unknown }).status === 1) {
      return [];
    }
    throw error;
  }
}

/**
 * The files whose staged content, the git index, holds strings of the OIOUBL rule table, with or
 * without its mark: a copy of the table, a part of it, its data dumped as JSON, a snapshot of its
 * checks. An encoded copy (gzip, base64) is not found: it holds none of the strings as text.
 *
 * @param paths - Repository-relative paths to look at; one that is not staged (a deletion) is
 *   skipped.
 * @param strings - The table's strings (`loadTableStrings()`), without those this repository
 *   shares with it.
 * @param cwd - The repository; this one by default.
 * @returns Each file holding any of them, with how many it holds, sorted by path; empty when none
 *   does or no path is given. Never the strings themselves.
 * @throws {Error} When git cannot read the index.
 * @example
 * ```ts
 * const strings = await loadTableStrings();
 * indexFilesWithTableText(['tools/oracle/__snapshots__/a.test.ts.snap'], strings ?? []); // []
 * ```
 */
export function indexFilesWithTableText(
  paths: readonly string[],
  strings: readonly TableString[],
  cwd = REPO_ROOT,
): { count: number; file: string }[] {
  if (paths.length === 0) {
    return [];
  }
  const git = (args: readonly string[], input?: string): Buffer =>
    execFileSync('git', args, {
      cwd,
      maxBuffer: Number.POSITIVE_INFINITY,
      stdio: ['pipe', 'pipe', 'pipe'],
      ...(input === undefined ? {} : { input }),
    });
  // `<mode> <object> <stage>\t<path>`; a submodule (mode 160000) has no blob to read.
  const staged = git(['--literal-pathspecs', 'ls-files', '--stage', '-z', '--', ...paths])
    .toString('utf8')
    .split('\0')
    .filter((entry) => entry !== '' && !entry.startsWith('160000 '))
    .map((entry) => {
      const [info = '', file = ''] = entry.split('\t');
      return { file, object: info.split(' ')[1] ?? '' };
    });
  if (staged.length === 0) {
    return [];
  }
  // `git cat-file --batch` writes each blob as `<object> blob <size>\n<content>\n`.
  const batch = git(['cat-file', '--batch'], `${staged.map(({ object }) => object).join('\n')}\n`);
  const found: { count: number; file: string }[] = [];
  let offset = 0;
  for (const { file } of staged) {
    const header = batch.indexOf(0x0a, offset);
    const size = Number(batch.toString('utf8', offset, header).split(' ')[2]);
    const content = batch.toString('utf8', header + 1, header + 1 + size);
    offset = header + 1 + size + 1;
    const count = findTableText(content, strings).length;
    if (count > 0) {
      found.push({ count, file });
    }
  }
  return found.toSorted((a, b) => (a.file < b.file ? -1 : 1));
}
