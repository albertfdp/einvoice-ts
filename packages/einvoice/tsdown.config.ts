import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. The three subpaths re-expose @einvoice-ts/core's
// `./codelists`, `./schema` and `./ubl` (the per-list `./codelists/*` stays a core-only subpath).
export default defineConfig({
  entry: ['src/index.ts', 'src/codelists.ts', 'src/schema.ts', 'src/ubl.ts'],
});
