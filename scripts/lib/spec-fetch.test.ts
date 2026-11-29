import { describe, expect, it } from 'vitest';

import {
  archiveVersion,
  collectSchemaLocations,
  deriveCenVersion,
  derivePeppolVersion,
  isRetryableStatus,
  parseFetchArgs,
  requestHeaders,
  resolveRelativePath,
  selectArchiveEntries,
  selectLatestArchive,
  selectLatestRelease,
  selectTreePaths,
  sha256Hex,
} from './spec-fetch.ts';

describe('parseFetchArgs', () => {
  it('fetches every source per the lock by default', () => {
    expect(parseFetchArgs([])).toEqual({
      archive: undefined,
      drift: false,
      dryRun: false,
      ref: undefined,
      refType: undefined,
      sources: ['en16931', 'oioubl', 'peppol-bis', 'ubl-2.1'],
      update: false,
    });
  });

  it('restricts the run to the selected sources, in lock order', () => {
    expect(parseFetchArgs(['--source', 'ubl-2.1', '--source', 'peppol-bis']).sources).toEqual([
      'peppol-bis',
      'ubl-2.1',
    ]);
  });

  it('parses an update that re-pins one source to a ref', () => {
    expect(parseFetchArgs(['--update', '--source', 'peppol-bis', '--ref', '2026-Q4-DEV'])).toEqual({
      archive: undefined,
      drift: false,
      dryRun: false,
      ref: '2026-Q4-DEV',
      refType: undefined,
      sources: ['peppol-bis'],
      update: true,
    });
  });

  it('parses the nightly drift check', () => {
    expect(parseFetchArgs(['--update', '--dry-run', '--drift'])).toEqual({
      archive: undefined,
      drift: true,
      dryRun: true,
      ref: undefined,
      refType: undefined,
      sources: ['en16931', 'oioubl', 'peppol-bis', 'ubl-2.1'],
      update: true,
    });
  });

  it('parses an update that re-pins an archive source to another release archive', () => {
    const archive = 'released/oioubl/OIOUBL_Schematron_2026-11-01_v1.18.0.0123abcd.zip';

    expect(parseFetchArgs(['--update', '--source', 'oioubl', '--archive', archive])).toMatchObject({
      archive,
      ref: undefined,
      sources: ['oioubl'],
      update: true,
    });
    expect(parseFetchArgs(['--update', '--source=oioubl', `--archive=${archive}`]).archive).toBe(
      archive,
    );
  });

  it('makes `--drift` imply `--dry-run`, so a nightly run can never re-pin the lock', () => {
    expect(parseFetchArgs(['--update', '--drift']).dryRun).toBe(true);
    expect(parseFetchArgs(['--update', '--drift', '--source', 'peppol-bis']).dryRun).toBe(true);
    expect(parseFetchArgs(['--update']).dryRun).toBe(false);
  });

  it('accepts `--source=value` and `--ref=value`', () => {
    expect(parseFetchArgs(['--update', '--source=peppol-bis', '--ref=master']).ref).toBe('master');
  });

  it('parses the ref type, which disambiguates a branch and a tag of the same name', () => {
    expect(
      parseFetchArgs([
        '--update',
        '--source',
        'en16931',
        '--ref',
        'validation-1.3.17',
        '--ref-type',
        'tag',
      ]).refType,
    ).toBe('tag');
  });

  it('rejects an unknown ref type', () => {
    expect(() =>
      parseFetchArgs(['--update', '--source', 'en16931', '--ref', 'x', '--ref-type', 'release']),
    ).toThrow('Unknown ref type `release`; expected one of branch, commit, tag.');
  });

  it('rejects a ref type without a ref', () => {
    expect(() => parseFetchArgs(['--update', '--ref-type', 'tag'])).toThrow(
      '`--ref-type` is only valid together with `--ref`.',
    );
  });

  it('rejects an unknown flag', () => {
    expect(() => parseFetchArgs(['--force'])).toThrow('Unknown option `--force`.');
  });

  it('rejects an unknown source', () => {
    expect(() => parseFetchArgs(['--source', 'cii'])).toThrow(
      'Unknown source `cii`; expected one of en16931, oioubl, peppol-bis, ubl-2.1.',
    );
  });

  it('rejects a flag that needs a value but has none', () => {
    expect(() => parseFetchArgs(['--source'])).toThrow('Option `--source` needs a value.');
    expect(() => parseFetchArgs(['--update', '--ref'])).toThrow('Option `--ref` needs a value.');
  });

  it('rejects update-only options outside an update', () => {
    expect(() => parseFetchArgs(['--ref', 'master'])).toThrow(
      '`--ref` is only valid together with `--update`.',
    );
    expect(() => parseFetchArgs(['--dry-run'])).toThrow(
      '`--dry-run` is only valid together with `--update`.',
    );
    expect(() => parseFetchArgs(['--drift'])).toThrow(
      '`--drift` is only valid together with `--update`.',
    );
    expect(() => parseFetchArgs(['--ref-type', 'tag'])).toThrow(
      '`--ref-type` is only valid together with `--update`.',
    );
    expect(() => parseFetchArgs(['--archive', 'a.zip'])).toThrow(
      '`--archive` is only valid together with `--update`.',
    );
  });

  it('rejects a ref that is not aimed at exactly one source', () => {
    expect(() => parseFetchArgs(['--update', '--ref', 'master'])).toThrow(
      '`--ref` needs exactly one `--source`.',
    );
    expect(() => parseFetchArgs(['--update', '--archive', 'a.zip'])).toThrow(
      '`--archive` needs exactly one `--source`.',
    );
  });

  it('rejects combining an explicit ref with the drift refs', () => {
    expect(() =>
      parseFetchArgs(['--update', '--drift', '--source', 'peppol-bis', '--ref', 'master']),
    ).toThrow('`--drift` and `--ref` are mutually exclusive.');
    expect(() =>
      parseFetchArgs(['--update', '--drift', '--source', 'oioubl', '--archive', 'a.zip']),
    ).toThrow('`--drift` and `--archive` are mutually exclusive.');
  });
});

