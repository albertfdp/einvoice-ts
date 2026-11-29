import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';

// The demo's pure modules (form mapping, PDF view model, PDF rendering) run in Node; the browser
// plugins from vite.config.ts (Tailwind, WASM) are not needed here, only the `@/` alias.
export default defineProject({
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
  test: { environment: 'node', include: ['test/**/*.test.{ts,tsx}'] },
});
