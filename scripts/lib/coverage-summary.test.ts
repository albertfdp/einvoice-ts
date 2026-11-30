import { describe, expect, it } from 'vitest';

import { coverageSummaryProblems, isCoveredSourceFile } from './coverage-summary.ts';
import { UNCOMMITTED_GENERATED_FILES } from './generated-paths.ts';

const counters = (lines: number) => ({
  branches: { covered: 0, pct: 100, skipped: 0, total: 0 },
  functions: { covered: 0, pct: 100, skipped: 0, total: 0 },
  lines: { covered: lines, pct: 100, skipped: 0, total: lines },
  statements: { covered: lines, pct: 100, skipped: 0, total: lines },
});

const sources = ['packages/core/src/decimal.ts', 'packages/core/src/index.ts'];

describe('isCoveredSourceFile', () => {
  it('accepts the TypeScript modules under a package src, at any depth', () => {
    expect(isCoveredSourceFile('packages/core/src/decimal.ts')).toBe(true);
    expect(isCoveredSourceFile('packages/validator/src/rules/peppol/r-empty-elements.ts')).toBe(
      true,
    );
    expect(isCoveredSourceFile('packages/parser/src/generated/structural.generated.ts')).toBe(true);
  });

  it('rejects what the coverage config excludes or does not include', () => {
    expect(isCoveredSourceFile('packages/core/src/model/common.types.generated.ts')).toBe(false);
    expect(isCoveredSourceFile('packages/core/src/env.d.ts')).toBe(false);
    expect(isCoveredSourceFile('packages/core/src/index.test-d.ts')).toBe(false);
    expect(isCoveredSourceFile('packages/core/test/decimal.test.ts')).toBe(false);
    expect(isCoveredSourceFile('packages/core/vitest.config.ts')).toBe(false);
    expect(isCoveredSourceFile('scripts/lib/coverage-summary.ts')).toBe(false);
    expect(isCoveredSourceFile('apps/demo/src/main.ts')).toBe(false);
    expect(isCoveredSourceFile('packages/core/src/data.json')).toBe(false);
  });

  it('rejects the generated files that are never committed, which the coverage config excludes', () => {
    for (const path of UNCOMMITTED_GENERATED_FILES) {
      expect(isCoveredSourceFile(path)).toBe(false);
    }
    expect(UNCOMMITTED_GENERATED_FILES).toContain(
      'packages/validator/src/generated/oioubl.rules.generated.ts',
    );
  });
});

describe('coverageSummaryProblems', () => {
  it('accepts a report that counted lines in at least every source file', () => {
    const summary = {
      '/repo/packages/core/src/decimal.ts': counters(10),
      '/repo/packages/core/src/index.ts': counters(0),
      total: counters(10),
    };

    expect(coverageSummaryProblems(summary, sources)).toEqual([]);
    expect(
      coverageSummaryProblems(
        { ...summary, '/repo/packages/core/src/extra.ts': counters(1) },
        sources,
      ),
    ).toEqual([]);
  });

  it('rejects the empty report a `--project` filter produces, naming both problems', () => {
    expect(coverageSummaryProblems({ total: counters(0) }, sources)).toEqual([
      'The coverage report counted no lines: the per-file thresholds had nothing to check. Run the gate as `pnpm test:coverage`, which selects its projects in vitest.coverage.config.ts; `--project` filters empty the report.',
      'The coverage report lists 0 files, but the library has 2 source files under the coverage include (packages/*/src).',
    ]);
  });

  it('rejects a report that lists fewer files than the library has', () => {
    const summary = { '/repo/packages/core/src/decimal.ts': counters(10), total: counters(10) };

    expect(coverageSummaryProblems(summary, sources)).toEqual([
      'The coverage report lists 1 files, but the library has 2 source files under the coverage include (packages/*/src).',
    ]);
  });

  it('treats a report without a usable line total as empty', () => {
    const files = {
      '/repo/packages/core/src/decimal.ts': counters(1),
      '/repo/packages/core/src/index.ts': counters(1),
    };

    for (const summary of [
      files,
      { ...files, total: {} },
      { ...files, total: { lines: {} } },
      { ...files, total: { lines: { total: '12' } } },
    ]) {
      expect(coverageSummaryProblems(summary, sources)).toHaveLength(1);
    }
    expect(coverageSummaryProblems(null, sources)).toHaveLength(2);
    expect(coverageSummaryProblems('not a summary', [])).toHaveLength(1);
  });
});