describe('requestHeaders', () => {
  const token = 'ghp_secret';

  it('authorizes GitHub hosts, where the token buys a higher rate limit', () => {
    expect(requestHeaders('https://api.github.com/repos/o/r/branches/main', 'a', token)).toEqual({
      accept: 'a',
      authorization: `Bearer ${token}`,
      'user-agent': 'einvoice-ts-spec-fetch',
    });
    expect(requestHeaders('https://raw.githubusercontent.com/o/r/sha/f.xml', '*/*', token)).toEqual(
      {
        accept: '*/*',
        authorization: `Bearer ${token}`,
        'user-agent': 'einvoice-ts-spec-fetch',
      },
    );
  });

  it('never sends the token anywhere else, however the token got into the environment', () => {
    for (const url of [
      'https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/maindoc/UBL-Invoice-2.1.xsd',
      'https://github.com/o/r',
      'https://raw.githubusercontent.com.evil.example/o/r/sha/f.xml',
      'http://localhost:8080/f.xml',
    ]) {
      expect(requestHeaders(url, '*/*', token)).toEqual({
        accept: '*/*',
        'user-agent': 'einvoice-ts-spec-fetch',
      });
    }
  });

  it('sends no authorization when there is no token', () => {
    for (const value of [undefined, '']) {
      expect(requestHeaders('https://api.github.com/repos/o/r', '*/*', value)).toEqual({
        accept: '*/*',
        'user-agent': 'einvoice-ts-spec-fetch',
      });
    }
  });
});

describe('isRetryableStatus', () => {
  it('retries rate limits, timeouts and server errors', () => {
    for (const status of [408, 425, 429, 500, 502, 503, 504]) {
      expect(isRetryableStatus(status)).toBe(true);
    }
  });

  it('does not retry a definitive answer', () => {
    for (const status of [400, 401, 403, 404, 410, 422]) {
      expect(isRetryableStatus(status)).toBe(false);
    }
  });
});

