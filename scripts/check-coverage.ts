/**
 * Coverage non-vacuity guard, run right after `pnpm test:coverage` (locally and in CI's `test`
 * job): fails when `coverage/coverage-summary.json` counted no lines or lists fewer files than the
 * library has source files under the coverage `include`, so the 100% per-file thresholds cannot
 * pass by checking nothing.
 *
 * Usage: `pnpm coverage:check` (`tsx scripts/check-coverage.ts`)
 */
import { existsSync, globSync, readFileSync } from 'node:fs';

import { coverageSummaryProblems, isCoveredSourceFile } from './lib/coverage-summary.ts';

const SUMMARY = 'coverage/coverage-summary.json';

if (!existsSync(SUMMARY)) {
  console.error(`${SUMMARY} does not exist: run \`pnpm test:coverage\` first.`);
  process.exit(1);
}

const sourceFiles = globSync('packages/*/src/**/*.ts').filter(isCoveredSourceFile);
const problems = coverageSummaryProblems(JSON.parse(readFileSync(SUMMARY, 'utf8')), sourceFiles);

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(
  `Coverage report is not empty: it measured at least the ${String(sourceFiles.length)} library source files.`,
);
