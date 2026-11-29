import { defineConfig } from 'vitest/config';

import rootConfig from './vitest.config';

// The coverage gate (`pnpm test:coverage`). It selects its projects here rather than with
// `--project` filters on the command line: with vitest 5, any `--project` filter combined with
// `--coverage` yields an empty report, and the 100% per-file thresholds then pass with no files to
// check. Only the library packages, the dev-time scripts and the oracle tooling's unit tests run;
// the demo app, the documentation snippets and the Java-backed oracle runs stay out, so they cannot
// cover library lines. `scripts/check-coverage.ts` then fails the gate when the report is empty
// anyway. The `coverage` block and the type-test setting are the root config's.
export default defineConfig({
  test: {
    ...rootConfig.test,
    projects: ['packages/*', 'scripts', 'tools/oracle/vitest.tools.config.ts'],
  },
});
