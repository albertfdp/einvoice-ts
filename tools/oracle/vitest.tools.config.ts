import { defineProject } from 'vitest/config';

// The oracle tooling's own unit tests (lock, SVRL, comparison, corpus, mutations): no Java, part of
// the regular test run. The Schematron runs are the `oracle` and `oracle-mutation` projects.
export default defineProject({
  test: {
    exclude: [
      'mutation.test.ts',
      'oioubl-evaluator-parity.test.ts',
      'oioubl-examples.test.ts',
      'parity.test.ts',
      'saxon-unicode.test.ts',
      'xpath-conformance.test.ts',
    ],
    include: ['*.test.ts'],
    name: 'oracle-tools',
  },
});
