/**
 * The shape of `spec/spec.lock.json` and the pure helpers around it.
 *
 * The lock is the single source of truth for *which* official spec artefacts this repository is
 * built against. Sources are pinned **by commit SHA** (branches move and tags lag), `ref` is
 * recorded for humans only, and every file carries a sha256 so `pnpm spec:fetch` can verify a
 * download instead of trusting it. Nothing under `spec/vendor` is committed or redistributed.
 */
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';

/** Absolute path of the repository root, with a trailing separator. */
export const REPO_ROOT: string = fileURLToPath(new URL('../../', import.meta.url));

/** Absolute path of the committed spec lock. */
export const SPEC_LOCK_PATH = `${REPO_ROOT}spec/spec.lock.json`;

/** Absolute path of the (gitignored) directory the fetched artefacts are written to. */
export const SPEC_VENDOR_DIR = `${REPO_ROOT}spec/vendor`;

/**
 * The spec sources, i.e. the directory names under `spec/vendor`.
 *
 * - `en16931` - CEN's EN 16931 validation artefacts (the official test corpus).
 * - `peppol-bis` - OpenPEPPOL's Peppol BIS Billing 3.0 (structure, code lists, rules, examples).
 * - `ubl-2.1` - the OASIS UBL 2.1 XML schemas.
 */
export const SPEC_SOURCES = ['en16931', 'peppol-bis', 'ubl-2.1'] as const;

/** Name of a spec source, i.e. a directory under `spec/vendor`. */
export type SpecSource = (typeof SPEC_SOURCES)[number];

/** One fetched artefact: its source-relative path and the sha256 of its bytes. */
export interface SpecLockFile {
  /** Path inside the source, `/`-separated (e.g. `structure/codelist/eas.xml`). */
  readonly path: string;
  /** Lowercase hex sha256 of the file's bytes. */
  readonly sha256: string;
}

/** Fields shared by every kind of source. */
interface SpecLockSourceBase {
  /** Every artefact of the source, sorted by path. */
  readonly files: readonly SpecLockFile[];
  /** The upstream licence or terms of use, for the record. */
  readonly license: string;
  /** Human-readable name of the source. */
  readonly title: string;
  /** Upstream release this pin corresponds to (e.g. `3.0.21`). */
  readonly version: string;
}

/** What kind of ref a commit was resolved from; branches and tags may share a name. */
export type GitHubRefType = 'branch' | 'commit' | 'tag';

/**
 * How the nightly drift check finds upstream's newest release. Upstream names each release tag
 * after its version, so the lock records the naming rule rather than one name.
 */
export interface DriftRef {
  /** Regular expression every release ref's name matches; the highest by its numbers wins. */
  readonly pattern: string;
  /** Whether upstream publishes its releases as branches or as tags. */
  readonly refType: 'branch' | 'tag';
}

/** A source pinned to a commit of a GitHub repository. */
export interface GitHubSpecLockSource extends SpecLockSourceBase {
  /** The pinned commit SHA - the actual pin. */
  readonly commit: string;
  /**
   * How the nightly drift check finds the newest upstream release to compare against. Without
   * it the drift check re-resolves {@link ref}, which still reports a pin that moved.
   */
  readonly driftRef?: DriftRef;
  /** Path globs selecting the artefacts to fetch out of the repository tree. */
  readonly include: readonly string[];
  /** Discriminant. */
  readonly kind: 'github';
  /** Branch, tag or commit the pin was resolved from - information only. */
  readonly ref: string;
  /**
   * How to resolve {@link ref}: `ConnectingEurope/eInvoicing-EN16931` has a branch *and* a tag
   * named `validation-1.3.16`, and they point at different commits.
   */
  readonly refType: GitHubRefType;
  /** `owner/repo` on github.com. */
  readonly repo: string;
}

/** A source pinned to an immutable release directory served over HTTP. */
export interface HttpSpecLockSource extends SpecLockSourceBase {
  /** Absolute URL the file paths are resolved against, with a trailing slash. */
  readonly baseUrl: string;
  /** Files the artefact set is closed over (`xsd:import`/`xsd:include` are followed from here). */
  readonly entryPoints: readonly string[];
  /** Discriminant. */
  readonly kind: 'http';
  /** Name of the immutable upstream release directory - information only. */
  readonly ref: string;
}

/** A pinned spec source. */
export type SpecLockSource = GitHubSpecLockSource | HttpSpecLockSource;

/** The parsed contents of `spec/spec.lock.json`. */
export interface SpecLock {
  /** Format version of the lock itself; bumped when the schema below changes. */
  readonly lockfileVersion: 2;
  /** One entry per {@link SpecSource}. */
  readonly sources: Readonly<Record<SpecSource, SpecLockSource>>;
}

