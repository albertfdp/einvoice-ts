/**
 * Keeps the text of the OIOUBL rule table (#92) out of what CI publishes. Its licence is open and
 * this repository is public, so no artifact, report or job log may hold the table's tests and
 * messages.
 *
 * ```text
 * pnpm exec tsx scripts/table-text.ts scan <file or directory>...   fail when a file holds its text
 * pnpm exec tsx scripts/table-text.ts run -- <command> [<arg>...]   run a command, withholding each
 *                                                                   output line holding its text
 * ```
 *
 * `scan` reads every file below each path, a gzipped tarball unpacked; a path that does not exist
 * covers nothing. `run` exits with the command's status, or 1 when it withheld a line. Neither
 * ever prints the text: a hit is named by file and by the ids of the checks whose strings it
 * holds. Both need the table on disk (`pnpm spec:fetch` writes it); before it exists, `scan`
 * fails, and `run` holds the command's output until it exits, then filters it.
 *
 * This file is the command line only; the work lives in `scripts/lib/table-text.ts`.
 */
import { spawn } from 'node:child_process';

import type { TableString } from './lib/table-text.ts';

import { NEVER_COMMIT_MARK } from './lib/generated-paths.ts';
import { lineFilter, loadTableStrings, scanFiles } from './lib/table-text.ts';

/**
 * Fails when a file below the paths holds the table's text.
 *
 * @param paths - Files and directories.
 * @returns The exit status.
 */
async function scan(paths: readonly string[]): Promise<number> {
  const strings = await loadTableStrings();
  if (strings === undefined) {
    console.error(
      'table-text: there is no OIOUBL rule table to look for. Run `pnpm spec:fetch` (or `pnpm codegen --uncommitted`) first.',
    );
    return 2;
  }
  let files = 0;
  const hits = await scanFiles(paths, strings, () => {
    files += 1;
  });
  for (const { file, labels } of hits) {
    const shown = labels.slice(0, 5).join(', ');
    const more = labels.length > 5 ? `, and ${String(labels.length - 5)} more` : '';
    console.error(
      `${file}: ${String(labels.length)} string(s) of the OIOUBL rule table (${shown}${more})`,
    );
  }
  if (hits.length > 0) {
    console.error(
      `\ntable-text: ${String(hits.length)} of ${String(files)} file(s) under ${paths.join(', ')} hold text of the OIOUBL rule table, which must not be published (#92).`,
    );
    return 1;
  }
  console.log(
    `table-text: ${String(files)} file(s) under ${paths.join(', ')} scanned, none holds text of the OIOUBL rule table.`,
  );
  return 0;
}

/**
 * Runs a command, passing its output through and withholding each line that holds the table's
 * text.
 *
 * @param command - The command and its arguments.
 * @returns The exit status.
 */
async function run(command: readonly string[]): Promise<number> {
  const [program, ...args] = command;
  if (program === undefined) {
    console.error('table-text: `run` needs a command after `--`.');
    return 2;
  }
  const loaded = await loadTableStrings();
  const held: { chunk: string; stream: 'stderr' | 'stdout' }[] = [];
  const filters = (strings: readonly TableString[]) => ({
    stderr: lineFilter(strings, (text) => process.stderr.write(text)),
    stdout: lineFilter(strings, (text) => process.stdout.write(text)),
  });
  // Without the table yet (the command may write it), the output waits for the end.
  const live = loaded === undefined ? undefined : filters(loaded);
  const child = spawn(program, args, { stdio: ['inherit', 'pipe', 'pipe'] });
  for (const stream of ['stdout', 'stderr'] as const) {
    child[stream].setEncoding('utf8');
    child[stream].on('data', (chunk: string) => {
      if (live === undefined) {
        held.push({ chunk, stream });
      } else {
        live[stream].push(chunk);
      }
    });
  }
  const status = await new Promise<number>((resolve) => {
    child.on('error', (error) => {
      console.error(`table-text: could not run ${program}: ${error.message}`);
      resolve(127);
    });
    child.on('close', (code) => {
      resolve(code ?? 1);
    });
  });
  const strings = loaded ??
    (await loadTableStrings()) ?? [{ label: 'the never-commit mark', text: NEVER_COMMIT_MARK }];
  const output = live ?? filters(strings);
  for (const { chunk, stream } of held) {
    output[stream].push(chunk);
  }
  output.stdout.end();
  output.stderr.end();
  const withheld = output.stdout.withheld + output.stderr.withheld;
  if (withheld > 0) {
    console.error(
      `\ntable-text: withheld ${String(withheld)} line(s) of \`${command.join(' ')}\` holding text of the OIOUBL rule table (#92). Run it locally to read them.`,
    );
    return status === 0 ? 1 : status;
  }
  return status;
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === 'scan' && rest.length > 0) {
  process.exitCode = await scan(rest);
} else if (mode === 'run' && rest[0] === '--') {
  process.exitCode = await run(rest.slice(1));
} else {
  console.error(
    'Usage: tsx scripts/table-text.ts scan <file or directory>...\n       tsx scripts/table-text.ts run -- <command> [<arg>...]',
  );
  process.exitCode = 2;
}
