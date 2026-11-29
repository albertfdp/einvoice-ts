/**
 * Pure helpers behind the spec fetcher: command-line parsing, hashing, request headers, retry
 * policy, turning a GitHub tree listing into the file list of a source, and walking the
 * `xsd:import`/`xsd:include` graph of the OASIS UBL schemas. Everything that touches the network
 * or the file system lives in `spec-sync.ts`, so all of the decision-making below is
 * unit-testable on its own.
 */
import { createHash } from 'node:crypto';

import type { GitHubRefType, SpecSource } from './spec-lock.ts';

import { matchesAnyGlob, matchesGlob } from './glob-match.ts';
import { SPEC_SOURCES } from './spec-lock.ts';

/** The values `--ref-type` accepts. */
const REF_TYPES = ['branch', 'commit', 'tag'] as const;

/**
 * The only hosts `GITHUB_TOKEN` is ever sent to. The OASIS schemas come from
 * `docs.oasis-open.org`, and leaking a token (a developer's PAT, or the workflow token of the
 * nightly drift run) to a third party because it happens to be in the environment is not a
 * trade-off worth making for a public download.
 */
const GITHUB_HOSTS: readonly string[] = ['api.github.com', 'raw.githubusercontent.com'];

/** Identifies this fetcher in upstream logs. */
const USER_AGENT = 'einvoice-ts-spec-fetch';

/** What a `fetch-spec` invocation should do. */
export interface FetchSpecOptions {
  /**
   * Release archive to re-pin the single selected archive source to (its path in the repository);
   * `undefined` keeps the lock's archive.
   */
  readonly archive: string | undefined;
  /** Resolve each source's `driftRef` instead of its pinned `ref`; always implies `dryRun`. */
  readonly drift: boolean;
  /** Report what an update would change without writing anything. */
  readonly dryRun: boolean;
  /** Ref to re-pin the single selected source to; `undefined` keeps the lock's `ref`. */
  readonly ref: string | undefined;
  /** How to resolve {@link ref}; `undefined` keeps the lock's `refType`. */
  readonly refType: GitHubRefType | undefined;
  /** Sources to act on, in {@link SPEC_SOURCES} order. */
  readonly sources: readonly SpecSource[];
  /** Re-resolve refs to commits and rewrite the lock, instead of fetching what it already pins. */
  readonly update: boolean;
}

/** One entry of the GitHub Trees API response, narrowed to what the fetcher reads. */
export interface TreeEntry {
  /** Path inside the repository, `/`-separated. */
  readonly path: string;
  /** `blob` for files, `tree` for directories, `commit` for submodules. */
  readonly type: string;
}

const SCHEMA_LOCATION = /schemaLocation\s*=\s*"([^"]+)"/g;
const PEPPOL_RELEASE = /(?:release|hotfix)\s+(\d+\.\d+\.\d+)/u;
const CEN_VALIDATION_TAG = /^validation-(\d+\.\d+\.\d+)$/;

/**
 * Whether a source name is one of the {@link SPEC_SOURCES}.
 *
 * @param value - Candidate source name.
 * @returns `true` when the value names a spec source.
 */
function isSpecSource(value: string): value is SpecSource {
  return (SPEC_SOURCES as readonly string[]).includes(value);
}

/**
 * Whether a string is one of the three {@link REF_TYPES}.
 *
 * @param value - Candidate ref type.
 * @returns `true` when the value names a ref type.
 */
function isRefType(value: string): value is GitHubRefType {
  return (REF_TYPES as readonly string[]).includes(value);
}

/**
 * Parses the `fetch-spec` command line.
 *
 * ```text
 * fetch-spec [--source <name>]...                        verify/download what the lock pins
 * fetch-spec --update [--source <name> --ref <ref>
 *                      [--ref-type branch|tag|commit]]   re-resolve, refetch and rewrite the lock
 * fetch-spec --update --source <name> --archive <path>   re-pin an archive source to another release
 * fetch-spec --update --drift [--dry-run]                 same, against each source's driftRef
 * ```
 *
 * @param argv - Arguments after the script name (i.e. `process.argv.slice(2)`).
 * @returns The normalized options.
 * @throws {Error} When an option is unknown, misses its value or contradicts another one.
 * @example
 * ```ts
 * parseFetchArgs(['--update', '--source', 'peppol-bis', '--ref', '2026-Q4-DEV']);
 * // { archive: undefined, drift: false, dryRun: false, ref: '2026-Q4-DEV', ...
 * //   sources: ['peppol-bis'], update: true }
 * ```
 */
