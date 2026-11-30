/**
 * The two things `pnpm spec:fetch` does - {@link verifySpec} (download what the lock pins and
 * prove it) and {@link updateSpec} (re-resolve refs and report what changed) - with every effect
 * behind a {@link SpecIo} seam.
 *
 * The seam is not decoration: "a corrupted file is re-downloaded", "a sha256 mismatch is a hard
 * failure" and "a tag and a branch of the same name resolve differently" are the guarantees this
 * repository's supply chain rests on, and they are only worth anything if they are tested. With
 * `SpecIo` injected they are ordinary unit tests; `createNodeSpecIo` is the thin real
 * implementation the CLI passes in.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { FetchSpecOptions, TreeEntry } from './spec-fetch.ts';
import type {
  ArchiveDriftRef,
  DriftRef,
  GitHubRefType,
  GitHubSpecLockSource,
  GitLabArchiveSpecLockSource,
  HttpSpecLockSource,
  SpecLock,
  SpecLockFile,
  SpecLockSource,
  SpecSource,
} from './spec-lock.ts';

import {
  archiveVersion,
  collectSchemaLocations,
  deriveCenVersion,
  derivePeppolVersion,
  isRetryableStatus,
  requestHeaders,
  resolveRelativePath,
  selectArchiveEntries,
  selectLatestArchive,
  selectLatestRelease,
  selectTreePaths,
  sha256Hex,
} from './spec-fetch.ts';
import { describeFileDiff, diffLockFiles, SPEC_VENDOR_DIR } from './spec-lock.ts';
import { readZipEntries } from './zip.ts';

/** How many downloads run at the same time. */
const CONCURRENCY = 12;

/** How often a retryable download failure is retried before giving up. */
const ATTEMPTS = 3;

/** Base delay between retries, multiplied by the attempt number. */
const RETRY_DELAY_MS = 500;

/**
 * Page size of a GitLab repository tree listing. A release directory never holds this many files,
 * so a full page means the listing may be cut short and the drift check refuses it.
 */
const TREE_PAGE_SIZE = 100;

/** A response the server refused. Carries the status so the retry policy can look at it. */
export class HttpError extends Error {
  /** HTTP status code of the failed response. */
  readonly status: number;

  /**
   * @param status - HTTP status code of the failed response.
   * @param message - What was requested and how it failed.
   */
  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/** Everything the spec fetcher does to the outside world. */
export interface SpecIo {
  /** Downloads a URL and returns its bytes. */
  download: (url: string, accept?: string) => Promise<Uint8Array>;
  /** Reports progress to the operator. */
  log: (message: string) => void;
  /** Reads a vendored artefact, or `undefined` when it is not there. */
  readVendorFile: (source: SpecSource, path: string) => Promise<Uint8Array | undefined>;
  /** Writes a vendored artefact, creating its directory. */
  writeVendorFile: (source: SpecSource, path: string, bytes: Uint8Array) => Promise<void>;
}

/** How a {@link createDownloader} download behaves; every field exists so tests can pin it down. */
export interface DownloaderOptions {
  /** How many attempts a retryable failure gets. Default 3. */
  readonly attempts?: number;
  /** The `fetch` to use. Default `globalThis.fetch`. */
  readonly fetch?: typeof globalThis.fetch;
  /** How to wait between attempts. Default a real timer. */
  readonly sleep?: (milliseconds: number) => Promise<void>;
  /** `GITHUB_TOKEN`; only ever sent to GitHub hosts (see {@link requestHeaders}). */
  readonly token?: string | undefined;
}

/** The bytes of one artefact, together with where it belongs. */
interface FetchedFile {
  readonly bytes: Uint8Array;
  readonly path: string;
  readonly sha256: string;
}

/** What {@link verifySpec} did for one source. */
export interface SourceSummary {
  /** How many artefacts had to be downloaded. */
  readonly downloaded: number;
  /** How many artefacts were already on disk with the right sha256. */
  readonly kept: number;
  /** Which source this is about. */
  readonly source: SpecSource;
}

/** What {@link updateSpec} resolved. */
export interface UpdateResult {
  /** Whether any artefact or version differs from what the lock records. */
  readonly changed: boolean;
  /** The lock as it would be written (the caller decides whether to write it). */
  readonly lock: SpecLock;
  /** The markdown report of the file-level diff. */
  readonly report: string;
}

/**
 * Builds the downloader the real fetcher uses: retries transient failures, gives up immediately on
 * a definitive one (a 404 means the lock is wrong, and retrying only makes that slower to find
 * out), and scopes `GITHUB_TOKEN` to GitHub hosts.
 *
 * @param options - See {@link DownloaderOptions}.
 * @returns A `download(url, accept)` function.
 * @example
 * ```ts
 * const download = createDownloader({ token: process.env['GITHUB_TOKEN'] });
 * const bytes = await download('https://raw.githubusercontent.com/o/r/sha/file.xml');
 * ```
 */
export function createDownloader(
  options: DownloaderOptions = {},
): (url: string, accept?: string) => Promise<Uint8Array> {
  const {
    attempts = ATTEMPTS,
    fetch: fetchImpl = globalThis.fetch,
    sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
    token,
  } = options;

  return async function download(url: string, accept = '*/*'): Promise<Uint8Array> {
    let lastError = new Error(`Could not download ${url}.`);

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const response = await fetchImpl(url, { headers: requestHeaders(url, accept, token) });
        if (!response.ok) {
          throw new HttpError(
            response.status,
            `GET ${url} -> ${String(response.status)} ${response.statusText}`,
          );
        }
        return new Uint8Array(await response.arrayBuffer());
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (error instanceof HttpError && !isRetryableStatus(error.status)) {
          break;
        }
        if (attempt < attempts) {
          await sleep(RETRY_DELAY_MS * attempt);
        }
      }
    }

