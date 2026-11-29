/**
 * Property: every document `createInvoice()` or `createCreditNote()` builds from an input that
 * states no computed amount passes the EN 16931 and Peppol calculation rules, as the library's
 * validator reads them, and every amount it computed is the exact amount rounded to the cent.
 * `schematron.test.ts` asks the official Schematron the first question.
 */
import * as fc from 'fast-check';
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

  it('builds documents that pass every calculation rule', () => {
    expect(propertyFailure(builderInput(), RUNS, { saveTo: failures })).toBeUndefined();
  });

  // Finding (open): `computeTotals` counts an allowance or charge as a charge only when its
  // indicator is exactly 'true' or '1' (`isCharge` in packages/core/src/create/totals.ts), while
  // both Schematron files read the indicator after whitespace normalisation, so ' true ' is a
  // charge to them and an allowance to the builder. When the builder is fixed this test fails:
  // then delete it and add the padded spellings to `canonicalIndicator` in domain.ts.
  it.fails('builds documents that pass when an indicator has surrounding whitespace', () => {
    const padded = fc.constantFrom('true', 'false', ' true ', 'false\n', '\ttrue');
    expect(propertyFailure(builderInput(padded), 200, { cents: false })).toBeUndefined();
  });
});
