// @ts-check
import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import importX, { createNodeResolver } from 'eslint-plugin-import-x';
import jsdoc from 'eslint-plugin-jsdoc';
import perfectionist from 'eslint-plugin-perfectionist';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * Builds a rules object that switches every rule of a plugin off (used to relax generated files).
 *
 * @param {string} prefix - Rule id prefix of the plugin, e.g. `jsdoc`.
 * @param {{ rules?: Record<string, unknown> }} plugin - The plugin whose rules are switched off.
 * @returns {Record<string, 'off'>} Rules entries mapping every plugin rule to `'off'`.
 */
const allRulesOff = (prefix, plugin) =>
  Object.fromEntries(Object.keys(plugin.rules ?? {}).map((name) => [`${prefix}/${name}`, 'off']));

const typeScriptExtensions = ['.ts', '.cts', '.mts', '.tsx'];
const allExtensions = [...typeScriptExtensions, '.js', '.cjs', '.mjs'];

const isomorphicMessage =
  'packages/*/src must stay isomorphic (Node, Bun, Deno, browsers): no runtime-specific globals.';
const decimalMessage =
  'Never parse amounts into binary floats; use Decimal from @einvoice-ts/core instead.';

/** @type {import('eslint').Linter.RulesRecord} */
const jsdocRules = {
  // Every exported declaration carries JSDoc (summary sentence; @example/@throws on functions).
  'jsdoc/require-jsdoc': [
    'error',
    {
      contexts: [
        'TSDeclareFunction',
        'TSEnumDeclaration',
        'TSInterfaceDeclaration',
        'TSTypeAliasDeclaration',
        'VariableDeclaration',
      ],
      // The plugin exempts parameterless constructors by default; a public constructor is API too.
      exemptEmptyConstructors: false,
      publicOnly: true,
      require: {
        ArrowFunctionExpression: true,
        ClassDeclaration: true,
        ClassExpression: true,
        FunctionDeclaration: true,
        FunctionExpression: true,
        MethodDefinition: true,
      },
    },
  ],
  // One blank line between the description and the tags, none between tags.
  'jsdoc/tag-lines': ['error', 'never', { startLines: 1 }],
};

