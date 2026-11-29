/**
 * Every rule the validator implements, the CIUS-ES-FACE ones included, must be exercised by at
 * least one test: an official testSet whose `<scope>` names it, or an own table test that uses
 * `fail('<id>')` / `pass('<id>')` from `test/fixtures/builders.ts`. Own tests are found by scanning the test sources, because
 * vitest runs files in isolation and a runtime registry would not see across them. The rows of
 * the generated `INFERRED_CARDINALITY` table are exercised one by one in
 * `rules/peppol/r-cardinality.test.ts`, which iterates the table rather than naming each id.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { INFERRED_CARDINALITY } from '../src/generated/inferred-cardinality.generated.ts';
import { compileRulesets } from '../src/index.ts';
import { ES_FACE, PEPPOL_NATIONAL } from './fixtures/rulesets.ts';
import { loadOfficialTestSets } from './official/testset-runner.ts';

const TEST_DIR = fileURLToPath(new URL('.', import.meta.url));

/**
 * The rule ids named by `fail()` / `pass()` in the own test sources.
 *
 * @returns The ids.
 */
function ownTestedIds(): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const entry of readdirSync(TEST_DIR, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.test.ts')) {
      continue;
    }
    const source = readFileSync(join(entry.parentPath, entry.name), 'utf8');
    for (const match of source.matchAll(/\b(?:fail|pass)\(\s*'([^']+)'/g)) {
      ids.add(match[1]!);
    }
  }
  return ids;
}

describe('rules have tests', () => {
  it('finds the own table tests of the proof rules', () => {
    const own = ownTestedIds();

    expect(own.has('BR-01')).toBe(true);
    expect(own.has('PEPPOL-EN16931-R001')).toBe(true);
  });

  it('exercises every implemented spec rule through an official testSet or an own test', () => {
    const official = new Set(loadOfficialTestSets().flatMap((set) => set.scope));
    const own = ownTestedIds();
    const tabled = new Set<string>(INFERRED_CARDINALITY.map((row) => row.id));
    const untested = [PEPPOL_NATIONAL, ES_FACE]
      .flatMap((composition) => compileRulesets(composition).rules.map((entry) => entry.rule.id))
      .filter((id) => !official.has(id) && !own.has(id) && !tabled.has(id));

    expect(untested).toEqual([]);
  });
});
