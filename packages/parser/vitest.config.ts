import { defineProject } from 'vitest/config';

// Project options are not inherited from the root vitest.config.ts; type tests need this here.
// Vitest type-checks with `tsc -p <tsconfig>` from the project root, and the package's own
// tsconfig.json includes only `src`, so the type tests go through tsconfig.dev.json, which
// includes them. Errors outside this project's test files are other projects' (and
// `pnpm typecheck`'s) to report.
export default defineProject({
  test: {
    typecheck: { enabled: true, ignoreSourceErrors: true, tsconfig: '../../tsconfig.dev.json' },
  },
});