    throw lastError;
  };
}

/**
 * The real {@link SpecIo}: `fetch` plus `spec/vendor` on disk.
 *
 * @param options - Overrides.
 * @param options.downloaderOptions - Passed to {@link createDownloader}.
 * @param options.vendorDir - Absolute path of the vendor directory; defaults to `spec/vendor`.
 * @returns The IO the CLI passes to {@link verifySpec} / {@link updateSpec}.
 * @example
 * ```ts
 * await verifySpec(readSpecLock(), options, createNodeSpecIo());
 * ```
 */
export function createNodeSpecIo(
  options: { downloaderOptions?: DownloaderOptions; vendorDir?: string } = {},
): SpecIo {
  const {
    downloaderOptions = { token: process.env['GITHUB_TOKEN'] },
    vendorDir = SPEC_VENDOR_DIR,
  } = options;
  const download = createDownloader(downloaderOptions);

  return {
    download,

    log(message) {
      console.log(message);
    },

    async readVendorFile(source, path) {
      return readFile(`${vendorDir}/${source}/${path}`).catch(() => undefined);
    },

    async writeVendorFile(source, path, bytes) {
      const target = `${vendorDir}/${source}/${path}`;
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
    },
  };
}

/**
 * Runs an asynchronous mapping over a list with a bounded number of workers.
 *
 * @param items - The items to process.
 * @param worker - What to do with one item.
 * @returns The results, in the order of `items`.
 */
async function mapConcurrently<In, Out>(
  items: readonly In[],
  worker: (item: In) => Promise<Out>,
): Promise<Out[]> {
  const results: Out[] = Array.from({ length: items.length });
  // One shared iterator: each worker takes the next item as soon as it is free.
  const queue = items.entries();

  const run = async (): Promise<void> => {
    for (const [index, item] of queue) {
      results[index] = await worker(item);
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, run));
  return results;
}

/**
 * URL an artefact is downloaded from.
 *
 * @param source - The lock entry the file belongs to.
 * @param path - Source-relative path of the file.
 * @returns The absolute download URL.
 */
function fileUrl(source: GitHubSpecLockSource | HttpSpecLockSource, path: string): string {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return source.kind === 'github'
    ? `https://raw.githubusercontent.com/${source.repo}/${source.commit}/${encoded}`
    : `${source.baseUrl}${encoded}`;
}

/**
 * The GitLab REST API base of a project.
 *
 * @param source - The lock entry.
 * @returns The project's API URL.
 */
function gitlabApi(source: GitLabArchiveSpecLockSource): string {
  return `${source.host}/api/v4/projects/${encodeURIComponent(source.project)}`;
}

