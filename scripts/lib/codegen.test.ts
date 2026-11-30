import type { MockInstance } from 'vitest';

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Generator } from './codegen.ts';

import { generators } from '../codegen/generators.ts';
import {
  assertGeneratorOrder,
  exposedOutputs,
  formatGenerated,
  isGitCheckout,
  listOutputFiles,
  readOutputs,
  runGenerators,
  staleOutputs,
  writeGenerated,
} from './codegen.ts';
import {
  DOCS_GENERATED_DIR,
  NEVER_COMMIT_MARK,
  OIOUBL_RULES_PATH,
  RULE_COVERAGE_PATH,
  UNCOMMITTED_GENERATED_FILES,
} from './generated-paths.ts';
import { REPO_ROOT } from './spec-lock.ts';

/** Why a test that asks this repository's git skips in a source archive, as `pnpm codegen` does. */
const NEEDS_GIT = 'needs a git checkout of this repository';
const NOT_A_CHECKOUT = !isGitCheckout();

describe('listOutputFiles', () => {
  it('lists a single file output as itself', async () => {
    expect(await listOutputFiles('scripts/lib/codegen.ts')).toEqual(['scripts/lib/codegen.ts']);
  });

  it('lists the files of a directory output, recursively', async () => {
    const files = await listOutputFiles('scripts/lib');

    expect(files).toContain('scripts/lib/codegen.ts');
    expect(files).toContain('scripts/lib/codegen.test.ts');
    expect(files.every((file) => file.startsWith('scripts/lib/'))).toBe(true);
  });

  it('lists nothing for an output that does not exist yet', async () => {
    expect(await listOutputFiles('packages/core/src/does-not-exist')).toEqual([]);
  });
});

describe('staleOutputs', () => {
  it('reports the files a run did not write', () => {
    expect(
      staleOutputs(
        ['packages/core/src/codelists/gone.ts', 'packages/core/src/codelists/eas.ts'],
        ['packages/core/src/codelists/eas.ts'],
      ),
    ).toEqual(['packages/core/src/codelists/gone.ts']);
  });

  it('reports nothing when the run covered everything', () => {
    expect(staleOutputs(['a/x.ts'], ['a/x.ts', 'a/y.ts'])).toEqual([]);
  });
});

describe('formatGenerated', () => {
  it("formats with the repository's oxfmt configuration, picked by file extension", async () => {
    expect(await formatGenerated('packages/core/src/codelists/x.ts', 'export const a = "x"')).toBe(
      "export const a = 'x';\n",
    );
    expect(await formatGenerated('spec/x.json', '{"b":1,"a":2}')).toBe('{ "b": 1, "a": 2 }\n');
  });
});

describe('assertGeneratorOrder', () => {
  const generator = (
    name: string,
    outputs: readonly string[],
    reads?: readonly string[],
  ): Generator => ({
    name,
    outputs,
    ...(reads === undefined ? {} : { reads }),
    run: () => Promise.resolve([]),
  });

  it('accepts a generator that reads what an earlier one writes, or a file no generator writes', () => {
    expect(() => {
      assertGeneratorOrder([
        generator('index', ['a/index.json']),
        generator('coverage', ['a/coverage.json'], ['a/index.json', 'spec/x.sch']),
      ]);
    }).not.toThrow();
  });

  it('fails when a generator reads what a later one writes, naming both', () => {
    expect(() => {
      assertGeneratorOrder([
        generator('coverage', ['a/coverage.json'], ['a/index.json']),
        generator('index', ['a/index.json']),
      ]);
    }).toThrow('Generator "coverage" reads a/index.json, which "index" writes');
  });

  it('takes the most specific output as the writer of a file in a shared directory', () => {
    expect(() => {
      assertGeneratorOrder([
        generator('index', ['docs']),
        generator('docs', ['docs'], ['docs/coverage.json']),
        generator('coverage', ['docs/coverage.json']),
      ]);
    }).toThrow('which "coverage" writes');
  });

  it("orders the repository's generators, so a docs generator reading the coverage must follow it", () => {
    const docs = generator('docs', [DOCS_GENERATED_DIR], [RULE_COVERAGE_PATH]);

    expect(() => {
      assertGeneratorOrder(generators);
    }).not.toThrow();
    expect(() => {
      assertGeneratorOrder([...generators, docs]);
    }).not.toThrow();
    expect(() => {
      assertGeneratorOrder([docs, ...generators]);
    }).toThrow(`reads ${RULE_COVERAGE_PATH}, which "rule-coverage" writes`);
  });

  it('fails when the documentation generator is listed before the rule coverage it reads', () => {
    const names = generators.map((entry) => entry.name);
    const coverage = names.indexOf('rule-coverage');
    const docs = names.indexOf('docs');
    const swapped = [...generators];
    [swapped[coverage], swapped[docs]] = [generators[docs], generators[coverage]] as [
      Generator,
      Generator,
    ];

    expect(docs).toBeGreaterThan(coverage);
    expect(() => {
      assertGeneratorOrder(swapped);
    }).toThrow(`Generator "docs" reads ${RULE_COVERAGE_PATH}, which "rule-coverage" writes`);
  });
});

