/**
 * Replays one saved input of the builder verification: builds it, prints the totals and VAT
 * breakdown the builder computed, and every problem the property finds. With `--schematron` it
 * also runs the official Schematron on the built document.
 *
 * `pnpm exec tsx tools/oracle/builder/replay.ts <file.input.json> [--schematron]`
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { BuilderInput } from './domain.ts';

import { build, buildXml, problemsOf } from './build.ts';

/**
 * What a replay prints, without the Schematron.
 *
 * @param drawn - The saved input.
 * @returns The lines.
 */
export function replayReport(drawn: BuilderInput): string[] {
  const document = build(drawn);
  const problems = problemsOf(drawn);
  return [
    `${drawn.kind}: legalMonetaryTotal ${JSON.stringify(document.legalMonetaryTotal)}`,
    ...document.taxTotal.flatMap((total) =>
      (total.taxSubtotal ?? []).map(
        (subtotal) =>
          `  ${subtotal.taxCategory.id} ${subtotal.taxCategory.percent ?? '-'}: taxable ${subtotal.taxableAmount.value}, tax ${subtotal.taxAmount.value}`,
      ),
    ),
    `taxTotal[0].taxAmount ${document.taxTotal[0]?.taxAmount.value ?? '-'}`,
    problems.length === 0 ? 'The library validator and centFailures() find nothing.' : 'Problems:',
    ...problems.map((line) => `  ${line}`),
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const file = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
  if (file === undefined) {
    throw new Error('Usage: replay.ts <file.input.json> [--schematron]');
  }
  const drawn = JSON.parse(readFileSync(file, 'utf8')) as BuilderInput;
  console.log(replayReport(drawn).join('\n'));
  if (process.argv.includes('--schematron')) {
    const { requireJava } = await import('../java.ts');
    const { prepareOracle } = await import('../compile.ts');
    const { runSchematron } = await import('../run.ts');
    const { isCalculationRule } = await import('./domain.ts');
    const { runtime, stylesheets } = await prepareOracle(requireJava());
    const documents = [{ name: file, xml: buildXml(drawn) }];
    for (const stylesheet of [stylesheets.cen, stylesheets.peppol]) {
      const outcome = runSchematron(documents, stylesheet, runtime).get(file);
      const lines =
        outcome === undefined || 'error' in outcome
          ? [`error: ${outcome?.error ?? 'no outcome'}`]
          : outcome.asserts
              .filter((failed) => isCalculationRule(failed.id))
              .map((failed) => `${failed.id} at ${failed.location.replaceAll(/Q\{[^}]*\}/g, '')}`);
      console.log(
        `Schematron ${stylesheet.source}: ${lines.length === 0 ? 'no calculation assert fails' : ''}`,
      );
      for (const line of lines) {
        console.log(`  ${line}`);
      }
    }
  }
}
