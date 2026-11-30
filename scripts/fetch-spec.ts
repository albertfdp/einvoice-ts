import { randomUUID } from 'node:crypto';
/**
 * Fetches the official spec artefacts this repository is built against into `spec/vendor`,
 * exactly as pinned by `spec/spec.lock.json`. Nothing it downloads is committed or redistributed
 * (see `spec/README.md`); the lock and the generated code are ours.
 *
 * ```text
 * pnpm spec:fetch                                            download/verify what the lock pins
 * pnpm spec:fetch --source peppol-bis                        ... one source only
 * pnpm spec:fetch --update                                   re-resolve the pinned refs, rewrite the lock
 * pnpm spec:fetch --update --source peppol-bis --ref <ref>   re-pin one source to another ref
 * pnpm spec:fetch --update --source oioubl --archive <path>  re-pin an archive source to a release
 * pnpm spec:fetch --update --drift                           report what the moving refs would change
 * ```
 *
 * Verification is the point: a file already on disk is skipped when its sha256 matches the lock,
 * re-downloaded when it does not, and a download whose sha256 still does not match is a hard
 * failure. `GITHUB_TOKEN` is used when present (higher GitHub rate limits) and only ever sent to
 * GitHub hosts.
 *
 * A fetch of every source then writes the generated files that are never committed (the OIOUBL
 * rule table, #92), as `pnpm codegen --uncommitted` does: they come from these artefacts, so
 * `pnpm install` and `pnpm spec:fetch` are the whole setup of a fresh clone.
 *
 * This file is the command line only; the work lives in `scripts/lib/spec-sync.ts`, where it is
 * unit-tested against an injected {@link SpecIo}.
 */
import { appendFile } from 'node:fs/promises';

import { generators } from './codegen/generators.ts';
import { runGenerators } from './lib/codegen.ts';
import { parseFetchArgs } from './lib/spec-fetch.ts';
import { readSpecLock, SPEC_SOURCES, writeSpecLock } from './lib/spec-lock.ts';
import { createNodeSpecIo, updateSpec, verifySpec } from './lib/spec-sync.ts';

/**
 * Publishes the drift result as GitHub Actions step outputs when running inside a workflow.
 *
 * @param changed - Whether any artefact changed.
 * @param summary - The markdown report.
 * @returns Nothing.
 */
async function publishGitHubOutput(changed: boolean, summary: string): Promise<void> {
  const target = process.env['GITHUB_OUTPUT'];
  if (target === undefined || target === '') {
    return;
  }
  // Random, so that no line of the upstream-derived summary can end the multi-line value early.
  const delimiter = `EOF_${randomUUID()}`;
  await appendFile(
    target,
    `changed=${String(changed)}\nsummary<<${delimiter}\n${summary}\n${delimiter}\n`,
    'utf8',
  );
}

try {
  const options = parseFetchArgs(process.argv.slice(2));
  const lock = readSpecLock();
  const io = createNodeSpecIo();

  if (!options.update) {
    await verifySpec(lock, options, io);
    if (options.sources.length === SPEC_SOURCES.length) {
      await runGenerators(generators, { check: false, uncommitted: true });
    } else {
      console.log(
        'Fetched some sources only: run `pnpm codegen --uncommitted` to regenerate the files that are never committed.',
      );
    }
  } else {
    const result = await updateSpec(lock, options, io);

    if (options.dryRun) {
      console.log(result.changed ? 'Spec drift detected.' : 'No spec drift detected.');
      await publishGitHubOutput(result.changed, result.report);
    } else {
      await writeSpecLock(result.lock);
      console.log(
        result.changed
          ? 'Wrote spec/spec.lock.json. Review the diff, then run `pnpm codegen`.'
          : 'Wrote spec/spec.lock.json (no artefact changed).',
      );
    }
  }
} catch (error) {
  console.error(
    `\nspec:fetch failed.\n\n${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
