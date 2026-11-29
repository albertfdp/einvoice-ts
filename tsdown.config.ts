import { defineConfig } from 'tsdown';

export default defineConfig({
  // Workspace mode: one build per package under packages/*, each merging this base config with
  // its own tsdown.config.ts when present.
  workspace: 'packages/*',
  // Library output: ESM only, ES2023, one module per source file, .d.ts through oxc isolated
  // declarations with declaration maps. `neutral` means no Node or browser assumptions, so any
  // `node:` import fails the build.
  clean: true,
  dts: { sourcemap: true },
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'neutral',
  target: 'es2023',
  unbundle: true,
  // Generates `exports` (pointing at src for the workspace) and `publishConfig.exports`
  // (pointing at dist for `pnpm pack`/`publish`), then checks the packed tarball.
  attw: { level: 'error', profile: 'esm-only' },
  exports: { devExports: true },
  publint: true,
});
