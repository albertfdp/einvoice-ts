/**
 * Builds a drawn input and reads the calculation rule failures of the result, with the library's
 * own validator, and checks that every amount the builder computed is the exact amount rounded to
 * the cent: the pieces the property tests share.
 */
import type { Amount, Document, LineAllowanceCharge } from '@einvoice-ts/core';

import { createCreditNote, createInvoice, Decimal } from '@einvoice-ts/core';
import { serialize } from '@einvoice-ts/serializer';
import { validateXml } from 'einvoice-ts';
import * as fc from 'fast-check';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BuilderInput } from './domain.ts';

import { CACHE_DIR } from '../lock.ts';
import { isCalculationRule } from './domain.ts';

/**
 * The seed every property run starts from: `BUILDER_VERIFY_SEED` when set, so a failure can be
 * replayed and a fresh seed explores new inputs, and a fixed one otherwise, so two runs at the same
 * commit check the same documents.
 */
export const SEED = Number(process.env['BUILDER_VERIFY_SEED'] ?? '20261129');

/**
 * Where failing inputs are written: `totals/` for the shrunk counterexample of `totals.test.ts`,
 * `schematron/` for every document `schematron.test.ts` fails. Each test file empties its own
 * folder when it starts, so what is there comes from the last run.
 */
export const FAILURES_DIR = join(CACHE_DIR, 'builder-failures');

/**
 * Empties one test file's failure folder.
 *
 * @param part - `totals` or `schematron`.
 * @returns The folder, created.
 */
export function freshFailuresDir(part: 'schematron' | 'totals'): string {
  const directory = join(FAILURES_DIR, part);
  rmSync(directory, { force: true, recursive: true });
  mkdirSync(directory, { recursive: true });
  return directory;
}

/**
 * Writes a failing input and the XML built from it.
 *
 * @param directory - The failure folder.
 * @param name - The file name, without extension.
 * @param drawn - The input.
 * @returns The path of the `.input.json` file, for `replay.ts`.
 */
export function saveFailure(directory: string, name: string, drawn: BuilderInput): string {
  const file = join(directory, `${name}.input.json`);
  writeFileSync(file, `${JSON.stringify(drawn, null, 2)}\n`);
  writeFileSync(join(directory, `${name}.xml`), buildXml(drawn));
  return file;
}

/** Half a cent, plus room for the 10^-40 the reference divides with. */
const HALF_CENT = Decimal.from('0.005000000001');

/** Decimals the reference keeps when it divides: far more than any rounding below can see. */
const REFERENCE_SCALE = 40;

/** Divisor of a percentage. */
const HUNDRED = Decimal.from(100);

/** A charge indicator that means "charge", with the XML whitespace an `xs:boolean` strips. */
const PADDED_TRUE = /^[\t\n\r ]*true[\t\n\r ]*$/;

/**
 * The document the builder makes from an input.
 *
 * @param drawn - The input.
 * @returns The built document.
 */
export function build(drawn: BuilderInput): Document {
  return drawn.kind === 'Invoice' ? createInvoice(drawn.input) : createCreditNote(drawn.input);
}

/**
 * The document the builder makes from an input, as XML.
 *
 * @param drawn - The input.
 * @returns The serialized document.
 */
export function buildXml(drawn: BuilderInput): string {
  return serialize(build(drawn));
}

/**
 * The amounts of a built document that are not the exact amount rounded to the nearest cent: each
 * line net amount (BT-131: quantity x price / base quantity, plus line charges, minus line
 * allowances), each allowance or charge amount computed from a percentage (BT-92, BT-99, BT-136,
 * BT-141: base x percentage / 100), and each VAT category tax amount (BT-117: taxable amount x
 * rate / 100). The Schematron tolerates far more (0.02 for the first two, 1 for the last), so a
 * builder that rounds to the wrong cent passes it; this is what catches that.
 *
 * Only for inputs of `builderInput()`, which state none of these amounts.
 *
 * @param document - The built document.
 * @returns One line per amount off by more than half a cent.
 */
