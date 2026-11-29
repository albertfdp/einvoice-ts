/**
 * Finds a working Java runtime for the oracle.
 *
 * Java counts as present only when it actually runs: `$JAVA_HOME/bin/java -version` when
 * `JAVA_HOME` is set, otherwise `java -version` from the `PATH`, must exit with status 0 and
 * report version 17 or later (CI runs Temurin 21). Looking for the binary is not enough: macOS
 * ships a `/usr/bin/java` stub launcher that exists without any JDK installed, and only prints
 * "Unable to locate a Java Runtime" and exits non-zero, so the stub counts as no Java. Locally,
 * install a real JDK (for example `brew install --cask temurin@21`) to run the oracle.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

/** The oldest Java feature release the oracle runs on (Saxon-HE 12 needs Java 11; CI uses 21). */
export const MINIMUM_JAVA_VERSION = 17;

/** What running a command reported (injected by tests). */
export interface ProbeResult {
  /** Standard output and standard error, joined (`java -version` writes to standard error). */
  readonly output: string;
  /** The exit status; `null` when the command could not start or was killed. */
  readonly status: null | number;
}

/** Runs a command to completion (injected by tests). */
export type ProbeCommand = (command: string, args: readonly string[]) => ProbeResult;

/** The outcome of looking for Java. */
export type JavaDetection =
  | {
      /** A working Java runtime was found. */
      readonly found: true;
      /** The executable to run. */
      readonly java: string;
      /** The version it reported, e.g. `21.0.4`. */
      readonly version: string;
    }
  | {
      /** No usable Java runtime was found. */
      readonly found: false;
      /** Why, for the skip notice. */
      readonly reason: string;
    };

/**
 * Runs a command synchronously.
 *
 * @param command - The executable.
 * @param args - Its arguments.
 * @returns Its status and output.
 */
const probe: ProbeCommand = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  return {
    // stdout and stderr are null when the command could not be started at all.
    output: [result.stdout, result.stderr, result.error?.message]
      .filter((part) => typeof part === 'string')
      .join(''),
    status: result.error === undefined ? result.status : null,
  };
};

/**
 * The version `java -version` reports: the quoted version of its first line, as in
 * `openjdk version "21.0.4" 2024-07-16` or `java version "1.8.0_402"`.
 *
 * @param output - What `java -version` printed.
 * @returns The version string and its feature release (`8` for `1.8.0_402`), when found.
 */
export function parseJavaVersion(output: string): undefined | { feature: number; version: string } {
  const version = /version "([^"]+)"/.exec(output)?.[1];
  if (version === undefined) {
    return undefined;
  }
  const [first = '', second = ''] = version.split(/[.+_-]/);
  const feature = first === '1' ? Number(second) : Number(first);
  return Number.isInteger(feature) ? { feature, version } : undefined;
}

/**
 * Looks for a Java runtime the oracle can use.
 *
 * @param env - The environment (`JAVA_HOME`).
 * @param run - Runs `java -version`.
 * @returns The executable and version, or why none is usable.
 */
export function detectJava(
  env: Readonly<Record<string, string | undefined>> = process.env,
  run: ProbeCommand = probe,
): JavaDetection {
  const home = env['JAVA_HOME'];
  const candidates = [
    ...(home === undefined || home === '' ? [] : [join(home, 'bin', 'java')]),
    'java',
  ];
  const reasons: string[] = [];
  for (const java of candidates) {
    const detection = tryJava(java, run);
    if (detection.found) {
      return detection;
    }
    reasons.push(detection.reason);
  }
  return { found: false, reason: reasons.join('; ') };
}

/**
 * Runs one Java candidate.
 *
 * @param java - The executable.
 * @param run - Runs `java -version`.
 * @returns The executable and version, or why it is not usable.
 */
function tryJava(java: string, run: ProbeCommand): JavaDetection {
  const { output, status } = run(java, ['-version']);
  const firstLine = output.trim().split('\n')[0] ?? '';
  if (status !== 0) {
    return {
      found: false,
      reason: `\`${java} -version\` failed (${status === null ? 'not runnable' : `exit ${String(status)}`}${firstLine === '' ? '' : `: ${firstLine}`})`,
    };
  }
  const parsed = parseJavaVersion(output);
  if (parsed === undefined) {
    return { found: false, reason: `\`${java} -version\` reported no version: ${firstLine}` };
  }
  if (parsed.feature < MINIMUM_JAVA_VERSION) {
    return {
      found: false,
      reason: `\`${java}\` is Java ${parsed.version}; the oracle needs Java ${String(MINIMUM_JAVA_VERSION)} or later`,
    };
  }
  return { found: true, java, version: parsed.version };
}

/**
 * The Java executable, for the command-line entries: throws with the reason when there is none.
 *
 * @returns The executable.
 * @throws {Error} When no usable Java runtime is found.
 */
export function requireJava(): string {
  const detection = detectJava();
  if (!detection.found) {
    throw new Error(
      `No usable Java runtime: ${detection.reason}. Install a JDK (for example \`brew install --cask temurin@21\`) or set JAVA_HOME.`,
    );
  }
  return detection.java;
}
