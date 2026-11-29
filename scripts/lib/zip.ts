/**
 * A minimal zip reader for the spec fetcher: the OIOUBL Schematron is published as a zip archive,
 * and only a handful of its entries are needed. Reading the archive in-process keeps it data: no
 * `unzip` is run on it and nothing it contains is ever executed or extracted wholesale.
 *
 * Only what release archives use is supported (stored and deflated entries, no Zip64, no
 * encryption), and everything else is refused rather than guessed at. Entry names that could
 * escape the directory they are written to are refused too, and every entry is checked against the
 * size and CRC-32 its central directory record states.
 */
import { crc32, inflateRawSync } from 'node:zlib';

/** One file of an archive. */
export interface ZipEntry {
  /** The entry's name, `/`-separated and relative. */
  readonly name: string;
  /** Decompresses the entry and checks its size and CRC-32. */
  readonly read: () => Uint8Array;
}

const END_OF_CENTRAL_DIRECTORY = 0x06_05_4b_50;
const CENTRAL_DIRECTORY_ENTRY = 0x02_01_4b_50;
const LOCAL_HEADER = 0x04_03_4b_50;

/** Size of the end of central directory record without its comment. */
const END_RECORD_SIZE = 22;

/** The longest comment an end record can carry. */
const MAX_COMMENT = 0xff_ff;

/** General-purpose flag bit 0: the entry is encrypted. */
const ENCRYPTED = 0x1;

const STORED = 0;
const DEFLATED = 8;

/**
 * Whether an entry name is a plain relative path: no leading `/`, no `\`, no drive letter, no
 * empty, `.` or `..` segment.
 *
 * @param name - The entry name.
 * @returns `true` when writing the entry below a directory cannot leave it.
 */
function isSafeName(name: string): boolean {
  if (name.startsWith('/') || name.includes('\\') || name.includes(':')) {
    return false;
  }
  const segments = name.split('/');
  // A directory entry ends with `/`, which leaves one empty last segment.
  const named = name.endsWith('/') ? segments.slice(0, -1) : segments;
  return named.every((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

/**
 * Finds the end of central directory record, which sits at the very end unless an archive
 * comment follows it.
 *
 * @param view - The archive.
 * @returns The record's offset.
 * @throws {Error} When the archive has no such record.
 */
function findEndRecord(view: DataView): number {
  const last = view.byteLength - END_RECORD_SIZE;
  const first = Math.max(0, last - MAX_COMMENT);
  for (let offset = last; offset >= first; offset -= 1) {
    if (view.getUint32(offset, true) === END_OF_CENTRAL_DIRECTORY) {
      return offset;
    }
  }
  throw new Error('Not a zip archive: no end of central directory record.');
}

/**
 * Lists the files of a zip archive, in central directory order, without decompressing them.
 *
 * @param zip - The archive's bytes.
 * @returns The file entries; directory entries are left out.
 * @throws {Error} When the bytes are not a zip archive, the archive is Zip64 or corrupt, or an
 *   entry is encrypted or has an unsafe or duplicate name.
 * @example
 * ```ts
 * const entries = readZipEntries(bytes);
 * const xsl = entries.find((entry) => entry.name === 'Stylesheets/OIOUBL_Invoice_Schematron.xsl');
 * xsl?.read(); // its bytes
 * ```
 */
export function readZipEntries(zip: Uint8Array): ZipEntry[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const decoder = new TextDecoder();
  const end = findEndRecord(view);
  const count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  if (count === 0xff_ff || offset === 0xff_ff_ff_ff) {
    throw new Error('Zip64 archives are not supported.');
  }

  const entries: ZipEntry[] = [];
  const names = new Set<string>();
  for (let index = 0; index < count; index += 1) {
    if (offset + 46 > end || view.getUint32(offset, true) !== CENTRAL_DIRECTORY_ENTRY) {
      throw new Error(
        `Corrupt zip archive: no central directory entry at offset ${String(offset)}.`,
      );
    }
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const crc = view.getUint32(offset + 16, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(zip.subarray(offset + 46, offset + 46 + nameLength));
    offset += 46 + nameLength + extraLength + commentLength;

    if (!isSafeName(name)) {
      throw new Error(`Unsafe zip entry name \`${name}\`.`);
    }
    // Two entries of one name would leave which bytes count up to the reader.
    if (names.has(name)) {
      throw new Error(`Duplicate zip entry name \`${name}\`.`);
    }
    names.add(name);
    if ((flags & ENCRYPTED) !== 0) {
      throw new Error(`Zip entry \`${name}\` is encrypted.`);
    }
    if (name.endsWith('/')) {
      continue;
    }

    entries.push({
      name,
      read: () => {
        if (view.getUint32(localOffset, true) !== LOCAL_HEADER) {
          throw new Error(
            `Corrupt zip archive: no local header for \`${name}\` at offset ${String(localOffset)}.`,
          );
        }
        // The local header repeats the name and may carry a different extra field.
        const start =
          localOffset +
          30 +
          view.getUint16(localOffset + 26, true) +
          view.getUint16(localOffset + 28, true);
        const data = zip.subarray(start, start + compressedSize);
        const bytes = inflate(name, method, data, size);
        if (bytes.length !== size) {
          throw new Error(
            `Corrupt zip entry \`${name}\`: expected ${String(size)} bytes, got ${String(bytes.length)}.`,
          );
        }
        if (crc32(bytes) !== crc) {
          throw new Error(`Corrupt zip entry \`${name}\`: CRC-32 mismatch.`);
        }
        return bytes;
      },
    });
  }
  return entries;
}

/**
 * Decompresses one entry's data.
 *
 * @param name - The entry name, for messages.
 * @param method - Its compression method.
 * @param data - Its compressed bytes.
 * @param size - The uncompressed size it states, which bounds what inflating may produce.
 * @returns The uncompressed bytes.
 * @throws {Error} When the method is not stored or deflated, or the data does not inflate within
 *   the stated size.
 */
function inflate(name: string, method: number, data: Uint8Array, size: number): Uint8Array {
  if (method === STORED) {
    return data.slice();
  }
  if (method !== DEFLATED) {
    throw new Error(
      `Zip entry \`${name}\` uses compression method ${String(method)}; only stored (0) and deflated (8) are supported.`,
    );
  }
  try {
    // Bounded by the stated size (an empty entry still needs a one-byte buffer), so a forged
    // entry cannot inflate without limit.
    return new Uint8Array(inflateRawSync(data, { maxOutputLength: Math.max(1, size) }));
  } catch (error) {
    throw new Error(`Corrupt zip entry \`${name}\`: ${String(error)}.`, { cause: error });
  }
}