/**
 * URL a release archive is downloaded from: the repository file at a commit, through the API.
 *
 * @param source - The lock entry.
 * @param path - Path of the archive in the repository.
 * @param commit - The commit to read it at.
 * @returns The absolute download URL.
 */
function archiveUrl(source: GitLabArchiveSpecLockSource, path: string, commit: string): string {
  return `${gitlabApi(source)}/repository/files/${encodeURIComponent(path)}/raw?ref=${commit}`;
}

/**
 * The command that re-pins a source, for the messages that tell the operator what to do.
 *
 * @param name - Name of the spec source.
 * @param source - Its lock entry.
 * @returns The command line.
 */
function repinCommand(name: SpecSource, source: SpecLockSource): string {
  return source.kind === 'gitlab-archive'
    ? `pnpm spec:fetch --update --source ${name} --ref <commit> --ref-type commit --archive <path>`
    : `pnpm spec:fetch --update --source ${name} --ref <ref>`;
}

/**
 * The error for bytes that do not hash to what the lock records.
 *
 * @param what - What was downloaded, e.g. `peppol-bis/structure/codelist/eas.xml`.
 * @param expected - The sha256 the lock records.
 * @param actual - The sha256 of the bytes.
 * @param origin - Where the bytes came from.
 * @param repin - The command that re-pins the source.
 * @returns The error to throw.
 */
function mismatch(
  what: string,
  expected: string,
  actual: string,
  origin: string,
  repin: string,
): Error {
  return new Error(
    [
      `sha256 mismatch for ${what}`,
      `  expected ${expected} (spec/spec.lock.json)`,
      `  actual   ${actual} (${origin})`,
      '',
      'The lock is the source of truth. If the artefact legitimately changed upstream, re-pin',
      `with \`${repin}\` and review the diff.`,
    ].join('\n'),
  );
}

/**
 * How {@link verifySpec} gets the bytes of one artefact of a source: a download per file for
 * GitHub and HTTP sources, and for an archive source the entry of its release archive, which is
 * downloaded at most once and checked against its own sha256 before any entry is read.
 *
 * @param io - The effects to use.
 * @param name - Name of the spec source.
 * @param source - Its lock entry.
 * @returns Reads one artefact: its bytes and where they came from.
 */
function artefactReader(
  io: SpecIo,
  name: SpecSource,
  source: SpecLockSource,
): (path: string) => Promise<{ bytes: Uint8Array; origin: string }> {
  if (source.kind !== 'gitlab-archive') {
    return async (path) => {
      const url = fileUrl(source, path);
      return { bytes: await io.download(url), origin: url };
    };
  }

  const url = archiveUrl(source, source.archive.path, source.commit);
  let entries: Promise<Map<string, () => Uint8Array>> | undefined;
  const openArchive = async (): Promise<Map<string, () => Uint8Array>> => {
    const zip = await io.download(url);
    const sha256 = sha256Hex(zip);
    if (sha256 !== source.archive.sha256) {
      throw mismatch(
        `the ${name} archive ${source.archive.path}`,
        source.archive.sha256,
        sha256,
        url,
        repinCommand(name, source),
      );
    }
    return new Map(readZipEntries(zip).map((entry) => [entry.name, entry.read]));
  };

  return async (path) => {
    entries ??= openArchive();
    const read = (await entries).get(path);
    if (read === undefined) {
      throw new Error(`The ${name} archive ${source.archive.path} has no entry \`${path}\`.`);
    }
    return { bytes: read(), origin: `${source.archive.path} (${url})` };
  };
}

/**
 * Downloads and verifies everything the lock pins, skipping the artefacts already on disk with the
 * right sha256 and re-downloading the ones that differ.
 *
 * @param lock - The current lock.
 * @param options - The parsed command line.
 * @param io - The effects to use.
 * @returns One summary per selected source.
 * @throws {Error} When a downloaded artefact does not hash to the sha256 the lock records.
 * @example
 * ```ts
 * await verifySpec(readSpecLock(), parseFetchArgs([]), createNodeSpecIo());
 * ```
 */
