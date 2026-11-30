/**
 * Runs every code generator (`pnpm codegen`), or checks that the committed output still matches
 * what they produce (`pnpm codegen:check`, run by CI's lint job).
 *
 * Generators read the pinned spec artefacts, so run `pnpm spec:fetch` first. Adding a generator is
 * one import and one entry in `scripts/codegen/generators.ts`, after every generator whose output
 * it reads.
 *
 * `pnpm codegen --uncommitted` runs only the generators whose output stays out of git (the OIOUBL
 * rule table), as CI's setup does after fetching the spec.
 */
import { generators } from './codegen/generators.ts';
import { runGenerators } from './lib/codegen.ts';

try {
  await runGenerators(generators, {
    check: process.argv.includes('--check'),
    uncommitted: process.argv.includes('--uncommitted'),
  });
} catch (error) {
  console.error(`\ncodegen failed.\n\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
