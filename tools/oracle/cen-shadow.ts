/**
 * The shadow run of the CEN Schematron: its rule table (`cen-evaluator.ts`) run by the XPath
 * evaluator over every document of a corpus, against what Saxon reported for the same document
 * through the compiled Schematron. The parity run already has Saxon's outcomes, so nothing runs
 * through Saxon twice.
 *
 * **Policy.** Per document, when Saxon reports on it: per rule id, the evaluator fails the asserts
 * Saxon fails, with the same flags, at the same multiset of locations (`fn:path()`, as SVRL writes
 * them), and raises no dynamic error. When Saxon stops on the document with a dynamic error, the
 * evaluator raises one too, and its first error has Saxon's code. Every disagreement is reported
 * with what each side found; the shadow run passes when there are none.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import type { SchematronTable, TableRun } from './cen-evaluator.ts';
import type { ParityDocument } from './parity.ts';
import type { OracleOutcome } from './run.ts';
import type { FailedAssert } from './svrl.ts';

import { runSchematronTable } from './cen-evaluator.ts';
import { onlyInOracle, onlyInOurs, SCHEMATRON_ERROR_ID } from './compare.ts';

/** A document to compare, with what Saxon reported. */
export interface ShadowDocument {
  /** The document's name. */
  readonly name: string;
  /** What the CEN Schematron said about it through Saxon. */
  readonly saxon: OracleOutcome;
  /** The document. */
  readonly xml: string;
}

/**
 * How the evaluator and Saxon disagree: `missing`, Saxon fails the rule at locations where the
 * evaluator does not; `unexpected`, the evaluator fails it where Saxon does not; `error`, one side
 * stops on the document with a dynamic error the other does not raise, or with another code.
 */
export type ShadowKind = 'error' | 'missing' | 'unexpected';

/** One disagreement about one rule id, or about a document as a whole. */
export interface ShadowDisagreement {
  /** The document. */
  readonly document: string;
  /** What the evaluator found: `flag location` per failed assert, or its errors. */
  readonly evaluator: readonly string[];
  /** The rule id; {@link SCHEMATRON_ERROR_ID} for an `error`. */
  readonly id: string;
  /** The kind of disagreement. */
  readonly kind: ShadowKind;
  /** What Saxon found: `flag location` per failed assert, or its error. */
  readonly saxon: readonly string[];
}

/** How often one rule id failed, on each side. */
export interface ShadowRule {
  /** Documents on which they disagree about it. */
  readonly disagreements: number;
  /** Failed asserts the evaluator reported, and on how many documents. */
  readonly evaluator: { readonly documents: number; readonly reports: number };
  /** The rule id. */
  readonly id: string;
  /** Failed asserts Saxon reported, and on how many documents. */
  readonly saxon: { readonly documents: number; readonly reports: number };
}

/** The shadow run over a corpus. */
export interface ShadowRun {
  /** Documents on which the two sides agree. */
  readonly agreeing: number;
  /** Asserts the evaluator evaluated, over every document. */
  readonly checks: number;
  /** Every disagreement, by document in corpus order, then by id. */
  readonly disagreements: readonly ShadowDisagreement[];
  /** Documents compared. */
  readonly documents: number;
  /** Failed asserts Saxon reported, over the documents it reported on. */
  readonly failedAsserts: number;
  /** Every rule id of the table, in schema order. */
  readonly rules: readonly ShadowRule[];
  /** Documents Saxon could not evaluate, each with its error. */
  readonly stopped: readonly { readonly document: string; readonly error: string }[];
}

/**
 * The code of the dynamic error Saxon stopped with, from its message.
 *
 * @param reason - Saxon's reason, as the oracle reads it.
 * @returns The code (`FORG0001`), or `undefined` when the reason names none.
 * @example
 * ```ts
 * saxonErrorCode('... Error code: err:XPTY0004 Reason: ...'); // 'XPTY0004'
 * ```
 */