export async function verifySpec(
  lock: SpecLock,
  options: FetchSpecOptions,
  io: SpecIo,
): Promise<SourceSummary[]> {
  const summaries: SourceSummary[] = [];

  for (const name of options.sources) {
    const source = lock.sources[name];
    const read = artefactReader(io, name, source);
    let kept = 0;

    await mapConcurrently(source.files, async (file) => {
      const existing = await io.readVendorFile(name, file.path);
      if (existing !== undefined && sha256Hex(existing) === file.sha256) {
        kept += 1;
        return;
      }

      const { bytes, origin } = await read(file.path);
      const sha256 = sha256Hex(bytes);
      if (sha256 !== file.sha256) {
        throw mismatch(
          `${name}/${file.path}`,
          file.sha256,
          sha256,
          origin,
          repinCommand(name, source),
        );
      }
      await io.writeVendorFile(name, file.path, bytes);
    });

    const pin = describePin(source, 8);
    const downloaded = source.files.length - kept;
    io.log(
      `${name.padEnd(11)} ${source.version.padEnd(8)} ${pin.padEnd(52)} ${String(source.files.length).padStart(4)} files (${String(kept)} cached, ${String(downloaded)} downloaded)`,
    );
    summaries.push({ downloaded, kept, source: name });
  }

  return summaries;
}

/**
 * What a source is pinned to, for the logs and the report.
 *
 * @param source - The lock entry.
 * @param length - How many characters of a commit SHA to show.
 * @returns `owner/repo@sha` for GitHub, `project@sha` for GitLab, the release for HTTP.
 */
function describePin(source: SpecLockSource, length: number): string {
  switch (source.kind) {
    case 'github': {
      return `${source.repo}@${source.commit.slice(0, length)}`;
    }
    case 'gitlab-archive': {
      return `${source.project}@${source.commit.slice(0, length)}`;
    }
    default: {
      return source.ref;
    }
  }
}

/**
 * Reads a JSON document from the GitHub or GitLab API.
 *
 * @param io - The effects to use.
 * @param url - Absolute API URL.
 * @param accept - The media type to ask for.
 * @returns The parsed body.
 */