export default defineConfig([
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/coverage/',
    'artifacts/',
    'spec/vendor/',
    'tools/oracle/.cache/',
    // Conductor's per-workspace notes and scratch files: gitignored, never part of the code.
    '.context/',
    'docs/api/',
    'docs/.vitepress/cache/',
    'docs/.vitepress/dist/',
    // Vendored into the demo by the shadcn CLI (shadcn/ui and pdfcn registries): copied, not
    // authored here, so they keep their upstream style. Prettier still formats them.
    'apps/demo/src/components/pdf/',
    'apps/demo/src/components/ui/',
    'apps/demo/src/lib/{maybe-fixed,pdf-primitives,pdf-svg}.tsx',
    'apps/demo/src/lib/pdf-themes/',
    'apps/demo/src/lib/{resolve-color,utils}.ts',
    'apps/demo/src/types/pdf-*.ts',
  ]),
  {
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      importX.flatConfigs.recommended,
      perfectionist.configs['recommended-natural'],
    ],
    files: ['**/*.{js,cjs,mjs,ts,cts,mts}', 'apps/*/{src,test}/**/*.tsx'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    name: 'einvoice/base',
    rules: {
      // TypeScript already checks named imports.
      'import-x/named': 'off',
      // Alphabetical module members hurt reading order (callers above callees); everything else
      // perfectionist sorts (imports, exports, objects, interfaces, unions, ...) stays on.
      'perfectionist/sort-modules': 'off',
      // A blank line or a comment starts a new group, so intentional key order can be kept.
      'perfectionist/sort-objects': [
        'error',
        { partitionByComment: true, partitionByNewLine: true, type: 'natural' },
      ],
    },
    settings: {
      'import-x/extensions': allExtensions,
      'import-x/external-module-folders': ['node_modules', 'node_modules/@types'],
      'import-x/parsers': { '@typescript-eslint/parser': typeScriptExtensions },
      // Built-in resolver (no eslint-import-resolver-typescript): follows package `exports`
      // (workspace packages resolve to src/index.ts) and .ts imports.
      'import-x/resolver-next': [
        createNodeResolver({
          conditionNames: ['import', 'types', 'default'],
          extensions: [...allExtensions, '.json'],
        }),
      ],
    },
  },
  {
    extends: [jsdoc.configs['flat/recommended-typescript-error']],
    files: ['**/*.{ts,cts,mts}'],
    name: 'einvoice/jsdoc-typescript',
    rules: jsdocRules,
  },
  {
    // Plain JavaScript (config files): JSDoc types are the only types, so keep them.
    extends: [tseslint.configs.disableTypeChecked, jsdoc.configs['flat/recommended-error']],
    files: ['**/*.{js,cjs,mjs}'],
    name: 'einvoice/javascript',
    rules: jsdocRules,
  },
  {
    // ESLint plugins are default exports that also re-export `configs`/`flatConfigs` by name;
    // these two heuristics only produce noise in this file.
    files: ['eslint.config.js'],
    name: 'einvoice/eslint-config',
    rules: {
      'import-x/no-named-as-default': 'off',
      'import-x/no-named-as-default-member': 'off',
    },
  },
  {
    files: ['packages/*/src/**/*.ts'],
    name: 'einvoice/isomorphic-src',
    rules: {
      'import-x/no-nodejs-modules': 'error',
      'no-restricted-globals': [
        'error',
        { message: isomorphicMessage, name: 'process' },
        { message: isomorphicMessage, name: 'Buffer' },
        { message: isomorphicMessage, name: 'window' },
        { message: isomorphicMessage, name: 'document' },
        { message: decimalMessage, name: 'parseFloat' },
      ],
      'no-restricted-properties': [
        'error',
        { message: decimalMessage, object: 'Number', property: 'parseFloat' },
        { message: isomorphicMessage, object: 'globalThis', property: 'process' },
        { message: isomorphicMessage, object: 'globalThis', property: 'Buffer' },
        { message: isomorphicMessage, object: 'globalThis', property: 'window' },
        { message: isomorphicMessage, object: 'globalThis', property: 'document' },
      ],
    },
  },
  {
    // The demo SPA (private, never published): a browser app rather than a public API, so no JSDoc.
    extends: [reactHooks.configs.flat['recommended-latest']],
    files: ['apps/demo/**/*.{ts,tsx}'],
    name: 'einvoice/demo',
    rules: {
      ...allRulesOff('jsdoc', jsdoc),
      // react-hook-form field paths are template literal types (`lines.${number}.price`); wrapping
      // the index in String() would widen them to plain strings.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // `@/` is a tsconfig/Vite alias the node resolver cannot follow; tsc checks every import.
      'import-x/no-unresolved': 'off',
      'jsdoc/require-jsdoc': 'off',
    },
  },
  {
    extends: [vitest.configs.recommended],
    files: [
      'packages/*/test/**/*.ts',
      'apps/*/test/**/*.{ts,tsx}',
      'docs/test/**/*.ts',
      'scripts/**/*.test.ts',
      'tools/**/*.test.ts',
    ],
    name: 'einvoice/tests',
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      'jsdoc/require-jsdoc': 'off',
    },
    settings: { vitest: { typecheck: true } },
  },
  {
    // Documentation snippets are shown to readers as they are written: JSDoc on their exports
    // would be noise on the page, and an invoice reads in document order (id, dates, parties,
    // lines), not alphabetically. The VitePress config is a site config, not a public API.
    files: ['docs/snippets/**/*.ts', 'docs/.vitepress/**/*.ts'],
    name: 'einvoice/docs',
    rules: {
      'jsdoc/require-jsdoc': 'off',
      'perfectionist/sort-objects': 'off',
    },
  },
  {
    files: ['**/*.generated.ts'],
    name: 'einvoice/generated',
    rules: {
      ...allRulesOff('jsdoc', jsdoc),
      ...allRulesOff('perfectionist', perfectionist),
      '@typescript-eslint/no-duplicate-type-constituents': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
    },
  },
  prettier,
]);
