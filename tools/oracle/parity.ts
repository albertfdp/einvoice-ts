/**
 * The parity pipeline: run the compiled Schematron and the UBL 2.1 XSDs over a corpus, validate
 * every document with `validateXml()` and the composition the corpus assigns it, and compare the
 * two per document (`compare.ts`), rule by rule and by verdict; then sort each difference into a
 * known difference (`known-oracle-differences.ts`) or the unexplained ones, which fail the parity
 * test.
 */
import type { Issue } from '@einvoice-ts/core';

import { validateXml } from 'einvoice-ts';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type { Difference } from './compare.ts';
import type { Stylesheet } from './compile.ts';
import type { Corpus, CorpusDocument, CorpusPart } from './corpus.ts';
import type { KnownOracleDifference } from './known-oracle-differences.ts';
import type { OracleOutcome } from './run.ts';
import type { SaxonRuntime } from './saxon.ts';
import type { FailedAssert } from './svrl.ts';

import { compareDocument, OWN_ID_PREFIX, SCHEMATRON_ERROR_ID, XSD_ID } from './compare.ts';
import { compositionFor } from './corpus.ts';
import { ACCEPTANCE_CATEGORIES } from './known-oracle-differences.ts';
import { runSchematron } from './run.ts';
import { xsdErrors } from './xsd.ts';

export { XSD_ID };

/** The rule index: the Schematron context and file of every rule id. */
const SPEC_INDEX = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL('../../packages/validator/src/generated/spec-index.generated.json', import.meta.url),
    ),
    'utf8',
  ),
) as Readonly<Record<string, { readonly context: string; readonly source: 'cen' | 'peppol' }>>;

/**
 * The Schematron context of a rule id.
 *
 * @param id - The id.
 * @returns The context, when the index has the id.
 */
export function contextOf(id: string): string | undefined {
  return SPEC_INDEX[id]?.context;
}

/** Whether a document is accepted or rejected. */
export type Verdict = 'accept' | 'reject';

/**
 * The verdicts on a document. The official pipeline validates against the UBL 2.1 XSD, then runs
 * the Schematron: it accepts a document only when the XSD accepts it and the Schematron reports no
 * fatal failed assert (a Schematron file that cannot evaluate the document rejects it too). None of
 * it depends on the library.
 */
export interface Verdicts {
  /** `validateXml(...).ok`: accepted or not. */
  readonly library: Verdict;
  /** The official pipeline's verdict: the XSD, then the Schematron. */
  readonly official: Verdict;
  /** The Schematron's own verdict; `error` when a file could not evaluate the document. */
  readonly schematron: 'error' | Verdict;
  /** The XSD's verdict. */
  readonly xsd: 'invalid' | 'valid';
  /** The library's fatal `EINV-XML-*` and `EINV-XSD-LEXICAL` ids (its structural checks), sorted. */
  readonly xsdStandIns: readonly string[];
}

/** What one Schematron file said about a document. */
export interface SchematronOutcome {
  /** What it said. */
  readonly outcome: OracleOutcome;
  /** Which file. */
  readonly source: 'cen' | 'peppol';
}

/** One document, compared. */
export interface ParityDocument {
  /** The failed asserts of the Schematron files that evaluated the document, CEN file first. */
  readonly asserts: readonly FailedAssert[];
  /** The composition's label. */
  readonly composition: string;
  /** The disagreements. */
  readonly differences: readonly Difference[];
  /** `validateXml()`'s issues. */
  readonly issues: readonly Issue[];
  /** The document's name. */
  readonly name: string;
  /** How often the Schematron reported each id. */
  readonly oracle: ReadonlyMap<string, number>;
  /** How often the library reported each id. */
  readonly ours: ReadonlyMap<string, number>;
  /** What each Schematron file said, CEN first: its failed asserts or why it could not run. */
  readonly outcomes: readonly SchematronOutcome[];
  /** Where the document comes from. */
  readonly part: CorpusPart;
  /** The verdicts. */
  readonly verdicts: Verdicts;
  /** The document. */
  readonly xml: string;
  /** The UBL 2.1 XSD's messages; empty for a valid document. */
  readonly xsdErrors: readonly string[];
}