export function centFailures(document: Document): string[] {
  const failures: string[] = [];
  const check = (what: string, stated: Amount, exact: Decimal) => {
    if (Decimal.from(stated.value).sub(exact).abs().gt(HALF_CENT)) {
      failures.push(`${what} is ${stated.value}, exactly ${exact.toString()}`);
    }
  };
  const percentOf = (charge: Pick<LineAllowanceCharge, 'baseAmount' | 'multiplierFactorNumeric'>) =>
    charge.baseAmount === undefined || charge.multiplierFactorNumeric === undefined
      ? undefined
      : Decimal.from(charge.baseAmount.value)
          .mul(Decimal.from(charge.multiplierFactorNumeric))
          .div(HUNDRED, REFERENCE_SCALE);
  const lines = document.kind === 'Invoice' ? document.invoiceLine : document.creditNoteLine;
  for (const line of lines) {
    const quantity = 'invoicedQuantity' in line ? line.invoicedQuantity : line.creditedQuantity;
    const base = Decimal.from(line.price.baseQuantity?.value ?? '1');
    let exact = Decimal.from(quantity.value)
      .mul(Decimal.from(line.price.priceAmount.value))
      .div(base, REFERENCE_SCALE);
    for (const [index, charge] of (line.allowanceCharge ?? []).entries()) {
      const computed = percentOf(charge);
      if (computed !== undefined) {
        check(`line ${line.id} allowance or charge ${String(index + 1)}`, charge.amount, computed);
      }
      const amount = Decimal.from(charge.amount.value);
      exact = PADDED_TRUE.test(charge.chargeIndicator) ? exact.add(amount) : exact.sub(amount);
    }
    check(`line ${line.id} net amount`, line.lineExtensionAmount, exact);
  }
  for (const [index, charge] of (document.allowanceCharge ?? []).entries()) {
    const computed = percentOf(charge);
    if (computed !== undefined) {
      check(`document allowance or charge ${String(index + 1)}`, charge.amount, computed);
    }
  }
  for (const [index, subtotal] of (document.taxTotal[0]?.taxSubtotal ?? []).entries()) {
    const { percent } = subtotal.taxCategory;
    const exact =
      percent === undefined
        ? Decimal.ZERO
        : Decimal.from(subtotal.taxableAmount.value)
            .mul(Decimal.from(percent))
            .div(HUNDRED, REFERENCE_SCALE);
    check(`VAT breakdown ${String(index + 1)} tax amount`, subtotal.taxAmount, exact);
  }
  return failures;
}

/**
 * What the library's validator (EN 16931 and Peppol, as `validateXml()` resolves them for a
 * Peppol document) reports against the calculation rules.
 *
 * @param xml - The built document.
 * @returns One line per failure: rule id, where, what the rule expected, and its message.
 */
export function calculationFailures(xml: string): string[] {
  return validateXml(xml)
    .issues.filter((issue) => isCalculationRule(issue.id))
    .map((issue) => {
      const expected =
        issue.data?.['expected'] === undefined ? '' : ` (expected ${issue.data['expected']})`;
      return `${issue.id} at ${issue.pathString}${expected}: ${issue.message}`;
    });
}

/**
 * Everything the property finds wrong with one input: the calculation rules the library's
 * validator fails, then the computed amounts {@link centFailures} rejects.
 *
 * @param drawn - The input.
 * @returns One line per problem; empty when the input builds a passing document.
 */
export function problemsOf(drawn: BuilderInput): string[] {
  const document = build(drawn);
  return [...calculationFailures(serialize(document)), ...centFailures(document)];
}

/**
 * Runs the property over drawn inputs and describes the smallest failing one: its problems, the
 * file it was saved to and how to replay it.
 *
 * @param inputs - The inputs to draw.
 * @param numRuns - How many.
 * @param options - Where to save a failure.
 * @param options.saveTo - The folder the shrunk input is written to; nothing is written without it.
 * @returns The report, or `undefined` when every input passes.
 * @throws {Error} When the search fails without an input that fails.
 */
export async function propertyFailure(
  inputs: fc.Arbitrary<BuilderInput>,
  numRuns: number,
  options: { saveTo?: string } = {},
): Promise<string | undefined> {
  const { saveTo } = options;
  const path = process.env['BUILDER_VERIFY_PATH'];
  // In place of the default reporter, which would throw its own report of a failure.
  const reported: fc.RunDetails<[BuilderInput]>[] = [];
  await fc.assert(
    fc.property(inputs, (drawn) => problemsOf(drawn).length === 0),
    {
      noDefaultPlugins: true,
      numRuns,
      plugins: [() => ({ onAllRunsComplete: (details) => void reported.push(details) })],
      seed: SEED,
      ...(path === undefined ? {} : { path }),
    },
  );
  const [details] = reported;
  if (details?.failed === false) {
    return undefined;
  }
  const drawn = details?.counterexample?.[0];
  if (details === undefined || drawn === undefined) {
    throw new Error('The search ended without a verdict on the inputs.', {
      cause: details?.errorInstance,
    });
  }
  const saved = saveTo === undefined ? undefined : saveFailure(saveTo, 'counterexample', drawn);
  return [
    `The built ${drawn.kind} fails (input shrunk ${String(details.numShrinks)} times):`,
    ...problemsOf(drawn).map((line) => `  ${line}`),
    ...(saved === undefined
      ? [`Input: ${JSON.stringify(drawn)}`]
      : [`Input: ${saved}`, `Replay: pnpm exec tsx tools/oracle/builder/replay.ts ${saved}`]),
    `Rerun this search: BUILDER_VERIFY_SEED=${String(details.seed)} BUILDER_VERIFY_PATH=${details.counterexamplePath ?? ''}`,
  ].join('\n');
}
