import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { OracleLock } from './lock.ts';

import {
  artifactFileName,
  ensureArtifacts,
  parseOracleLock,
  readOracleLock,
  sha256,
} from './lock.ts';

const saxonBytes = new TextEncoder().encode('saxon');
const schxsltBytes = new TextEncoder().encode('schxslt');

const lock: OracleLock = {
  artifacts: [
    {
      name: 'Saxon-HE',
      role: 'classpath',
      sha256: sha256(saxonBytes),
      url: 'https://example.test/net/sf/saxon/Saxon-HE-12.10.jar',
      version: '12.10',
    },
    {
      entry: 'content/transpile.xsl',
      name: 'SchXslt2',
      role: 'transpiler',
      sha256: sha256(schxsltBytes),
      url: 'https://example.test/schxslt2-1.11.2.jar',
      version: '1.11.2',
    },
  ],
  lockfileVersion: 1,
};

let cacheDir: string;

beforeEach(() => {
  cacheDir = mkdtempSync(join(tmpdir(), 'oracle-lock-'));
});

afterEach(() => {
  rmSync(cacheDir, { force: true, recursive: true });
});

describe('the committed oracle.lock.json', () => {
  it('pins Saxon-HE 12.10, xmlresolver 5.3.3 with its data jar, and SchXslt2 1.11.2', () => {
    const committed = readOracleLock();

    expect(
      committed.artifacts.map(
        (artifact) => `${artifact.name} ${artifact.version} ${artifact.role}`,
      ),
    ).toEqual([
      'Saxon-HE 12.10 classpath',
      'xmlresolver 5.3.3 classpath',
      'xmlresolver-data 5.3.3 classpath',
      'SchXslt2 1.11.2 transpiler',
    ]);
    expect(committed.artifacts.every((artifact) => artifact.url.startsWith('https://'))).toBe(true);
  });
});

describe('parseOracleLock', () => {
  it('accepts a well-formed lock', () => {
    expect(parseOracleLock(JSON.stringify(lock))).toEqual(lock);
  });

  it('rejects other versions, missing fields, malformed hashes and a missing transpiler', () => {
    const [saxon, transpiler] = lock.artifacts as [
      OracleLock['artifacts'][0],
      OracleLock['artifacts'][0],
    ];

    expect(() => parseOracleLock('{"lockfileVersion":2,"artifacts":[]}')).toThrow(
      'lockfileVersion',
    );
    expect(() =>
      parseOracleLock(JSON.stringify({ ...lock, artifacts: [{ ...saxon, url: '' }, transpiler] })),
    ).toThrow('has no url');
    expect(() =>
      parseOracleLock(
        JSON.stringify({ ...lock, artifacts: [{ ...saxon, sha256: 'ABC' }, transpiler] }),
      ),
    ).toThrow('malformed sha256');
    expect(() => parseOracleLock(JSON.stringify({ ...lock, artifacts: [saxon] }))).toThrow(
      'exactly one transpiler',
    );
    // JSON.stringify leaves out an undefined property, so this is a transpiler without an entry.
    expect(() =>
      parseOracleLock(
        JSON.stringify({ ...lock, artifacts: [saxon, { ...transpiler, entry: undefined }] }),
      ),
    ).toThrow('exactly one transpiler');
  });
});

describe('ensureArtifacts', () => {
  const download = (urls: string[]) => (url: string) => {
    urls.push(url);
    return Promise.resolve(url.includes('saxon') ? saxonBytes : schxsltBytes);
  };

  it('downloads, verifies and caches every artefact, and builds the classpath and transpiler URL', async () => {
    const urls: string[] = [];
    const artifacts = await ensureArtifacts(lock, {
      cacheDir,
      download: download(urls),
      separator: ':',
    });

    expect(urls).toHaveLength(2);
    expect(artifacts.classpath).toBe(join(cacheDir, 'artifacts', 'Saxon-HE-12.10.jar'));
    expect(artifacts.transpiler).toBe(
      `jar:file://${join(cacheDir, 'artifacts', 'schxslt2-1.11.2.jar')}!/content/transpile.xsl`,
    );
    expect(artifacts.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(readFileSync(join(cacheDir, 'artifacts', 'Saxon-HE-12.10.jar'), 'utf8')).toBe('saxon');

    const again: string[] = [];
    await ensureArtifacts(lock, { cacheDir, download: download(again) });
    expect(again).toEqual([]);
  });

  it('downloads again when a cached file no longer matches', async () => {
    await ensureArtifacts(lock, { cacheDir, download: download([]) });
    writeFileSync(join(cacheDir, 'artifacts', 'Saxon-HE-12.10.jar'), 'tampered');

    const urls: string[] = [];
    await ensureArtifacts(lock, { cacheDir, download: download(urls) });
    expect(urls).toEqual(['https://example.test/net/sf/saxon/Saxon-HE-12.10.jar']);
  });

  it('refuses a download whose sha256 does not match the lock', async () => {
    await expect(
      ensureArtifacts(lock, {
        cacheDir,
        download: () => Promise.resolve(new TextEncoder().encode('evil')),
      }),
    ).rejects.toThrow('does not match oracle.lock.json');
  });

  it('names cached files after the last URL segment', () => {
    expect(artifactFileName(lock.artifacts[0]!)).toBe('Saxon-HE-12.10.jar');
  });
});
