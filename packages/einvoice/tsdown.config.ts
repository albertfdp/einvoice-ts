import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. Three subpaths re-expose @einvoice-ts/core's
// `./codelists`, `./schema` and `./ubl` (the per-list `./codelists/*` stays a core-only subpath);
// `./oioubl` is the OIOUBL 2.1 profile, on the parser's and the validator's `./oioubl`.
export default defineConfig({
  entry: ['src/index.ts', 'src/codelists.ts', 'src/oioubl.ts', 'src/schema.ts', 'src/ubl.ts'],
});
