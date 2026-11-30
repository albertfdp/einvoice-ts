/**
 * Pure helpers behind the coverage non-vacuity guard (`scripts/check-coverage.ts`).
 *
 * The 100% per-file thresholds only check the files a coverage report lists. A report that lists
 * none - which is what vitest 5 produces when `--project` filters are combined with `--coverage` -
 * makes every threshold pass, so the gate says nothing. The guard reads the `json-summary`
 * report (`coverage/coverage-summary.json`) and fails when it counted no lines or lists fewer files
 * than the library has source files under the coverage `include`.
 */
import { UNCOMMITTED_GENERATED_FILES } from './generated-paths.ts';

/** The counters of one file, or of the whole report, in a `json-summary` report. */
interface CoverageCounters {
  readonly lines?: { readonly total?: unknown };
}

/**
 * Whether a `/`-separated repository path is a library source file the coverage gate measures:
 * `packages/<name>/src/**\/*.ts`, without the declaration files, the type tests, the generated
 * type-only modules and the generated files that are never committed, which `vitest.config.ts`
 * excludes.
 *
 * @param path - Path relative to the repository root, `/`-separated.
 * @returns `true` for files the coverage report must list.
 * @example
 * ```ts
 * isCoveredSourceFile('packages/core/src/decimal.ts'); // true
 * isCoveredSourceFile('packages/core/src/model/common.types.generated.ts'); // false
 * ```
 */
export function isCoveredSourceFile(path: string): boolean {
  return (
    /^packages\/[^/]+\/src\/.+\.ts$/.test(path) &&
    !path.endsWith('.d.ts') &&
    !path.endsWith('.test-d.ts') &&
    !path.endsWith('.types.generated.ts') &&
    !UNCOMMITTED_GENERATED_FILES.includes(path)
  );
}

/**
 * What is wrong with a coverage summary, as messages; none when it really measured the library.
 *
 * @param summary - The parsed `coverage-summary.json`: a `total` entry plus one entry per file.
 * @param sourceFiles - The library source files the report must list, relative to the repository
 *   root.
 * @returns One message per problem, in a stable order; empty when the report is not vacuous.
 * @example
 * ```ts
 * coverageSummaryProblems({ total: { lines: { total: 0 } } }, ['packages/core/src/index.ts']);
 * // ['The coverage report counted no lines: ...', 'The coverage report lists 0 files ...']
 * ```
 */
export function coverageSummaryProblems(
  summary: unknown,
  sourceFiles: readonly string[],
): string[] {
  const entries =
    typeof summary === 'object' && summary !== null
      ? (summary as Readonly<Record<string, CoverageCounters | undefined>>)
      : {};
  const problems: string[] = [];
  const lines = entries['total']?.lines?.total;
  if (typeof lines !== 'number' || lines <= 0) {
    problems.push(
      'The coverage report counted no lines: the per-file thresholds had nothing to check. Run the gate as `pnpm test:coverage`, which selects its projects in vitest.coverage.config.ts; `--project` filters empty the report.',
    );
  }
  const files = Object.keys(entries).filter((key) => key !== 'total').length;
  if (files < sourceFiles.length) {
    problems.push(
      `The coverage report lists ${String(files)} files, but the library has ${String(sourceFiles.length)} source files under the coverage include (packages/*/src).`,
    );
  }
  return problems;
}
