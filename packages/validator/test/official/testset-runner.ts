/**
 * Runner for the official per-rule testSets: the Peppol `rules/unit-UBL-*\/*.xml` files and the
 * CEN `test/Invoice-unit-UBL` and `test/CreditNote-unit-UBL` files.
 *
 * Each `<testSet>` names a `configuration` (which, with the folder, picks the composition), a
 * `<scope>` (the rule ids it is about) and `<test>`s: a document fragment plus what is expected
 * of named rules - `<success>` (not reported), `<error>`/`<fatal>` (reported as fatal) or
 * `<warning>`, with an optional `number` of occurrences. Only ids the composition implements are
 * asserted, so a testSet whose rules are still to come is skipped rather than failed; every rule
 * of the composition runs over every fragment, so a rule that throws on a partial document is
 * caught here first.
 *
 * Fragments are cut out of the testSet text by their offsets and parsed with `@einvoice-ts/parser`,
 * which maps a partial document as far as it goes and reports the rest as diagnostics.
 */
import type { Issue, UncheckedDocument } from '@einvoice-ts/core';

import { parse } from '@einvoice-ts/parser';
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { RulesetComposition } from '../../src/index.ts';

import { listSpecFiles, readSpecFile } from '../../../../scripts/lib/spec-files.ts';
import { compileRulesets, RULE_ERROR_ID, validate } from '../../src/index.ts';
import { EN16931, PEPPOL, PEPPOL_NATIONAL } from '../fixtures/rulesets.ts';

/** What a `<test>` expects of one rule. */
export interface TestExpectation {
  /** The rule id. */
  readonly id: string;
  /** Exact number of issues expected, when the assertion carries one. */
  readonly number: number | undefined;
  /** `success` (no issue), or the severity the issues must have. */
  readonly outcome: 'fatal' | 'success' | 'warning';
}

/** One `<test>` of a testSet. */
export interface TestCase {
  /** The test's `<description>`, when it has one. */
  readonly description: string | undefined;
  /** The parser diagnostics of the fragment, handed to `validate()`; empty without a document. */
  readonly diagnostics: readonly Issue[];
  /**
   * The fragment, parsed best-effort; `undefined` when its root is not an invoice or credit note
   * (`PEPPOL-COMMON-R041` tests with `<Order>` fragments, which this library does not model).
   */
  readonly document: UncheckedDocument | undefined;
  /** What the test expects. */
  readonly expectations: readonly TestExpectation[];
  /** 1-based position in the testSet. */
  readonly index: number;
  /** Local name of the fragment's root element. */
  readonly root: string;
}

/** One testSet file. */
export interface TestSet {
  /** The `configuration` attribute. */
  readonly configuration: string;
  /** Where the file comes from. */
  readonly name: string;
  /** The rule ids the testSet is about. */
  readonly scope: readonly string[];
  /** The tests. */
  readonly tests: readonly TestCase[];
}

/**
 * The child elements of an element with a given local name.
 *
 * @param element - The parent.
 * @param name - The local name.
 * @returns The children.
 */
function childElements(element: XmlElement, name?: string): XmlElement[] {
  return element.children.filter(
    (child): child is XmlElement =>
      child instanceof XmlElement && (name === undefined || child.name === name),
  );
}

/**
 * Reads the expectations of a `<test>`'s `<assert>`.
 *
 * @param assert - The `<assert>` element.
 * @returns The expectations, in document order.
 */
function expectationsOf(assert: undefined | XmlElement): TestExpectation[] {
  const outcomes: Readonly<Record<string, TestExpectation['outcome']>> = {
    error: 'fatal',
    fatal: 'fatal',
    success: 'success',
    warning: 'warning',
  };
  return childElements(assert ?? new XmlElement('assert')).flatMap((child) => {
    const outcome = outcomes[child.name];
    if (outcome === undefined) {
      return [];
    }
    const number = child.attributes['number'];
    return [
      { id: child.text.trim(), number: number === undefined ? undefined : Number(number), outcome },
    ];
  });
}

/**
 * Parses a testSet file.
 *
 * @param xml - The file's text.
 * @param name - The file's name, for reports.
 * @returns The testSet.
 * @throws {Error} When the root is not a `<testSet>` or a test has no document.
 */
export function parseTestSet(xml: string, name: string): TestSet {
  const { root } = parseXml(xml, { includeOffsets: true });
  if (root?.name !== 'testSet') {
    throw new Error(`${name}: not a testSet (root is <${root?.name ?? ''}>).`);
  }
  const scope = childElements(root, 'assert').flatMap((assert) =>
    childElements(assert, 'scope').map((element) => element.text.trim()),
  );
  const tests = childElements(root, 'test').map((test, position): TestCase => {
    const document = childElements(test).find((child) => child.name !== 'assert');
    if (document === undefined) {
      throw new Error(`${name}: test #${String(position + 1)} has no document.`);
    }
    const assert = childElements(test, 'assert')[0];
    const description =
      assert === undefined ? undefined : childElements(assert, 'description')[0]?.text.trim();
    const root = document.name.replace(/^.*:/, '');
    const parsed =
      root === 'Invoice' || root === 'CreditNote'
        ? parse(xml.slice(document.start, document.end))
        : undefined;
    return {
      description,
      diagnostics: parsed?.diagnostics ?? [],
      document: parsed?.document,
      expectations: expectationsOf(assert),
      index: position + 1,
      root,
    };
  });
  return { configuration: root.attributes['configuration'] ?? '', name, scope, tests };
}