export function saxonErrorCode(reason: string): string | undefined {
  return /Error code: (?:err:)?(\w+)/u.exec(reason)?.[1];
}

/**
 * The documents of a parity run, each with what the CEN Schematron said about it through Saxon.
 *
 * @param documents - The compared documents.
 * @returns The documents to run the shadow on.
 * @throws {Error} When the CEN Schematron did not run on a document.
 */
export function shadowDocuments(
  documents: readonly Pick<ParityDocument, 'name' | 'outcomes' | 'xml'>[],
): ShadowDocument[] {
  return documents.map((document) => {
    const cen = document.outcomes.find((entry) => entry.source === 'cen');
    if (cen === undefined) {
      throw new Error(`The CEN Schematron did not run on ${document.name}.`);
    }
    return { name: document.name, saxon: cen.outcome, xml: document.xml };
  });
}

/**
 * Compares the evaluator's run over a document with Saxon's outcome.
 *
 * @param document - The document's name.
 * @param saxon - What Saxon said.
 * @param run - What the evaluator found.
 * @returns The disagreements, by id.
 */
export function compareShadow(
  document: string,
  saxon: OracleOutcome,
  run: Pick<TableRun, 'asserts' | 'errors'>,
): ShadowDisagreement[] {
  const errors = run.errors.map(
    (error) => `${error.code} ${error.id} at ${error.location}: ${error.message}`,
  );
  const error = (saxonSide: readonly string[]): ShadowDisagreement[] => [
    { document, evaluator: errors, id: SCHEMATRON_ERROR_ID, kind: 'error', saxon: saxonSide },
  ];
  if ('error' in saxon) {
    const first = run.errors[0];
    return first !== undefined && first.code === saxonErrorCode(saxon.error)
      ? []
      : error([saxon.error]);
  }
  if (errors.length > 0) {
    return error([]);
  }
  const theirs = byId(saxon.asserts);
  const ours = byId(run.asserts);
  return [...new Set([...theirs.keys(), ...ours.keys()])].sort().flatMap((id) => {
    const saxonSide = theirs.get(id) ?? [];
    const evaluatorSide = ours.get(id) ?? [];
    const sides = { oracle: saxonSide, ours: evaluatorSide };
    const disagreement = (kind: ShadowKind): ShadowDisagreement => ({
      document,
      evaluator: evaluatorSide,
      id,
      kind,
      saxon: saxonSide,
    });
    return [
      ...(onlyInOracle(sides).length > 0 ? [disagreement('missing')] : []),
      ...(onlyInOurs(sides).length > 0 ? [disagreement('unexpected')] : []),
    ];
  });
}

/**
 * Runs the table over every document and compares each run with Saxon's outcome.
 *
 * @param table - The CEN rule table.
 * @param documents - The documents, with Saxon's outcomes.
 * @returns The comparison.
 */
export function shadowRun(table: SchematronTable, documents: readonly ShadowDocument[]): ShadowRun {
  const ids = new Set(
    table.patterns.flatMap((entry) =>
      entry.rules.flatMap((rule) => rule.asserts.map((check) => check.id)),
    ),
  );
  const counts = new Map(
    [...ids].map((id) => [
      id,
      {
        disagreements: new Set<string>(),
        evaluator: { documents: 0, reports: 0 },
        saxon: { documents: 0, reports: 0 },
      },
    ]),
  );
  const tally = (side: 'evaluator' | 'saxon', asserts: readonly FailedAssert[]): void => {
    for (const [id, list] of byId(asserts)) {
      const entry = counts.get(id);
      if (entry !== undefined) {
        entry[side].documents += 1;
        entry[side].reports += list.length;
      }
    }
  };
  const disagreements: ShadowDisagreement[] = [];
  const stopped: { document: string; error: string }[] = [];
  let agreeing = 0;
  let checks = 0;
  let failedAsserts = 0;
  for (const document of documents) {
    const run = runSchematronTable(table, document.xml);
    checks += run.checks;
    tally('evaluator', run.asserts);
    if ('error' in document.saxon) {
      stopped.push({ document: document.name, error: document.saxon.error });
    } else {
      failedAsserts += document.saxon.asserts.length;
      tally('saxon', document.saxon.asserts);
    }
    const found = compareShadow(document.name, document.saxon, run);
    for (const disagreement of found) {
      counts.get(disagreement.id)?.disagreements.add(document.name);
    }
    disagreements.push(...found);
    agreeing += found.length === 0 ? 1 : 0;
  }
  return {
    agreeing,
    checks,
    disagreements,
    documents: documents.length,
    failedAsserts,
    rules: [...counts].map(([id, entry]) => ({
      disagreements: entry.disagreements.size,
      evaluator: entry.evaluator,
      id,
      saxon: entry.saxon,
    })),
    stopped,
  };
}

