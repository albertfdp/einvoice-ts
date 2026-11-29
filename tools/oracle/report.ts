/**
 * What a parity run reports: the per-rule summary committed as `parity-summary.json` (the data
 * behind the generated rule coverage reference), and the full report CI attaches to the run and
 * shows in the job summary, verdict parity included.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import type { Corpus } from './corpus.ts';
import type { KnownOracleDifference } from './known-oracle-differences.ts';
import type {
  Classification,
  LocatedDifference,
  ParityDocument,
  VerdictMismatch,
} from './parity.ts';

import { ownIdCounts, verdictMismatches } from './parity.ts';

/** What the parity run says about one rule id. */
export interface RuleParity {
  /** In how many documents the Schematron reported it. */
  readonly documents: number;
  /** The categories of the known differences that explained a difference on it, sorted. */
  readonly knownDifferences: readonly string[];
  /** How often the Schematron reported it. */
  readonly reports: number;
}

/** How the official verdict and the library's compare over a run. */
export interface VerdictCounts {
  /** Both accept the document. */
  readonly bothAccept: number;
  /** Both reject it. */
  readonly bothReject: number;
  /** The library accepts what the official pipeline rejects. */
  readonly libraryAcceptsOfficialRejects: number;
  /** The library rejects what the official pipeline accepts. */
  readonly libraryRejectsOfficialAccepts: number;
  /** Rejected by the official pipeline only because the UBL 2.1 XSD rejects them. */
  readonly rejectedOnlyByXsd: number;
}

/** `parity-summary.json`. */
export interface ParitySummary {
  /** The corpus compared. */
  readonly corpus: {
    /** How many documents were compared. */
    readonly documents: number;
    /** How many documents of the sources were left out (not invoices or credit notes). */
    readonly excluded: number;
    /** How many documents each part contributed. */
    readonly parts: Readonly<Record<string, number>>;
  };
  /** How many differences each known difference explained, by title. */
  readonly knownDifferences: Readonly<Record<string, { category: string; differences: number }>>;
  /** The rule ids the Schematron reported or a known difference touched, sorted. */
  readonly rules: Readonly<Record<string, RuleParity>>;
  /** Verdict parity. */
  readonly verdicts: VerdictCounts;
}

/**
 * Sorts an object's keys.
 *
 * @param record - The object.
 * @returns A copy with sorted keys.
 */
