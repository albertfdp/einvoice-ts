import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, type PluginOption } from 'vite';
import wasm from 'vite-plugin-wasm';

export default defineConfig({
  // `esnext` keeps the top-level await in Forme's wasm-bindgen glue, so no TLA plugin is needed.
  build: { target: 'esnext' },
  // vite-plugin-wasm instantiates `import * as wasm from '*.wasm'`, which pre-bundling would break.
  optimizeDeps: { exclude: ['@formepdf/core'] },
  // vite-plugin-wasm declares its factory as returning `any`.
  plugins: [react(), tailwindcss(), wasm() as PluginOption],
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
});
