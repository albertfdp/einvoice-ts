/**
 * The oracle's pinned downloads: `oracle.lock.json` names every jar the Schematron oracle runs
 * (Saxon-HE, xmlresolver and its data jar on the classpath; the SchXslt2 archive holding
 * `transpile.xsl`), with its URL and sha256. They are downloaded once into `.cache/artifacts`
 * and verified on every use, so a changed or tampered artefact fails the run instead of silently
 * changing what the oracle says.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The directory of this tool. */
export const ORACLE_DIR = fileURLToPath(new URL('.', import.meta.url));

/** Where downloads, compiled stylesheets and cached SVRL live (gitignored, cached in CI). */
export const CACHE_DIR = join(ORACLE_DIR, '.cache');

/** The committed lock. */
export const ORACLE_LOCK_PATH = join(ORACLE_DIR, 'oracle.lock.json');

/** One pinned download. */
export interface OracleArtifact {
  /**
   * For the transpiler: the path of `transpile.xsl` inside the archive, which Java reads through
   * a `jar:` URL, so nothing is unpacked.
   */
  readonly entry?: string;
  /** Display name, e.g. `Saxon-HE`. */
  readonly name: string;
  /** `classpath` jars run Saxon; the `transpiler` archive compiles the Schematron. */
  readonly role: 'classpath' | 'transpiler';
  /** Lower-case hex sha256 of the file. */
  readonly sha256: string;
  /** Download URL; its last segment is the cached file name. */
  readonly url: string;
  /** Upstream version. */
  readonly version: string;
}

/** `oracle.lock.json`. */
export interface OracleLock {
  /** The downloads. */
  readonly artifacts: readonly OracleArtifact[];
  /** Format version of the lock. */
  readonly lockfileVersion: 1;
}

/** The downloaded, verified artefacts, as the oracle uses them. */
export interface OracleArtifacts {
  /** The Java classpath running Saxon, joined with the platform separator. */
  readonly classpath: string;
  /** A digest of every pinned sha256, for cache keys of what the artefacts produce. */
  readonly digest: string;
  /** The `jar:` URL of SchXslt2's `transpile.xsl`. */
  readonly transpiler: string;
}

/**
 * Lower-case hex sha256.
 *
 * @param data - Bytes or text.
 * @returns The digest.
 */
export function sha256(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Reads and checks a lock.
 *
 * @param text - The lock's JSON.
 * @returns The lock.
 * @throws {Error} When the lock is not version 1, or an artefact lacks a field, has a malformed
 *   sha256, or there is not exactly one transpiler with an `entry`.
 */
export function parseOracleLock(text: string): OracleLock {
  const parsed = JSON.parse(text) as { artifacts?: unknown; lockfileVersion?: unknown };
  if (parsed.lockfileVersion !== 1 || !Array.isArray(parsed.artifacts)) {
    throw new Error('oracle.lock.json: expected { "lockfileVersion": 1, "artifacts": [...] }.');
  }
  const artifacts = parsed.artifacts as Partial<Record<keyof OracleArtifact, unknown>>[];
  for (const artifact of artifacts) {
    for (const field of ['name', 'version', 'role', 'url', 'sha256'] as const) {
      const value = artifact[field];
      if (typeof value !== 'string' || value === '') {
        throw new Error(`oracle.lock.json: artefact ${JSON.stringify(artifact)} has no ${field}.`);
      }
    }
    if (typeof artifact.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(artifact.sha256)) {
      throw new Error(`oracle.lock.json: ${String(artifact.name)} has a malformed sha256.`);
    }
  }
  const transpilers = artifacts.filter((artifact) => artifact.role === 'transpiler');
  if (transpilers.length !== 1 || typeof transpilers[0]?.entry !== 'string') {
    throw new Error('oracle.lock.json: expected exactly one transpiler, with an `entry`.');
  }
  return parsed as OracleLock;
}

/**
 * Reads the committed lock.
 *
 * @param path - The lock file.
 * @returns The lock.
 */
export function readOracleLock(path: string = ORACLE_LOCK_PATH): OracleLock {
  return parseOracleLock(readFileSync(path, 'utf8'));
}

/**
 * The cached file name of an artefact: the last segment of its URL.
 *
 * @param artifact - The artefact.
 * @returns The file name.
 */
export function artifactFileName(artifact: OracleArtifact): string {
  const { pathname } = new URL(artifact.url);
  return pathname.slice(pathname.lastIndexOf('/') + 1);
}

/**
 * Downloads (when missing or not matching) and verifies every artefact of a lock.
 *
 * @param lock - The lock.
 * @param options - Where to cache, and how to download.
 * @param options.cacheDir - The cache directory; files go to `<cacheDir>/artifacts`.
 * @param options.download - Fetches a URL's bytes (injected by tests).
 * @param options.separator - The classpath separator (`:`, or `;` on Windows).
 * @returns The classpath, the transpiler URL and the lock digest.
 * @throws {Error} When a download fails or its sha256 does not match the lock.
 */
export async function ensureArtifacts(
  lock: OracleLock,
  options: {
    cacheDir?: string;
    download?: (url: string) => Promise<Uint8Array>;
    separator?: string;
  } = {},
): Promise<OracleArtifacts> {
  const {
    cacheDir = CACHE_DIR,
    download = defaultDownload,
    separator = process.platform === 'win32' ? ';' : ':',
  } = options;
  const directory = join(cacheDir, 'artifacts');
  mkdirSync(directory, { recursive: true });

  const classpath: string[] = [];
  let transpiler = '';
  for (const artifact of lock.artifacts) {
    const path = join(directory, artifactFileName(artifact));
    if (!existsSync(path) || sha256(readFileSync(path)) !== artifact.sha256) {
      const bytes = await download(artifact.url);
      const actual = sha256(bytes);
      if (actual !== artifact.sha256) {
        throw new Error(
          `${artifact.name} ${artifact.version}: sha256 ${actual} does not match oracle.lock.json (${artifact.sha256}); refusing ${artifact.url}.`,
        );
      }
      writeFileSync(path, bytes);
    }
    if (artifact.role === 'classpath') {
      classpath.push(path);
    } else {
      transpiler = `jar:${pathToFileURL(path).href}!/${artifact.entry ?? ''}`;
    }
  }

  return {
    classpath: classpath.join(separator),
    digest: sha256(lock.artifacts.map((artifact) => artifact.sha256).join('\n')),
    transpiler,
  };
}

/**
 * Fetches a URL's bytes.
 *
 * @param url - The URL.
 * @returns The bytes.
 * @throws {Error} On a non-2xx response.
 */
async function defaultDownload(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url}: ${String(response.status)} ${response.statusText}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}