function sorted<T>(record: Readonly<Record<string, T>>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/**
 * Counts the verdicts of a run.
 *
 * @param documents - The compared documents.
 * @returns The counts.
 */
export function verdictCounts(documents: readonly ParityDocument[]): VerdictCounts {
  const count = (predicate: (document: ParityDocument) => boolean) =>
    documents.filter(predicate).length;
  return {
    bothAccept: count(
      ({ verdicts }) => verdicts.library === 'accept' && verdicts.official === 'accept',
    ),
    bothReject: count(
      ({ verdicts }) => verdicts.library === 'reject' && verdicts.official === 'reject',
    ),
    libraryAcceptsOfficialRejects: count(
      ({ verdicts }) => verdicts.library === 'accept' && verdicts.official === 'reject',
    ),
    libraryRejectsOfficialAccepts: count(
      ({ verdicts }) => verdicts.library === 'reject' && verdicts.official === 'accept',
    ),
    rejectedOnlyByXsd: count(
      ({ verdicts }) => verdicts.schematron === 'accept' && verdicts.xsd === 'invalid',
    ),
  };
}

/**
 * The per-rule summary of a run.
 *
 * @param documents - The compared documents.
 * @param classification - Their differences, sorted.
 * @param excluded - How many source documents were left out.
 * @returns The summary.
 */
export function paritySummary(
  documents: readonly ParityDocument[],
  classification: Pick<Classification, 'explained'>,
  excluded: number,
): ParitySummary {
  const parts: Record<string, number> = {};
  const rules: Record<
    string,
    { documents: number; knownDifferences: Set<string>; reports: number }
  > = {};
  const entry = (id: string) =>
    (rules[id] ??= { documents: 0, knownDifferences: new Set(), reports: 0 });
  for (const document of documents) {
    parts[document.part] = (parts[document.part] ?? 0) + 1;
    for (const [id, count] of document.oracle) {
      const rule = entry(id);
      rule.documents += 1;
      rule.reports += count;
    }
  }
  const knownDifferences: Record<string, { category: string; differences: number }> = {};
  for (const [known, differences] of classification.explained) {
    knownDifferences[known.title] = { category: known.category, differences: differences.length };
    for (const difference of differences) {
      // `(schematron error)` and `(xsd)` are not rule ids.
      if (!difference.id.startsWith('(')) {
        entry(difference.id).knownDifferences.add(known.category);
      }
    }
  }
  return {
    corpus: { documents: documents.length, excluded, parts: sorted(parts) },
    knownDifferences: sorted(knownDifferences),
    rules: sorted(
      Object.fromEntries(
        Object.entries(rules).map(([id, rule]) => [
          id,
          {
            documents: rule.documents,
            knownDifferences: [...rule.knownDifferences].sort(),
            reports: rule.reports,
          },
        ]),
      ),
    ),
    verdicts: verdictCounts(documents),
  };
}

/**
 * One difference, as a line of a failure message.
 *
 * @param difference - The difference.
 * @returns The line.
 */
export function formatDifference(difference: LocatedDifference): string {
  return `${difference.document}: ${difference.kind} ${difference.id} (Schematron: ${difference.oracle.join(', ') || '-'}; validateXml: ${difference.ours.join(', ') || '-'})`;
}

/**
 * One verdict mismatch, as a line.
 *
 * @param mismatch - The mismatch.
 * @returns The line.
 */
export function formatMismatch(mismatch: VerdictMismatch): string {
  const side =
    mismatch.library === 'accepts'
      ? 'validateXml accepts, the official pipeline rejects'
      : 'validateXml rejects, the official pipeline accepts';
  const because =
    mismatch.explainedBy.map((entry) => `${entry.category}: ${entry.title}`).join('; ') ||
    'UNEXPLAINED';
  return `${mismatch.name}: ${side} (${mismatch.ids.join(', ') || '-'}) - ${because}`;
}

/**
 * Writes the full report of a run as JSON and Markdown, for CI to attach and summarize.
 *
 * @param path - The JSON path; the Markdown goes next to it with `.md`.
 * @param title - The report's title.
 * @param run - What to report.
 * @param run.classification - The differences, sorted.
 * @param run.corpus - The corpus sources, for what was left out.
 * @param run.documents - The compared documents.
 * @param run.known - The known differences.
 */
export function writeReport(
  path: string,
  title: string,
  run: {
    classification: Classification;
    corpus: Pick<Corpus, 'excluded'>;
    documents: readonly ParityDocument[];
    known: readonly KnownOracleDifference[];
  },
): void {
  const { classification, corpus, documents, known } = run;
  const own = ownIdCounts(documents);
  const verdicts = verdictCounts(documents);
  const mismatches = verdictMismatches(documents, classification);
  const examples = documents.filter(
    (document) => document.part === 'example' || document.part === 'national-example',
  );
  const explained = known.map((entry) => ({
    category: entry.category,
    differences: classification.explained.get(entry)?.length ?? 0,
    link: entry.link,
    title: entry.title,
  }));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    JSON.stringify(
      {
        documents: documents.length,
        examples: examples.map((document) => ({
          composition: document.composition,
          name: document.name,
          verdicts: document.verdicts,
        })),
        excluded: corpus.excluded,
        explained,
        ownIds: own,
        unexplained: classification.unexplained,
        verdictMismatches: mismatches,
        verdicts,
      },
      undefined,
      2,
    ),
  );
  const lines = [
    `### ${title}`,
    '',
    `${String(documents.length)} documents compared, ${String(corpus.excluded.length)} left out; ${String(classification.unexplained.length)} unexplained differences.`,
    '',
    '#### Verdicts',
    '',
    'The official verdict is the UBL 2.1 XSD (run with xmllint, independently of the library) followed by the Schematron.',
    '',
    '| Official pipeline | validateXml | Documents |',
    '| --- | --- | --- |',
    `| accepts | accepts | ${String(verdicts.bothAccept)} |`,
    `| rejects | rejects | ${String(verdicts.bothReject)} |`,
    `| rejects | accepts | ${String(verdicts.libraryAcceptsOfficialRejects)} |`,
    `| accepts | rejects | ${String(verdicts.libraryRejectsOfficialAccepts)} |`,
    '',
    `${String(verdicts.rejectedOnlyByXsd)} rejected documents are rejected only by the XSD; the Schematron itself accepts them.`,
    '',
    ...(mismatches.length === 0
      ? ['No verdict mismatches.']
      : [
          'Verdict mismatches:',
          '',
          ...mismatches.map((mismatch) => `- ${formatMismatch(mismatch)}`),
        ]),
    '',
    ...(examples.length === 0
      ? []
      : [
          '#### Official examples',
          '',
          ...examples.map(
            (document) =>
              `- ${document.name} (${document.composition}): official ${document.verdicts.official}s, validateXml ${document.verdicts.library}s`,
          ),
          '',
        ]),
    ...(corpus.excluded.length === 0
      ? []
      : [
          '#### Left out',
          '',
          ...corpus.excluded.map((entry) => `- ${entry.name}: ${entry.reason}`),
          '',
        ]),
    '#### Known differences',
    '',
    '| Known difference | Category | Differences |',
    '| --- | --- | --- |',
    ...explained.map(
      (entry) =>
        `| [${entry.title}](${entry.link}) | ${entry.category} | ${String(entry.differences)} |`,
    ),
    '',
    `The library's own ids (no Schematron counterpart): ${
      Object.entries(own)
        .map(([id, count]) => `${id} ${String(count)}`)
        .join(', ') || 'none'
    }.`,
    '',
    ...classification.unexplained
      .slice(0, 50)
      .map((difference) => `- ${formatDifference(difference)}`),
  ];
  writeFileSync(path.replace(/\.json$/, '.md'), `${lines.join('\n')}\n`);
}
