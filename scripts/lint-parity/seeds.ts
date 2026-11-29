/** One lint violation, written into a scratch copy of the repo as a new file of its own. */
interface Seed {
  /** What `CLAUDE.md` or the lint config promises, in a few words. */
  guarantee: string;
  /** Path of the new file, relative to the repo root; the path picks the config block. */
  path: string;
  /** Rule name without its plugin prefix, as both ESLint and oxlint report it. */
  rule: string;
  source: string;
}

const doc = '/**\n * Seeds one violation.\n *\n * @example\n * seed;\n */\n';
const fnDoc = (...params: string[]) =>
  `/**\n * Seeds one violation.\n *\n${params.map((name) => ` * @param ${name} - The input.\n`).join('')} * @returns The output.\n * @example\n * seed;\n */\n`;
const src = (name: string) => `packages/core/src/zz-seed-${name}.ts`;
const test = (name: string) => `packages/core/test/zz-seed-${name}.test.ts`;
const demo = (name: string) => `apps/demo/src/zz-seed-${name}.tsx`;

/** The seeded violations, one per guarantee; each file is clean apart from its one violation. */
export const seeds: Seed[] = [
  {
    guarantee: 'JSDoc on every public export',
    path: src('require-jsdoc'),
    rule: 'require-jsdoc',
    source: 'export const seed = 1;\n',
  },
  {
    guarantee: 'JSDoc summary sentence (CLAUDE.md)',
    path: src('no-summary'),
    rule: 'require-description',
    source: '/**\n * @example\n * seed;\n */\nexport const seed = 1;\n',
  },
  {
    guarantee: 'JSDoc @example (CLAUDE.md)',
    path: src('no-example'),
    rule: 'require-example',
    source: '/** Seeds one violation. */\nexport const seed = 1;\n',
  },
  {
    guarantee: 'JSDoc tag lines',
    path: src('tag-lines'),
    rule: 'tag-lines',
    source:
      '/**\n * Seeds one violation.\n *\n * @param value - The value.\n *\n * @returns The value.\n */\nexport const seed = (value: number): number => value;\n',
  },
  {
    guarantee: 'JSDoc @param names match',
    path: src('check-param-names'),
    rule: 'check-param-names',
    source:
      '/**\n * Seeds one violation.\n *\n * @param value - The value.\n * @param other - Not a parameter.\n * @returns The value.\n */\nexport const seed = (value: number): number => value;\n',
  },
  {
    guarantee: 'JSDoc @param present',
    path: src('require-param'),
    rule: 'require-param',
    source:
      '/**\n * Seeds one violation.\n *\n * @returns The value.\n */\nexport const seed = (value: number): number => value;\n',
  },
  {
    guarantee: 'isomorphic src: no node: imports',
    path: src('node-import'),
    rule: 'no-nodejs-modules',
    source: `import 'node:path';\n\n${doc}export const seed = 1;\n`,
  },
  ...['process', 'Buffer', 'window', 'document'].map((name) => ({
    guarantee: `isomorphic src: no ${name}`,
    path: src(`global-${name.toLowerCase()}`),
    rule: 'no-restricted-globals',
    source: `${doc}export const seed: unknown = ${name};\n`,
  })),
  {
    guarantee: 'Decimal: no parseFloat',
    path: src('parse-float'),
    rule: 'no-restricted-globals',
    source: `${doc}export const seed = parseFloat('1.5');\n`,
  },
  {
    guarantee: 'Decimal: no Number.parseFloat',
    path: src('number-parse-float'),
    rule: 'no-restricted-properties',
    source: `${doc}export const seed = Number.parseFloat('1.5');\n`,
  },
  {
    guarantee: 'isomorphic src: no globalThis.process',
    path: src('globalthis-process'),
    rule: 'no-restricted-properties',
    source: `${doc}export const seed: unknown = globalThis.process;\n`,
  },
  {
    guarantee: 'perfectionist: imports sorted',
    path: src('sort-imports'),
    rule: 'sort-imports',
    source: `import { fractionDigits } from './decimal';\nimport { NS } from './constants';\n\n${doc}export const seed = [fractionDigits, NS].length;\n`,
  },
  {
    guarantee: 'perfectionist: named imports sorted',
    path: src('sort-named-imports'),
    rule: 'sort-named-imports',
    source: `import { SPEC_VERSIONS, NS } from './constants';\n\n${doc}export const seed = [SPEC_VERSIONS, NS].length;\n`,
  },
  {
    guarantee: 'perfectionist: object keys sorted',
    path: src('sort-objects'),
    rule: 'sort-objects',
    source: `${doc}export const seed = { beta: 2, alpha: 1 };\n`,
  },
  {
    guarantee: 'perfectionist: union members sorted',
    path: src('sort-union-types'),
    rule: 'sort-union-types',
    source: `${doc}export type Seed = 'beta' | 'alpha';\n`,
  },
  {
    guarantee: 'typed: no floating promises (src)',
    path: src('floating-promise'),
    rule: 'no-floating-promises',
    source: `/**\n * Seeds one violation.\n *\n * @param task - The input.\n * @example\n * seed;\n */\nexport const seed = (task: () => Promise<void>): void => {\n  task();\n};\n`,
  },
  {
    guarantee: 'typed: no unsafe member access (src)',
    path: src('unsafe-member'),
    rule: 'no-unsafe-member-access',
    source: `${fnDoc('raw')}export const seed = (raw: string): unknown => JSON.parse(raw).value;\n`,
  },
  {
    guarantee: 'typed: restrict template expressions (src)',
    path: src('template'),
    rule: 'restrict-template-expressions',
    source: `${fnDoc('count')}export const seed = (count: number): string => \`\${count} lines\`;\n`,
  },
  {
    guarantee: 'typed: no unnecessary condition (src)',
    path: src('unnecessary-condition'),
    rule: 'no-unnecessary-condition',
    source: `${fnDoc('name')}export const seed = (name: string): string => name.slice(0) ?? 'y';\n`,
  },
  {
    guarantee: 'typed: prefer nullish coalescing (src)',
    path: src('nullish'),
    rule: 'prefer-nullish-coalescing',
    source: `${fnDoc('name')}export const seed = (name: string | undefined): string => name || 'x';\n`,
  },
  {
    guarantee: 'typed: no floating promises (test)',
    path: test('floating-promise'),
    rule: 'no-floating-promises',
    source:
      "import { expect, it } from 'vitest';\n\nit('runs', () => {\n  Promise.resolve(1);\n  expect(1).toBe(1);\n});\n",
  },
  {
    guarantee: 'typed: no floating promises (scripts)',
    path: 'scripts/zz-seed-floating-promise.ts',
    rule: 'no-floating-promises',
    source: 'const task = async (): Promise<void> => {\n  await Promise.resolve();\n};\ntask();\n',
  },
  {
    guarantee: 'typed: template expressions, demo options (allowNumber)',
    path: demo('template'),
    rule: 'restrict-template-expressions',
    source:
      'export const seed = (count: number, names: string[]): string => `${count} ${names}`;\n',
  },
  {
    guarantee: 'import-x: no unresolved imports',
    path: src('unresolved'),
    rule: 'no-unresolved',
    source: `import { missing } from './does-not-exist';\n\n${doc}export const seed: unknown = missing;\n`,
  },
  {
    guarantee: 'import-x: no duplicate imports (warn level, must still fail lint)',
    path: src('duplicates'),
    rule: 'no-duplicates',
    source: `import { fractionDigits } from './decimal';\nimport { Decimal } from './decimal';\n\n${doc}export const seed = [fractionDigits, Decimal].length;\n`,
  },
  {
    guarantee: 'vitest: every test asserts',
    path: test('expect-expect'),
    rule: 'expect-expect',
    source: "import { it } from 'vitest';\n\nit('runs', () => {\n  void 0;\n});\n",
  },
  {
    guarantee: 'vitest: no identical titles',
    path: test('identical-title'),
    rule: 'no-identical-title',
    source:
      "import { expect, it } from 'vitest';\n\nit('runs', () => {\n  expect(1).toBe(1);\n});\nit('runs', () => {\n  expect(2).toBe(2);\n});\n",
  },
  {
    guarantee: 'vitest: no focused tests',
    path: test('focused'),
    rule: 'no-focused-tests',
    source:
      "import { expect, it } from 'vitest';\n\nit.only('runs', () => {\n  expect(1).toBe(1);\n});\n",
  },
  {
    guarantee: 'vitest: no disabled tests (warn level, must still fail lint)',
    path: test('disabled'),
    rule: 'no-disabled-tests',
    source:
      "import { expect, it } from 'vitest';\n\nit.skip('runs', () => {\n  expect(1).toBe(1);\n});\n",
  },
  {
    guarantee: 'react-hooks: rules of hooks',
    path: demo('rules-of-hooks'),
    rule: 'rules-of-hooks',
    source:
      "import { useState } from 'react';\n\nexport function Seed({ on }: { on: boolean }) {\n  if (on) {\n    const [value] = useState(0);\n    return <p>{value}</p>;\n  }\n  return null;\n}\n",
  },
  {
    guarantee: 'react-hooks: exhaustive deps (warn level, must still fail lint)',
    path: demo('exhaustive-deps'),
    rule: 'exhaustive-deps',
    source:
      "import { useEffect } from 'react';\n\nexport function Seed({ label }: { label: string }) {\n  useEffect(() => {\n    document.title = label;\n  }, []);\n  return null;\n}\n",
  },
  {
    guarantee: 'react-hooks: React Compiler purity',
    path: demo('purity'),
    rule: 'purity',
    source: 'export function Seed() {\n  const now = Date.now();\n  return <p>{now}</p>;\n}\n',
  },
  {
    guarantee: 'react-hooks: React Compiler refs',
    path: demo('refs'),
    rule: 'refs',
    source:
      "import { useRef } from 'react';\n\nexport function Seed() {\n  const ref = useRef(0);\n  return <p>{ref.current}</p>;\n}\n",
  },
  {
    guarantee: '--max-warnings 0: unused disable directive',
    path: src('unused-directive'),
    rule: 'unused-disable-directive',
    source: `${doc}// eslint-disable-next-line no-console\nexport const seed = 1;\n`,
  },
];
