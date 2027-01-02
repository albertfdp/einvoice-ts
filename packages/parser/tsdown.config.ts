import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. `./oioubl` reads XML as UBL 2.1, as the OIOUBL 2.1
// profile of `einvoice-ts/oioubl` reads it.
export default defineConfig({
  entry: ['src/index.ts', 'src/oioubl/index.ts'],
});
