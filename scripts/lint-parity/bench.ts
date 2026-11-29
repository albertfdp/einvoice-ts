/**
 * Times each step of each setup's `pnpm lint` chain (without oxfmt) on the unseeded tree.
 *
 * Run with `pnpm exec tsx scripts/lint-parity/bench.ts [--setup name=ref ...] [--runs 7] [--keep]`. Each
 * setup gets a fresh scratch copy, so its first run is the cold one: a new install, as in CI, with
 * no lint cache (`pnpm lint` uses none). The remaining runs alternate the setups round by round, so
 * load drift hits every setup alike. Every run must exit 0, and each step reports how many files it
 * linted, so a fast run that skipped the work shows up. `/usr/bin/time -l` (macOS) supplies the CPU
 * time and the peak memory of each step.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join } from 'node:path';

import { prepare, requestedSetups, type Setup } from './setups';

interface Sample {
  cpu: number;
  files: number;
  load: number;
  rssMb: number;
  step: string;
  wall: number;
}

const runsArg = process.argv[process.argv.indexOf('--runs') + 1];
const runs = process.argv.includes('--runs') ? Number(runsArg) : 7;

const measure = (setup: Setup): Sample[] =>
  setup.steps.map(([tool = '', ...args]) => {
    const load = loadavg()[0] ?? 0;
    const start = performance.now();
    const result = spawnSync(
      '/usr/bin/time',
      ['-l', join(setup.dir, 'node_modules/.bin', tool), ...args, '--format', 'json'],
      { cwd: setup.dir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
    );
    const wall = (performance.now() - start) / 1000;
    if (result.status !== 0)
      throw new Error(`${setup.name}: ${tool} exited ${String(result.status)}`);
    const number = (pattern: RegExp): number => Number(pattern.exec(result.stderr)?.[1] ?? NaN);
    const json: unknown = JSON.parse(result.stdout);
    const files = Array.isArray(json)
      ? json.length
      : (json as { number_of_files: number }).number_of_files;
    return {
      cpu: number(/([\d.]+) user/) + number(/([\d.]+) sys/),
      files,
      load,
      rssMb: number(/(\d+)\s+maximum resident set size/) / 1024 / 1024,
      step: tool,
      wall,
    };
  });

const setups = requestedSetups(process.argv).map(([name, ref]) => prepare(name, ref));
console.log(
  `machine: ${execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], { encoding: 'utf8' }).trim()}, ${execFileSync('sysctl', ['-n', 'hw.ncpu'], { encoding: 'utf8' }).trim()} cores, node ${process.version}`,
);

const cold = new Map(setups.map((setup) => [setup.name, measure(setup)]));
const warm = new Map<string, Sample[][]>(setups.map((setup) => [setup.name, []]));
for (let round = 0; round < runs; round += 1) {
  const order = [...setups.slice(round % setups.length), ...setups.slice(0, round % setups.length)];
  for (const setup of order) warm.get(setup.name)?.push(measure(setup));
}

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[middle] ?? NaN)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
};
const fmt = (value: number): string => value.toFixed(2);

console.log(
  '\n| Setup | Step | Cold wall s | Warm wall s, median (min to max) | Warm CPU s | Peak RSS MB | Files | Load during warm runs |',
);
console.log('| --- | --- | ---: | --- | ---: | ---: | ---: | --- |');
for (const setup of setups) {
  const samples = warm.get(setup.name) ?? [];
  const stepNames = [...setup.steps.map(([tool = '']) => tool), 'total'];
  for (const [index, step] of stepNames.entries()) {
    const pick = (run: Sample[]): Sample =>
      (step === 'total' ? run : run.slice(index, index + 1)).reduce((sum, sample) => ({
        ...sum,
        cpu: sum.cpu + sample.cpu,
        rssMb: Math.max(sum.rssMb, sample.rssMb),
        wall: sum.wall + sample.wall,
      }));
    const coldSample = pick(cold.get(setup.name) ?? []);
    const warmSamples = samples.map(pick);
    const walls = warmSamples.map((sample) => sample.wall);
    const loads = warmSamples.map((sample) => sample.load);
    console.log(
      `| ${setup.name} | ${step} | ${fmt(coldSample.wall)} | ${fmt(median(walls))} (${fmt(Math.min(...walls))} to ${fmt(Math.max(...walls))}) | ${fmt(median(warmSamples.map((s) => s.cpu)))} | ${fmt(median(warmSamples.map((s) => s.rssMb)))} | ${step === 'total' ? '' : String(coldSample.files)} | ${fmt(Math.min(...loads))} to ${fmt(Math.max(...loads))} |`,
    );
  }
}
console.log(`\n${String(runs)} warm runs per setup after one cold run each.`);

if (!process.argv.includes('--keep')) {
  for (const setup of setups) rmSync(setup.dir, { force: true, recursive: true });
}