async function getJson<T>(
  io: SpecIo,
  url: string,
  accept = 'application/vnd.github+json',
): Promise<T> {
  const bytes = await io.download(url, accept);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

/**
 * Resolves a branch, tag or commit-ish to a commit SHA. The ref *type* is explicit because
 * `ConnectingEurope/eInvoicing-EN16931` has a branch and a tag both named `validation-1.3.16`
 * that point at different commits, and GitHub's `/commits/{ref}` silently prefers the branch.
 *
 * @param io - The effects to use.
 * @param repo - `owner/repo` on github.com.
 * @param ref - Branch name, tag name or commit SHA.
 * @param refType - How to interpret `ref`.
 * @returns The commit SHA.
 */
async function resolveCommit(
  io: SpecIo,
  repo: string,
  ref: string,
  refType: GitHubSpecLockSource['refType'],
): Promise<string> {
  if (refType === 'commit') {
    return ref;
  }

  if (refType === 'branch') {
    const branch = await getJson<{ commit: { sha: string } }>(
      io,
      `https://api.github.com/repos/${repo}/branches/${encodeURIComponent(ref)}`,
    );
    return branch.commit.sha;
  }

  const tag = await getJson<{ object: { sha: string; type: string } }>(
    io,
    `https://api.github.com/repos/${repo}/git/ref/tags/${encodeURIComponent(ref)}`,
  );
  if (tag.object.type !== 'tag') {
    return tag.object.sha;
  }
  // Annotated tag: one more hop to the commit it points at.
  const annotated = await getJson<{ object: { sha: string } }>(
    io,
    `https://api.github.com/repos/${repo}/git/tags/${tag.object.sha}`,
  );
  return annotated.object.sha;
}

/**
 * Finds upstream's newest release ref, the one the drift check compares the pin against.
 *
 * @param io - The effects to use.
 * @param repo - `owner/repo` on github.com.
 * @param driftRef - How upstream names its releases.
 * @returns The name of the newest release ref.
 * @throws {Error} When no ref matches the pattern, so a renamed release scheme fails the nightly
 * run instead of passing it silently.
 */
async function resolveLatestRelease(io: SpecIo, repo: string, driftRef: DriftRef): Promise<string> {
  const { pattern, refType } = driftRef;
  const namespace = refType === 'branch' ? 'heads' : 'tags';
  const refs = await getJson<{ ref: string }[]>(
    io,
    `https://api.github.com/repos/${repo}/git/matching-refs/${namespace}/`,
  );
  const prefix = `refs/${namespace}/`;
  const release = selectLatestRelease(
    refs.map(({ ref }) => ref.slice(prefix.length)),
    pattern,
  );
  if (release === undefined) {
    throw new Error(
      `No ${refType} of ${repo} matches the drift pattern \`${pattern}\`; fix \`driftRef\` in spec/spec.lock.json.`,
    );
  }
  return release;
}

/**
 * Lists every blob of a commit through the GitHub Trees API.
 *
 * @param io - The effects to use.
 * @param repo - `owner/repo` on github.com.
 * @param commit - Commit SHA.
 * @returns The (non-truncated) tree entries.
 * @throws {Error} When GitHub truncated the response, which would silently drop artefacts.
 */
async function fetchTree(io: SpecIo, repo: string, commit: string): Promise<TreeEntry[]> {
  const body = await getJson<{ tree: TreeEntry[]; truncated: boolean }>(
    io,
    `https://api.github.com/repos/${repo}/git/trees/${commit}?recursive=1`,
  );
  if (body.truncated) {
    throw new Error(
      `The tree of ${repo}@${commit} is too large for one Trees API response; the fetcher would silently miss files.`,
    );
  }
  return body.tree;
}

/**
 * Downloads every artefact a GitHub source pins at a commit.
 *
 * @param io - The effects to use.
 * @param source - The (already re-resolved) lock entry.
 * @returns The artefacts, sorted by path.
 */
async function collectGitHubFiles(
  io: SpecIo,
  source: GitHubSpecLockSource,
): Promise<FetchedFile[]> {
  const paths = selectTreePaths(await fetchTree(io, source.repo, source.commit), source.include);
  return mapConcurrently(paths, async (path) => {
    const bytes = await io.download(fileUrl(source, path));
    return { bytes, path, sha256: sha256Hex(bytes) };
  });
}

/**
 * Downloads the transitive `xsd:import`/`xsd:include` closure of an HTTP source's entry points.
 * The import graph is read from the schemas themselves, never guessed.
 *
 * @param io - The effects to use.
 * @param source - The lock entry.
 * @returns The artefacts, sorted by path.
 */
async function collectHttpFiles(io: SpecIo, source: HttpSpecLockSource): Promise<FetchedFile[]> {
  const files = new Map<string, FetchedFile>();
  const queue = [...source.entryPoints];

  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    if (files.has(path)) {
      continue;
    }
    const bytes = await io.download(fileUrl(source, path));
    files.set(path, { bytes, path, sha256: sha256Hex(bytes) });

    const text = new TextDecoder().decode(bytes);
    for (const location of collectSchemaLocations(text)) {
      queue.push(resolveRelativePath(path, location));
    }
  }

  return [...files.values()].sort((a, b) => comparePaths(a.path, b.path));
}

/**
 * Orders two source-relative paths.
 *
 * @param a - First path.
 * @param b - Second path.
 * @returns A comparator result.
 */
