import { describe, expect, it, vi } from 'vitest';

import type { GitHubSpecLockSource, SpecLock, SpecSource } from './spec-lock.ts';
import type { SpecIo } from './spec-sync.ts';

import { parseFetchArgs, sha256Hex } from './spec-fetch.ts';
import { createDownloader, updateSpec, verifySpec } from './spec-sync.ts';

const encoder = new TextEncoder();

/**
 * Bytes of a string, the way the fetcher sees a downloaded file.
 *
 * @param text - The file's contents.
 * @returns Its bytes.
 */
const bytes = (text: string): Uint8Array => encoder.encode(text);

/**
 * sha256 of a string, the way the lock records it.
 *
 * @param text - The file's contents.
 * @returns The lowercase hex digest.
 */
const hash = (text: string): string => sha256Hex(bytes(text));

const PEPPOL_SCH = '<!-- Last update: 2026 May release 3.0.21. -->';

/**
 * A lock with one or two artefacts per source, small enough to reason about.
 *
 * @returns A fresh lock, so a test that mutates one cannot affect another.
 */
function makeLock(): SpecLock {
  return {
    lockfileVersion: 2,
    sources: {
      en16931: {
        commit: 'c'.repeat(40),
        files: [{ path: 'test/testfiles/a.xml', sha256: hash('<a/>') }],
        include: ['test/testfiles/*.xml'],
        kind: 'github',
        license: 'EUPL-1.2',
        ref: 'validation-1.3.16',
        refType: 'tag',
        repo: 'ConnectingEurope/eInvoicing-EN16931',
        title: 'CEN',
        version: '1.3.16',
      },
      'peppol-bis': {
        commit: 'd'.repeat(40),
        driftRef: { pattern: '^v?\\d+\\.\\d+\\.\\d+$', refType: 'tag' },
        files: [
          { path: 'rules/sch/PEPPOL-EN16931-UBL.sch', sha256: hash(PEPPOL_SCH) },
          { path: 'structure/codelist/eas.xml', sha256: hash('<eas/>') },
        ],
        include: ['rules/sch/PEPPOL-EN16931-UBL.sch', 'structure/codelist/*.xml'],
        kind: 'github',
        license: 'OpenPEPPOL',
        ref: '2026-Q2-MR',
        refType: 'branch',
        repo: 'OpenPEPPOL/peppol-bis-invoice-3',
        title: 'Peppol BIS Billing 3.0',
        version: '3.0.21',
      },
      'ubl-2.1': {
        baseUrl: 'https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/',
        entryPoints: ['maindoc/UBL-Invoice-2.1.xsd'],
        files: [
          { path: 'common/UBL-CommonBasicComponents-2.1.xsd', sha256: hash('<cbc/>') },
          { path: 'maindoc/UBL-Invoice-2.1.xsd', sha256: hash('<invoice/>') },
        ],
        kind: 'http',
        license: 'OASIS',
        ref: 'os-UBL-2.1',
        title: 'OASIS UBL 2.1',
        version: '2.1',
      },
    },
  };
}

/**
 * A recording, in-memory {@link SpecIo}.
 *
 * @param responses - Body to answer with, keyed by URL; anything else is an error.
 * @param vendor - Files already on disk, keyed by `<source>/<path>`.
 * @returns The IO plus the recordings the assertions look at.
 */
function makeIo(
  responses: Record<string, string>,
  vendor: Record<string, string> = {},
): { io: SpecIo; logs: string[]; urls: string[]; vendor: Map<string, string> } {
  const files = new Map(Object.entries(vendor));
  const logs: string[] = [];
  const urls: string[] = [];

  return {
    io: {
      async download(url) {
        urls.push(url);
        const body = responses[url];
        if (body === undefined) {
          throw new Error(`unexpected download: ${url}`);
        }
        return Promise.resolve(bytes(body));
      },
      log(message) {
        logs.push(message);
      },
      async readVendorFile(source, path) {
        const body = files.get(`${source}/${path}`);
        return Promise.resolve(body === undefined ? undefined : bytes(body));
      },
      async writeVendorFile(source, path, content) {
        files.set(`${source}/${path}`, new TextDecoder().decode(content));
        return Promise.resolve();
      },
    },
    logs,
    urls,
    vendor: files,
  };
}

