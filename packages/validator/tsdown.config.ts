import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. `./oioubl` runs the OIOUBL 2.1 Schematron over a
// document read as UBL 2.1.
export default defineConfig({
  entry: ['src/index.ts', 'src/oioubl/index.ts'],
});
