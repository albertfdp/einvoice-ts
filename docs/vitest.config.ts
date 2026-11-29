import { defineProject } from 'vitest/config';

// Runs every snippet of the documentation site (`test/snippets.test.ts`). Outside the coverage
// run on purpose: snippets exercise the libraries, and must not cover lines for the 100% gate.
export default defineProject({
  test: { name: 'docs', typecheck: { enabled: true } },
});
