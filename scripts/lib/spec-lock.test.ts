import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { SpecLock } from './spec-lock.ts';

import {
  describeFileDiff,
  diffLockFiles,
  formatSpecLock,
  readSpecLock,
  SPEC_LOCK_PATH,
  SPEC_SOURCES,
  writeSpecLock,
} from './spec-lock.ts';

const lock: SpecLock = {
  lockfileVersion: 2,
  sources: {
    en16931: {
      commit: '0'.repeat(40),
      files: [{ path: 'test/testfiles/a.xml', sha256: 'aa' }],
      include: ['test/testfiles/*.xml'],
      kind: 'github',
      license: 'EUPL-1.2',
      ref: 'validation-1.3.16',
      refType: 'tag',
      repo: 'ConnectingEurope/eInvoicing-EN16931',
      title: 'CEN EN 16931 validation artefacts',
      version: '1.3.16',
    },
    oioubl: {
      archive: {
        path: 'released/oioubl/OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip',
        sha256: 'dd',
      },
      commit: '2222222222222222222222222222222222222222',
      driftRef: {
        branch: 'master',
        directory: 'released/oioubl',
        pattern: String.raw`^OIOUBL_Schematron_\d{4}-\d{2}-\d{2}_v(\d+\.\d+\.\d+)\.[0-9a-f]+\.zip$`,
      },
      files: [{ path: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl', sha256: 'ee' }],
      host: 'https://git.erst.dk',
      include: ['Stylesheets/OIOUBL_Invoice_Schematron.xsl'],
      kind: 'gitlab-archive',
      license: 'Common Creative License',
      project: 'openebusiness/common',
      ref: '2222222222222222222222222222222222222222',
      refType: 'commit',
      title: 'OIOUBL 2.1 Schematron',
      version: '1.17.2',
    },
    'peppol-bis': {
      commit: '1'.repeat(40),
      driftRef: { pattern: '^v?\\d+\\.\\d+\\.\\d+$', refType: 'tag' },
      files: [{ path: 'structure/codelist/eas.xml', sha256: 'bb' }],
      include: ['structure/codelist/*.xml'],
      kind: 'github',
      license: 'Peppol BIS terms of use',
      ref: '2026-Q2-MR',
      refType: 'branch',
      repo: 'OpenPEPPOL/peppol-bis-invoice-3',
      title: 'Peppol BIS Billing 3.0',
      version: '3.0.21',
    },
    'ubl-2.1': {
      baseUrl: 'https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/',
      entryPoints: ['maindoc/UBL-Invoice-2.1.xsd'],
      files: [{ path: 'maindoc/UBL-Invoice-2.1.xsd', sha256: 'cc' }],
      kind: 'http',
      license: 'OASIS IPR Policy',
      ref: 'os-UBL-2.1',
      title: 'OASIS UBL 2.1 XML schemas',
      version: '2.1',
    },
  },
};

describe('SPEC_SOURCES', () => {
  it('names the four vendor directories', () => {
    expect(SPEC_SOURCES).toEqual(['en16931', 'oioubl', 'peppol-bis', 'ubl-2.1']);
  });
});

describe('diffLockFiles', () => {
  const before = [
    { path: 'a.xml', sha256: '1' },
    { path: 'b.xml', sha256: '2' },
    { path: 'c.xml', sha256: '3' },
  ];

  it('reports added, changed and removed files', () => {
    const after = [
      { path: 'a.xml', sha256: '1' },
      { path: 'b.xml', sha256: 'changed' },
      { path: 'd.xml', sha256: '4' },
    ];

    expect(diffLockFiles(before, after)).toEqual({
      added: ['d.xml'],
      changed: ['b.xml'],
      removed: ['c.xml'],
    });
  });

  it('reports nothing for identical file lists', () => {
    expect(diffLockFiles(before, before)).toEqual({ added: [], changed: [], removed: [] });
  });
});

describe('describeFileDiff', () => {
  it('renders one line per file, prefixed by the kind of change', () => {
    expect(describeFileDiff({ added: ['d.xml'], changed: ['b.xml'], removed: ['c.xml'] })).toEqual([
      '+ d.xml',
      '~ b.xml',
      '- c.xml',
    ]);
  });

  it('renders an empty list when nothing changed', () => {
    expect(describeFileDiff({ added: [], changed: [], removed: [] })).toEqual([]);
  });
});

describe('formatSpecLock', () => {
  it('produces formatted JSON that parses back to the same lock', async () => {
    const json = await formatSpecLock(lock);

    expect(json.endsWith('\n')).toBe(true);
    expect(json.includes('\t')).toBe(false);
    expect(JSON.parse(json)).toEqual(lock);
  });
});

describe('readSpecLock / writeSpecLock', () => {
  let directory = '';

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'spec-lock-'));
  });

  afterAll(async () => {
    await rm(directory, { force: true, recursive: true });
  });

  it('round-trips a lock through the file system', async () => {
    const path = join(directory, 'spec.lock.json');
    await writeSpecLock(lock, path);

    expect(readSpecLock(path)).toEqual(lock);
    expect(await readFile(path, 'utf8')).toBe(await formatSpecLock(lock));
  });

  it('reads the committed lock by default', () => {
    const committed = readSpecLock();

    expect(committed.lockfileVersion).toBe(2);
    expect(Object.keys(committed.sources).toSorted()).toEqual([...SPEC_SOURCES]);
    expect(SPEC_LOCK_PATH.endsWith('/spec/spec.lock.json')).toBe(true);
  });

  it('explains how to restore a missing lock', () => {
    const missing = join(directory, 'nope.json');

    expect(() => readSpecLock(missing)).toThrow(
      `Spec lock not found at ${missing}. It is committed: restore it with \`git checkout spec/spec.lock.json\`.`,
    );
  });

  it('rejects a lock written in an unknown format', async () => {
    const path = join(directory, 'future.json');
    await writeFile(path, JSON.stringify({ lockfileVersion: 99, sources: {} }), 'utf8');

    expect(() => readSpecLock(path)).toThrow(
      `Unsupported spec lock format (lockfileVersion 99) at ${path}; expected 2.`,
    );
  });
});