export function parseFetchArgs(argv: readonly string[]): FetchSpecOptions {
  const selected = new Set<SpecSource>();
  let archive: string | undefined;
  let drift = false;
  let dryRun = false;
  let ref: string | undefined;
  let refType: GitHubRefType | undefined;
  let update = false;

  /**
   * Reads the value of `--name value` or `--name=value`.
   *
   * @param name - Flag name, without the leading dashes.
   * @param inline - The `=value` part when the flag was written as `--name=value`.
   * @param index - Index of the flag in `argv`.
   * @returns The value and the index to continue parsing at.
   */
  const takeValue = (name: string, inline: string | undefined, index: number): [string, number] => {
    const value = inline ?? argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`Option \`--${name}\` needs a value.`);
    }
    return [value, inline === undefined ? index + 1 : index];
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    const separator = argument.indexOf('=');
    const name = separator === -1 ? argument : argument.slice(0, separator);
    const inline = separator === -1 ? undefined : argument.slice(separator + 1);

    switch (name) {
      case '--archive': {
        [archive, index] = takeValue('archive', inline, index);
        break;
      }
      case '--drift': {
        drift = true;
        break;
      }
      case '--dry-run': {
        dryRun = true;
        break;
      }
      case '--ref': {
        [ref, index] = takeValue('ref', inline, index);
        break;
      }
      case '--ref-type': {
        let value;
        [value, index] = takeValue('ref-type', inline, index);
        if (!isRefType(value)) {
          throw new Error(
            `Unknown ref type \`${value}\`; expected one of ${REF_TYPES.join(', ')}.`,
          );
        }
        refType = value;
        break;
      }
      case '--source': {
        let source;
        [source, index] = takeValue('source', inline, index);
        if (!isSpecSource(source)) {
          throw new Error(
            `Unknown source \`${source}\`; expected one of ${SPEC_SOURCES.join(', ')}.`,
          );
        }
        selected.add(source);
        break;
      }
      case '--update': {
        update = true;
        break;
      }
      default: {
        throw new Error(`Unknown option \`${name}\`.`);
      }
    }
  }

  if (!update) {
    for (const [flag, used] of [
      ['--archive', archive !== undefined],
      ['--drift', drift],
      ['--dry-run', dryRun],
      ['--ref', ref !== undefined],
      ['--ref-type', refType !== undefined],
    ] as const) {
      if (used) {
        throw new Error(`\`${flag}\` is only valid together with \`--update\`.`);
      }
    }
  }
  if (drift && ref !== undefined) {
    throw new Error('`--drift` and `--ref` are mutually exclusive.');
  }
  if (drift && archive !== undefined) {
    throw new Error('`--drift` and `--archive` are mutually exclusive.');
  }
  if (refType !== undefined && ref === undefined) {
    throw new Error('`--ref-type` is only valid together with `--ref`.');
  }
  for (const [flag, used] of [
    ['--archive', archive !== undefined],
    ['--ref', ref !== undefined],
  ] as const) {
    if (used && selected.size !== 1) {
      throw new Error(`\`${flag}\` needs exactly one \`--source\`.`);
    }
  }

  const sources = selected.size === 0 ? SPEC_SOURCES : SPEC_SOURCES.filter((s) => selected.has(s));
  // `--drift` always reports, never re-pins: the nightly run must not be able to move the lock or
  // spec/vendor onto a moving branch behind anyone's back.
  return { archive, drift, dryRun: dryRun || drift, ref, refType, sources, update };
}

/**
 * Request headers for one download.
 *
 * The credential is scoped to GitHub by host: `GITHUB_TOKEN` raises GitHub's rate limits, and it
 * has no business being sent to `docs.oasis-open.org` (or to anywhere else a future lock entry
 * might point at).
 *
 * @param url - Absolute URL that will be requested.
 * @param accept - Value of the `accept` header.
 * @param token - `GITHUB_TOKEN`, when the environment provides one.
 * @returns The headers to pass to `fetch`; `authorization` only for GitHub hosts.
 * @throws {TypeError} When `url` is not a valid absolute URL.
 * @example
 * ```ts
 * requestHeaders('https://docs.oasis-open.org/a.xsd', '*\/*', 'ghp_x');
 * // { accept: '*\/*', 'user-agent': 'einvoice-ts-spec-fetch' } - no authorization
 * ```
 */
