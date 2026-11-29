import { describe, expect, it } from 'vitest';

import { knownIssue } from './known-test-issues.ts';
import {
  checkTestCase,
  implementedIds,
  loadOfficialTestSets,
  rulesetFor,
} from './testset-runner.ts';

const testSets = loadOfficialTestSets();
const covered = testSets.filter((set) =>
  set.scope.some((id) => implementedIds(rulesetFor(set.configuration, set.name)).has(id)),
);
const pending = testSets.filter((set) => !covered.includes(set));

describe('official testSets', () => {
  it('loads both corpora', () => {
    expect(testSets.filter((set) => set.name.startsWith('peppol-bis/'))).toHaveLength(153);
    expect(testSets.filter((set) => set.name.startsWith('en16931/'))).toHaveLength(277);
    expect(testSets.every((set) => set.tests.length > 0)).toBe(true);
  });

  it('exercises the proof rules through their official testSets', () => {
    const names = covered.map((set) => set.name);

    expect(names).toContain('peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-R001.xml');
    expect(names).toContain('en16931/test/Invoice-unit-UBL/BR-01.xml');
    expect(names).toContain('en16931/test/CreditNote-unit-UBL/BR-01.xml');
  });

  it.todo(
    `${String(pending.length)} official testSets await their rules: ${pending
      .slice(0, 5)
      .map((set) => set.name.split('/').pop())
      .join(', ')}, ...`,
  );

  for (const set of covered) {
    const ruleset = rulesetFor(set.configuration, set.name);
    const implemented = implementedIds(ruleset);
    describe(set.name, () => {
      for (const test of set.tests) {
        const reason =
          knownIssue(set.name, test.index) ??
          (test.document === undefined ? `root <${test.root}> is not modelled` : undefined);
        const name = `#${String(test.index)} ${test.description ?? test.expectations.map((e) => `${e.outcome} ${e.id}`).join(', ')}`;
        if (reason === undefined) {
          it(name, () => {
            expect(checkTestCase(test, ruleset, implemented)).toEqual([]);
          });
        } else {
          it.todo(`${name} (skipped: ${reason})`);
        }
      }
    });
  }
});
