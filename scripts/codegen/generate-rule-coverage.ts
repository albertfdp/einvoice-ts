/**
 * Generates the rule coverage data (`docs/reference/generated/rule-coverage.generated.json`): for
 * every rule id of the pinned Schematron files, whether and where it is implemented, how many
 * official tests exercise it, and what the Schematron oracle says about it. The generated rule
 * reference (`scripts/codegen/generate-docs.ts`) renders it as the rule index's implementing
 * file, official test count and parity status columns.
 *
 * Inputs, all committed or pinned, so `pnpm codegen:check` guards the output without Java:
 *
 * - the rule index (`packages/validator/src/generated/spec-index.generated.json`) and the parser's
 *   structural rule ids (`structural-messages.generated.ts`), which earlier generators write; the
 *   generator declares them in `reads`, so the runner fails if it is ever ordered before them;
 * - the validator's rule modules (`packages/validator/src/rules/**`), each exporting `rules`;
 * - the official testSets (`rules/unit-UBL-*` and the CEN `test/*-unit-UBL`);
 * - the coverage gate's exceptions (`packages/validator/test/intentional-differences.ts`);
 * - the oracle's per-rule summary (`tools/oracle/parity-summary.json`), which the parity test
 *   keeps current in CI's conformance job.
 *
 * Changing any of these inputs changes the output, and the pre-commit guard accepts the
 * regenerated file when one of them is staged with it (`scripts/lib/generated-guard.ts`).
 *
 * The data format is {@link RuleCoverage}; it is stable, and a change to it is a change to the rule index's
 * generator too. Shared paths live in `scripts/lib/generated-paths.ts`: import them from there,
 * and import this module's types with `import type`, so no module cycle can form.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { ParitySummary } from '../../tools/oracle/report.ts';
import type { Generator } from '../lib/codegen.ts';
import type { SpecIndex } from './generate-rule-index.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { PARITY_SUMMARY_PATH, RULE_COVERAGE_PATH } from '../lib/generated-paths.ts';
import { listSpecFiles, readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { REPO_ROOT } from '../lib/spec-lock.ts';
import { SPEC_INDEX_PATH, STRUCTURAL_MESSAGES_PATH } from './generate-rule-index.ts';
import {
  MODEL_CHECKED_SR,
  PARSER_WORDED_BESPOKE,
  SPLIT_SR,
  STRUCTURAL_PATH,
} from './generate-structural.ts';
import { compareRuleIds } from './lib/sch.ts';

export type { ParitySummary } from '../../tools/oracle/report.ts';
export { PARITY_SUMMARY_PATH, RULE_COVERAGE_PATH } from '../lib/generated-paths.ts';

/** The directory of the validator's rule modules. */
const RULES_DIR = 'packages/validator/src/rules';

/** Where the parser's structural tables are implemented. */
const PARSER_FILE = STRUCTURAL_PATH;

/**
 * What the Schematron oracle says about a rule:
 *
 * - `exercised`: the Schematron reported the id over the parity corpus, and every difference on it
 *   is a known difference (listed in `knownDifferences` by category);
 * - `not-exercised`: the corpus never makes the Schematron report it, so parity only shows that
 *   the library never reports it where the Schematron does not;
 * - `postponed`, `disabled`, `unreachable`: not compared, for the reason in `note`.
 */
export type ParityStatus = 'disabled' | 'exercised' | 'not-exercised' | 'postponed' | 'unreachable';

/** Whether a rule is implemented. */
export type ImplementationStatus = 'disabled' | 'implemented' | 'postponed';

/** The coverage of one rule id. */
export interface RuleCoverageEntry {
  /** The rule family, as in the rule index. */
  readonly family: string;
  /** Repository-relative files implementing it, sorted; empty when it is not implemented. */
  readonly files: readonly string[];
  /** Which packages implement it: `parser` (structural tables), `validator` (rules), or both. */
  readonly implementedBy: readonly ('parser' | 'validator')[];
  /** Why it is postponed, disabled or unreachable, with the issue; absent otherwise. */
  readonly note?: string;
  /** How many official `<test>`s assert on it (success, error, fatal or warning). */
  readonly officialTests: number;
  /** The oracle's verdict. */
  readonly parity: {
    /** In how many corpus documents the Schematron reported it. */
    readonly documents: number;
    /** The categories of the known differences seen on it, sorted. */
    readonly knownDifferences: readonly string[];
    /** How often the Schematron reported it over the corpus. */
    readonly reports: number;
    /** The verdict. */
    readonly status: ParityStatus;
  };
  /** Whether it is implemented. */
  readonly status: ImplementationStatus;
}

