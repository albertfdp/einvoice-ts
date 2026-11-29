import { defineProject } from 'vitest/config';

// The mutation suite (`pnpm test:mutation`; CI nightly and on PRs labelled `oracle-full`):
// deterministic mutations of the official examples, compared like the parity corpus. Needs Java,
// and skips with a notice without it.
export default defineProject({
  test: {
    hookTimeout: 1_800_000,
    include: ['mutation.test.ts'],
    name: 'oracle-mutation',
    testTimeout: 1_800_000,
  },
});
