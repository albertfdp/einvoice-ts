/**
 * OIOUBL 2.1 through `validate()` of `einvoice-ts/oioubl`, read the way the oracle reads Saxon's
 * reports of the compiled stylesheets (`oioubl.ts`), so the two can be compared per document:
 * the rule issues as failed asserts (flag, id, location), the `EINV-RULE-ERROR` issues as the
 * dynamic errors that stop Saxon, and the UBL 2.1 structure step's issues apart, for the XSD step
 * xmllint runs.
 *
 * A document with an internal DTD subset is refused rather than validated: the tree `validate()`
 * reads drops the subset, while Saxon and xmllint apply its attribute defaults, so the two would
 * differ for a reason the comparison is not about.
 *
 * As a command, prints what `validate()` finds on the official examples, or on the XML files it is
 * given: `pnpm exec tsx tools/oracle/oioubl-evaluator.ts [<file.xml>...]`.
 */
import type { Issue } from '@einvoice-ts/core';

import { parseXml, XmlDocumentType } from '@rgrove/parse-xml';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import type { FailedAssert } from './svrl.ts';

import { validate } from '../../packages/einvoice/src/oioubl.ts';
import { RULE_ERROR_ID } from '../../packages/validator/src/engine/issue.ts';
import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import { oioublExamples } from './oioubl.ts';

/** A failed check, as the oracle reads Saxon's report, with its message. */
export interface OioublFailure extends FailedAssert {
  /** The message, its values filled in. */
  readonly message: string;
}

/** What `validate()` found on a document, in the oracle's terms. */
export interface OioublRun {
  /** The failed checks, in report order. */
  readonly asserts: readonly OioublFailure[];
  /** The dynamic errors, one per check that raised one (Saxon stops at the first). */
  readonly errors: readonly {
    readonly code: string;
    readonly id: string;
    readonly message: string;
  }[];
  /** The verdict `validate()` gives. */
  readonly ok: boolean;
  /** The UBL 2.1 structure step's issues: the XSD step's verdict is that there is none. */
  readonly structure: readonly Issue[];
}

/**
 * Validates a document with `validate()` and reads the result as the oracle reads Saxon's.
 *
 * @param xml - The document.
 * @returns The failed checks, the dynamic errors, the structure step's issues and the verdict.
 * @throws {Error} When the document has an internal DTD subset, which the tree does not model.
 * @example
 * ```ts
 * runOioublValidate(xml).asserts.map(({ id, location }) => `${id} ${location}`);
 * ```
 */
export function runOioublValidate(xml: string): OioublRun {
  if (hasInternalSubset(xml)) {
    throw new Error(
      "The document has an internal DTD subset, which the evaluator's tree does not model: Saxon applies its attribute defaults, the tree drops it.",
    );
  }
  const result = validate(xml);
  const rules = result.issues.filter((issue) => issue.source === 'rule');
  return {
    asserts: rules
      .filter((issue) => issue.id !== RULE_ERROR_ID)
      .map((issue) => ({
        flag: issue.severity,
        id: issue.id,
        location: issue.xpath,
        message: issue.message,
      })),
    errors: rules
      .filter((issue) => issue.id === RULE_ERROR_ID)
      .map((issue) => ({
        code: issue.data?.['code'] ?? '',
        id: issue.data?.['rule'] ?? '',
        message: issue.data?.['error'] ?? '',
      })),
    ok: result.ok,
    structure: result.issues.filter((issue) => issue.source === 'structure'),
  };
}

/**
 * Whether a document's type declaration has an internal subset.
 *
 * @param xml - The document.
 * @returns `true` when it declares one, even an empty one.
 */
function hasInternalSubset(xml: string): boolean {
  return (
    xml.includes('<!DOCTYPE') &&
    parseXml(xml.replace(/^﻿/u, ''), { preserveDocumentType: true }).children.some(
      (node) => node instanceof XmlDocumentType && node.internalSubset !== null,
    )
  );
}

/* v8 ignore start -- @preserve: the command-line entry point. */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const [type, table] of Object.entries(OIOUBL_RULES.documents)) {
    const rules = table.patterns.flat();
    console.log(
      `${type}: ${String(table.patterns.length)} patterns, ${String(rules.length)} rules, ${String(rules.reduce((total, rule) => total + rule.checks.length, 0))} checks, ${String(table.unapplied.length)} rules in a pattern the stylesheet never applies`,
    );
  }
  const files = process.argv.slice(2);
  const documents =
    files.length === 0
      ? oioublExamples()
      : files.map((file) => ({ name: file, xml: readFileSync(file, 'utf8') }));
  for (const document of documents) {
    const started = performance.now();
    const run = runOioublValidate(document.xml);
    const fatal = run.asserts.filter((entry) => entry.flag === 'fatal').length;
    console.log(
      `${document.name}: ${run.ok ? 'ok' : 'not ok'}, ${String(run.structure.length)} UBL 2.1 structure issues, ${String(fatal)} fatal, ${String(run.asserts.length - fatal)} warnings, ${String(run.errors.length)} evaluator errors (${(performance.now() - started).toFixed(0)} ms)`,
    );
    for (const entry of [...run.structure, ...run.asserts, ...run.errors]) {
      console.log(`  ${JSON.stringify(entry)}`);
    }
  }
}
/* v8 ignore stop */
