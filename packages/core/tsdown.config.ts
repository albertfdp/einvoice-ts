import { defineConfig } from 'tsdown';

// Merged with the workspace-mode root config. One entry per code list keeps the subpath imports
// (`@einvoice-ts/core/codelists/tax-category`) tree-shakable down to a single list, and the
// generated `exports` map is collapsed back into one `./codelists/*` wildcard so that adding a
// list is a codegen change, not a packaging change.
export default defineConfig({
  entry: [
    'src/index.ts',
    'src/codelists/index.ts',
    'src/codelists/*.ts',
    'src/schema/index.ts',
    'src/ubl/index.ts',
  ],
  exports: {
    /**
     * Replaces the per-module `./codelists/<name>` entries with a single wildcard.
     *
     * @param exports - The exports map tsdown generated from the entries.
     * @param context - Generation context.
     * @param context.isPublish - Whether the map is `publishConfig.exports` (dist) or `exports` (src).
     * @returns The exports map to write to package.json.
     */
    customExports(exports, { isPublish }) {
      return {
        ...Object.fromEntries(
          Object.entries(exports).filter(([key]) => !key.startsWith('./codelists/')),
        ),
        './codelists/*': isPublish ? './dist/codelists/*.js' : './src/codelists/*.ts',
      };
    },
    devExports: true,
  },
});
