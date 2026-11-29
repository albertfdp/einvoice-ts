import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. The two subpaths re-expose @einvoice-ts/core's
// `./codelists` and `./schema` (the per-list `./codelists/*` stays a core-only subpath).
export default defineConfig({
  entry: ['src/index.ts', 'src/codelists.ts', 'src/schema.ts'],
});