/** The Saxon runtime and the compiled stylesheets. */
export interface OracleRunner {
  /** Java and the classpath. */
  readonly runtime: SaxonRuntime;
  /** The CEN and Peppol stylesheets. */
  readonly stylesheets: Readonly<Record<'cen' | 'peppol', Stylesheet>>;
}

/**
 * Whether a diagnostic is one of the library's structural checks: a fatal `EINV-XML-*` or
 * `EINV-XSD-LEXICAL`. `EINV-RULE-ERROR` is a library failure, not a structural check.
 *
 * @param issue - The issue.
 * @returns `true` for a structural check.
 */
export function isXsdStandIn(issue: Pick<Issue, 'id' | 'severity'>): boolean {
  return (
    issue.severity === 'fatal' &&
    (issue.id.startsWith('EINV-XML-') || issue.id === 'EINV-XSD-LEXICAL')
  );
}

/**
 * Runs the oracle, the XSD and the library over a corpus and compares them.
 *
 * @param corpus - The documents.
 * @param oracle - The Saxon runtime and the compiled stylesheets.
 * @param cacheDir - The SVRL cache directory, when not the default.
 * @returns Every document, compared, in corpus order.
 */
export async function runParity(
  corpus: Pick<Corpus, 'documents'>,
  oracle: OracleRunner,
  cacheDir?: string,
): Promise<ParityDocument[]> {
  const options = cacheDir === undefined ? {} : { cacheDir };
  const { documents } = corpus;
  const cen = runSchematron(documents, oracle.stylesheets.cen, oracle.runtime, options);
  const peppol = runSchematron(
    documents.filter((document) => document.scope === 'peppol'),
    oracle.stylesheets.peppol,
    oracle.runtime,
    options,
  );
  const schema = await xsdErrors(documents);
  return documents.map((document) => {
    const outcomes: SchematronOutcome[] = [];
    for (const [source, results] of [
      ['cen', cen],
      ['peppol', peppol],
    ] as const) {
      const outcome = results.get(document.name);
      if (outcome !== undefined) {
        outcomes.push({ outcome, source });
      }
    }
    return compareOne(document, outcomes, schema.get(document.name) ?? []);
  });
}

/**
 * Validates one document and compares it with what the Schematron files and the XSD said.
 *
 * When a Schematron file cannot evaluate the document, the other file's asserts are still compared,
 * with the library's issues on that file's rules, and the failure is recorded as an `error`
 * difference of its own.
 *
 * @param document - The document.
 * @param outcomes - What each Schematron file said, CEN first.
 * @param schemaErrors - The XSD's messages; empty for a valid document.
 * @returns The comparison.
 */
