/**
 * The property of `totals.test.ts`, asked of the official Peppol BIS 3.0 Schematron (the CEN file
 * and the Peppol file, through Saxon, as `pnpm test:oracle` runs them) instead of the library's
 * validator: no failed assert of a calculation rule on any built document. This half shares no
 * arithmetic with the library, so a `Decimal` bug that the builder and the validator would both
 * make cannot pass here.
 *
 * Needs Java 17 or later and `pnpm spec:fetch`; without Java it reports that it did not run.
 */
import * as fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';

import type { PreparedOracle } from '../compile.ts';
import type { BuilderInput } from './domain.ts';

import { prepareOracle } from '../compile.ts';
import { detectJava } from '../java.ts';
import { runSchematron } from '../run.ts';
import { buildXml, freshFailuresDir, saveFailure, SEED } from './build.ts';
import { builderInput, isCalculationRule } from './domain.ts';

/** Documents per run; `BUILDER_VERIFY_SCHEMATRON_RUNS` raises it. */
const RUNS = Number(process.env['BUILDER_VERIFY_SCHEMATRON_RUNS'] ?? '400');

const java = detectJava();

/**
 * The calculation asserts the Schematron fails on built documents, one line per assert.
 *
 * @param oracle - The compiled Schematron files and Java.
 * @param inputs - The inputs to draw.
 * @param runs - How many.
 * @param saveTo - The folder each failing input and its XML are written to; none without it.
 * @returns `<input file or name>: <cen|peppol>: <rule id> (<flag>) at <location>` lines; empty
 * when every document passes.
 */
function schematronFailures(
  oracle: PreparedOracle,
  inputs: fc.Arbitrary<BuilderInput>,
  runs: number,
  saveTo?: string,
): string[] {
  const documents = fc.sample(inputs, { numRuns: runs, seed: SEED }).map((input, index) => ({
    input,
    name: `${input.kind}-${String(index + 1)}`,
    xml: buildXml(input),
  }));
  const failures: string[] = [];
  for (const stylesheet of [oracle.stylesheets.cen, oracle.stylesheets.peppol]) {
    const outcomes = runSchematron(documents, stylesheet, oracle.runtime);
    for (const document of documents) {
      const outcome = outcomes.get(document.name);
      const lines =
        outcome === undefined || 'error' in outcome
          ? [`Saxon could not evaluate it: ${outcome?.error ?? 'no outcome'}`]
          : outcome.asserts
              .filter((failed) => isCalculationRule(failed.id))
              .map(
                (failed) =>
                  `${failed.id} (${failed.flag}) at ${failed.location.replaceAll(/Q\{[^}]*\}/g, '')}`,
              );
      if (lines.length > 0) {
        const where =
          saveTo === undefined ? document.name : saveFailure(saveTo, document.name, document.input);
        failures.push(...lines.map((line) => `${where}: ${stylesheet.source}: ${line}`));
      }
    }
  }
  return failures;
}

describe('the builder against the Schematron', () => {
  if (!java.found) {
    it(`did not run: no usable Java runtime (${java.reason})`, () => {
      expect(java.found).toBe(false);
    });
    return;
  }

  let oracle: PreparedOracle;
  let saveTo: string;
  beforeAll(async () => {
    saveTo = freshFailuresDir('schematron');
    oracle = await prepareOracle(java.java);
  });

  it('builds documents that fail no calculation assert', () => {
    const failures = schematronFailures(oracle, builderInput(), RUNS, saveTo);
    // The first few say enough; every failing input is in `saveTo`.
    expect(failures.slice(0, 20), `${String(failures.length)} failed asserts`).toEqual([]);
  });

  // The same open finding as in totals.test.ts, confirmed by the Schematron: fails once fixed.
  // It saves nothing, so the failure folder holds only failures of the property itself.
  it.fails('builds documents that pass when an indicator has surrounding whitespace', () => {
    const padded = fc.constantFrom('true', 'false', ' true ', 'false\n', '\ttrue');
    expect(schematronFailures(oracle, builderInput(padded), 100)).toEqual([]);
  });
});
