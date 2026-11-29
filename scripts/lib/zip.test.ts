import { describe, expect, it } from 'vitest';

import { buildZip } from './zip-fixture.ts';
import { readZipEntries } from './zip.ts';

const encoder = new TextEncoder();

/**
 * The text of every entry of an archive.
 *
 * @param zip - The archive.
 * @returns Entry name to contents.
 */
function texts(zip: Uint8Array): Record<string, string> {
  return Object.fromEntries(
    readZipEntries(zip).map((entry) => [entry.name, new TextDecoder().decode(entry.read())]),
  );
}

describe('readZipEntries', () => {
  it('reads deflated and stored entries, and skips directories', () => {
    const zip = buildZip([
      { data: '', name: 'Stylesheets/' },
      { data: '<xsl:stylesheet/>'.repeat(50), name: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl' },
      { data: '<Invoice/>', method: 0, name: 'Eksempelfiler/OIOUBL_Invoice_v2p2.xml' },
      { data: '', name: 'empty.txt' },
    ]);

    expect(readZipEntries(zip).map((entry) => entry.name)).toEqual([
      'Stylesheets/OIOUBL_Invoice_Schematron.xsl',
      'Eksempelfiler/OIOUBL_Invoice_v2p2.xml',
      'empty.txt',
    ]);
    expect(texts(zip)).toEqual({
      'Eksempelfiler/OIOUBL_Invoice_v2p2.xml': '<Invoice/>',
      'empty.txt': '',
      'Stylesheets/OIOUBL_Invoice_Schematron.xsl': '<xsl:stylesheet/>'.repeat(50),
    });
  });

  it('finds the end record behind an archive comment', () => {
    const zip = buildZip([{ data: 'a', name: 'a.txt' }]);
    const comment = encoder.encode('released by the publisher');
    const commented = new Uint8Array(zip.length + comment.length);
    commented.set(zip);
    commented.set(comment, zip.length);
    new DataView(commented.buffer).setUint16(zip.length - 2, comment.length, true);

    expect(texts(commented)).toEqual({ 'a.txt': 'a' });
  });

  it('refuses what is not a zip archive, or one it cannot read faithfully', () => {
    expect(() => readZipEntries(encoder.encode('<html>Not Found</html>'))).toThrow(
      'Not a zip archive: no end of central directory record.',
    );
    expect(() => readZipEntries(buildZip([{ data: 'a', name: 'a' }], { count: 0xff_ff }))).toThrow(
      'Zip64 archives are not supported.',
    );
    expect(() => readZipEntries(buildZip([{ data: 'a', name: 'a' }], { offset: 1 }))).toThrow(
      'Corrupt zip archive: no central directory entry at offset 1.',
    );
  });

  it('refuses an entry whose name could escape the directory it is extracted into', () => {
    for (const name of [
      '/etc/passwd',
      '../outside.xml',
      'a/../../b',
      'a\\b',
      'C:x',
      'a//b',
      './a',
    ]) {
      expect(() => readZipEntries(buildZip([{ data: 'x', name }]))).toThrow(
        `Unsafe zip entry name \`${name}\`.`,
      );
    }
  });

  it('refuses two entries of the same name', () => {
    expect(() =>
      readZipEntries(
        buildZip([
          { data: 'a', name: 'a.xml' },
          { data: 'b', name: 'a.xml' },
        ]),
      ),
    ).toThrow('Duplicate zip entry name `a.xml`.');
  });

  it('refuses an encrypted entry and an unsupported compression method', () => {
    expect(() => readZipEntries(buildZip([{ data: 'x', flags: 0x0801, name: 'a' }]))).toThrow(
      'Zip entry `a` is encrypted.',
    );
    const [entry] = readZipEntries(buildZip([{ data: 'x', method: 12, name: 'a' }]));
    expect(() => entry?.read()).toThrow('Zip entry `a` uses compression method 12');
  });

  it('refuses an entry whose bytes do not match its size or CRC-32', () => {
    const [short] = readZipEntries(buildZip([{ data: 'abc', name: 'a', size: 4 }]));
    expect(() => short?.read()).toThrow('Corrupt zip entry `a`: expected 4 bytes, got 3.');

    const [stored] = readZipEntries(buildZip([{ data: 'abc', method: 0, name: 'a', size: 4 }]));
    expect(() => stored?.read()).toThrow('Corrupt zip entry `a`: expected 4 bytes, got 3.');

    const [long] = readZipEntries(buildZip([{ data: 'abcdef', name: 'a', size: 2 }]));
    expect(() => long?.read()).toThrow(/^Corrupt zip entry `a`: /);

    const [crc] = readZipEntries(buildZip([{ crc: 1, data: 'abc', name: 'a' }]));
    expect(() => crc?.read()).toThrow('Corrupt zip entry `a`: CRC-32 mismatch.');
  });

  it('refuses an entry whose local header is not where the central directory says', () => {
    const zip = buildZip([{ data: 'abc', name: 'a' }]);
    zip[0] = 0;
    const [entry] = readZipEntries(zip);

    expect(() => entry?.read()).toThrow(
      'Corrupt zip archive: no local header for `a` at offset 0.',
    );
  });
});
