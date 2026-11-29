/**
 * Typed access to the artefacts `pnpm spec:fetch` puts under `spec/vendor`.
 *
 * Every code generator (`scripts/codegen/*`) and every test that needs an official spec file goes
 * through here, so that "the file is not there" is always the same, actionable message instead of
 * an `ENOENT` from somewhere deep inside a generator, and so that a path that is not pinned in
 * `spec/spec.lock.json` is caught rather than silently skipped.
 *
 * ```ts
 * import { listSpecFiles, readSpecFile, SPEC_VERSIONS } from '../lib/spec-files.ts';
 *
 * for (const path of listSpecFiles('peppol-bis', 'structure/codelist/*.xml')) {
 *   const xml = readSpecFile('peppol-bis', path);
 * }
 * ```
 */
import { readFileSync } from 'node:fs';

import type { SpecLock, SpecLockSource, SpecSource } from './spec-lock.ts';

import { matchesGlob } from './glob-match.ts';
import { readSpecLock, SPEC_VENDOR_DIR } from './spec-lock.ts';

/** What a spec source is pinned to, for generated-file headers and documentation. */
export interface SpecSourceInfo {
  /**
   * `owner/repo` for GitHub sources, `host/project` for GitLab archive sources, the base URL for
   * HTTP sources.
   */
  readonly origin: string;
  /** Branch, tag or release directory the pin was resolved from - information only. */
  readonly ref: string;
  /** Commit SHA for GitHub and GitLab sources, the release directory name for HTTP sources. */
  readonly revision: string;
  /** Upstream release (e.g. `3.0.21`). */
  readonly version: string;
}

/** The accessors, bound to one lock and one vendor directory. */
export interface SpecFiles {
  /** Source-relative paths of the pinned artefacts matching a glob, sorted. */
  listSpecFiles: (source: SpecSource, glob: string) => string[];
  /** UTF-8 contents of a pinned artefact. */
  readSpecFile: (source: SpecSource, path: string) => string;
  /** Absolute path of a pinned, fetched artefact. */
  specFile: (source: SpecSource, path: string) => string;
  /** What each source is pinned to. */
  versions: Readonly<Record<SpecSource, SpecSourceInfo>>;
}

/**
 * Builds the accessors over a given lock and vendor directory.
 *
 * The module-level {@link specFile}, {@link readSpecFile}, {@link listSpecFiles} and
 * {@link SPEC_VERSIONS} are this function applied to the committed lock and `spec/vendor`; the
 * parameters exist so the behaviour can be unit-tested without a fetched checkout.
 *
 * @param options - The lock to read pins from and the directory artefacts live in.
 * @param options.lock - Parsed `spec/spec.lock.json`.
 * @param options.vendorDir - Absolute path of the directory holding `<source>/<path>`.
 * @returns The accessors.
 * @example
 * ```ts
 * const files = createSpecFiles({ lock: readSpecLock(), vendorDir: SPEC_VENDOR_DIR });
 * files.listSpecFiles('peppol-bis', 'structure/codelist/*.xml');
 * ```
 */
export function createSpecFiles(options: { lock: SpecLock; vendorDir: string }): SpecFiles {
  const { lock, vendorDir } = options;

  const pinnedPaths = (source: SpecSource): string[] =>
    lock.sources[source].files.map((file) => file.path);

  const specFileOf = (source: SpecSource, path: string): string => {
    if (!pinnedPaths(source).includes(path)) {
      throw new Error(
        `Spec artefact \`${source}/${path}\` is not pinned in spec/spec.lock.json. Add a path glob to the lock and run \`pnpm spec:fetch --update\`.`,
      );
    }
    return `${vendorDir}/${source}/${path}`;
  };

  const readSpecFileOf = (source: SpecSource, path: string): string => {
    const absolute = specFileOf(source, path);
    try {
      return readFileSync(absolute, 'utf8');
    } catch {
      throw new Error(`Spec artefact \`${source}/${path}\` is missing. Run \`pnpm spec:fetch\`.`);
    }
  };

  return {
    listSpecFiles(source, glob) {
      const matches = pinnedPaths(source)
        .filter((path) => matchesGlob(path, glob))
        .sort();
      if (matches.length === 0) {
        throw new Error(
          `No spec artefact of \`${source}\` matches \`${glob}\` in spec/spec.lock.json.`,
        );
      }
      return matches;
    },

    readSpecFile: readSpecFileOf,

    specFile(source, path) {
      const absolute = specFileOf(source, path);
      // Reading proves the artefact is actually there, which is the whole point of the helper.
      readSpecFileOf(source, path);
      return absolute;
    },

    versions: Object.fromEntries(
      Object.entries(lock.sources).map(([name, source]) => [name, sourceInfo(source)]),
    ) as Record<SpecSource, SpecSourceInfo>,
  };
}

