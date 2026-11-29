import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { SpecLock } from './spec-lock.ts';

import {
  createSpecFiles,
  listSpecFiles,
  readSpecFile,
  SPEC_VERSIONS,
  specFile,
  specProvenance,
} from './spec-files.ts';

const lock: SpecLock = {
  lockfileVersion: 2,
  sources: {
    en16931: {
      commit: 'c'.repeat(40),
      files: [{ path: 'test/testfiles/a.xml', sha256: '' }],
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
      archive: {
        path: 'released/oioubl/OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip',
        sha256: 'dd',
      },
      commit: 'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
      driftRef: {
        branch: 'master',
        directory: 'released/oioubl',
        pattern: String.raw`^OIOUBL_Schematron_\d{4}-\d{2}-\d{2}_v(\d+\.\d+\.\d+)\.[0-9a-f]+\.zip$`,
      },
      files: [{ path: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl', sha256: '' }],
      host: 'https://git.erst.dk',
      include: ['Stylesheets/OIOUBL_Invoice_Schematron.xsl'],
      kind: 'gitlab-archive',
      license: 'Common Creative License',
      project: 'openebusiness/common',
      ref: 'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
      refType: 'commit',
      title: 'OIOUBL 2.1 Schematron',
      version: '1.17.2',
    },
    'peppol-bis': {
      commit: 'd'.repeat(40),
      driftRef: { pattern: '^v?\\d+\\.\\d+\\.\\d+$', refType: 'tag' },
      files: [
        { path: 'rules/sch/PEPPOL-EN16931-UBL.sch', sha256: '' },
        { path: 'structure/codelist/UNCL5305.xml', sha256: '' },
        { path: 'structure/codelist/eas.xml', sha256: '' },
        { path: 'structure/syntax/part/item.xml', sha256: '' },
      ],
      include: ['structure/**/*.xml'],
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
      files: [{ path: 'maindoc/UBL-Invoice-2.1.xsd', sha256: '' }],
      kind: 'http',
      license: 'OASIS',
      ref: 'os-UBL-2.1',
      title: 'OASIS UBL 2.1',
      version: '2.1',
    },
  },
};

describe('createSpecFiles', () => {
  let vendorDir = '';
  let files = createSpecFiles({ lock, vendorDir: '' });

  beforeAll(async () => {
    vendorDir = await mkdtemp(join(tmpdir(), 'spec-files-'));
    files = createSpecFiles({ lock, vendorDir });

    for (const path of [
      'peppol-bis/rules/sch/PEPPOL-EN16931-UBL.sch',
      'peppol-bis/structure/codelist/UNCL5305.xml',
      'peppol-bis/structure/syntax/part/item.xml',
      'en16931/test/testfiles/a.xml',
      'ubl-2.1/maindoc/UBL-Invoice-2.1.xsd',
    ]) {
      const target = join(vendorDir, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, `<x>${path}</x>`, 'utf8');
    }
    // `peppol-bis/structure/codelist/eas.xml` is in the lock but deliberately not on disk.
  });

  afterAll(async () => {
    await rm(vendorDir, { force: true, recursive: true });
  });

  describe('specFile', () => {
    it('resolves a lock entry to an absolute path under spec/vendor', () => {
      expect(files.specFile('peppol-bis', 'structure/codelist/UNCL5305.xml')).toBe(
        join(vendorDir, 'peppol-bis/structure/codelist/UNCL5305.xml'),
      );
    });

    it('tells the caller to fetch when the artefact is pinned but not on disk', () => {
      expect(() => files.specFile('peppol-bis', 'structure/codelist/eas.xml')).toThrow(
        'Spec artefact `peppol-bis/structure/codelist/eas.xml` is missing. Run `pnpm spec:fetch`.',
      );
    });

    it('rejects a path the lock does not pin, listing what is available', () => {
      expect(() => files.specFile('peppol-bis', 'structure/codelist/nope.xml')).toThrow(
        'Spec artefact `peppol-bis/structure/codelist/nope.xml` is not pinned in spec/spec.lock.json.',
      );
    });
  });

  describe('readSpecFile', () => {
    it('reads a pinned artefact as UTF-8 text', () => {
      expect(files.readSpecFile('en16931', 'test/testfiles/a.xml')).toBe(
        '<x>en16931/test/testfiles/a.xml</x>',
      );
    });

    it('tells the caller to fetch when the artefact is missing', () => {
      expect(() => files.readSpecFile('peppol-bis', 'structure/codelist/eas.xml')).toThrow(
        'Run `pnpm spec:fetch`',
      );
    });
  });

  describe('listSpecFiles', () => {
    it('lists the pinned paths matching a glob, sorted', () => {
      expect(files.listSpecFiles('peppol-bis', 'structure/codelist/*.xml')).toEqual([
        'structure/codelist/UNCL5305.xml',
        'structure/codelist/eas.xml',
      ]);
    });

    it('lists everything of a source for `**`', () => {
      expect(files.listSpecFiles('ubl-2.1', '**')).toEqual(['maindoc/UBL-Invoice-2.1.xsd']);
    });

    it('fails when a glob matches nothing, because a generator silently emitting less is worse', () => {
      expect(() => files.listSpecFiles('peppol-bis', 'structure/gone/*.xml')).toThrow(
        'No spec artefact of `peppol-bis` matches `structure/gone/*.xml` in spec/spec.lock.json.',
      );
    });
  });

  describe('versions', () => {
    it('exposes the pins the lock records', () => {
      expect(files.versions['peppol-bis']).toEqual({
        origin: 'OpenPEPPOL/peppol-bis-invoice-3',
        ref: '2026-Q2-MR',
        revision: 'd'.repeat(40),
        version: '3.0.21',
      });
      expect(files.versions.oioubl).toEqual({
        origin: 'git.erst.dk/openebusiness/common',
        ref: 'e'.repeat(40),
        revision: 'e'.repeat(40),
        version: '1.17.2',
      });
      expect(files.versions['ubl-2.1']).toEqual({
        origin: 'https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/',
        ref: 'os-UBL-2.1',
        revision: 'os-UBL-2.1',
        version: '2.1',
      });
    });
  });
});

describe('the accessors bound to the committed lock', () => {
  it('pins Peppol BIS Billing 3.0.22 and CEN 1.3.16', () => {
    expect(SPEC_VERSIONS['peppol-bis'].version).toBe('3.0.22');
    expect(SPEC_VERSIONS['peppol-bis'].origin).toBe('OpenPEPPOL/peppol-bis-invoice-3');
    expect(SPEC_VERSIONS.en16931.version).toBe('1.3.16');
    expect(SPEC_VERSIONS['ubl-2.1'].version).toBe('2.1');
  });

  it('pins the OIOUBL 2.1 Schematron 1.17.2 at the commit that published it', () => {
    expect(SPEC_VERSIONS.oioubl).toEqual({
      origin: 'git.erst.dk/openebusiness/common',
      ref: '43bc563ef00845511db3176161398750b10eda6d',
      revision: '43bc563ef00845511db3176161398750b10eda6d',
      version: '1.17.2',
    });
    expect(readSpecFile('oioubl', 'Stylesheets/OIOUBL_Invoice_Schematron.xsl')).toContain(
      'Version 1.17.2',
    );
  });

  it('renders provenance for the generated-file headers', () => {
    expect(specProvenance('peppol-bis')).toBe(
      `OpenPEPPOL/peppol-bis-invoice-3@${SPEC_VERSIONS['peppol-bis'].revision} (3.0.22)`,
    );
  });

  it('pins the CEN test corpus at the CEN version the pinned Peppol Schematron embeds', () => {
    const embedded = /Schematron version ([\d.]+)/.exec(
      readSpecFile('peppol-bis', 'rules/sch/CEN-EN16931-UBL.sch'),
    )?.[1];

    expect(embedded).toBeDefined();
    expect(SPEC_VERSIONS.en16931.version).toBe(embedded);
  });

  it('lists the 17 VEFA code lists', () => {
    expect(listSpecFiles('peppol-bis', 'structure/codelist/*.xml')).toHaveLength(17);
  });

  it('reads a fetched artefact', () => {
    expect(readSpecFile('peppol-bis', 'structure/codelist/SEPA.xml')).toContain(
      '<Identifier>SEPA</Identifier>',
    );
    expect(specFile('peppol-bis', 'structure/codelist/SEPA.xml')).toContain(
      '/spec/vendor/peppol-bis/structure/codelist/SEPA.xml',
    );
  });
});
