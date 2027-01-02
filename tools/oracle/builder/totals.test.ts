/**
 * Property: every document `createInvoice()` or `createCreditNote()` builds from an input that
 * states no computed amount passes the EN 16931 and Peppol calculation rules, as the library's
 * validator reads them, and every amount it computed is the exact amount rounded to the cent.
 * `schematron.test.ts` asks the official Schematron the first question.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { freshFailuresDir, propertyFailure } from './build.ts';
import { builderInput } from './domain.ts';

/** Inputs per run; `BUILDER_VERIFY_RUNS` raises it for a deeper search. */
const RUNS = Number(process.env['BUILDER_VERIFY_RUNS'] ?? '10000');

describe('the builder against the library validator', () => {
  let failures: string;
  beforeAll(() => {
    failures = freshFailuresDir('totals');
  });

  it('builds documents that pass every calculation rule', async () => {
    expect(await propertyFailure(builderInput(), RUNS, { saveTo: failures })).toBeUndefined();
  });
});
