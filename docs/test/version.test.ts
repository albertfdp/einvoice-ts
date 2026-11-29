/**
 * The version the site says it documents: the nav's version menu, read from the packages it
 * describes, so a site deployed by `release.yml` names the release it was built from.
 */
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
          link: `https://github.com/albertfdp/einvoice-ts/releases/tag/%40albertfdp/einvoice%40${current}`,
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