/** Which files an update would add, change or remove, each list sorted by path. */
export interface SpecFileDiff {
  /** Paths present after the update only. */
  readonly added: readonly string[];
  /** Paths present before and after, with different contents. */
  readonly changed: readonly string[];
  /** Paths present before the update only. */
  readonly removed: readonly string[];
}

/** The only lock format this repository understands. */
const LOCKFILE_VERSION = 2;

/**
 * Compares two artefact lists by path and sha256.
 *
 * @param before - The artefacts currently in the lock.
 * @param after - The artefacts a re-resolution produced.
 * @returns The added, changed and removed paths.
 * @example
 * ```ts
 * diffLockFiles([{ path: 'a', sha256: '1' }], [{ path: 'a', sha256: '2' }]);
 * // { added: [], changed: ['a'], removed: [] }
 * ```
 */
export function diffLockFiles(
  before: readonly SpecLockFile[],
  after: readonly SpecLockFile[],
): SpecFileDiff {
  const previous = new Map(before.map((file) => [file.path, file.sha256]));
  const next = new Map(after.map((file) => [file.path, file.sha256]));

  const added: string[] = [];
  const changed: string[] = [];
  for (const [path, sha256] of next) {
    const other = previous.get(path);
    if (other === undefined) {
      added.push(path);
    } else if (other !== sha256) {
      changed.push(path);
    }
  }

  const removed = [...previous.keys()].filter((path) => !next.has(path));

  return { added, changed, removed };
}

/**
 * Renders a {@link SpecFileDiff} as one `+`/`~`/`-` prefixed line per file.
 *
 * @param diff - The diff to render.
 * @returns One line per changed file; empty when nothing changed.
 * @example
 * ```ts
 * describeFileDiff({ added: ['a'], changed: [], removed: [] }); // ['+ a']
 * ```
 */
export function describeFileDiff(diff: SpecFileDiff): string[] {
  return [
    ...diff.added.map((path) => `+ ${path}`),
    ...diff.changed.map((path) => `~ ${path}`),
    ...diff.removed.map((path) => `- ${path}`),
  ];
}

/**
 * Serializes a lock exactly the way it is committed: JSON, formatted with the repository's
 * prettier configuration so `pnpm lint` never has anything to say about it.
 *
 * @param lock - The lock to serialize.
 * @returns The file contents, newline-terminated.
 * @example
 * ```ts
 * await writeFile(SPEC_LOCK_PATH, await formatSpecLock(lock), 'utf8');
 * ```
 */
export async function formatSpecLock(lock: SpecLock): Promise<string> {
  const options = await resolveConfig(SPEC_LOCK_PATH);
  return format(JSON.stringify(lock), { ...options, filepath: SPEC_LOCK_PATH });
}

/**
 * Reads and parses the spec lock.
 *
 * @param path - Absolute path of the lock; defaults to the committed {@link SPEC_LOCK_PATH}.
 * @returns The parsed lock.
 * @throws {Error} When the lock is missing or was written in an unsupported format.
 * @example
 * ```ts
 * const { sources } = readSpecLock();
 * console.log(sources['peppol-bis'].version); // '3.0.21'
 * ```
 */
export function readSpecLock(path: string = SPEC_LOCK_PATH): SpecLock {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new Error(
      `Spec lock not found at ${path}. It is committed: restore it with \`git checkout spec/spec.lock.json\`.`,
    );
  }

  // The file is data from disk: its `lockfileVersion` is whatever was written, not necessarily 2.
  const lock = JSON.parse(text) as Omit<SpecLock, 'lockfileVersion'> & { lockfileVersion: number };
  if (lock.lockfileVersion !== LOCKFILE_VERSION) {
    throw new Error(
      `Unsupported spec lock format (lockfileVersion ${String(lock.lockfileVersion)}) at ${path}; expected ${String(LOCKFILE_VERSION)}.`,
    );
  }
  return { ...lock, lockfileVersion: LOCKFILE_VERSION };
}

/**
 * Writes the spec lock, formatted the way {@link formatSpecLock} defines.
 *
 * @param lock - The lock to write.
 * @param path - Absolute path to write to; defaults to the committed {@link SPEC_LOCK_PATH}.
 * @returns Nothing.
 * @example
 * ```ts
 * await writeSpecLock({ ...lock, lockfileVersion: 2 });
 * ```
 */
export async function writeSpecLock(lock: SpecLock, path: string = SPEC_LOCK_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, await formatSpecLock(lock), 'utf8');
}