export function compareOne(
  document: CorpusDocument,
  outcomes: readonly SchematronOutcome[],
  schemaErrors: readonly string[] = [],
): ParityDocument {
  const composition = compositionFor(document);
  const result = validateXml(document.xml, { ruleset: composition.ruleset });
  const { issues } = result;
  const ran = new Set<string>();
  const asserts: FailedAssert[] = [];
  const errors: Difference[] = [];
  for (const { outcome, source } of outcomes) {
    if ('asserts' in outcome) {
      ran.add(source);
      asserts.push(...outcome.asserts);
    } else {
      errors.push({
        id: SCHEMATRON_ERROR_ID,
        kind: 'error',
        oracle: [`${source}: ${outcome.error}`],
        ours: [...new Set(issues.map((issue) => issue.id))].sort(),
      });
    }
  }
  const compared =
    errors.length === 0
      ? issues
      : issues.filter((issue) => {
          const source = SPEC_INDEX[issue.id]?.source;
          return source === undefined || ran.has(source);
        });
  const comparison = compareDocument(asserts, compared, contextOf);

  const schematron: Verdicts['schematron'] =
    errors.length > 0
      ? 'error'
      : asserts.some((failed) => failed.flag === 'fatal')
        ? 'reject'
        : 'accept';
  const xsd = schemaErrors.length > 0 ? 'invalid' : 'valid';
  const library: Verdict = result.ok ? 'accept' : 'reject';
  const official: Verdict = xsd === 'valid' && schematron === 'accept' ? 'accept' : 'reject';
  const xsdStandIns = [...new Set(issues.filter(isXsdStandIn).map((issue) => issue.id))].sort();

  const xsdDifferences: Difference[] = [];
  if (library === 'accept' && xsd === 'invalid') {
    xsdDifferences.push({
      id: XSD_ID,
      kind: 'missing',
      oracle: schemaErrors.slice(0, 3),
      ours: [],
    });
  }
  const fatalRules = issues.filter(
    (issue) => issue.severity === 'fatal' && !issue.id.startsWith(OWN_ID_PREFIX),
  );
  // A fatal EINV-XML-* check the official pipeline does not share is recorded even beside fatal
  // rules, so explained rule differences on the same document cannot excuse the stricter check.
  if (
    library === 'reject' &&
    official === 'accept' &&
    (fatalRules.length === 0 || xsdStandIns.some((id) => id.startsWith('EINV-XML-')))
  ) {
    xsdDifferences.push({ id: XSD_ID, kind: 'unexpected', oracle: [], ours: xsdStandIns });
  }

  return {
    asserts,
    composition: composition.label,
    differences: [...errors, ...comparison.differences, ...xsdDifferences],
    issues,
    name: document.name,
    oracle: comparison.oracle,
    ours: comparison.ours,
    outcomes,
    part: document.part,
    verdicts: { library, official, schematron, xsd, xsdStandIns },
    xml: document.xml,
    xsdErrors: schemaErrors,
  };
}

/** A difference with the document it was found in. */
export interface LocatedDifference extends Difference {
  /** The document's name. */
  readonly document: string;
}

/** The differences of a parity run, sorted into known and unexplained. */
export interface Classification {
  /** The differences each known difference explained, in the list's order. */
  readonly explained: ReadonlyMap<KnownOracleDifference, readonly LocatedDifference[]>;
  /** The known difference that explained each difference. */
  readonly explanationOf: ReadonlyMap<Difference, KnownOracleDifference>;
  /** The differences no known difference explains. */
  readonly unexplained: readonly LocatedDifference[];
}

/**
 * Sorts the differences of a run: each is explained by the first known difference that matches
 * it, or is unexplained.
 *
 * @param documents - The compared documents.
 * @param known - The known differences, in order.
 * @returns The classification.
 */
export function classify(
  documents: readonly ParityDocument[],
  known: readonly KnownOracleDifference[],
): Classification {
  const explained = new Map<KnownOracleDifference, LocatedDifference[]>(
    known.map((entry) => [entry, []]),
  );
  const explanationOf = new Map<Difference, KnownOracleDifference>();
  const unexplained: LocatedDifference[] = [];
  for (const document of documents) {
    for (const difference of document.differences) {
      const located = { ...difference, document: document.name };
      const entry = known.find((candidate) => candidate.matches(difference, document));
      const list = entry === undefined ? undefined : explained.get(entry);
      if (entry === undefined || list === undefined) {
        unexplained.push(located);
      } else {
        list.push(located);
        explanationOf.set(difference, entry);
      }
    }
  }
  return { explained, explanationOf, unexplained };
}

