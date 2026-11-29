import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const PACKAGES = readdirSync(join(ROOT, 'packages'));
const notice = readFileSync(join(ROOT, 'NOTICE'), 'utf8');

/** The published package's manifest, as far as this test reads it. */
interface Manifest {
  readonly files: readonly string[];
}

// npm only packs a package's own files, so every published package carries a copy of the root
// NOTICE: the attribution of the specification material in the generated files travels with it.
describe('the NOTICE of each published package', () => {
  it.each(PACKAGES)('%s ships an exact copy of the root NOTICE', (name) => {
    const directory = join(ROOT, 'packages', name);
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')) as Manifest;

    expect(manifest.files).toContain('NOTICE');
    expect(readFileSync(join(directory, 'NOTICE'), 'utf8')).toBe(notice);
  });
});
