import { describe, expect, it, vi } from 'vitest';

import type {
  GitHubSpecLockSource,
  GitLabArchiveSpecLockSource,
  SpecLock,
  SpecSource,
} from './spec-lock.ts';
import type { SpecIo } from './spec-sync.ts';

import { parseFetchArgs, sha256Hex } from './spec-fetch.ts';
import { createDownloader, updateSpec, verifySpec } from './spec-sync.ts';
import { buildZip } from './zip-fixture.ts';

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

const OIOUBL_PATTERN = String.raw`^OIOUBL_Schematron_\d{4}-\d{2}-\d{2}_v(\d+\.\d+\.\d+)\.[0-9a-f]+\.zip$`;
const OIOUBL_ARCHIVE = 'released/oioubl/OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip';
const OIOUBL_COMMIT = '4'.repeat(40);

/**
 * A release archive with the two entries the test lock selects and one it does not.
 *
 * @param xsl - Contents of the compiled Invoice stylesheet.
 * @returns The archive's bytes.
 */
const oioublZip = (xsl = '<xsl:stylesheet/>'): Uint8Array =>
  buildZip([
    { data: '', name: 'Stylesheets/' },
    { data: xsl, name: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl' },
    { data: '<Order/>', name: 'Stylesheets/OIOUBL_Order_Schematron.xsl' },
    { data: '<Invoice/>', name: 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml' },
  ]);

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
      oioubl: {
        archive: { path: OIOUBL_ARCHIVE, sha256: sha256Hex(oioublZip()) },
        commit: OIOUBL_COMMIT,
        driftRef: { branch: 'master', directory: 'released/oioubl', pattern: OIOUBL_PATTERN },
        files: [
          { path: 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml', sha256: hash('<Invoice/>') },
          {
            path: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
            sha256: hash('<xsl:stylesheet/>'),
          },
        ],
        host: 'https://git.erst.dk',
        include: ['Eksempelfiler/*.xml', 'Stylesheets/OIOUBL_Invoice_Schematron.xsl'],
        kind: 'gitlab-archive',
        license: 'Common Creative License',
        project: 'openebusiness/common',
        ref: OIOUBL_COMMIT,
        refType: 'commit',
        title: 'OIOUBL 2.1 Schematron',
        version: '1.17.2',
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
  responses: Record<string, string | Uint8Array>,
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
        return Promise.resolve(typeof body === 'string' ? bytes(body) : body);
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

/**
 * Narrows a lock entry to the GitLab archive variant.
 *
 * @param lock - The lock to look in.
 * @returns The `oioubl` lock entry.
 */
function archiveSource(lock: SpecLock): GitLabArchiveSpecLockSource {
  const source = lock.sources.oioubl;
  if (source.kind !== 'gitlab-archive') {
    throw new Error('oioubl is not an archive source.');
  }
  return source;
}

const GITLAB = 'https://git.erst.dk/api/v4/projects/openebusiness%2Fcommon';

/**
 * Where the fetcher downloads a release archive from.
 *
 * @param path - Path of the archive in the repository.
 * @param commit - The commit it is read at.
 * @returns The URL.
 */
const archiveUrl = (path: string, commit: string): string =>
  `${GITLAB}/repository/files/${encodeURIComponent(path)}/raw?ref=${commit}`;

const oioublOnly = parseFetchArgs(['--source', 'oioubl']);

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

  it('names an HTTP source by its release in the log', async () => {
    const { io, logs } = makeIo(
      {},
      {
        'ubl-2.1/common/UBL-CommonBasicComponents-2.1.xsd': '<cbc/>',
        'ubl-2.1/maindoc/UBL-Invoice-2.1.xsd': '<invoice/>',
      },
    );

    await verifySpec(makeLock(), parseFetchArgs(['--source', 'ubl-2.1']), io);

    expect(logs[0]).toMatch(/^ubl-2\.1 +2\.1 +os-UBL-2\.1 /);
  });
});

describe('verifySpec on an archive source', () => {
  const pinnedUrl = archiveUrl(OIOUBL_ARCHIVE, OIOUBL_COMMIT);

  it('downloads the archive once, checks it, and extracts only the missing entries', async () => {
    const { io, logs, urls, vendor } = makeIo(
      { [pinnedUrl]: oioublZip() },
      { 'oioubl/Eksempelfiler/OIOUBL_Invoice_v2p2.xml': 'corrupted' },
    );

    const [summary] = await verifySpec(makeLock(), oioublOnly, io);

    expect(summary).toEqual({ downloaded: 2, kept: 0, source: 'oioubl' });
    expect(urls).toEqual([pinnedUrl]);
    expect(vendor.get('oioubl/Eksempelfiler/OIOUBL_Invoice_v2p2.xml')).toBe('<Invoice/>');
    expect(vendor.get('oioubl/Stylesheets/OIOUBL_Invoice_Schematron.xsl')).toBe(
      '<xsl:stylesheet/>',
    );
    expect(vendor.has('oioubl/Stylesheets/OIOUBL_Order_Schematron.xsl')).toBe(false);
    expect(logs[0]).toContain('openebusiness/common@44444444');
  });

  it('does not download the archive when every entry is already on disk', async () => {
    const { io, urls } = makeIo(
      {},
      {
        'oioubl/Eksempelfiler/OIOUBL_Invoice_v2p2.xml': '<Invoice/>',
        'oioubl/Stylesheets/OIOUBL_Invoice_Schematron.xsl': '<xsl:stylesheet/>',
      },
    );

    const [summary] = await verifySpec(makeLock(), oioublOnly, io);

    expect(summary).toEqual({ downloaded: 0, kept: 2, source: 'oioubl' });
    expect(urls).toEqual([]);
  });

  it('fails hard when the archive does not hash to what the lock pins, before reading it', async () => {
    const { io, vendor } = makeIo({ [pinnedUrl]: oioublZip('<tampered/>') });

    const failure = verifySpec(makeLock(), oioublOnly, io);

    await expect(failure).rejects.toThrow(
      `sha256 mismatch for the oioubl archive ${OIOUBL_ARCHIVE}`,
    );
    await expect(failure).rejects.toThrow(
      'pnpm spec:fetch --update --source oioubl --ref <commit> --ref-type commit --archive <path>',
    );
    expect(vendor.size).toBe(0);
  });

  it('fails hard when an extracted entry does not hash to what the lock pins', async () => {
    const lock = makeLock();
    const tampered = oioublZip('<tampered/>');
    const source = archiveSource(lock);
    const sources = {
      ...lock.sources,
      oioubl: { ...source, archive: { ...source.archive, sha256: sha256Hex(tampered) } },
    };
    const { io } = makeIo({ [pinnedUrl]: tampered });

    await expect(verifySpec({ ...lock, sources }, oioublOnly, io)).rejects.toThrow(
      /^sha256 mismatch for oioubl\/Stylesheets\/OIOUBL_Invoice_Schematron\.xsl/,
    );
  });

  it('fails when the lock pins an entry the archive does not have', async () => {
    const lock = makeLock();
    const source = archiveSource(lock);
    const sources = {
      ...lock.sources,
      oioubl: { ...source, files: [...source.files, { path: 'gone.xml', sha256: '' }] },
    };
    const { io } = makeIo({ [pinnedUrl]: oioublZip() });

    await expect(verifySpec({ ...lock, sources }, oioublOnly, io)).rejects.toThrow(
      `The oioubl archive ${OIOUBL_ARCHIVE} has no entry \`gone.xml\`.`,
    );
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

describe('updateSpec on an archive source', () => {
  const newer = 'released/oioubl/OIOUBL_Schematron_2026-11-01_v1.18.0.0123abcd.zip';
  const master = '6'.repeat(40);

  /**
   * A GitLab tree listing of the release directory.
   *
   * @param names - The file names in it.
   * @returns The URL-to-body entry for {@link makeIo}.
   */
  const listing = (names: readonly string[]): Record<string, string> => ({
    [`${GITLAB}/repository/tree?path=released%2Foioubl&ref=${master}&per_page=100`]: JSON.stringify(
      [
        { name: 'Codelist_documentation', type: 'tree' },
        ...names.map((name) => ({ name, type: 'blob' })),
      ],
    ),
  });

  const masterBranch = {
    [`${GITLAB}/repository/branches/master`]: JSON.stringify({ commit: { id: master } }),
  };

  it('re-reads the pinned archive at the pinned commit and reports no change', async () => {
    const { io, urls, vendor } = makeIo({
      [archiveUrl(OIOUBL_ARCHIVE, OIOUBL_COMMIT)]: oioublZip(),
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--source', 'oioubl']),
      io,
    );

    expect(urls).toEqual([archiveUrl(OIOUBL_ARCHIVE, OIOUBL_COMMIT)]);
    expect(result.changed).toBe(false);
    expect(result.lock.sources.oioubl).toEqual(makeLock().sources.oioubl);
    expect(result.report).toContain(`- archive: \`${OIOUBL_ARCHIVE}\``);
    expect(result.report).not.toContain('- re-pin:');
    expect(vendor.get('oioubl/Eksempelfiler/OIOUBL_Invoice_v2p2.xml')).toBe('<Invoice/>');
  });

  it('follows --drift to the newest release archive on the drift branch', async () => {
    const { io, urls, vendor } = makeIo({
      ...masterBranch,
      ...listing([
        'OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip',
        'OIOUBL_Schematron_2026-11-01_v1.18.0.0123abcd.zip',
        'OIOUBL_Schematron_2026-12-01_v1.19.RC.0123abcd.zip',
        'readme.adoc',
      ]),
      [archiveUrl(newer, master)]: oioublZip('<xsl:stylesheet version="1.18"/>'),
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs(['--update', '--drift', '--source', 'oioubl']),
      io,
    );

    expect(urls[0]).toBe(`${GITLAB}/repository/branches/master`);
    expect(result.changed).toBe(true);
    expect(result.report).toContain('### oioubl: 1.17.2 -> 1.18.0 (ref `master`)');
    expect(result.report).toContain(`- pin: \`openebusiness/common@${master}\``);
    expect(result.report).toContain(
      `- re-pin: \`pnpm spec:fetch --update --source oioubl --ref ${master} --ref-type commit --archive ${newer}\``,
    );
    expect(result.report).toContain('~ Stylesheets/OIOUBL_Invoice_Schematron.xsl');
    expect(archiveSource(result.lock)).toMatchObject({
      archive: { path: newer },
      commit: master,
      ref: 'master',
      refType: 'branch',
      version: '1.18.0',
    });
    expect(vendor.size).toBe(0);
  });

  it('fails the drift check when the listing may be cut short or no archive matches', async () => {
    const full = Array.from({ length: 100 }, (_, index) => `file-${String(index)}.adoc`);
    const drift = parseFetchArgs(['--update', '--drift', '--source', 'oioubl']);

    await expect(
      updateSpec(makeLock(), drift, makeIo({ ...masterBranch, ...listing(full) }).io),
    ).rejects.toThrow('fills a whole page; the drift check would miss releases.');
    await expect(
      updateSpec(makeLock(), drift, makeIo({ ...masterBranch, ...listing(['readme.adoc']) }).io),
    ).rejects.toThrow(
      `No file in released/oioubl of openebusiness/common matches the drift pattern \`${OIOUBL_PATTERN}\`; fix \`driftRef\` in spec/spec.lock.json.`,
    );
  });

  it('re-pins to the archive --archive names, at the commit of the ref it is given', async () => {
    const tag = '7'.repeat(40);
    const { io, urls } = makeIo({
      [`${GITLAB}/repository/tags/v1.18.0`]: JSON.stringify({ commit: { id: tag } }),
      [archiveUrl(newer, tag)]: oioublZip(),
    });

    const result = await updateSpec(
      makeLock(),
      parseFetchArgs([
        '--update',
        '--source',
        'oioubl',
        '--archive',
        newer,
        '--ref',
        'v1.18.0',
        '--ref-type',
        'tag',
      ]),
      io,
    );

    expect(urls[0]).toBe(`${GITLAB}/repository/tags/v1.18.0`);
    expect(archiveSource(result.lock)).toMatchObject({
      archive: { path: newer, sha256: sha256Hex(oioublZip()) },
      commit: tag,
      version: '1.18.0',
    });
    expect(result.changed).toBe(true);
  });

  it('keeps the pinned archive and version of a source without a driftRef under --drift', async () => {
    const lock = makeLock();
    const { driftRef: _dropped, ...source } = archiveSource(lock);
    const sources = {
      ...lock.sources,
      oioubl: { ...source, ref: 'master', refType: 'branch' as const },
    };
    const { io } = makeIo({ ...masterBranch, [archiveUrl(OIOUBL_ARCHIVE, master)]: oioublZip() });

    const result = await updateSpec(
      { ...lock, sources },
      parseFetchArgs(['--update', '--drift', '--source', 'oioubl']),
      io,
    );

    expect(result.changed).toBe(false);
    expect(archiveSource(result.lock)).toMatchObject({
      archive: { path: OIOUBL_ARCHIVE },
      commit: master,
      version: '1.17.2',
    });
  });

  it('refuses --archive for a source that does not pin an archive', async () => {
    await expect(
      updateSpec(
        makeLock(),
        parseFetchArgs(['--update', '--source', 'peppol-bis', '--archive', 'a.zip']),
        makeIo({}).io,
      ),
    ).rejects.toThrow(
      '`--archive` re-pins a source that pins a release archive; `peppol-bis` does not.',
    );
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
