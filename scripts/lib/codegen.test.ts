import { describe, expect, it } from 'vitest';

import type { Generator } from './codegen.ts';

import { generators } from '../codegen/generators.ts';
import { assertGeneratorOrder, formatGenerated, listOutputFiles, staleOutputs } from './codegen.ts';
import { DOCS_GENERATED_DIR, RULE_COVERAGE_PATH } from './generated-paths.ts';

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
  it("formats with the repository's prettier configuration, picked by file extension", async () => {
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
