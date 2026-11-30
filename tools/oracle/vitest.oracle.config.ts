import { defineProject } from 'vitest/config';

// Schematron oracle parity over the official and fixture corpus, the official OIOUBL 2.1
// Schematron on its examples, Saxon's character tables, and the XPath evaluator's conformance table through Saxon
// (`pnpm test:oracle`, CI's conformance job). Excluded from `pnpm test` and `pnpm test:coverage`: it needs Java, downloads
// the pinned jars on its first run, and says why it did not run when no usable Java is found.
// `pnpm test:oracle -u` rewrites tools/oracle/parity-summary.json and saxon-unicode.json instead of failing on them; the
// flag is read here, in the main process, and handed to the test (`inject('oracleUpdate')`).
export default defineProject({
  test: {
    hookTimeout: 900_000,
    include: [
      'oioubl-evaluator-parity.test.ts',
      'oioubl-examples.test.ts',
      'parity.test.ts',
      'saxon-unicode.test.ts',
      'xpath-conformance.test.ts',
    ],
    name: 'oracle',
    provide: { oracleUpdate: process.argv.includes('-u') || process.argv.includes('--update') },
    testTimeout: 900_000,
  },
});
