/**
 * Maps every rule that the resolved ESLint config enables to its oxlint support class.
 *
 * Run with `pnpm exec tsx scripts/lint-parity/inventory.ts [--base <ref>] [--markdown]`. It
 * extracts the base commit (default: the merge base with `origin/main`), asks its ESLint for the
 * resolved config of one representative file per file kind, and asks the installed oxlint for its
 * rule list.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';

import { git, prepare } from './setups';

type Support =
  | 'JS plugin'
  | 'native'
  | 'native (nursery)'
  | 'type-aware'
  | 'type-aware (nursery)'
  | 'unsupported';

interface OxlintRule {
  category: string;
  scope: string;
  type_aware: boolean;
  value: string;
}

interface Row {
  kinds: string[];
  oxlint: string;
  rule: string;
  support: Support;
}

const fileKinds: Record<string, string> = {
  'demo src': 'apps/demo/src/app.tsx',
  'demo test': 'apps/demo/test/invoice-pdf.test.tsx',
  'docs snippet': 'docs/snippets/allowances-charges/allowances-charges.ts',
  'JS config': 'eslint.config.js',
  'library generated': 'packages/core/src/model/invoice.types.generated.ts',
  'library src': 'packages/core/src/decimal.ts',
  scripts: 'scripts/codegen.ts',
  test: 'packages/core/test/codelists.test.ts',
  tools: 'tools/oracle/compare.ts',
  vitepress: 'docs/.vitepress/config.ts',
};

// ESLint plugin prefix -> oxlint scopes that may hold the same rule name, in lookup order.
const oxlintScopes: Record<string, string[]> = {
  '': ['eslint'],
  '@typescript-eslint': ['typescript', 'eslint'],
  'import-x': ['import'],
  jsdoc: ['jsdoc'],
  perfectionist: [],
  'react-hooks': ['react'],
  vitest: ['vitest', 'jest'],
};

// Prefixes whose ESLint plugin oxlint can load through `jsPlugins`. Core rules have no plugin.
const jsPluginPrefixes = new Set(['import-x', 'jsdoc', 'perfectionist', 'react-hooks', 'vitest']);

const run = (command: string, args: string[], cwd?: string): string =>
  execFileSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const isEnabled = (entry: unknown): boolean => {
  const severity: unknown = Array.isArray(entry) ? entry[0] : entry;
  return severity !== 0 && severity !== 'off';
};

const splitRule = (rule: string): [prefix: string, name: string] => {
  const slash = rule.lastIndexOf('/');
  return slash === -1 ? ['', rule] : [rule.slice(0, slash), rule.slice(slash + 1)];
};

function inventory(eslintDir: string): Row[] {
  const oxlintRules = JSON.parse(
    run('pnpm', ['exec', 'oxlint', '--rules', '--format', 'json']),
  ) as OxlintRule[];
  const byId = new Map(oxlintRules.map((rule) => [`${rule.scope}/${rule.value}`, rule]));
  const kindsByRule = new Map<string, string[]>();
  for (const [kind, file] of Object.entries(fileKinds)) {
    const eslint = join(eslintDir, 'node_modules/.bin/eslint');
    const config = JSON.parse(run(eslint, ['--print-config', file], eslintDir)) as {
      rules: Record<string, unknown>;
    };
    for (const [rule, entry] of Object.entries(config.rules)) {
      if (isEnabled(entry)) kindsByRule.set(rule, [...(kindsByRule.get(rule) ?? []), kind]);
    }
  }
  return [...kindsByRule]
    .map(([rule, kinds]) => ({ kinds, rule, ...classify(rule, byId) }))
    .sort((a, b) => a.rule.localeCompare(b.rule));
}

function classify(
  rule: string,
  byId: Map<string, OxlintRule>,
): { oxlint: string; support: Support } {
  const [prefix, name] = splitRule(rule);
  for (const scope of oxlintScopes[prefix] ?? []) {
    const match = byId.get(`${scope}/${name}`);
    if (!match) continue;
    const nursery = match.category === 'nursery';
    const base = match.type_aware ? 'type-aware' : 'native';
    return {
      oxlint: `${scope}/${name}`,
      support: nursery ? (`${base} (nursery)` as const) : base,
    };
  }
  return jsPluginPrefixes.has(prefix)
    ? { oxlint: `jsPlugins: ${prefix}`, support: 'JS plugin' }
    : { oxlint: '', support: 'unsupported' };
}

const pluginOf = (rule: string): string => splitRule(rule)[0] || 'eslint (core)';

const toMarkdown = (rows: Row[]): string => {
  const supports: Support[] = [
    'native',
    'native (nursery)',
    'type-aware',
    'type-aware (nursery)',
    'JS plugin',
    'unsupported',
  ];
  const plugins = [...new Set(rows.map((row) => pluginOf(row.rule)))].sort();
  const summary = [
    `| Plugin | ${supports.join(' | ')} | Total |`,
    `| --- | ${supports.map(() => '---:').join(' | ')} | ---: |`,
    ...plugins.map((plugin) => {
      const ofPlugin = rows.filter((row) => pluginOf(row.rule) === plugin);
      const counts = supports.map(
        (support) => ofPlugin.filter((row) => row.support === support).length,
      );
      return `| ${plugin} | ${counts.join(' | ')} | ${String(ofPlugin.length)} |`;
    }),
  ];
  const detail = [
    '| ESLint rule | oxlint | Class | Enabled for |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| \`${row.rule}\` | ${row.oxlint ? `\`${row.oxlint}\`` : ''} | ${row.support} | ${
          row.kinds.length === Object.keys(fileKinds).length ? 'all' : row.kinds.join(', ')
        } |`,
    ),
  ];
  return [...summary, '', ...detail].join('\n');
};

const baseArg = process.argv.indexOf('--base');
const base =
  baseArg === -1 ? git('merge-base', 'HEAD', 'origin/main') : (process.argv[baseArg + 1] ?? 'HEAD');
const setup = prepare('eslint', base);
try {
  const rows = inventory(setup.dir);
  console.log(`ESLint config at ${setup.ref}.\n`);
  console.log(
    process.argv.includes('--markdown') ? toMarkdown(rows) : JSON.stringify(rows, null, 2),
  );
} finally {
  rmSync(setup.dir, { force: true, recursive: true });
}
