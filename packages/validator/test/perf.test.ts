/**
 * Performance smoke test, informational: how long `validate()` takes on the official base
 * invoice. Vitest 5 no longer ships the tinybench-backed `bench()` and tinybench is not a
 * dependency of this repository, so the measurement is a plain `performance.now()` loop; the
 * budget is deliberately loose (the design targets < 1 ms per typical invoice once every rule
 * is in) and only guards against a gross regression.
 */
import { describe, expect, it } from 'vitest';

import { validate } from '../src/index.ts';
import { baseInvoice } from './fixtures/builders.ts';

const ITERATIONS = 200;
const SOFT_BUDGET_MS = 5;

describe('performance smoke', () => {
  it(`validates the base invoice in under ${String(SOFT_BUDGET_MS)} ms (soft budget)`, () => {
    const documents = Array.from({ length: ITERATIONS }, () => baseInvoice());
    validate(documents[0]!);

    const start = performance.now();
    for (const document of documents) {
      validate(document);
    }
    const perDocument = (performance.now() - start) / ITERATIONS;
    console.info(
      `validate(baseInvoice()): ${perDocument.toFixed(3)} ms per document (${String(ITERATIONS)} runs)`,
    );

    expect(perDocument).toBeLessThan(SOFT_BUDGET_MS);
  });
});
