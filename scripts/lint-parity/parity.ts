/**
 * Seeds one lint violation per guarantee into scratch copies of the repo and reports which lint
 * setup catches each one, plus whether each setup passes the unseeded tree.
 *
 * Run with `pnpm exec tsx scripts/lint-parity/parity.ts [--setup name=ref ...] [--keep]`. The
 * default compares `eslint=<merge-base with origin/main>` with `candidate=HEAD`. Each setup runs the
 * `lint` script of its own `package.json`, without the oxfmt step, so a setup is whatever that
 * commit's `pnpm lint` does. A seed counts as caught when that command chain fails and reports the
 * seed's rule.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { seeds } from './seeds';
import { prepare, requestedSetups, type Setup } from './setups';

interface Finding {
  file: string;
  rule: string;
}

interface Run {
  exitCode: number;
  findings: Finding[];
}

const ruleName = (id: null | string | undefined, message: string): string => {
  if (id === null || id === undefined)
    return /unused .*directive/i.test(message) ? 'unused-disable-directive' : 'other';
  return (/\(([^)]+)\)$/.exec(id)?.[1] ?? id).split('/').at(-1) ?? id;
};

const findingsOf = (tool: string, stdout: string, dir: string): Finding[] => {
  const json: unknown = JSON.parse(stdout);
  if (tool === 'eslint') {
    return (
      json as { filePath: string; messages: { message: string; ruleId?: null | string }[] }[]
    ).flatMap((result) =>
      result.messages.map((message) => ({
        file: result.filePath.replace(`${dir}/`, ''),
        rule: ruleName(message.ruleId, message.message),
      })),
    );
  }
  return (
    json as { diagnostics: { code: null | string; filename: string; message: string }[] }
  ).diagnostics.map((diagnostic) => ({
    file: diagnostic.filename,
    rule: ruleName(diagnostic.code, diagnostic.message),
  }));
};

const runChain = (setup: Setup, paths: string[]): Run => {
  const findings: Finding[] = [];
  for (const [tool = '', ...args] of setup.steps) {
    const flags = args.at(-1) === '.' ? args.slice(0, -1) : args;
    const bin = join(setup.dir, 'node_modules/.bin', tool);
    const result = spawnSync(bin, [...flags, '--format', 'json', ...paths], {
      cwd: setup.dir,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    });
    findings.push(...findingsOf(tool, result.stdout, setup.dir));
    if (result.status !== 0) return { exitCode: result.status ?? 1, findings };
  }
  return { exitCode: 0, findings };
};

const setups = requestedSetups(process.argv).map(([name, ref]) => prepare(name, ref));
const versions = (setup: Setup): string =>
  setup.steps
    .map(
      ([tool = '']) =>
        `${tool} ${execFileSync('pnpm', ['exec', tool, '--version'], { cwd: setup.dir, encoding: 'utf8' }).trim()}`,
    )
    .join(', ');

console.log('## Setups\n');
for (const setup of setups) {
  console.log(
    `- ${setup.name} at ${setup.ref}: \`${setup.steps.map((step) => step.join(' ')).join(' && ')}\` (${versions(setup)})`,
  );
}

console.log('\n## Unseeded tree\n');
for (const setup of setups) {
  const run = runChain(setup, ['.']);
  const rules = [...new Set(run.findings.map((finding) => finding.rule))].join(', ');
  console.log(
    `- ${setup.name}: exit ${String(run.exitCode)}, ${String(run.findings.length)} findings${rules ? ` (${rules})` : ''}`,
  );
}

console.log(`\n## Seeded violations\n`);
console.log(`| Guarantee | Rule | ${setups.map((setup) => setup.name).join(' | ')} |`);
console.log(`| --- | --- | ${setups.map(() => '---').join(' | ')} |`);
const notes: string[] = [];
for (const seed of seeds) {
  const cells = setups.map((setup) => {
    const file = join(setup.dir, seed.path);
    writeFileSync(file, seed.source);
    try {
      const run = runChain(setup, [seed.path]);
      const rules = [
        ...new Set(run.findings.filter((f) => f.file === seed.path).map((f) => f.rule)),
      ];
      const others = rules.filter((rule) => rule !== seed.rule);
      if (others.length > 0) notes.push(`${seed.path} (${setup.name}): also ${others.join(', ')}`);
      if (run.exitCode === 0) return 'missed';
      return rules.includes(seed.rule) ? 'caught' : `fails on ${others.join(', ')}`;
    } finally {
      unlinkSync(file);
    }
  });
  console.log(`| ${seed.guarantee} | \`${seed.rule}\` | ${cells.join(' | ')} |`);
}
if (notes.length > 0)
  console.log(
    `\nOther findings in seeded files:\n\n${notes.map((note) => `- ${note}`).join('\n')}`,
  );

if (!process.argv.includes('--keep'))
  for (const setup of setups) rmSync(setup.dir, { force: true, recursive: true });