/**
 * The national compositions, by the country code of the Peppol `rules/unit-UBL-<CC>` folder.
 * The official validator applies national rules by supplier country; here they are opt-in, so
 * a national testSet names its composition explicitly.
 */
export const NATIONAL: Readonly<Record<string, RulesetComposition>> = { DK: PEPPOL_NATIONAL };

/**
 * The composition a testSet selects: `tc434-ubl` (CEN) runs EN 16931 alone, `peppolbis-*` runs
 * EN 16931 and Peppol, plus the national ruleset of a `unit-UBL-<CC>` folder when there is one.
 *
 * @param configuration - The `configuration` attribute.
 * @param name - The testSet name, `peppol-bis/rules/unit-UBL-DK/DK-R-002.xml`; the folder
 *   selects the national ruleset.
 * @returns The composition.
 * @throws {Error} For an unknown configuration.
 */
export function rulesetFor(configuration: string, name = ''): RulesetComposition {
  if (configuration === 'tc434-ubl') {
    return EN16931;
  }
  if (configuration.startsWith('peppolbis-')) {
    const country = /\/unit-UBL-([A-Z]{2})\//.exec(name)?.[1];
    return (country === undefined ? undefined : NATIONAL[country]) ?? PEPPOL;
  }
  throw new Error(`Unknown testSet configuration \`${configuration}\`.`);
}

/**
 * The spec rule ids a composition implements.
 *
 * @param ruleset - The composition.
 * @returns The ids.
 */
export function implementedIds(ruleset: RulesetComposition): ReadonlySet<string> {
  return new Set(compileRulesets(ruleset).rules.map((entry) => entry.rule.id));
}

/**
 * Runs one test and compares the result with its expectations on implemented rules.
 *
 * @param test - The test.
 * @param ruleset - The composition to run.
 * @param implemented - The rule ids to assert on; others are ignored.
 * @returns Every mismatch, as text; empty when the test passes.
 */
export function checkTestCase(
  test: TestCase,
  ruleset: RulesetComposition,
  implemented: ReadonlySet<string>,
): string[] {
  if (test.document === undefined) {
    return [`root <${test.root}> is not an invoice or credit note`];
  }
  const result = validate(test.document, { diagnostics: test.diagnostics, ruleset });
  const mismatches = result.issues
    .filter((issue) => issue.id === RULE_ERROR_ID)
    .map((issue) => issue.message);

  for (const expectation of test.expectations) {
    if (!implemented.has(expectation.id)) {
      continue;
    }
    // A parser diagnostic under an implemented id is one both packages report (`UBL-SR-12`, `13`,
    // `19`, `20`, `21`, `UBL-DT-01`): the validator stands down where the parser reports it, so
    // both count, as in `validateXml()`.
    const issues = [...test.diagnostics, ...result.issues].filter(
      (issue) => issue.id === expectation.id,
    );
    if (expectation.outcome === 'success') {
      if (issues.length > 0) {
        mismatches.push(
          `${expectation.id} expected to pass, reported ${String(issues.length)} time(s) at ${issues
            .map((issue) => issue.xpath)
            .join(', ')}`,
        );
      }
      continue;
    }
    const wrongSeverity = issues.filter((issue) => issue.severity !== expectation.outcome);
    if (wrongSeverity.length > 0) {
      mismatches.push(
        `${expectation.id} expected as ${expectation.outcome}, reported as ${wrongSeverity[0]!.severity}`,
      );
    }
    if (
      expectation.number === undefined ? issues.length === 0 : issues.length !== expectation.number
    ) {
      mismatches.push(
        `${expectation.id} expected ${expectation.number === undefined ? 'at least 1' : String(expectation.number)} ${expectation.outcome}(s), reported ${String(issues.length)}`,
      );
    }
  }
  return mismatches;
}

/**
 * Every official testSet of both corpora, parsed.
 *
 * @returns The testSets, Peppol first.
 */
export function loadOfficialTestSets(): TestSet[] {
  const peppol = listSpecFiles('peppol-bis', 'rules/unit-UBL-*/*.xml').map((path) =>
    parseTestSet(readSpecFile('peppol-bis', path), `peppol-bis/${path}`),
  );
  const cen = ['test/Invoice-unit-UBL/*.xml', 'test/CreditNote-unit-UBL/*.xml'].flatMap((glob) =>
    listSpecFiles('en16931', glob).map((path) =>
      parseTestSet(readSpecFile('en16931', path), `en16931/${path}`),
    ),
  );
  return [...peppol, ...cen];
}
