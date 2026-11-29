import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** A lint setup: one commit, extracted and installed in a scratch folder. */
export interface Setup {
  dir: string;
  name: string;
  ref: string;
  /** The commit's `pnpm lint` chain without its oxfmt step, one command per entry. */
  steps: string[][];
}

/**
 * Runs git in the current repo and returns its trimmed output.
 *
 * @param args - The git arguments.
 * @returns The trimmed standard output.
 * @example
 * git('rev-parse', 'HEAD');
 */
export const git = (...args: string[]): string =>
  execFileSync('git', args, { encoding: 'utf8' }).trim();

/**
 * Extracts a commit into a scratch folder, installs its dependencies offline-first and reads its
 * `pnpm lint` chain.
 *
 * @param name - The label of the setup in reports.
 * @param ref - The commit to extract.
 * @returns The prepared setup.
 * @example
 * prepare('eslint', 'origin/main');
 */
export function prepare(name: string, ref: string): Setup {
  const sha = git('rev-parse', '--short', ref);
  const dir = realpathSync(mkdtempSync(join(tmpdir(), `lint-parity-${name}-`)));
  execSync(`git archive ${sha} | tar -x -C ${dir}`);
  execFileSync('pnpm', ['install', '--frozen-lockfile', '--prefer-offline', '--ignore-scripts'], {
    cwd: dir,
    stdio: 'ignore',
  });
  const { scripts } = JSON.parse(git('show', `${sha}:package.json`)) as {
    scripts: { lint: string };
  };
  const steps = scripts.lint
    .split('&&')
    .map((step) => step.trim().split(/\s+/))
    .filter(([tool]) => tool !== 'oxfmt');
  return { dir, name, ref: sha, steps };
}

/**
 * Reads the `--setup name=ref` arguments, defaulting to the merge base with `origin/main` as
 * `eslint` and `HEAD` as `candidate`.
 *
 * @param argv - The process arguments.
 * @returns The requested name and ref pairs.
 * @example
 * requestedSetups(['--setup', 'hybrid=HEAD']);
 */
export function requestedSetups(argv: string[]): [name: string, ref: string][] {
  const pairs = argv.flatMap((arg, index) =>
    argv[index - 1] === '--setup' ? [arg.split('=') as [string, string]] : [],
  );
  return pairs.length > 0
    ? pairs
    : [
        ['eslint', git('merge-base', 'HEAD', 'origin/main')],
        ['candidate', 'HEAD'],
      ];
}
