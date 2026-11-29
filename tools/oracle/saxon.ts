/**
 * Runs Saxon-HE's command-line transformer on the pinned classpath.
 */
import { spawnSync } from 'node:child_process';

/** The Java runtime and classpath Saxon runs on. */
export interface SaxonRuntime {
  /** The classpath: Saxon-HE, xmlresolver and its data jar. */
  readonly classpath: string;
  /** The Java executable. */
  readonly java: string;
}

/** What a finished process reports (injected by tests). */
export interface ProcessResult {
  /** The exit status; `null` when the process was killed or could not start. */
  readonly status: null | number;
  /** Standard error, as text. */
  readonly stderr: string;
}

/** Runs a process to completion (injected by tests). */
export type RunProcess = (command: string, args: readonly string[]) => ProcessResult;

/**
 * Runs a process synchronously.
 *
 * @param command - The executable.
 * @param args - Its arguments.
 * @returns Its status and standard error.
 */
export const runProcess: RunProcess = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stderr: `${result.stderr}${result.error?.message ?? ''}` };
};

/**
 * Runs `net.sf.saxon.Transform` with the given arguments.
 *
 * With a directory as `-s:` and `-o:`, Saxon transforms every file of the directory (not its
 * subdirectories) in one JVM, writing each result under the same name.
 *
 * @param runtime - Java and the classpath.
 * @param args - Saxon's arguments, e.g. `['-s:in', '-xsl:rules.xsl', '-o:out']`.
 * @param run - Runs the process.
 * @throws {Error} When Saxon exits with a non-zero status (any transformation failed).
 */
export function saxon(
  runtime: SaxonRuntime,
  args: readonly string[],
  run: RunProcess = runProcess,
): void {
  const { status, stderr } = runSaxon(runtime, args, run);
  if (status !== 0) {
    throw new Error(`Saxon ${args.join(' ')} exited with ${String(status)}:\n${stderr}`);
  }
}

/**
 * Runs `net.sf.saxon.Transform` and returns how it ended, for callers that handle failed
 * transformations themselves: in directory mode Saxon transforms the other files and exits with
 * status 2 when any of them failed.
 *
 * @param runtime - Java and the classpath.
 * @param args - Saxon's arguments.
 * @param run - Runs the process.
 * @returns The exit status and standard error.
 */
export function runSaxon(
  runtime: SaxonRuntime,
  args: readonly string[],
  run: RunProcess = runProcess,
): ProcessResult {
  return run(runtime.java, ['-Xss8m', '-cp', runtime.classpath, 'net.sf.saxon.Transform', ...args]);
}