/** `rule-coverage.generated.json`. */
export interface RuleCoverage {
  /** The parity corpus and the known differences, from `tools/oracle/parity-summary.json`. */
  readonly oracle: {
    /** Documents compared, left out, and per corpus part. */
    readonly corpus: ParitySummary['corpus'];
    /** How many differences each known difference explained, by title. */
    readonly knownDifferences: ParitySummary['knownDifferences'];
  };
  /** Every rule id of the index, in rule-id order. */
  readonly rules: Readonly<Record<string, RuleCoverageEntry>>;
  /** What the data was generated from: `<origin>@<revision> (<version>)`. */
  readonly source: string;
}

/** The coverage gate's exception lists. */
export interface CoverageExceptions {
  /** Ids deliberately not implemented, with the reason. */
  readonly intentional: Readonly<Record<string, string>>;
  /** Postponed national packs. */
  readonly postponed: Readonly<Record<string, { ids: readonly string[]; issue: string }>>;
  /** Ids no schema-valid document can trigger, with the reason. */
  readonly unreachable: Readonly<Record<string, string>>;
}

/**
 * How many official `<test>`s assert on each rule id.
 *
 * @param testSets - The testSet files' text.
 * @returns The counts, by id.
 */
export function officialTestCounts(testSets: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  const outcomes = new Set(['error', 'fatal', 'success', 'warning']);
  for (const xml of testSets) {
    const root = parseXml(xml).root;
    for (const test of root?.children ?? []) {
      if (!(test instanceof XmlElement) || test.name !== 'test') {
        continue;
      }
      const ids = new Set(
        test.children
          .filter(
            (child): child is XmlElement => child instanceof XmlElement && child.name === 'assert',
          )
          .flatMap((assert) => assert.children)
          .filter(
            (child): child is XmlElement => child instanceof XmlElement && outcomes.has(child.name),
          )
          .map((child) => child.text.trim()),
      );
      for (const id of ids) {
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
  }
  return counts;
}

/**
 * Builds the coverage data.
 *
 * @param inputs - What it is built from.
 * @param inputs.exceptions - The coverage gate's exception lists.
 * @param inputs.index - The rule index.
 * @param inputs.officialTests - Official test counts, by id.
 * @param inputs.parity - The oracle's per-rule summary.
 * @param inputs.parserIds - The ids the parser's structural tables implement.
 * @param inputs.source - The provenance string.
 * @param inputs.validatorFiles - The validator's rule modules and the ids each defines.
 * @returns The data.
 */
export function buildRuleCoverage(inputs: {
  exceptions: CoverageExceptions;
  index: SpecIndex;
  officialTests: Readonly<Record<string, number>>;
  parity: Pick<ParitySummary, 'corpus' | 'knownDifferences' | 'rules'>;
  parserIds: readonly string[];
  source: string;
  validatorFiles: readonly { ids: readonly string[]; path: string }[];
}): RuleCoverage {
  const { exceptions, index, officialTests, parity, source, validatorFiles } = inputs;
  const parser = new Set(inputs.parserIds);
  const postponed = new Map(
    Object.values(exceptions.postponed).flatMap((pack) =>
      pack.ids.map((id) => [id, pack.issue] as const),
    ),
  );

  const rules: Record<string, RuleCoverageEntry> = {};
  for (const [id, entry] of Object.entries(index).sort(([a], [b]) => compareRuleIds(a, b))) {
    const files = validatorFiles.filter((file) => file.ids.includes(id)).map((file) => file.path);
    const implementedBy = [
      ...(parser.has(id) ? (['parser'] as const) : []),
      ...(files.length > 0 ? (['validator'] as const) : []),
    ];
    const status: ImplementationStatus =
      entry.status !== 'active'
        ? 'disabled'
        : implementedBy.length > 0
          ? 'implemented'
          : 'postponed';
    if (status === 'postponed' && !postponed.has(id)) {
      throw new Error(
        `${id} is neither implemented nor postponed; the coverage gate should have failed.`,
      );
    }
    const seen = parity.rules[id];
    const issue = postponed.get(id);
    const note =
      exceptions.intentional[id] ??
      exceptions.unreachable[id] ??
      (issue === undefined
        ? undefined
        : `postponed: the national pack is still to be implemented (${issue})`);
    const parityStatus: ParityStatus =
      status === 'disabled'
        ? 'disabled'
        : status === 'postponed'
          ? 'postponed'
          : id in exceptions.unreachable
            ? 'unreachable'
            : (seen?.reports ?? 0) > 0
              ? 'exercised'
              : 'not-exercised';
    rules[id] = {
      family: entry.family,
      files: [...(parser.has(id) ? [PARSER_FILE] : []), ...files].sort(),
      implementedBy,
      ...(note === undefined ? {} : { note }),
      officialTests: officialTests[id] ?? 0,
      parity: {
        documents: seen?.documents ?? 0,
        knownDifferences: [...(seen?.knownDifferences ?? [])],
        reports: seen?.reports ?? 0,
        status: parityStatus,
      },
      status,
    };
  }
  return {
    oracle: { corpus: parity.corpus, knownDifferences: parity.knownDifferences },
    rules,
    source,
  };
}

/**
 * The validator's rule modules, with the ids each one's `rules` export defines.
 *
 * @returns The modules, by repository-relative path, sorted.
 */
async function validatorRuleFiles(): Promise<{ ids: string[]; path: string }[]> {
  const directory = join(REPO_ROOT, RULES_DIR);
  const paths = readdirSync(directory, { recursive: true })
    .map(String)
    .filter((path) => path.endsWith('.ts'))
    .sort();
  const files: { ids: string[]; path: string }[] = [];
  for (const path of paths) {
    const module = (await import(pathToFileURL(join(directory, path)).href)) as {
      rules?: readonly { id: string }[];
    };
    if (module.rules !== undefined) {
      files.push({
        ids: module.rules.map((rule) => rule.id),
        path: relative(REPO_ROOT, join(directory, path)),
      });
    }
  }
  return files;
}

/**
 * The rule-coverage generator, as `scripts/codegen.ts` runs it. It reads the rule index and the
 * structural messages, so it runs after the Schematron generators (`reads`).
 */
export const generateRuleCoverage: Generator = {
  name: 'rule-coverage',
  outputs: [RULE_COVERAGE_PATH],
  reads: [SPEC_INDEX_PATH, STRUCTURAL_MESSAGES_PATH],

  /** @inheritDoc */
  async run() {
    const index = JSON.parse(readFileSync(join(REPO_ROOT, SPEC_INDEX_PATH), 'utf8')) as SpecIndex;
    const { STRUCTURAL_RULES } = (await import(
      pathToFileURL(join(REPO_ROOT, STRUCTURAL_MESSAGES_PATH)).href
    )) as { STRUCTURAL_RULES: Readonly<Record<string, unknown>> };
    const exceptions = (await import(
      pathToFileURL(join(REPO_ROOT, 'packages/validator/test/intentional-differences.ts')).href
    )) as {
      INTENTIONAL_DIFFERENCES: CoverageExceptions['intentional'];
      POSTPONED: CoverageExceptions['postponed'];
      UNREACHABLE_UPSTREAM: CoverageExceptions['unreachable'];
    };
    const testSets = [
      ...listSpecFiles('peppol-bis', 'rules/unit-UBL-*/*.xml').map((path) =>
        readSpecFile('peppol-bis', path),
      ),
      ...['test/Invoice-unit-UBL/*.xml', 'test/CreditNote-unit-UBL/*.xml'].flatMap((glob) =>
        listSpecFiles('en16931', glob).map((path) => readSpecFile('en16931', path)),
      ),
    ];

    const coverage = buildRuleCoverage({
      exceptions: {
        intentional: exceptions.INTENTIONAL_DIFFERENCES,
        postponed: exceptions.POSTPONED,
        unreachable: exceptions.UNREACHABLE_UPSTREAM,
      },
      index,
      officialTests: officialTestCounts(testSets),
      parity: JSON.parse(
        readFileSync(join(REPO_ROOT, PARITY_SUMMARY_PATH), 'utf8'),
      ) as ParitySummary,
      // The structural rules the parser tables, plus the ids it shares with the validator.
      parserIds: [
        ...Object.keys(STRUCTURAL_RULES),
        ...MODEL_CHECKED_SR,
        ...Object.keys(SPLIT_SR),
        ...PARSER_WORDED_BESPOKE,
      ],
      source: specProvenance('peppol-bis'),
      validatorFiles: await validatorRuleFiles(),
    });
    await writeGenerated(
      RULE_COVERAGE_PATH,
      await formatGenerated(RULE_COVERAGE_PATH, JSON.stringify(coverage, undefined, 2)),
    );
    return [RULE_COVERAGE_PATH];
  },
};
