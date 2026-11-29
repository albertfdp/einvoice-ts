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
 * Whether a source name is one of the three {@link SPEC_SOURCES}.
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
 * fetch-spec --update --drift [--dry-run]                 same, against each source's driftRef
 * ```
 *
 * @param argv - Arguments after the script name (i.e. `process.argv.slice(2)`).
 * @returns The normalized options.
 * @throws {Error} When an option is unknown, misses its value or contradicts another one.
 * @example
 * ```ts
 * parseFetchArgs(['--update', '--source', 'peppol-bis', '--ref', '2026-Q4-DEV']);
 * // { drift: false, dryRun: false, ref: '2026-Q4-DEV', ... sources: ['peppol-bis'], update: true }
 * ```
 */
export function parseFetchArgs(argv: readonly string[]): FetchSpecOptions {
  const selected = new Set<SpecSource>();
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
  if (refType !== undefined && ref === undefined) {
    throw new Error('`--ref-type` is only valid together with `--ref`.');
  }
  if (ref !== undefined && selected.size !== 1) {
    throw new Error('`--ref` needs exactly one `--source`.');
  }

  const sources = selected.size === 0 ? SPEC_SOURCES : SPEC_SOURCES.filter((s) => selected.has(s));
  // `--drift` always reports, never re-pins: the nightly run must not be able to move the lock or
  // spec/vendor onto a moving branch behind anyone's back.
  return { drift, dryRun: dryRun || drift, ref, refType, sources, update };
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

  for (const pattern of include) {
    if (!blobs.some((path) => matchesGlob(path, pattern))) {
      throw new Error(`Path glob \`${pattern}\` matched no file in the repository tree.`);
    }
  }

  return blobs.filter((path) => matchesAnyGlob(path, include)).sort();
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
  const numbers = (name: string): number[] => (name.match(/\d+/gu) ?? []).map(Number);
  // A number past the end of the shorter name counts as -1, so `1.3.14.2` ranks above `1.3.14`.
  const compare = (a: string, b: string): number => {
    const [left, right] = [numbers(a), numbers(b)];
    const difference = left.map((value, index) => value - (right[index] ?? -1)).find(Boolean);
    return difference ?? left.length - right.length;
  };

  return names
    .filter((name) => release.test(name))
    .toSorted(compare)
    .at(-1);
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
