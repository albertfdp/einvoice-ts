/**
 * The version the site says it documents: the nav's version menu, read from the packages it
 * describes, so a site deployed by `release.yml` names the release it was built from, and the
 * specification versions page, read against the pinned artefacts.
 */
import { SPEC } from '@einvoice-ts/validator';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import config from '../.vitepress/config.ts';

/** The published packages, one fixed changesets group. */
const PACKAGES = ['core', 'einvoice', 'parser', 'serializer', 'validator'];

/**
 * The version in a package's `package.json`.
 *
 * @param name - The package directory under `packages/`.
 * @returns The version.
 */
function version(name: string): string {
  const file = new URL(`../../packages/${name}/package.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

describe('the version menu', () => {
  it('can show one version, because the five packages share it', () => {
    expect(new Set(PACKAGES.map(version))).toEqual(new Set([version('einvoice')]));
  });

  it('names the version and links its release notes, the changelog and the spec versions', () => {
    const current = version('einvoice');
    expect(config.themeConfig?.nav?.at(-1)).toEqual({
      items: [
        {
          link: `https://github.com/albertfdp/einvoice-ts/releases/tag/einvoice-ts%40${current}`,
          text: 'Release notes',
        },
        {
          link: 'https://github.com/albertfdp/einvoice-ts/blob/main/packages/einvoice/CHANGELOG.md',
          text: 'Changelog',
        },
        { link: '/reference/spec-versions', text: 'Specification versions' },
      ],
      text: `v${current}`,
    });
  });
});

/** A pinned source of `spec/spec.lock.json`, as far as the page states it. */
interface PinnedSource {
  readonly commit: string;
  readonly ref: string;
  readonly version: string;
}

describe('the specification versions page', () => {
  const page = readFileSync(new URL('../reference/spec-versions.md', import.meta.url), 'utf8');
  const { sources } = JSON.parse(
    readFileSync(new URL('../../spec/spec.lock.json', import.meta.url), 'utf8'),
  ) as { sources: Record<'en16931' | 'peppol-bis', PinnedSource> };
  const peppol = sources['peppol-bis'];
  const cells = (first: string): string[] =>
    page
      .split('\n')
      .find((line) => line.startsWith(`| ${first} `))
      ?.split('|')
      .slice(2, -1)
      .map((cell) => cell.trim()) ?? [];

  it('states the pinned versions and refs in the table of this release', () => {
    expect(cells('Peppol BIS Billing 3.0')[0]).toMatch(new RegExp(`^${peppol.version} `));
    expect(cells('Peppol BIS Billing 3.0')[1]).toMatch(new RegExp(`, tag \`${peppol.ref}\`$`));
    expect(cells('EN 16931 rules (CEN TC 434 Schematron)')).toEqual([
      SPEC.cen,
      `the Schematron shipped inside Peppol BIS ${SPEC.peppol}`,
    ]);
    expect(cells('EN 16931 unit tests')[0]).toBe(sources.en16931.version);
    expect(cells('EN 16931 unit tests')[1]).toMatch(
      new RegExp(`, tag \`${sources.en16931.ref}\`$`),
    );
    expect(SPEC.peppol).toBe(peppol.version);
  });

  it('maps the newest package minor to the pinned Peppol release', () => {
    const newest = page
      .split('## Choosing a Peppol version')[1]
      ?.split('\n')
      .filter((line) => line.startsWith('| `'))
      .at(-1)
      ?.split('|')
      .slice(2, -1)
      .map((cell) => cell.trim());

    expect(newest).toEqual([
      peppol.version,
      `tag \`${peppol.ref}\` (\`${peppol.commit.slice(0, 8)}\`)`,
      SPEC.cen,
    ]);
  });
});