describe('sha256Hex', () => {
  it('hashes bytes into lowercase hex', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('selectTreePaths', () => {
  const tree = [
    { path: 'structure/codelist', type: 'tree' },
    { path: 'structure/codelist/eas.xml', type: 'blob' },
    { path: 'structure/codelist/UNCL5305.xml', type: 'blob' },
    { path: 'rules/sch/PEPPOL-EN16931-UBL.sch', type: 'blob' },
    { path: 'rules/sch/README.md', type: 'blob' },
    { path: 'guide/bis/index.adoc', type: 'blob' },
  ];

  it('keeps the blobs matching a glob, sorted, and drops trees', () => {
    expect(selectTreePaths(tree, ['structure/codelist/*.xml', 'rules/sch/*.sch'])).toEqual([
      'rules/sch/PEPPOL-EN16931-UBL.sch',
      'structure/codelist/UNCL5305.xml',
      'structure/codelist/eas.xml',
    ]);
  });

  it('never returns the same path twice when globs overlap', () => {
    expect(selectTreePaths(tree, ['structure/codelist/*.xml', 'structure/**'])).toEqual([
      'structure/codelist/UNCL5305.xml',
      'structure/codelist/eas.xml',
    ]);
  });

  it('fails loudly when a glob matches nothing, because that means the upstream tree moved', () => {
    expect(() => selectTreePaths(tree, ['structure/codelist/*.xml', 'rules/gone/*.xml'])).toThrow(
      'Path glob `rules/gone/*.xml` matched no file in the repository tree.',
    );
  });
});

describe('selectArchiveEntries', () => {
  const names = [
    'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
    'Stylesheets/OIOUBL_Order_Schematron.xsl',
    'Eksempelfiler/OIOUBL_Invoice_v2p2.xml',
    'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml',
  ];

  it('keeps the entries matching a glob, sorted', () => {
    expect(
      selectArchiveEntries(
        names,
        ['Stylesheets/OIOUBL_Invoice_Schematron.xsl', 'Eksempelfiler/*.xml'],
        'r.zip',
      ),
    ).toEqual([
      'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml',
      'Eksempelfiler/OIOUBL_Invoice_v2p2.xml',
      'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
    ]);
  });

  it('fails loudly when a glob matches nothing, because that means the archive changed layout', () => {
    expect(() => selectArchiveEntries(names, ['Stylesheets/SCH/*.xml'], 'r.zip')).toThrow(
      'Path glob `Stylesheets/SCH/*.xml` matched no file in the archive `r.zip`.',
    );
  });
});

describe('selectLatestArchive / archiveVersion', () => {
  const pattern = String.raw`^OIOUBL_Schematron_\d{4}-\d{2}-\d{2}_v(\d+\.\d+\.\d+)\.[0-9a-f]+\.zip$`;
  const listing = [
    'OIOUBL_Schematron_2024-06-21_v1.14.2.1f1a049f.zip',
    'OIOUBL_Schematron_2026-01-15_v1.17.RC.6ff27c6a.zip',
    'OIOUBL_Schematron_2026-02-19_v1.17.1.2f90db3a.zip',
    'OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip',
    'OIOUBL_Schematron_2026-06-01_v1.4.9.00000000.zip',
    'OIOUBLchangelist1.17.adoc',
    'readme.adoc',
  ];

  it('picks the highest version, not the latest date, and skips release candidates', () => {
    expect(selectLatestArchive(listing, pattern)).toBe(
      'OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip',
    );
    expect(selectLatestArchive(['readme.adoc'], pattern)).toBeUndefined();
  });

  it('reads the version out of an archive name or path', () => {
    expect(
      archiveVersion('released/oioubl/OIOUBL_Schematron_2026-05-01_v1.17.2.ec0bcd89.zip', pattern),
    ).toBe('1.17.2');
    expect(archiveVersion('OIOUBL_Schematron_2026-01-15_v1.17.RC.6ff27c6a.zip', pattern)).toBe(
      undefined,
    );
  });
});

describe('collectSchemaLocations', () => {
  const xsd = `<?xml version="1.0"?>
    <xsd:schema>
      <xsd:import namespace="urn:a"
                  schemaLocation="../common/UBL-CommonAggregateComponents-2.1.xsd"/>
      <xsd:include schemaLocation="../common/UBL-CommonBasicComponents-2.1.xsd"/>
      <xsd:import schemaLocation="../common/UBL-CommonBasicComponents-2.1.xsd"/>
    </xsd:schema>`;

  it('collects every referenced schema once, in document order', () => {
    expect(collectSchemaLocations(xsd)).toEqual([
      '../common/UBL-CommonAggregateComponents-2.1.xsd',
      '../common/UBL-CommonBasicComponents-2.1.xsd',
    ]);
  });

  it('collects nothing from a schema without imports', () => {
    expect(collectSchemaLocations('<xsd:schema/>')).toEqual([]);
  });
});

describe('derivePeppolVersion', () => {
  it('reads the release number out of the Schematron header comment', () => {
    expect(
      derivePeppolVersion('<!--\nLast update: 2026 May release 3.0.21.\n -->\n<schema/>'),
    ).toBe('3.0.21');
    expect(
      derivePeppolVersion('<!--\nLast update: 2025 November release 3.0.20.\n -->\n<schema/>'),
    ).toBe('3.0.20');
  });

  it('reads the number of a hotfix release too', () => {
    expect(
      derivePeppolVersion('<!--\nLast update: 2026 October hotfix 3.0.22.\n -->\n<schema/>'),
    ).toBe('3.0.22');
  });

  it('gives up rather than guess when the header does not say', () => {
    expect(derivePeppolVersion('<schema/>')).toBeUndefined();
  });
});

describe('deriveCenVersion', () => {
  it('reads the version out of a `validation-x.y.z` tag', () => {
    expect(deriveCenVersion('validation-1.3.16')).toBe('1.3.16');
  });

  it('gives up for a moving branch', () => {
    expect(deriveCenVersion('master')).toBeUndefined();
  });
});

describe('selectLatestRelease', () => {
  const peppol = String.raw`^v?\d+\.\d+\.\d+$`;
  const cen = String.raw`^validation-\d+(\.\d+)*$`;

  it('picks the newest release tag, with or without a `v`, and ignores other names', () => {
    expect(
      selectLatestRelease(
        ['v3.0.19', '3.0.22', 'v3.0.20', '3.0.21', '2026-Q4-MR', '3.1.0-rc1'],
        peppol,
      ),
    ).toBe('3.0.22');
  });

  it('orders a minor release above every patch of the previous one', () => {
    expect(selectLatestRelease(['3.0.22', '3.1.0'], peppol)).toBe('3.1.0');
  });

  it('orders version parts as numbers, not as text', () => {
    expect(
      selectLatestRelease(
        ['validation-1.3.9', 'validation-1.3.17', 'validation-1.3.14.2', 'validation-1.3.16'],
        cen,
      ),
    ).toBe('validation-1.3.17');
  });

  it('ranks a longer version above its own prefix', () => {
    expect(selectLatestRelease(['validation-1.3.14.2', 'validation-1.3.14'], cen)).toBe(
      'validation-1.3.14.2',
    );
  });

  it('finds nothing when no name matches', () => {
    expect(selectLatestRelease(['master', '2026-Q4-DEV'], peppol)).toBeUndefined();
  });
});

describe('resolveRelativePath', () => {
  it('resolves a reference against the directory of the referring file', () => {
    expect(resolveRelativePath('maindoc/UBL-Invoice-2.1.xsd', '../common/CCTS.xsd')).toBe(
      'common/CCTS.xsd',
    );
    expect(resolveRelativePath('common/UBL-QualifiedDataTypes-2.1.xsd', 'CCTS.xsd')).toBe(
      'common/CCTS.xsd',
    );
    expect(resolveRelativePath('common/a/b.xsd', './c.xsd')).toBe('common/a/c.xsd');
  });

  it('refuses to escape the source root', () => {
    expect(() => resolveRelativePath('maindoc/UBL-Invoice-2.1.xsd', '../../etc/passwd')).toThrow(
      'Schema reference `../../etc/passwd` in `maindoc/UBL-Invoice-2.1.xsd` escapes the source root.',
    );
  });

  it('refuses an absolute reference', () => {
    expect(() =>
      resolveRelativePath('maindoc/UBL-Invoice-2.1.xsd', 'http://example.com/a.xsd'),
    ).toThrow(
      'Schema reference `http://example.com/a.xsd` in `maindoc/UBL-Invoice-2.1.xsd` is not relative.',
    );
  });
});