export function requestHeaders(
  url: string,
  accept: string,
  token: string | undefined,
): Record<string, string> {
  const authorized =
    token !== undefined && token !== '' && GITHUB_HOSTS.includes(new URL(url).host);

  return {
    accept,
    'user-agent': USER_AGENT,
    ...(authorized ? { authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Whether an HTTP status is worth retrying.
 *
 * A 404 or a 401 means the lock (or the token) is wrong and retrying only makes the failure slower
 * and less legible; rate limits, timeouts and server errors are transient.
 *
 * @param status - HTTP status code of the response.
 * @returns `true` when the request should be attempted again.
 * @example
 * ```ts
 * isRetryableStatus(429); // true
 * isRetryableStatus(404); // false
 * ```
 */
export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

/**
 * Hashes bytes with sha256, the way the lock records them.
 *
 * @param bytes - The file's bytes.
 * @returns Lowercase hex digest.
 * @example
 * ```ts
 * sha256Hex(new Uint8Array()); // 'e3b0c442...'
 * ```
 */
export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * Turns a GitHub tree listing into the sorted, de-duplicated file list of a source.
 *
 * @param tree - Entries of `GET /repos/{repo}/git/trees/{commit}?recursive=1`.
 * @param include - Path globs from the lock.
 * @returns The matching blob paths, sorted.
 * @throws {Error} When a glob matches nothing: the upstream layout changed and the lock must be
 *   reviewed.
 * @example
 * ```ts
 * selectTreePaths(tree, ['structure/codelist/*.xml']);
 * ```
 */
export function selectTreePaths(tree: readonly TreeEntry[], include: readonly string[]): string[] {
  const blobs = tree.filter((entry) => entry.type === 'blob').map((entry) => entry.path);
  return selectPaths(blobs, include, 'the repository tree');
}

/**
 * Turns the entry names of a release archive into the sorted, de-duplicated file list of a source.
 *
 * @param names - The archive's file entries.
 * @param include - Path globs from the lock.
 * @param archive - Path of the archive, for the message.
 * @returns The matching entry names, sorted.
 * @throws {Error} When a glob matches nothing: the archive's layout changed and the lock must be
 *   reviewed.
 * @example
 * ```ts
 * selectArchiveEntries(names, ['Stylesheets/*.xsl'], 'released/oioubl/OIOUBL_Schematron.zip');
 * ```
 */
export function selectArchiveEntries(
  names: readonly string[],
  include: readonly string[],
  archive: string,
): string[] {
  return selectPaths(names, include, `the archive \`${archive}\``);
}

/**
 * The paths matching any of the globs, sorted and de-duplicated, provided every glob matches.
 *
 * @param paths - Candidate file paths.
 * @param include - Path globs.
 * @param where - Where the paths come from, for the message.
 * @returns The matching paths, sorted.
 * @throws {Error} When a glob matches nothing.
 */
function selectPaths(
  paths: readonly string[],
  include: readonly string[],
  where: string,
): string[] {
  for (const pattern of include) {
    if (!paths.some((path) => matchesGlob(path, pattern))) {
      throw new Error(`Path glob \`${pattern}\` matched no file in ${where}.`);
    }
  }

  return paths.filter((path) => matchesAnyGlob(path, include)).sort();
}

/**
 * Collects the `schemaLocation` references of an XSD, in document order and without duplicates.
 *
 * @param xsd - The schema's source text.
 * @returns The referenced locations, relative to the schema itself.
 * @example
 * ```ts
 * collectSchemaLocations('<xsd:import schemaLocation="../common/a.xsd"/>'); // ['../common/a.xsd']
 * ```
 */
export function collectSchemaLocations(xsd: string): string[] {
  const locations = [...xsd.matchAll(SCHEMA_LOCATION)].map(([, location]) => location ?? '');
  return [...new Set(locations)];
}

/**
 * Reads the Peppol BIS release number out of `PEPPOL-EN16931-UBL.sch`, whose header comment ends
 * with e.g. `Last update: 2026 May release 3.0.21.` or `Last update: 2026 October hotfix 3.0.22.`.
 *
 * @param schematron - Source text of the Schematron.
 * @returns The release number, or `undefined` when the header does not state one.
 * @example
 * ```ts
 * derivePeppolVersion('<!-- Last update: 2026 May release 3.0.21. -->'); // '3.0.21'
 * ```
 */
export function derivePeppolVersion(schematron: string): string | undefined {
  return PEPPOL_RELEASE.exec(schematron)?.[1];
}

/**
 * Reads the CEN validation-artefact version out of a `validation-x.y.z` tag name.
 *
 * @param ref - The ref that was resolved.
 * @returns The version, or `undefined` for a ref that does not name one (e.g. `master`).
 * @example
 * ```ts
 * deriveCenVersion('validation-1.3.16'); // '1.3.16'
 * ```
 */
export function deriveCenVersion(ref: string): string | undefined {
  return CEN_VALIDATION_TAG.exec(ref)?.[1];
}

/**
 * Picks upstream's newest release out of a list of ref names: the names that match `pattern`,
 * ordered by the numbers in them (`2027-Q2-MR` after `2026-Q4-MR`, `validation-1.3.17` after
 * `validation-1.3.9`).
 *
 * @param names - Branch or tag names.
 * @param pattern - Regular expression a release name matches.
 * @returns The newest release, or `undefined` when no name matches.
 * @example
 * ```ts
 * selectLatestRelease(['2026-Q2-MR', '2026-Q4-QA2', '2026-Q4-MR'], String.raw`^\d{4}-Q[1-4]-MR$`);
 * // '2026-Q4-MR'
 * ```
 */
export function selectLatestRelease(names: readonly string[], pattern: string): string | undefined {
  const release = new RegExp(pattern, 'u');
  return names
    .filter((name) => release.test(name))
    .toSorted(compareByNumbers)
    .at(-1);
}

/**
 * Picks the newest release archive out of a directory listing: the file names that match
 * `pattern`, ordered by the version its first capture group reads out of each.
 *
 * @param names - File names in the release directory.
 * @param pattern - Regular expression a release archive's name matches, the version in group 1.
 * @returns The newest archive's file name, or `undefined` when no name matches.
 * @example
 * ```ts
 * selectLatestArchive(
 *   ['OIOUBL_Schematron_2026-01-15_v1.17.RC.6ff27c6a.zip', 'OIOUBL_Schematron_2026-02-19_v1.17.1.2f90db3a.zip'],
 *   String.raw`^OIOUBL_Schematron_\d{4}-\d{2}-\d{2}_v(\d+\.\d+\.\d+)\.[0-9a-f]+\.zip$`,
 * ); // 'OIOUBL_Schematron_2026-02-19_v1.17.1.2f90db3a.zip'
 * ```
 */
export function selectLatestArchive(names: readonly string[], pattern: string): string | undefined {
  return names
    .flatMap((name) => {
      const version = archiveVersion(name, pattern);
      return version === undefined ? [] : [{ name, version }];
    })
    .toSorted((a, b) => compareByNumbers(a.version, b.version))
    .at(-1)?.name;
}

/**
 * Reads the release version out of an archive's file name.
 *
 * @param name - The archive's file name (or its path: only the last segment is read).
 * @param pattern - Regular expression a release archive's name matches, the version in group 1.
 * @returns The version, or `undefined` when the name is not a release archive's.
 * @example
 * ```ts
 * archiveVersion('released/oioubl/OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip', pattern);
 * // '1.17.2'
 * ```
 */
export function archiveVersion(name: string, pattern: string): string | undefined {
  return new RegExp(pattern, 'u').exec(name.slice(name.lastIndexOf('/') + 1))?.[1];
}

/**
 * Orders two names by the numbers in them, left to right. A number past the end of the shorter
 * name counts as -1, so `1.3.14.2` ranks above `1.3.14`.
 *
 * @param a - First name.
 * @param b - Second name.
 * @returns A comparator result.
 */
function compareByNumbers(a: string, b: string): number {
  const numbers = (name: string): number[] => (name.match(/\d+/gu) ?? []).map(Number);
  const [left, right] = [numbers(a), numbers(b)];
  const difference = left.map((value, index) => value - (right[index] ?? -1)).find(Boolean);
  return difference ?? left.length - right.length;
}

/**
 * Resolves a `schemaLocation` reference against the file that contains it.
 *
 * @param from - Source-relative path of the referring schema.
 * @param reference - The `schemaLocation` value.
 * @returns The referenced file's source-relative path.
 * @throws {Error} When the reference is absolute or points outside the source root.
 * @example
 * ```ts
 * resolveRelativePath('maindoc/UBL-Invoice-2.1.xsd', '../common/a.xsd'); // 'common/a.xsd'
 * ```
 */
export function resolveRelativePath(from: string, reference: string): string {
  if (reference.startsWith('/') || reference.includes('://')) {
    throw new Error(`Schema reference \`${reference}\` in \`${from}\` is not relative.`);
  }

  const segments = from.split('/').slice(0, -1);
  for (const segment of reference.split('/')) {
    if (segment === '.' || segment === '') {
      continue;
    }
    if (segment === '..') {
      if (segments.pop() === undefined) {
        throw new Error(
          `Schema reference \`${reference}\` in \`${from}\` escapes the source root.`,
        );
      }
      continue;
    }
    segments.push(segment);
  }

  return segments.join('/');
}
