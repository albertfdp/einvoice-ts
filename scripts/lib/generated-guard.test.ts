import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TableString } from './table-text.ts';

import { isGitCheckout } from './codegen.ts';
import {
  findUncommittedGeneratedFiles,
  findUnjustifiedGeneratedFiles,
  holdsNeverCommitMark,
  indexFilesWithMark,
  indexFilesWithTableText,
  isGeneratedFile,
  isGeneratorSource,
} from './generated-guard.ts';
import { NEVER_COMMIT_MARK, OIOUBL_RULES_PATH } from './generated-paths.ts';

describe('isGeneratedFile', () => {
  it('matches the *.generated.<ext> naming convention', () => {
    expect(isGeneratedFile('packages/core/src/model/invoice.types.generated.ts')).toBe(true);
    expect(isGeneratedFile('packages/core/src/codelists/iso4217.generated.json')).toBe(true);
    expect(isGeneratedFile('docs/reference/generated/rules.generated.md')).toBe(true);
  });

  it('matches the code-list modules, which keep their natural names to be subpath exports', () => {
    expect(isGeneratedFile('packages/core/src/codelists/tax-category.ts')).toBe(true);
    // Both of these are emitted by scripts/codegen/generate-codelists.ts too.
    expect(isGeneratedFile('packages/core/src/codelists/code-list.ts')).toBe(true);
    expect(isGeneratedFile('packages/core/src/codelists/index.ts')).toBe(true);
  });

  it('matches the generated documentation pages, which keep their natural names too', () => {
    expect(isGeneratedFile('docs/reference/generated/rules-index.md')).toBe(true);
    expect(isGeneratedFile('docs/reference/generated/codelists/tax-category.md')).toBe(true);
    expect(isGeneratedFile('docs/reference/generated/codelists/index.md')).toBe(true);
  });

  it('ignores hand-written files, even next to directories named "generated"', () => {
    expect(isGeneratedFile('packages/core/src/index.ts')).toBe(false);
    expect(isGeneratedFile('docs/reference/index.md')).toBe(false);
    expect(isGeneratedFile('scripts/codegen/generate-model.ts')).toBe(false);
  });

  it('does not spill out of the generated directory', () => {
    expect(isGeneratedFile('packages/core/test/codelists.test.ts')).toBe(false);
    expect(isGeneratedFile('packages/core/src/codelists.ts')).toBe(false);
    expect(isGeneratedFile('packages/core/src/codelists/nested/thing.ts')).toBe(false);
    expect(isGeneratedFile('packages/validator/src/codelists/thing.ts')).toBe(false);
    expect(isGeneratedFile('docs/reference/generated/nested/page.md')).toBe(false);
  });
});

describe('isGeneratorSource', () => {
  it('recognises the code generators and the spec lock', () => {
    expect(isGeneratorSource('scripts/codegen/generate-model.ts')).toBe(true);
    expect(isGeneratorSource('scripts/codegen/lib/schematron.ts')).toBe(true);
    expect(isGeneratorSource('spec/spec.lock.json')).toBe(true);
  });

  it('does not treat other files as generator sources', () => {
    expect(isGeneratorSource('scripts/check-generated-untouched.ts')).toBe(false);
    expect(isGeneratorSource('packages/core/src/index.ts')).toBe(false);
    expect(isGeneratorSource('spec/vendor/peppol/rules.sch')).toBe(false);
  });
});

