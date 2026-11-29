import { defineConfig } from 'vitest/config';

// The builder verification (`.claude/skills/verify-builder-totals`): run it with
// `pnpm vitest run --config tools/oracle/builder/vitest.config.ts`. It sits outside the root
// projects glob, so `pnpm test`, the coverage gate and CI never run it; the Schematron half needs
// Java, as the oracle does, and reports why it did not run without it.
export default defineConfig({
  test: {
    hookTimeout: 900_000,
    include: ['*.test.ts'],
    name: 'builder-totals',
    root: import.meta.dirname,
    testTimeout: 900_000,
  },
});