function comparePaths(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/**
 * Reads the upstream release number out of what was just downloaded, so that a re-pin records the
 * version it actually resolved to.
 *
 * @param name - Name of the spec source.
 * @param ref - The ref that was resolved.
 * @param files - The downloaded artefacts.
 * @returns The version, or `undefined` when this ref does not reveal one.
 */
function deriveVersion(
  name: SpecSource,
  ref: string,
  files: readonly FetchedFile[],
): string | undefined {
  if (name !== 'peppol-bis') {
    return deriveCenVersion(ref);
  }
  const schematron = files.find(({ path }) => path === 'rules/sch/PEPPOL-EN16931-UBL.sch');
  return schematron === undefined
    ? undefined
    : derivePeppolVersion(new TextDecoder().decode(schematron.bytes));
}

/**
 * Projects downloaded artefacts onto the lock's file entries.
 *
 * @param files - The downloaded artefacts.
 * @returns Path and sha256 only.
 */
function toLockFiles(files: readonly FetchedFile[]): SpecLockFile[] {
  return files.map(({ path, sha256 }) => ({ path, sha256 }));
}

/**
 * Resolves a GitLab branch, tag or commit to a commit SHA.
 *
 * @param io - The effects to use.
 * @param source - The lock entry.
 * @param ref - Branch name, tag name or commit SHA.
 * @param refType - How to interpret `ref`.
 * @returns The commit SHA.
 */
async function resolveGitLabCommit(
  io: SpecIo,
  source: GitLabArchiveSpecLockSource,
  ref: string,
  refType: GitHubRefType,
): Promise<string> {
  if (refType === 'commit') {
    return ref;
  }
  const collection = refType === 'branch' ? 'branches' : 'tags';
  const resolved = await getJson<{ commit: { id: string } }>(
    io,
    `${gitlabApi(source)}/repository/${collection}/${encodeURIComponent(ref)}`,
    'application/json',
  );
  return resolved.commit.id;
}

/**
 * Finds the newest release archive in a GitLab directory, the one the drift check compares the
 * pin against.
 *
 * @param io - The effects to use.
 * @param source - The lock entry.
 * @param driftRef - Where and how upstream publishes its release archives.
 * @param commit - The commit to list the directory at.
 * @returns The archive's path in the repository.
 * @throws {Error} When the listing may be truncated, or no file matches the pattern, so a renamed
 *   release scheme fails the nightly run instead of passing it silently.
 */
async function resolveLatestArchive(
  io: SpecIo,
  source: GitLabArchiveSpecLockSource,
  driftRef: ArchiveDriftRef,
  commit: string,
): Promise<string> {
  const { directory, pattern } = driftRef;
  const listing = await getJson<{ name: string; type: string }[]>(
    io,
    `${gitlabApi(source)}/repository/tree?path=${encodeURIComponent(directory)}&ref=${commit}&per_page=${String(TREE_PAGE_SIZE)}`,
    'application/json',
  );
  if (listing.length >= TREE_PAGE_SIZE) {
    throw new Error(
      `The listing of ${directory} in ${source.project}@${commit} fills a whole page; the drift check would miss releases.`,
    );
  }
  const latest = selectLatestArchive(
    listing.filter((entry) => entry.type === 'blob').map((entry) => entry.name),
    pattern,
  );
  if (latest === undefined) {
    throw new Error(
      `No file in ${directory} of ${source.project} matches the drift pattern \`${pattern}\`; fix \`driftRef\` in spec/spec.lock.json.`,
    );
  }
  return `${directory}/${latest}`;
}

/**
 * Re-resolves an archive source: its ref (under `--drift`, the drift branch) to a commit, and its
 * archive to the pinned one, the one `--archive` names or, under `--drift`, the newest release;
 * then downloads the archive and reads the entries the source selects.
 *
 * @param io - The effects to use.
 * @param source - Its current lock entry.
 * @param options - The parsed command line.
 * @returns The refreshed lock entry and the extracted artefacts.
 */
async function resolveArchiveSource(
  io: SpecIo,
  source: GitLabArchiveSpecLockSource,
  options: FetchSpecOptions,
): Promise<{ files: FetchedFile[]; source: SpecLockSource }> {
  const drift = options.drift ? source.driftRef : undefined;
  const ref = drift?.branch ?? options.ref ?? source.ref;
  const refType = drift === undefined ? (options.refType ?? source.refType) : 'branch';
  const commit = await resolveGitLabCommit(io, source, ref, refType);
  const path =
    options.archive ??
    (drift === undefined
      ? source.archive.path
      : await resolveLatestArchive(io, source, drift, commit));

  const zip = await io.download(archiveUrl(source, path, commit));
  const entries = readZipEntries(zip);
  const selected = new Set(
    selectArchiveEntries(
      entries.map((entry) => entry.name),
      source.include,
      path,
    ),
  );
  const files = entries
    .filter((entry) => selected.has(entry.name))
    .map((entry): FetchedFile => {
      const bytes = entry.read();
      return { bytes, path: entry.name, sha256: sha256Hex(bytes) };
    })
    .sort((a, b) => comparePaths(a.path, b.path));
  const version =
    source.driftRef === undefined ? undefined : archiveVersion(path, source.driftRef.pattern);

  return {
    files,
    source: {
      ...source,
      archive: { path, sha256: sha256Hex(zip) },
      commit,
      files: toLockFiles(files),
      ref,
      refType,
      version: version ?? source.version,
    },
  };
}

/**
 * Re-resolves one source against a ref and downloads everything it selects.
 *
 * @param io - The effects to use.
 * @param name - Name of the spec source.
 * @param source - Its current lock entry.
 * @param options - The parsed command line.
 * @returns The refreshed lock entry and the downloaded artefacts.
 */
async function resolveSource(
  io: SpecIo,
  name: SpecSource,
  source: SpecLockSource,
  options: FetchSpecOptions,
): Promise<{ files: FetchedFile[]; source: SpecLockSource }> {
  if (source.kind === 'gitlab-archive') {
    return resolveArchiveSource(io, source, options);
  }
  if (options.archive !== undefined) {
    throw new Error(
      `\`--archive\` re-pins a source that pins a release archive; \`${name}\` does not.`,
    );
  }
  if (source.kind === 'http') {
    const files = await collectHttpFiles(io, source);
    return { files, source: { ...source, files: toLockFiles(files) } };
  }

  const drift = options.drift && options.ref === undefined ? source.driftRef : undefined;
  const ref =
    options.ref ??
    (drift === undefined ? source.ref : await resolveLatestRelease(io, source.repo, drift));
  const refType = drift?.refType ?? options.refType ?? source.refType;
  const commit = await resolveCommit(io, source.repo, ref, refType);
  const resolved: GitHubSpecLockSource = { ...source, commit, ref, refType };
  const files = await collectGitHubFiles(io, resolved);

  return {
    files,
    source: {
      ...resolved,
      files: toLockFiles(files),
      version: deriveVersion(name, ref, files) ?? source.version,
    },
  };
}

/**
 * The report lines naming an archive source's release archive, with the command that adopts it,
 * at the commit it was found at, when it is not the pinned one (the newest release a drift check
 * found).
 *
 * @param name - Name of the spec source.
 * @param before - Its current lock entry.
 * @param after - Its re-resolved lock entry.
 * @returns The lines.
 */
function describeArchive(
  name: SpecSource,
  before: SpecLockSource,
  after: GitLabArchiveSpecLockSource,
): string[] {
  const { path } = after.archive;
  const pinned = before.kind === 'gitlab-archive' && before.archive.path === path;
  return [
    `- archive: \`${path}\``,
    ...(pinned
      ? []
      : [
          `- re-pin: \`pnpm spec:fetch --update --source ${name} --ref ${after.commit} --ref-type commit --archive ${path}\``,
        ]),
  ];
}

/**
 * Re-resolves the selected sources and reports the file-level diff. Artefacts are written to
 * `spec/vendor` unless this is a dry run; the lock is returned rather than written, so the caller
 * stays in charge of the pin.
 *
 * @param lock - The current lock.
 * @param options - The parsed command line.
 * @param io - The effects to use.
 * @returns Whether anything changed, the new lock and the markdown report.
 * @example
 * ```ts
 * const { changed, lock: next } = await updateSpec(lock, options, createNodeSpecIo());
 * ```
 */
export async function updateSpec(
  lock: SpecLock,
  options: FetchSpecOptions,
  io: SpecIo,
): Promise<UpdateResult> {
  const sources: Record<string, SpecLockSource> = { ...lock.sources };
  const report: string[] = [];
  let changed = false;

  for (const name of options.sources) {
    const before = lock.sources[name];
    const { files, source } = await resolveSource(io, name, before, options);
    sources[name] = source;

    const diff = diffLockFiles(before.files, source.files);
    const lines = describeFileDiff(diff);
    const pin = source.kind === 'http' ? source.baseUrl : describePin(source, 40);
    changed ||= lines.length > 0 || before.version !== source.version;

    report.push(
      `### ${name}: ${before.version} -> ${source.version} (ref \`${source.ref}\`)`,
      '',
      `- pin: \`${pin}\``,
      ...(source.kind === 'gitlab-archive' ? describeArchive(name, before, source) : []),
      `- files: ${String(source.files.length)} (+${String(diff.added.length)} ~${String(diff.changed.length)} -${String(diff.removed.length)})`,
      ...(lines.length === 0 ? ['- no file changed'] : ['', '```diff', ...lines, '```']),
      '',
    );

    if (!options.dryRun) {
      await mapConcurrently(files, (file) => io.writeVendorFile(name, file.path, file.bytes));
    }
  }

  const text = report.join('\n');
  io.log(text);

  return { changed, lock: { ...lock, sources: sources as SpecLock['sources'] }, report: text };
}