/**
 * What one source is pinned to.
 *
 * @param source - Its lock entry.
 * @returns Its origin, ref, revision and version.
 */
function sourceInfo(source: SpecLockSource): SpecSourceInfo {
  const { ref, version } = source;
  switch (source.kind) {
    case 'github': {
      return { origin: source.repo, ref, revision: source.commit, version };
    }
    case 'gitlab-archive': {
      return {
        origin: `${new URL(source.host).host}/${source.project}`,
        ref,
        revision: source.commit,
        version,
      };
    }
    default: {
      return { origin: source.baseUrl, ref, revision: ref, version };
    }
  }
}

const bound = createSpecFiles({ lock: readSpecLock(), vendorDir: SPEC_VENDOR_DIR });

/**
 * What each spec source is pinned to, read from the committed `spec/spec.lock.json`.
 *
 * @example
 * ```ts
 * SPEC_VERSIONS['peppol-bis'].version; // '3.0.22'
 * ```
 */
export const SPEC_VERSIONS: Readonly<Record<SpecSource, SpecSourceInfo>> = bound.versions;

/**
 * Absolute path of a pinned, fetched spec artefact.
 *
 * @param source - The spec source, i.e. the directory under `spec/vendor`.
 * @param path - Source-relative path of the artefact.
 * @returns The absolute path.
 * @throws {Error} When the path is not pinned in the lock, or is pinned but has not been fetched.
 * @example
 * ```ts
 * specFile('peppol-bis', 'structure/codelist/eas.xml');
 * // '/repo/spec/vendor/peppol-bis/structure/codelist/eas.xml'
 * ```
 */
export function specFile(source: SpecSource, path: string): string {
  return bound.specFile(source, path);
}

/**
 * UTF-8 contents of a pinned, fetched spec artefact.
 *
 * @param source - The spec source, i.e. the directory under `spec/vendor`.
 * @param path - Source-relative path of the artefact.
 * @returns The file's text.
 * @throws {Error} When the path is not pinned in the lock, or is pinned but has not been fetched.
 * @example
 * ```ts
 * const xml = readSpecFile('peppol-bis', 'structure/codelist/eas.xml');
 * ```
 */
export function readSpecFile(source: SpecSource, path: string): string {
  return bound.readSpecFile(source, path);
}

/**
 * Source-relative paths of the pinned artefacts of a source matching a glob, sorted.
 *
 * The list comes from the lock, not from the disk, so a generator can never quietly emit less
 * because a download was skipped.
 *
 * @param source - The spec source, i.e. the directory under `spec/vendor`.
 * @param glob - Path glob (`*` inside a segment, `**\/` across segments).
 * @returns The matching source-relative paths, sorted.
 * @throws {Error} When no pinned artefact matches.
 * @example
 * ```ts
 * listSpecFiles('peppol-bis', 'structure/codelist/*.xml'); // 17 paths
 * ```
 */
export function listSpecFiles(source: SpecSource, glob: string): string[] {
  return bound.listSpecFiles(source, glob);
}

/**
 * The provenance string generated files put in their `AUTO-GENERATED` header.
 *
 * @param source - The spec source.
 * @returns `<origin>@<revision> (<version>)`.
 * @example
 * ```ts
 * specProvenance('peppol-bis');
 * // 'OpenPEPPOL/peppol-bis-invoice-3@38d693d7...d239 (3.0.22)'
 * ```
 */
export function specProvenance(source: SpecSource): string {
  const { origin, revision, version } = SPEC_VERSIONS[source];
  return `${origin}@${revision} (${version})`;
}
