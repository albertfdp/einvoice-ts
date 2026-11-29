/**
 * Builds zip archives for the tests of the zip reader and of the spec fetcher's archive sources.
 */
import { crc32, deflateRawSync } from 'node:zlib';

const encoder = new TextEncoder();

/** One entry of a hand-built archive. */
export interface TestEntry {
  /** Overrides the CRC-32 the headers record. */
  readonly crc?: number;
  /** The file's contents. */
  readonly data: string;
  /** Overrides the general-purpose flags. */
  readonly flags?: number;
  /** Compression method: 0 stored, 8 deflated, anything else unsupported. */
  readonly method?: number;
  /** Entry name, `/`-separated; a trailing `/` makes it a directory. */
  readonly name: string;
  /** Overrides the uncompressed size the headers record. */
  readonly size?: number;
}

/**
 * Builds a zip archive the way common tools write one: local headers and data, then the central
 * directory and its end record.
 *
 * @param entries - The entries, in archive order.
 * @param options - Overrides for the end record, to build archives the reader must refuse.
 * @param options.count - The entry count the end record states.
 * @param options.offset - The central directory offset the end record states.
 * @returns The archive's bytes.
 */
export function buildZip(
  entries: readonly TestEntry[],
  options: { count?: number; offset?: number } = {},
): Uint8Array {
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw = encoder.encode(entry.data);
    const method = entry.method ?? 8;
    const data = method === 8 ? new Uint8Array(deflateRawSync(raw)) : raw;
    const crc = entry.crc ?? crc32(raw);
    const size = entry.size ?? raw.length;
    const flags = entry.flags ?? 0x0800;

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04_03_4b_50, true);
    local.setUint16(6, flags, true);
    local.setUint16(8, method, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, size, true);
    local.setUint16(26, name.length, true);
    locals.push(new Uint8Array(local.buffer), name, data);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02_01_4b_50, true);
    central.setUint16(8, flags, true);
    central.setUint16(10, method, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, size, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);
    centrals.push(new Uint8Array(central.buffer), name);

    offset += 30 + name.length + data.length;
  }

  const centralSize = centrals.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06_05_4b_50, true);
  end.setUint16(8, options.count ?? entries.length, true);
  end.setUint16(10, options.count ?? entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, options.offset ?? offset, true);

  const parts = [...locals, ...centrals, new Uint8Array(end.buffer)];
  const bytes = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  return bytes;
}
