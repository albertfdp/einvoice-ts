// @ts-check
import { OptionDefaults } from 'typedoc';

/**
 * Block tags the generated model documentation uses on top of TypeDoc's own: the cardinality, code
 * list, rules and fixed value of each element of the specification.
 *
 * @type {`@${string}`[]}
 */
const blockTags = [...OptionDefaults.blockTags, '@cardinality', '@codelist', '@rules', '@fixed'];

/**
 * The API reference of the documentation site (`pnpm docs:api`): one module per package, as
 * markdown in `docs/api`, with the sidebar VitePress reads. Warnings fail the build, so an export
 * that cannot be documented is found in CI.
 *
 * @type {Partial<import('typedoc').TypeDocOptions> & Record<string, unknown>}
 */
const config = {
  blockTags,
  docsRoot: 'docs',
  entryPoints: ['packages/*'],
  entryPointStrategy: 'packages',
  out: 'docs/api',
  packageOptions: {
    blockTags,
    entryPoints: ['src/index.ts'],
    // The package READMEs are written for GitHub and the registry, with links into the repository;
    // the guide covers the same ground on the site.
    readme: 'none',
  },
  plugin: ['typedoc-plugin-markdown', 'typedoc-vitepress-theme'],
  readme: 'none',
  treatWarningsAsErrors: true,
};

export default config;