const RAW = 'https://raw.githubusercontent.com';
const API = 'https://api.github.com';
const OASIS = 'https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd';
const easUrl = `${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${'d'.repeat(40)}/structure/codelist/eas.xml`;

const peppolOnly = parseFetchArgs(['--source', 'peppol-bis']);

/**
 * A `git/matching-refs` listing of a repository's branches or tags.
 *
 * @param repo - `owner/repo` on github.com.
 * @param namespace - `heads` for branches, `tags` for tags.
 * @param names - The ref names to list.
 * @returns The URL-to-body entry for {@link makeIo}.
 */
const refListing = (
  repo: string,
  namespace: 'heads' | 'tags',
  names: readonly string[],
): Record<string, string> => ({
  [`${API}/repos/${repo}/git/matching-refs/${namespace}/`]: JSON.stringify(
    names.map((name) => ({
      object: { sha: '0'.repeat(40), type: 'commit' },
      ref: `refs/${namespace}/${name}`,
    })),
  ),
});

const PEPPOL_TAGS = ['2026-Q4-MR', '3.0.21', '3.0.22', 'v3.0.20'];

/**
 * Narrows a lock entry to the GitHub variant, which is the only one with a commit and a ref type.
 *
 * @param lock - The lock to look in.
 * @param name - Which source.
 * @returns The GitHub lock entry.
 */
function githubSource(lock: SpecLock, name: SpecSource): GitHubSpecLockSource {
  const source = lock.sources[name];
  if (source.kind !== 'github') {
    throw new Error(`${name} is not a GitHub source.`);
  }
  return source;
}

describe('verifySpec', () => {
  it('skips an artefact that is already on disk with the pinned sha256', async () => {
    const { io, urls } = makeIo(
      {},
      {
        'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch': PEPPOL_SCH,
        'peppol-bis/structure/codelist/eas.xml': '<eas/>',
      },
    );

    const [summary] = await verifySpec(makeLock(), peppolOnly, io);

    expect(summary).toEqual({ downloaded: 0, kept: 2, source: 'peppol-bis' });
    expect(urls).toEqual([]);
  });

  it('downloads an artefact that is not on disk yet', async () => {
    const { io, urls, vendor } = makeIo(
      { [easUrl]: '<eas/>' },
      { 'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch': PEPPOL_SCH },
    );

    const [summary] = await verifySpec(makeLock(), peppolOnly, io);

    expect(summary).toEqual({ downloaded: 1, kept: 1, source: 'peppol-bis' });
    expect(urls).toEqual([easUrl]);
    expect(vendor.get('peppol-bis/structure/codelist/eas.xml')).toBe('<eas/>');
  });

  it('re-downloads an artefact whose bytes were corrupted on disk', async () => {
    const { io, urls, vendor } = makeIo(
      { [easUrl]: '<eas/>' },
      {
        'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch': PEPPOL_SCH,
        'peppol-bis/structure/codelist/eas.xml': 'corrupted',
      },
    );

    const [summary] = await verifySpec(makeLock(), peppolOnly, io);

    expect(summary).toEqual({ downloaded: 1, kept: 1, source: 'peppol-bis' });
    expect(urls).toEqual([easUrl]);
    expect(vendor.get('peppol-bis/structure/codelist/eas.xml')).toBe('<eas/>');
  });

  it('fails hard when a download does not hash to what the lock pins', async () => {
    const { io, vendor } = makeIo(
      { [easUrl]: '<something-else/>' },
      { 'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch': PEPPOL_SCH },
    );

    await expect(verifySpec(makeLock(), peppolOnly, io)).rejects.toThrow(
      /^sha256 mismatch for peppol-bis\/structure\/codelist\/eas\.xml/,
    );
    await expect(verifySpec(makeLock(), peppolOnly, io)).rejects.toThrow(
      'pnpm spec:fetch --update --source peppol-bis --ref <ref>',
    );
    expect(vendor.has('peppol-bis/structure/codelist/eas.xml')).toBe(false);
  });

  it('reports what it did, per source', async () => {
    const { io, logs } = makeIo(
      {},
      {
        'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch': PEPPOL_SCH,
        'peppol-bis/structure/codelist/eas.xml': '<eas/>',
      },
    );

    await verifySpec(makeLock(), peppolOnly, io);

    expect(logs[0]).toContain('OpenPEPPOL/peppol-bis-invoice-3@dddddddd');
    expect(logs[0]).toContain('2 files (2 cached, 0 downloaded)');
  });
});

