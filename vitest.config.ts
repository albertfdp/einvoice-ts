import { coverageConfigDefaults, defineConfig } from 'vitest/config';

import { UNCOMMITTED_GENERATED_FILES } from './scripts/lib/generated-paths.ts';

export default defineConfig({
  test: {
    coverage: {
      // Extends vitest's default excludes instead of replacing them. Vitest 5 ships an empty
      // default list and already keeps test files out, but hand-written .d.ts files matching
      // `include` would still be listed, hence the explicit `**/*.d.ts`. The generated files that
      // are never committed (the OIOUBL rule table, #92) stay out because the HTML and lcov
      // reports hold each file's source, and CI uploads them.
      exclude: [
        ...coverageConfigDefaults.exclude,
        '**/*.d.ts',
        '**/*.test-d.ts',
        '**/*.types.generated.ts',
        ...UNCOMMITTED_GENERATED_FILES,
      ],
      include: ['packages/*/src/**/*.ts'],
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      thresholds: { 100: true, perFile: true },
    },
    // Every workspace package is a project (its own vitest.config.ts applies when present);
    // `scripts` holds the dev-time scripts' unit tests, `apps/demo` the demo's pure modules and
    // `docs` runs the documentation snippets (outside the coverage `include` above, so not under
    // the 100% gate). `tools/oracle` has three: `oracle-tools` (unit tests), and `oracle` and
    // `oracle-mutation` (the Schematron runs, which need Java and run only when selected:
    // `pnpm test:oracle`, `pnpm test:mutation`). The coverage gate runs a subset of these, selected
    // in vitest.coverage.config.ts, because `--project` filters would empty the coverage report.
    projects: ['packages/*', 'scripts', 'apps/demo', 'docs', 'tools/oracle/vitest.*.config.ts'],
    // Type tests (`*.test-d.ts`) run through tsc; projects repeat this because project options
    // are not inherited from the root.
    typecheck: { enabled: true },
  },
});
