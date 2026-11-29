import type { DefaultTheme } from 'vitepress';

import einvoice from 'einvoice-ts/package.json' with { type: 'json' };
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitepress';

/**
 * The API sidebar typedoc writes next to the API pages (`pnpm docs:api`); empty until it has run,
 * so the site still builds its other pages.
 *
 * @returns The sidebar items.
 */
function apiSidebar(): DefaultTheme.SidebarItem[] {
  const file = new URL('../api/typedoc-sidebar.json', import.meta.url);
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as DefaultTheme.SidebarItem[])
    : [];
}

/**
 * One sidebar entry per generated code-list page, named after its module.
 *
 * @returns The sidebar items, in module order.
 */
function codeListSidebar(): DefaultTheme.SidebarItem[] {
  const directory = new URL('../reference/generated/codelists/', import.meta.url);
  return readdirSync(directory)
    .filter((file) => file.endsWith('.md') && file !== 'index.md')
    .sort()
    .map((file) => {
      const module = file.slice(0, -'.md'.length);
      return { link: `/reference/generated/codelists/${module}`, text: module };
    });
}

/**
 * Where the nav and the home page link to the demo app, or `undefined` for no link. The demo is a
 * separate Vite app, so the link only works where the demo is actually served:
 *
 * - `pnpm docs:site` (behind `docs:preview` and the GitHub Pages deploy) builds it into the
 *   site: `/demo/`;
 * - `pnpm docs:dev` links to the demo's own dev server, `pnpm demo` on http://localhost:5173/;
 * - a plain `pnpm docs:build`, such as a pull request build, has no demo, and so no link.
 */
const DEMO_URL = process.env['DOCS_DEMO_URL'];

export default defineConfig({
  transformPageData(pageData) {
    const hero: unknown = pageData.frontmatter['hero'];
    if (
      DEMO_URL === undefined ||
      typeof hero !== 'object' ||
      hero === null ||
      !('actions' in hero) ||
      !Array.isArray(hero.actions)
    ) {
      return;
    }
    const actions: unknown[] = hero.actions;
    // After "Get started"; `_self` loads the app instead of routing to a page of the site.
    const demo = { link: DEMO_URL, target: '_self', text: 'Try the demo', theme: 'alt' };
    return {
      frontmatter: {
        ...pageData.frontmatter,
        hero: { ...hero, actions: [...actions.slice(0, 1), demo, ...actions.slice(1)] },
      },
    };
  },
  // The demo's dev server takes Vite's default port, 5173; its Docs link expects the docs on 5174.
  vite: { server: { port: 5174 } },
  base: process.env['DOCS_BASE'] ?? '/',
  sitemap: { hostname: 'https://albertfdp.github.io/einvoice-ts/' },
  description:
    'Peppol BIS Billing 3.0 (EN 16931) UBL invoices and credit notes for TypeScript: parse, build, validate and serialize.',
  themeConfig: {
    footer: {
      message:
        'MIT licensed. Specification material belongs to OpenPeppol, CEN and OASIS (see NOTICE). Peppol is a trademark of OpenPeppol AISBL; this project is not affiliated with it.',
    },
    nav: [
      { activeMatch: '^/guide/', link: '/guide/', text: 'Guide' },
      { activeMatch: '^/recipes/', link: '/recipes/parties', text: 'Recipes' },
      { activeMatch: '^/reference/', link: '/reference/generated/rules-index', text: 'Reference' },
      { activeMatch: '^/api/', link: '/api/', text: 'API' },
      ...(DEMO_URL === undefined ? [] : [{ link: DEMO_URL, target: '_self', text: 'Demo' }]),
      // The release the site documents: `release.yml` deploys the site when it publishes the
      // packages, and the five share one version (a fixed changesets group).
      {
        items: [
          {
            link: `https://github.com/albertfdp/einvoice-ts/releases/tag/einvoice-ts%40${einvoice.version}`,
            text: 'Release notes',
          },
          {
            link: 'https://github.com/albertfdp/einvoice-ts/blob/main/packages/einvoice/CHANGELOG.md',
            text: 'Changelog',
          },
          // Not the numbers themselves: VitePress loads this config with Node, which cannot run the
          // TypeScript source `@einvoice-ts/core` resolves to in the workspace.
          { link: '/reference/spec-versions', text: 'Specification versions' },
        ],
        text: `v${einvoice.version}`,
      },
    ],
    outline: 'deep',
    sidebar: {
      '/api/': [{ items: apiSidebar(), text: 'API' }],
      '/guide/': [
        {
          items: [
            { link: '/guide/', text: 'Introduction' },
            { link: '/guide/installation', text: 'Installation' },
            { link: '/guide/concepts', text: 'E-invoicing concepts' },
            { link: '/guide/first-invoice', text: 'Your first invoice' },
            { link: '/guide/read-validate-write', text: 'Parsing, validating and serializing' },
            { link: '/guide/rulesets', text: 'Rulesets and extensions' },
          ],
          text: 'Guide',
        },
      ],
      '/recipes/': [
        {
          items: [
            { link: '/recipes/parties', text: 'Seller and buyer' },
            { link: '/recipes/lines', text: 'Invoice lines' },
            { link: '/recipes/vat', text: 'VAT' },
            { link: '/recipes/allowances-charges', text: 'Allowances and charges' },
            { link: '/recipes/payment', text: 'Payment' },
            { link: '/recipes/credit-notes', text: 'Credit notes and corrections' },
            { link: '/recipes/references', text: 'References' },
            { link: '/recipes/attachments', text: 'Attachments' },
            { link: '/recipes/delivery', text: 'Delivery' },
            { link: '/recipes/amounts', text: 'Amounts, rounding and totals' },
            { link: '/recipes/issues', text: 'Handling validation issues' },
            { link: '/recipes/other-cius', text: 'Non-Peppol EN 16931 invoices' },
            { link: '/recipes/oioubl', text: 'OIOUBL and other UBL documents' },
          ],
          text: 'Recipes',
        },
      ],
      '/reference/': [
        {
          items: [
            { link: '/reference/generated/rules-index', text: 'Rules' },
            { link: '/reference/generated/business-terms', text: 'Business terms' },
            {
              collapsed: true,
              items: codeListSidebar(),
              link: '/reference/generated/codelists/',
              text: 'Code lists',
            },
            { link: '/reference/spec-versions', text: 'Specification versions' },
            { link: '/reference/comparison', text: 'Comparison with other libraries' },
            { link: '/reference/faq', text: 'FAQ' },
            { link: '/reference/contributing', text: 'Contributing' },
          ],
          text: 'Reference',
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/albertfdp/einvoice-ts' }],
  },
  title: 'einvoice-ts',
});
