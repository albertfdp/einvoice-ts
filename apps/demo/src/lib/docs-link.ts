const DOCS_ON_GITHUB = 'https://github.com/albertfdp/einvoice-ts/tree/main/docs';

/** The docs dev server (`pnpm docs:dev`): VitePress on port 5174, under the site's base path. */
const DOCS_DEV_SERVER = 'http://localhost:5174/';

/**
 * Where the demo's "Docs" link goes.
 *
 * - Built into the documentation site (`pnpm docs:site`, the Cloudflare Pages deploy), the demo is
 *   served from `demo/` under it, so the docs are one level up.
 * - In development (`pnpm demo`), it links to the docs dev server, which `pnpm docs:dev` starts.
 * - Built on its own, it links to the documentation sources on GitHub.
 */
export function docsHref(baseUrl: string, dev: boolean): string {
  if (baseUrl.endsWith('/demo/')) {
    return baseUrl.slice(0, -'demo/'.length);
  }
  return dev ? DOCS_DEV_SERVER : DOCS_ON_GITHUB;
}