describe('the generators whose output stays out of git', () => {
  it('are the ones listed as never committed, and git ignores and does not track their outputs', ({
    skip,
  }) => {
    skip(NOT_A_CHECKOUT, NEEDS_GIT);
    const outputs = generators
      .filter((generator) => generator.uncommitted === true)
      .flatMap((generator) => generator.outputs);

    expect(outputs).toEqual(UNCOMMITTED_GENERATED_FILES);
    expect(exposedOutputs(outputs)).toEqual([]);
  });
});

describe('exposedOutputs', () => {
  it('names the outputs git tracks or does not ignore', ({ skip }) => {
    skip(NOT_A_CHECKOUT, NEEDS_GIT);
    expect(
      exposedOutputs(['package.json', 'node_modules/.cache/x.ts', 'scripts/lib/not-there.ts']),
    ).toEqual(['package.json', 'scripts/lib/not-there.ts']);
  });
});

describe('runGenerators', () => {
  // An ignored scratch directory, so the runs below never touch what git sees.
  const dir = `node_modules/.cache/codegen-test-${String(process.pid)}`;
  const file = `${dir}/out.txt`;

  /**
   * A generator writing one file, its contents from a counter, so a test can make a second run
   * differ from the first.
   *
   * @param options - What to write and where.
   * @param options.contents - The contents of each run, in turn.
   * @param options.output - The repository-relative path.
   * @param options.uncommitted - Whether the output stays out of git.
   * @returns The generator and the spy on its run.
   */
  const writing = (options: {
    contents: readonly string[];
    output: string;
    uncommitted?: boolean;
  }) => {
    let runs = 0;
    const run = vi.fn(async () => {
      await writeGenerated(options.output, options.contents[runs] ?? '');
      runs += 1;
      return [options.output];
    });
    const generator: Generator = {
      name: 'test',
      outputs: [options.output],
      run,
      ...(options.uncommitted === undefined ? {} : { uncommitted: options.uncommitted }),
    };
    return { generator, run };
  };

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(`${REPO_ROOT}${dir}`, { force: true, recursive: true });
  });

  it('runs only the uncommitted generators when asked to', async () => {
    const local = writing({ contents: ['a'], output: file, uncommitted: true });
    const committed = writing({ contents: ['b'], output: `${dir}/committed.txt` });

    await runGenerators([committed.generator, local.generator], {
      check: false,
      uncommitted: true,
    });

    expect(committed.run).not.toHaveBeenCalled();
    expect(local.run).toHaveBeenCalledOnce();
    expect(await readFile(`${REPO_ROOT}${file}`, 'utf8')).toBe('a');

    await runGenerators([committed.generator, local.generator], { check: false });
    expect(committed.run).toHaveBeenCalledOnce();
    expect(local.run).toHaveBeenCalledTimes(2);
  });

  it('prunes what no generator wrote, and checks committed outputs with git', async ({ skip }) => {
    skip(NOT_A_CHECKOUT, NEEDS_GIT);
    const committed = writing({ contents: ['a', 'a'], output: `${dir}/kept.txt` });
    const generator: Generator = { ...committed.generator, outputs: [dir] };
    await runGenerators([generator], { check: false });
    await writeFile(`${REPO_ROOT}${dir}/gone.txt`, 'stale');

    // The scratch directory is ignored, so git reports nothing there: the check passes.
    await runGenerators([generator], { check: true });
    expect(await listOutputFiles(dir)).toEqual([`${dir}/kept.txt`]);
  });

  it('checks an uncommitted output against what the previous run left', async () => {
    const stable = writing({ contents: ['a', 'a', 'a'], output: file, uncommitted: true });
    await runGenerators([stable.generator], { check: true });
    await runGenerators([stable.generator], { check: true });

    const drifting = writing({ contents: ['a', 'b'], output: file, uncommitted: true });
    await runGenerators([drifting.generator], { check: false });

    await expect(runGenerators([drifting.generator], { check: true })).rejects.toThrow(
      `Generated files that stay out of git changed when regenerated:\n  - ${file}`,
    );
    expect(await readOutputs([file, `${dir}/missing.txt`])).toEqual(new Map([[file, 'b']]));
  });

  it('fails before running anything when an uncommitted output is tracked or not ignored', async ({
    skip,
  }) => {
    skip(NOT_A_CHECKOUT, NEEDS_GIT);
    const exposed = writing({
      contents: ['a'],
      output: 'scripts/lib/not-there.txt',
      uncommitted: true,
    });

    await expect(runGenerators([exposed.generator], { check: false })).rejects.toThrow(
      'Generated files that must stay out of git are tracked or not ignored:\n  - scripts/lib/not-there.txt',
    );
    expect(exposed.run).not.toHaveBeenCalled();
  });
});