/**
 * One disagreement on one line.
 *
 * @param disagreement - The disagreement.
 * @returns `document: id kind; Saxon ...; evaluator ...`.
 */
export function formatShadowDisagreement(disagreement: ShadowDisagreement): string {
  const side = (values: readonly string[]): string =>
    values.length === 0 ? 'nothing' : values.join(', ');
  return `${disagreement.document}: ${disagreement.id} ${disagreement.kind}; Saxon ${side(disagreement.saxon)}; evaluator ${side(disagreement.evaluator)}`;
}

/**
 * Writes the shadow run as JSON (every rule, every disagreement) and as Markdown beside it.
 *
 * @param path - The JSON file; the Markdown goes to the same name with `.md`.
 * @param run - The shadow run.
 */
export function writeShadowReport(path: string, run: ShadowRun): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(run, undefined, 2));
  const failing = run.rules.filter((rule) => rule.saxon.reports > 0);
  const disagreeing = run.rules.filter((rule) => rule.disagreements > 0);
  const lines = [
    '### The XPath evaluator on the CEN Schematron, against Saxon',
    '',
    `${String(run.documents)} documents, ${String(run.agreeing)} in agreement; ${String(run.disagreements.length)} disagreements.`,
    '',
    `The evaluator evaluated ${String(run.checks)} asserts. Saxon failed ${String(run.failedAsserts)} asserts on the documents it reported on, of ${String(failing.length)} of the ${String(run.rules.length)} rule ids, and stopped with a dynamic error on ${String(run.stopped.length)} documents.`,
    '',
    ...(disagreeing.length === 0
      ? ['No rule has a disagreement.']
      : [
          '| Rule | Saxon reports (documents) | Evaluator reports (documents) | Documents in disagreement |',
          '| --- | --- | --- | --- |',
          ...disagreeing.map(
            (rule) =>
              `| ${rule.id} | ${String(rule.saxon.reports)} (${String(rule.saxon.documents)}) | ${String(rule.evaluator.reports)} (${String(rule.evaluator.documents)}) | ${String(rule.disagreements)} |`,
          ),
        ]),
    ...(run.disagreements.length === 0
      ? []
      : [
          '',
          ...run.disagreements.slice(0, 100).map((entry) => `- ${formatShadowDisagreement(entry)}`),
        ]),
    ...(run.stopped.length === 0
      ? []
      : [
          '',
          'Documents Saxon stopped on with a dynamic error (the JSON report lists them all):',
          '',
          ...run.stopped.slice(0, 20).map((entry) => `- ${entry.document}: ${entry.error}`),
        ]),
  ];
  writeFileSync(path.replace(/\.json$/u, '.md'), `${lines.join('\n')}\n`);
}

/**
 * Failed asserts by rule id, each as `flag location`, sorted.
 *
 * @param asserts - The failed asserts.
 * @returns The lists, by id.
 */
function byId(asserts: readonly FailedAssert[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const failed of asserts) {
    groups.set(failed.id, [...(groups.get(failed.id) ?? []), `${failed.flag} ${failed.location}`]);
  }
  for (const list of groups.values()) {
    list.sort();
  }
  return groups;
}