describe('findUnjustifiedGeneratedFiles', () => {
  const generated = [
    'packages/core/src/schema.generated.ts',
    'packages/validator/src/rules/index.generated.ts',
  ];

  it('returns nothing when no generated file is staged', () => {
    expect(findUnjustifiedGeneratedFiles(['packages/core/src/index.ts', 'README.md'])).toEqual([]);
  });

  it('flags generated files staged without a generator or spec-lock change', () => {
    expect(findUnjustifiedGeneratedFiles([...generated, 'packages/core/src/index.ts'])).toEqual(
      generated,
    );
  });

  it('accepts generated files staged together with a generator change', () => {
    expect(
      findUnjustifiedGeneratedFiles([...generated, 'scripts/codegen/generate-schema.ts']),
    ).toEqual([]);
  });

  it('accepts generated files staged together with a spec lock change', () => {
    expect(findUnjustifiedGeneratedFiles([...generated, 'spec/spec.lock.json'])).toEqual([]);
  });

  it('flags a hand-edited code-list module', () => {
    expect(
      findUnjustifiedGeneratedFiles([
        'packages/core/src/codelists/tax-category.ts',
        'packages/core/test/codelists.test.ts',
      ]),
    ).toEqual(['packages/core/src/codelists/tax-category.ts']);
  });

  it('accepts code-list modules staged together with their generator', () => {
    expect(
      findUnjustifiedGeneratedFiles([
        'packages/core/src/codelists/tax-category.ts',
        'scripts/codegen/generate-codelists.ts',
      ]),
    ).toEqual([]);
  });

  it('accepts the rule coverage data staged with one of its inputs, and nothing else with them', () => {
    const coverage = 'docs/reference/generated/rule-coverage.generated.json';

    for (const input of [
      'tools/oracle/parity-summary.json',
      'packages/validator/test/intentional-differences.ts',
      'packages/validator/src/rules/national/dk.ts',
    ]) {
      expect(findUnjustifiedGeneratedFiles([coverage, input])).toEqual([]);
    }
    expect(
      findUnjustifiedGeneratedFiles([
        coverage,
        'tools/oracle/parity-summary.json',
        'packages/core/src/schema.generated.ts',
      ]),
    ).toEqual(['packages/core/src/schema.generated.ts']);
    expect(
      findUnjustifiedGeneratedFiles([coverage, 'tools/oracle/known-oracle-differences.ts']),
    ).toEqual([coverage]);
  });

  it('accepts the rule index, which renders the coverage data, with the same inputs or the data itself', () => {
    const coverage = 'docs/reference/generated/rule-coverage.generated.json';
    const index = 'docs/reference/generated/rules-index.md';

    expect(
      findUnjustifiedGeneratedFiles([coverage, index, 'tools/oracle/parity-summary.json']),
    ).toEqual([]);
    expect(
      findUnjustifiedGeneratedFiles([index, 'packages/validator/src/rules/peppol/r-lines.ts']),
    ).toEqual([]);
    expect(findUnjustifiedGeneratedFiles([coverage, index])).toEqual([coverage]);
    expect(findUnjustifiedGeneratedFiles([index])).toEqual([index]);
    expect(
      findUnjustifiedGeneratedFiles([
        index,
        'docs/reference/generated/codelists/unit.md',
        'tools/oracle/parity-summary.json',
      ]),
    ).toEqual(['docs/reference/generated/codelists/unit.md']);
  });

  it("accepts the evaluator's character tables staged with Saxon's answers they are made from", () => {
    const tables = 'packages/validator/src/xpath/unicode.generated.ts';

    expect(findUnjustifiedGeneratedFiles([tables, 'tools/oracle/saxon-unicode.json'])).toEqual([]);
    expect(findUnjustifiedGeneratedFiles([tables])).toEqual([tables]);
    expect(findUnjustifiedGeneratedFiles([tables, 'tools/oracle/parity-summary.json'])).toEqual([
      tables,
    ]);
  });
});

describe('findUncommittedGeneratedFiles', () => {
  it('rejects a generated file that is never committed, whatever else is staged', () => {
    expect(
      findUncommittedGeneratedFiles([
        OIOUBL_RULES_PATH,
        'scripts/codegen/generate-oioubl-rules.ts',
        'spec/spec.lock.json',
      ]),
    ).toEqual([OIOUBL_RULES_PATH]);
    expect(findUnjustifiedGeneratedFiles([OIOUBL_RULES_PATH, 'spec/spec.lock.json'])).toEqual([]);
  });

  it('accepts every other file, generated or not', () => {
    expect(
      findUncommittedGeneratedFiles([
        'packages/validator/src/generated/spec-messages.generated.ts',
        'packages/validator/src/rule-table.ts',
      ]),
    ).toEqual([]);
  });
});

describe('holdsNeverCommitMark', () => {
  it('finds the mark anywhere in a text', () => {
    expect(
      holdsNeverCommitMark(`// ${NEVER_COMMIT_MARK}: never commit this file.\nexport {};`),
    ).toBe(true);
    expect(holdsNeverCommitMark(`export {};\n// ${NEVER_COMMIT_MARK}\n`)).toBe(true);
  });

  it('does not take its parts, or the licence notice, for the mark', () => {
    expect(holdsNeverCommitMark("['einvoice-ts', 'never-commit'].join(':')")).toBe(false);
    expect(holdsNeverCommitMark('never commit or publish this file')).toBe(false);
  });
});