describe('runGenerators in a directory of its own', () => {
  let root: string;
  let warn: MockInstance<typeof console.warn>;
  let error: MockInstance<typeof console.error>;
  const git = (...args: string[]): string =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const commitAll = (): void => {
    git('add', '--all');
    git(
      '-c',
      'user.name=test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '--quiet',
      '--no-verify',
      '--message',
      'init',
    );
  };

  /**
   * A generator writing the given files under the test's root.
   *
   * @param files - The contents by repository-relative path.
   * @param options - Its outputs, and whether they stay out of git.
   * @param options.outputs - Its outputs; the files by default.
   * @param options.uncommitted - Whether they stay out of git.
   * @returns The generator.
   */
  const writing = (
    files: Readonly<Record<string, string>>,
    options: { outputs?: readonly string[]; uncommitted?: boolean } = {},
  ): Generator => ({
    name: 'test',
    outputs: options.outputs ?? Object.keys(files),
    run: vi.fn(async () => {
      for (const [path, contents] of Object.entries(files)) {
        await mkdir(dirname(`${root}${path}`), { recursive: true });
        await writeFile(`${root}${path}`, contents);
      }
      return Object.keys(files);
    }),
    ...(options.uncommitted === undefined ? {} : { uncommitted: options.uncommitted }),
  });

  beforeEach(() => {
    root = `${mkdtempSync(join(tmpdir(), 'einvoice-codegen-'))}/`;
    // Keeps git from taking a repository around the temporary directory for this one.
    vi.stubEnv('GIT_CEILING_DIRECTORIES', dirname(root.slice(0, -1)));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(root, { force: true, recursive: true });
  });

  describe('outside a git checkout', () => {
    it('runs the generators, saying it skipped the check that needs git', async () => {
      const table = writing({ 'local/table.ts': 'x' }, { uncommitted: true });

      await runGenerators([table], { check: false, root });
      expect(readFileSync(`${root}local/table.ts`, 'utf8')).toBe('x');
      expect(warn).toHaveBeenCalledWith(
        'Not a git checkout: skipped the check that git neither tracks nor stages a generated file that is never committed.',
      );

      await runGenerators([table], { check: true, root, uncommitted: true });
    });

    it('explains that checking committed outputs needs one', async () => {
      const committed = writing({ 'gen/a.ts': 'a' });

      await expect(runGenerators([committed], { check: true, root })).rejects.toThrow(
        '`pnpm codegen:check` compares the generated files with git, so it needs a git checkout.',
      );
      expect(committed.run).not.toHaveBeenCalled();
    });
  });

  describe('in a git checkout', () => {
    beforeEach(async () => {
      git('init', '--quiet');
      await writeFile(`${root}.gitignore`, 'local/\n');
    });

    it('fails before running anything while git tracks or stages a file holding the mark', async () => {
      await mkdir(`${root}src`);
      await writeFile(`${root}src/table.ts~`, `// ${NEVER_COMMIT_MARK}\nexport const T = {};\n`);
      git('add', '--all');
      const table = writing({ 'local/table.ts': 'x' }, { uncommitted: true });

      await expect(
        runGenerators([table], { check: false, root, uncommitted: true }),
      ).rejects.toThrow(
        'Files git tracks or stages hold a generated file that is never committed:\n  - src/table.ts~',
      );
      expect(table.run).not.toHaveBeenCalled();
    });

    it('never prints the diff of a changed file holding the mark, only its name', async () => {
      await mkdir(`${root}gen`);
      await writeFile(`${root}gen/a.ts`, 'old a\n');
      await writeFile(`${root}gen/b.ts`, 'old b\n');
      commitAll();
      const committed = writing(
        { 'gen/a.ts': `secret table\n// ${NEVER_COMMIT_MARK}\n`, 'gen/b.ts': 'new b\n' },
        { outputs: ['gen'] },
      );

      const failure = runGenerators([committed], { check: true, root });
      await expect(failure).rejects.toThrow(
        [
          'These hold a generated file that is never committed, so their diff is not shown:',
          '  - gen/a.ts',
          'Remove them from git with `git rm --cached <file>` and delete any copy of the table.',
        ].join('\n'),
      );
      const printed = error.mock.calls.flat().join('\n');
      expect(printed).toContain('+new b');
      expect(printed).not.toContain('secret table');
      expect(printed).not.toContain('gen/a.ts');
    });

    it('never prints the diff of a file holding text of the table without its mark', async () => {
      // A made-up table on disk, as `pnpm spec:fetch` writes the real one: no OIOUBL text here.
      const context = 't:made-up-root/t:made-up-party/t:made-up-identifier';
      const tables = {
        checks: [],
        documents: {
          Invoice: {
            globals: [],
            namespaces: {},
            patterns: [[{ checks: [], context, lets: [] }]],
            unapplied: [],
          },
        },
        ruleset: 'made-up@0.0.1',
      };
      await mkdir(dirname(`${root}${OIOUBL_RULES_PATH}`), { recursive: true });
      await writeFile(
        `${root}${OIOUBL_RULES_PATH}`,
        `export const OIOUBL_RULES = ${JSON.stringify(tables)};\n`,
      );
      await writeFile(`${root}.gitignore`, `local/\n${OIOUBL_RULES_PATH}\n`);
      await mkdir(`${root}gen`);
      await writeFile(`${root}gen/stale.ts`, `export const C = '${context}';\n`);
      await writeFile(`${root}gen/b.ts`, 'old b\n');
      await writeFile(`${root}gen/copy.ts`, 'old copy\n');
      commitAll();
      const committed = writing(
        { 'gen/b.ts': 'new b\n', 'gen/copy.ts': `export const C = ${JSON.stringify(context)};\n` },
        { outputs: ['gen'] },
      );

      await expect(runGenerators([committed], { check: true, root })).rejects.toThrow(
        [
          'These hold a generated file that is never committed, so their diff is not shown:',
          '  - gen/copy.ts',
          '  - gen/stale.ts',
        ].join('\n'),
      );
      const printed = error.mock.calls.flat().join('\n');
      expect(printed).toContain('+new b');
      expect(printed).not.toContain('made-up');
    });

    it('prints no diff at all when every changed file holds the mark', async () => {
      await mkdir(`${root}gen`);
      await writeFile(`${root}gen/a.ts`, 'old a\n');
      commitAll();

      await expect(
        runGenerators([writing({ 'gen/a.ts': `secret\n// ${NEVER_COMMIT_MARK}\n` })], {
          check: true,
          root,
        }),
      ).rejects.toThrow('Generated files are out of date:\nM gen/a.ts');
      expect(error).not.toHaveBeenCalled();
    });
  });
});