describe('updateSpec', () => {
  const tree = JSON.stringify({
    tree: [
      { path: 'rules/sch', type: 'tree' },
      { path: 'rules/sch/PEPPOL-EN16931-UBL.sch', type: 'blob' },
      { path: 'structure/codelist/eas.xml', type: 'blob' },
      { path: 'guide/index.adoc', type: 'blob' },
    ],
    truncated: false,
  });

  /**
   * Responses for a peppol-bis update that resolves `ref` to `commit`.
   *
   * @param ref - Branch the update resolves.
   * @param commit - SHA the branch points at.
   * @param easBody - Contents to serve for the code list.
   * @returns The URL-to-body map for {@link makeIo}.
   */
  const peppolResponses = (
    ref: string,
    commit: string,
    easBody: string,
  ): Record<string, string> => ({
    [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/branches/${ref}`]: JSON.stringify({
      commit: { sha: commit },
    }),
    [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/trees/${commit}?recursive=1`]: tree,
    [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${commit}/rules/sch/PEPPOL-EN16931-UBL.sch`]:
      PEPPOL_SCH,
    [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${commit}/structure/codelist/eas.xml`]: easBody,
  });

  it('resolves a branch through /branches and reports no change when nothing moved', async () => {
    const { io, urls, vendor } = makeIo(peppolResponses('2026-Q2-MR', 'd'.repeat(40), '<eas/>'));

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'peppol-bis']),
      io,
    );

    expect(urls[0]).toBe(`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/branches/2026-Q2-MR`);
    expect(result.changed).toBe(false);
    expect(result.report).toContain('- no file changed');
    expect(vendor.get('peppol-bis/structure/codelist/eas.xml')).toBe('<eas/>');
  });

  it('follows --drift to the newest release tag and reports its diff and version', async () => {
    const moved = 'e'.repeat(40);
    const { io, urls } = makeIo({
      ...refListing('OpenPEPPOL/peppol-bis-invoice-3', 'tags', PEPPOL_TAGS),
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/ref/tags/3.0.22`]: JSON.stringify({
        object: { sha: moved, type: 'commit' },
      }),
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/trees/${moved}?recursive=1`]: tree,
      [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${moved}/rules/sch/PEPPOL-EN16931-UBL.sch`]:
        '<!-- Last update: 2026 October hotfix 3.0.22. -->',
      [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${moved}/structure/codelist/eas.xml`]:
        '<eas-updated/>',
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--drift', '--source', 'peppol-bis']),
      io,
    );

    expect(urls[0]).toBe(`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/matching-refs/tags/`);
    expect(urls[1]).toBe(`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/ref/tags/3.0.22`);
    expect(result.changed).toBe(true);
    expect(result.report).toContain('### peppol-bis: 3.0.21 -> 3.0.22 (ref `3.0.22`)');
    expect(githubSource(result.lock, 'peppol-bis').refType).toBe('tag');
    expect(result.report).toContain('~ structure/codelist/eas.xml');
    expect(result.lock.sources['peppol-bis'].version).toBe('3.0.22');
  });

  it('fails the drift check when no upstream ref matches the release pattern', async () => {
    const { io } = makeIo(
      refListing('OpenPEPPOL/peppol-bis-invoice-3', 'tags', ['2026-Q4-MR', '3.1.0-rc1']),
    );

    await expect(
      updateSpec(makeLock(), parseFetchArgs(['--update', '--drift', '--source', 'peppol-bis']), io),
    ).rejects.toThrow(
      'No tag of OpenPEPPOL/peppol-bis-invoice-3 matches the drift pattern `^v?\\d+\\.\\d+\\.\\d+$`; fix `driftRef` in spec/spec.lock.json.',
    );
  });

  it('resolves a lightweight tag through /git/ref/tags, not /branches', async () => {
    const commit = 'f'.repeat(40);
    const { io, urls } = makeIo({
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/ref/tags/validation-1.3.16`]:
        JSON.stringify({ object: { sha: commit, type: 'commit' } }),
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/trees/${commit}?recursive=1`]:
        JSON.stringify({
          tree: [{ path: 'test/testfiles/a.xml', type: 'blob' }],
          truncated: false,
        }),
      [`${RAW}/ConnectingEurope/eInvoicing-EN16931/${commit}/test/testfiles/a.xml`]: '<a/>',
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'en16931']),
      io,
    );

    expect(urls[0]).toBe(
      `${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/ref/tags/validation-1.3.16`,
    );
    expect(urls.some((url) => url.includes('/branches/'))).toBe(false);
    expect(githubSource(result.lock, 'en16931').commit).toBe(commit);
  });

  it('dereferences an annotated tag to the commit it points at', async () => {
    const tagObject = '1'.repeat(40);
    const commit = '2'.repeat(40);
    const { io, urls } = makeIo({
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/ref/tags/validation-1.3.16`]:
        JSON.stringify({ object: { sha: tagObject, type: 'tag' } }),
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/tags/${tagObject}`]: JSON.stringify({
        object: { sha: commit },
      }),
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/trees/${commit}?recursive=1`]:
        JSON.stringify({
          tree: [{ path: 'test/testfiles/a.xml', type: 'blob' }],
          truncated: false,
        }),
      [`${RAW}/ConnectingEurope/eInvoicing-EN16931/${commit}/test/testfiles/a.xml`]: '<a/>',
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'en16931']),
      io,
    );

    expect(urls[1]).toBe(`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/tags/${tagObject}`);
    expect(githubSource(result.lock, 'en16931').commit).toBe(commit);
  });

  it('trusts an explicit commit ref without asking the API', async () => {
    const commit = '3'.repeat(40);
    const { io, urls } = makeIo({
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/trees/${commit}?recursive=1`]:
        JSON.stringify({
          tree: [{ path: 'test/testfiles/a.xml', type: 'blob' }],
          truncated: false,
        }),
      [`${RAW}/ConnectingEurope/eInvoicing-EN16931/${commit}/test/testfiles/a.xml`]: '<a/>',
    });

    await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'en16931', '--ref', commit, '--ref-type', 'commit']),
      io,
    );

    expect(urls[0]).toContain('/git/trees/');
  });

  it('checks a source without a driftRef against its own pin under --drift', async () => {
    const commit = 'c'.repeat(40);
    const { io, urls } = makeIo({
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/ref/tags/validation-1.3.16`]:
        JSON.stringify({ object: { sha: commit, type: 'commit' } }),
      [`${API}/repos/ConnectingEurope/eInvoicing-EN16931/git/trees/${commit}?recursive=1`]:
        JSON.stringify({
          tree: [{ path: 'test/testfiles/a.xml', type: 'blob' }],
          truncated: false,
        }),
      [`${RAW}/ConnectingEurope/eInvoicing-EN16931/${commit}/test/testfiles/a.xml`]: '<a/>',
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--drift', '--source', 'en16931']),
      io,
    );

    expect(urls.some((url) => url.includes('/matching-refs/'))).toBe(false);
    expect(result.changed).toBe(false);
    expect(githubSource(result.lock, 'en16931')).toMatchObject({
      ref: 'validation-1.3.16',
      refType: 'tag',
      version: '1.3.16',
    });
  });

  it('never writes to spec/vendor on a dry run, which is what makes --drift safe', async () => {
    const commit = '5'.repeat(40);
    const { io, vendor } = makeIo({
      ...refListing('OpenPEPPOL/peppol-bis-invoice-3', 'tags', PEPPOL_TAGS),
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/ref/tags/3.0.22`]: JSON.stringify({
        object: { sha: commit, type: 'commit' },
      }),
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/trees/${commit}?recursive=1`]: tree,
      [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${commit}/rules/sch/PEPPOL-EN16931-UBL.sch`]:
        PEPPOL_SCH,
      [`${RAW}/OpenPEPPOL/peppol-bis-invoice-3/${commit}/structure/codelist/eas.xml`]:
        '<eas-updated/>',
    });

    const options = parseFetchArgs(['--update', '--drift', '--source', 'peppol-bis']);
    const result = await updateSpec(makeLock(), options, io);

    expect(options.dryRun).toBe(true);
    expect(result.changed).toBe(true);
    expect([...vendor.keys()]).toEqual([]);
  });

  it('refuses a truncated Trees API response instead of silently missing artefacts', async () => {
    const { io } = makeIo({
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/branches/2026-Q2-MR`]: JSON.stringify({
        commit: { sha: 'd'.repeat(40) },
      }),
      [`${API}/repos/OpenPEPPOL/peppol-bis-invoice-3/git/trees/${'d'.repeat(40)}?recursive=1`]:
        JSON.stringify({ tree: [], truncated: true }),
    });

    await expect(
      updateSpec(makeLock(), parseFetchArgs(['--update', '--source', 'peppol-bis']), io),
    ).rejects.toThrow('too large for one Trees API response');
  });

  it('follows the xsd:import graph of an HTTP source instead of guessing its file list', async () => {
    const { io, urls } = makeIo({
      [`${OASIS}/common/UBL-CommonBasicComponents-2.1.xsd`]: '<cbc/>',
      [`${OASIS}/maindoc/UBL-Invoice-2.1.xsd`]:
        '<xsd:schema><xsd:import schemaLocation="../common/UBL-CommonBasicComponents-2.1.xsd"/></xsd:schema>',
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'ubl-2.1']),
      io,
    );

    expect(urls).toEqual([
      `${OASIS}/maindoc/UBL-Invoice-2.1.xsd`,
      `${OASIS}/common/UBL-CommonBasicComponents-2.1.xsd`,
    ]);
    expect(result.lock.sources['ubl-2.1'].files.map((file) => file.path)).toEqual([
      'common/UBL-CommonBasicComponents-2.1.xsd',
      'maindoc/UBL-Invoice-2.1.xsd',
    ]);
  });
});

describe('createDownloader', () => {
  /**
   * A `fetch` stub returning the given responses in order.
   *
   * @param responses - Responses to hand out, oldest first.
   * @returns A `fetch` implementation.
   */
  const stubFetch = (...responses: Response[]): typeof globalThis.fetch =>
    vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(responses.shift() ?? new Response('', { status: 500 })),
      );

  it('sends the GitHub token to GitHub hosts only', async () => {
    const fetchImpl = vi.fn().mockImplementation(() => Promise.resolve(new Response('ok')));
    const download = createDownloader({ fetch: fetchImpl, token: 'ghp_secret' });

    await download(`${RAW}/o/r/sha/file.xml`);
    await download(`${OASIS}/maindoc/UBL-Invoice-2.1.xsd`);

    expect(fetchImpl.mock.calls[0]?.[1].headers).toHaveProperty(
      'authorization',
      'Bearer ghp_secret',
    );
    expect(fetchImpl.mock.calls[1]?.[1].headers).not.toHaveProperty('authorization');
  });

  it('retries a transient failure and succeeds', async () => {
    const fetchImpl = stubFetch(new Response('', { status: 503 }), new Response('body'));
    const sleep = vi.fn().mockResolvedValue(undefined);
    const download = createDownloader({ fetch: fetchImpl, sleep });

    expect(new TextDecoder().decode(await download('https://example.com/a'))).toBe('body');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it('gives up immediately on a definitive failure, because a 404 will not fix itself', async () => {
    const fetchImpl = stubFetch(new Response('', { status: 404, statusText: 'Not Found' }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    const download = createDownloader({ fetch: fetchImpl, sleep });

    await expect(download('https://example.com/gone')).rejects.toThrow('404');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('gives up after the last attempt of a retryable failure', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('', { status: 500 }));
    const download = createDownloader({
      attempts: 2,
      fetch: fetchImpl,
      sleep: () => Promise.resolve(),
    });

    await expect(download('https://example.com/boom')).rejects.toThrow('500');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries a network error, which carries no status at all', async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new Error('ECONNRESET'))
      .mockResolvedValue(new Response('body'));
    const download = createDownloader({ fetch: fetchImpl, sleep: () => Promise.resolve() });

    expect(new TextDecoder().decode(await download('https://example.com/a'))).toBe('body');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