describe('indexFilesWithMark', () => {
  let repo: string;
  const git = (...args: string[]): string =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' });

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'einvoice-guard-'));
    git('init', '--quiet');
    mkdirSync(join(repo, 'packages/validator/src/generated'), { recursive: true });
  });

  afterEach(() => {
    rmSync(repo, { force: true, recursive: true });
  });

  it('names the staged files that hold the mark, whatever they are called', () => {
    const table = `// AUTO-GENERATED\n// ${NEVER_COMMIT_MARK}: never commit.\nexport const T = {};\n// ${NEVER_COMMIT_MARK}\n`;
    writeFileSync(join(repo, `${OIOUBL_RULES_PATH}~`), table);
    writeFileSync(join(repo, 'copy of the table.txt'), table);
    writeFileSync(join(repo, 'plain.ts'), 'export {};\n');
    git('add', '--all');

    expect(
      indexFilesWithMark([`${OIOUBL_RULES_PATH}~`, 'copy of the table.txt', 'plain.ts'], repo),
    ).toEqual(['copy of the table.txt', `${OIOUBL_RULES_PATH}~`]);
    expect(indexFilesWithMark(undefined, repo)).toEqual([
      'copy of the table.txt',
      `${OIOUBL_RULES_PATH}~`,
    ]);
  });

  it('reads what is staged, not the working tree', () => {
    writeFileSync(join(repo, 'a.ts'), `// ${NEVER_COMMIT_MARK}\n`);
    git('add', 'a.ts');
    writeFileSync(join(repo, 'a.ts'), 'export {};\n');
    writeFileSync(join(repo, 'b.ts'), 'export {};\n');
    git('add', 'b.ts');
    writeFileSync(join(repo, 'b.ts'), `// ${NEVER_COMMIT_MARK}\n`);

    expect(indexFilesWithMark(['a.ts', 'b.ts'], repo)).toEqual(['a.ts']);
  });

  it('finds nothing when no file holds it, or no file is named', () => {
    writeFileSync(join(repo, 'plain.ts'), 'export {};\n');
    git('add', 'plain.ts');

    expect(indexFilesWithMark(['plain.ts'], repo)).toEqual([]);
    expect(indexFilesWithMark([], repo)).toEqual([]);
  });

  it('fails when git cannot read the directory, rather than finding nothing', () => {
    rmSync(join(repo, '.git'), { force: true, recursive: true });
    vi.stubEnv('GIT_CEILING_DIRECTORIES', tmpdir());

    expect(() => indexFilesWithMark(['plain.ts'], repo)).toThrow('not a git repository');
    vi.unstubAllEnvs();
  });

  it('finds no committed file of this repository holding it', ({ skip }) => {
    skip(!isGitCheckout(), 'needs a git checkout to read its index');
    expect(indexFilesWithMark()).toEqual([]);
  });
});

describe('indexFilesWithTableText', () => {
  // Made-up strings standing for the table's: no OIOUBL text is kept here.
  const TEST = 'count(t:made-up-element) = 1 and t:another-made-up-element';
  const CONTEXT = 't:made-up-root/t:made-up-party/t:made-up-identifier';
  const strings: TableString[] = [
    { label: 'the never-commit mark', text: NEVER_COMMIT_MARK },
    { label: 'the test of F-X001', text: TEST },
    { label: 'the context of Invoice rule 1.1 (F-X001)', text: CONTEXT },
  ];
  let repo: string;
  const git = (...args: string[]): string =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' });

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'einvoice-guard-text-'));
    git('init', '--quiet');
  });

  afterEach(() => {
    rmSync(repo, { force: true, recursive: true });
  });

  it('counts the strings each staged file holds, in a copy without the mark, a JSON dump or a snapshot', () => {
    mkdirSync(join(repo, 'tools/__snapshots__'), { recursive: true });
    writeFileSync(
      join(repo, 'rules-copy.ts'),
      `export const T = { context: '${CONTEXT}', test: '${TEST}' };\n`,
    );
    writeFileSync(
      join(repo, 'rules.json'),
      JSON.stringify({ test: TEST.replace(' and ', '\n and ') }),
    );
    writeFileSync(
      join(repo, 'tools/__snapshots__/snap.test.ts.snap'),
      `exports[\`keeps the checks 1\`] = \`\n[\n  {\n    "test": "${TEST}",\n  },\n]\n\`;\n`,
    );
    writeFileSync(join(repo, 'plain.ts'), 'export {};\n');
    git('add', '--all');

    expect(
      indexFilesWithTableText(
        ['plain.ts', 'rules-copy.ts', 'rules.json', 'tools/__snapshots__/snap.test.ts.snap'],
        strings,
        repo,
      ),
    ).toEqual([
      { count: 2, file: 'rules-copy.ts' },
      { count: 1, file: 'rules.json' },
      { count: 1, file: 'tools/__snapshots__/snap.test.ts.snap' },
    ]);
  });

  it('reads what is staged, not the working tree, and only the files it is given', () => {
    writeFileSync(join(repo, 'a.ts'), `// ${TEST}\n`);
    writeFileSync(join(repo, 'b.ts'), 'export {};\n');
    writeFileSync(join(repo, 'c.ts'), `// ${TEST}\n`);
    git('add', '--all');
    writeFileSync(join(repo, 'a.ts'), 'export {};\n');
    writeFileSync(join(repo, 'b.ts'), `// ${CONTEXT}\n`);

    expect(indexFilesWithTableText(['a.ts', 'b.ts', 'gone.ts'], strings, repo)).toEqual([
      { count: 1, file: 'a.ts' },
    ]);
    expect(indexFilesWithTableText([], strings, repo)).toEqual([]);
  });

  it('does not decode what is encoded: a base64 copy holds none of the strings', () => {
    writeFileSync(join(repo, 'table.b64'), Buffer.from(TEST).toString('base64'));
    git('add', '--all');

    expect(indexFilesWithTableText(['table.b64'], strings, repo)).toEqual([]);
  });

  it('fails when git cannot read the directory, rather than finding nothing', () => {
    rmSync(join(repo, '.git'), { force: true, recursive: true });
    vi.stubEnv('GIT_CEILING_DIRECTORIES', tmpdir());

    expect(() => indexFilesWithTableText(['plain.ts'], strings, repo)).toThrow(
      'not a git repository',
    );
    vi.unstubAllEnvs();
  });
});