/** A document on which the official verdict and the library's disagree. */
export interface VerdictMismatch {
  /** The known differences that account for it; empty when none does. */
  readonly explainedBy: readonly {
    /** Whether the entry allows the library to accept what the official pipeline rejects. */
    readonly allowsAcceptance: boolean;
    /** Whether the entry allows the library to reject what the official pipeline accepts. */
    readonly allowsRejection: boolean;
    /** The entry's category. */
    readonly category: string;
    /** The entry's title. */
    readonly title: string;
  }[];
  /** The ids behind the side that rejects (`(xsd)` for the XSD step). */
  readonly ids: readonly string[];
  /** `accepts`: the library accepts what the official pipeline rejects; `rejects`: the reverse. */
  readonly library: 'accepts' | 'rejects';
  /** The document's name. */
  readonly name: string;
}

/**
 * The documents on which the official verdict and the library's disagree, with the known
 * differences behind them: the Schematron errors, the differences on the fatal ids of the side that
 * rejects, and the XSD difference.
 *
 * @param documents - The compared documents.
 * @param classification - Their differences, sorted.
 * @returns The mismatches, in corpus order.
 */
export function verdictMismatches(
  documents: readonly ParityDocument[],
  classification: Pick<Classification, 'explanationOf'>,
): VerdictMismatch[] {
  return documents.flatMap((document): VerdictMismatch[] => {
    const { library, official } = document.verdicts;
    if (library === official) {
      return [];
    }
    const accepts = library === 'accept';
    const fatal = new Set(
      accepts
        ? document.asserts.filter((failed) => failed.flag === 'fatal').map((failed) => failed.id)
        : document.issues.filter((issue) => issue.severity === 'fatal').map((issue) => issue.id),
    );
    const behind = document.differences.filter(
      (difference) =>
        difference.kind === 'error' || difference.id === XSD_ID || fatal.has(difference.id),
    );
    const explainedBy = new Map<string, VerdictMismatch['explainedBy'][number]>();
    for (const difference of behind) {
      const entry = classification.explanationOf.get(difference);
      if (entry !== undefined) {
        explainedBy.set(entry.title, {
          allowsAcceptance:
            entry.allowsAcceptance === true || ACCEPTANCE_CATEGORIES.includes(entry.category),
          allowsRejection: entry.allowsRejection === true,
          category: entry.category,
          title: entry.title,
        });
      }
    }
    return [
      {
        explainedBy: [...explainedBy.values()],
        ids: [...new Set(behind.map((difference) => difference.id))].sort(),
        library: accepts ? 'accepts' : 'rejects',
        name: document.name,
      },
    ];
  });
}

/**
 * The verdict mismatches the known differences do not allow: any mismatch nothing explains; any
 * document the library accepts while the official pipeline rejects it, unless every known
 * difference behind it allows that (`ACCEPTANCE_CATEGORIES`, or an entry's `allowsAcceptance`);
 * and any document the library rejects while the official pipeline accepts it, unless an entry
 * behind it is marked `allowsRejection` (the other differences behind a rejection are the
 * consequences of what that entry describes, such as rules on a dropped element).
 *
 * @param mismatches - The mismatches.
 * @returns The mismatches that fail the parity and mutation tests.
 */
export function unallowedMismatches(mismatches: readonly VerdictMismatch[]): VerdictMismatch[] {
  return mismatches.filter(
    (mismatch) =>
      mismatch.explainedBy.length === 0 ||
      (mismatch.library === 'accepts'
        ? mismatch.explainedBy.some((entry) => !entry.allowsAcceptance)
        : !mismatch.explainedBy.some((entry) => entry.allowsRejection)),
  );
}

/**
 * The library's own `EINV-*` ids reported over a run, with their counts.
 *
 * @param documents - The compared documents.
 * @returns The counts, by id, sorted.
 */
export function ownIdCounts(documents: readonly ParityDocument[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const document of documents) {
    for (const [id, count] of document.ours) {
      if (id.startsWith(OWN_ID_PREFIX)) {
        counts[id] = (counts[id] ?? 0) + count;
      }
    }
  }
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}
