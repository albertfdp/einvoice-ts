/**
 * `@einvoice-ts/validator/oioubl`: the official OIOUBL 2.1 Schematron of the Danish Business
 * Authority over a document read as UBL 2.1. Its rules are the rule table `pnpm codegen` reads
 * from the release's compiled stylesheets, run by the validator's XPath evaluator with the
 * stylesheets' semantics; no EN 16931 or Peppol BIS rule runs. `einvoice-ts/oioubl` composes it
 * with `parse()` of `@einvoice-ts/parser/oioubl` into `validate(xml)`.
 *
 * @module
 */
import type { Issue, RulesetInfo } from '@einvoice-ts/core';
import type { UblDocument, UblParseResult } from '@einvoice-ts/core/ubl';

import { createIssue, isFatal } from '@einvoice-ts/core';

import type { UblReading } from '../../../core/src/ubl/parsed';
import type { TableFinding } from './run';

import { RULE_ERROR_ID } from '../engine/issue';
import { OIOUBL_RULES } from '../generated/oioubl.rules.generated';
import { READING } from './reading';
import { runRuleTable } from './run';

/** The ruleset id, the release after `@`: `oioubl@1.17.2`. */
const [OIOUBL_ID = '', OIOUBL_VERSION = ''] = OIOUBL_RULES.ruleset.split('@');

/**
 * The OIOUBL 2.1 Schematron release the rules come from, as every OIOUBL rule issue names it.
 *
 * @example
 * ```ts
 * import { OIOUBL_RULESET } from '@einvoice-ts/validator/oioubl';
 *
 * `${OIOUBL_RULESET.id}@${OIOUBL_RULESET.version}`; // 'oioubl@1.17.2'
 * ```
 */
export const OIOUBL_RULESET: RulesetInfo = Object.freeze({
  id: OIOUBL_ID,
  ids: Object.freeze([OIOUBL_ID]),
  version: OIOUBL_VERSION,
  versions: Object.freeze([OIOUBL_VERSION]),
});

/**
 * What validating a document as OIOUBL 2.1 gives: the official verdict and every issue.
 *
 * @example
 * ```ts
 * import type { OioublValidationResult } from '@einvoice-ts/validator/oioubl';
 *
 * const report = (result: OioublValidationResult) =>
 *   result.issues.map((issue) => `${issue.severity} ${issue.id} at ${issue.xpath}`);
 * ```
 */
export interface OioublValidationResult {
  /** The document, read as UBL 2.1, whatever the verdict. */
  readonly document: UblDocument;
  /**
   * The UBL 2.1 structure step's issues, then the OIOUBL rules' issues in the order the official
   * stylesheet reports them.
   */
  readonly issues: readonly Issue[];
  /** The official verdict: valid UBL 2.1, and no fatal OIOUBL rule failed or could not be run. */
  readonly ok: boolean;
  /** The OIOUBL release the rules come from: {@link OIOUBL_RULESET}. */
  readonly ruleset: RulesetInfo;
}

/**
 * Runs the OIOUBL 2.1 Schematron over a document read as UBL 2.1, and joins its issues to the
 * UBL 2.1 structure step's.
 *
 * The rules are the official ones of {@link OIOUBL_RULESET}, run with the semantics of the
 * compiled stylesheet: the Invoice stylesheet's on an invoice, the CreditNote one's on a credit
 * note. Each failed check is an issue with its official id (`F-INV133`), severity (`warning` for a
 * `W-` id, `fatal` for any other), message with its values filled in, `xpath` where the stylesheet
 * reports it (`/Invoice[1]/cac:LegalMonetaryTotal[1]`), the rule's context as `contextXPath`, and
 * the line and column in the source. A check the stylesheet cannot evaluate on the document (a
 * value that is not a number where it computes with one) stops the official run, which rejects
 * the document: it is a fatal `EINV-RULE-ERROR` naming the check and the XPath error code in
 * `data`, and the other checks still run.
 *
 * @param parsed - The document, read by `parse()` of `@einvoice-ts/parser/oioubl`: the object it
 *   returned, which carries the tree it read, not a copy (JSON, `structuredClone()` and object
 *   spread keep only its data).
 * @returns The verdict, the document and every issue: the structure step's, then the rules'.
 * @throws {TypeError} When `parsed` is not what `parse()` returned, such as a copy of it.
 * @example
 * ```ts
 * import { parse } from '@einvoice-ts/parser/oioubl';
 * import { validateParsed } from '@einvoice-ts/validator/oioubl';
 *
 * const result = validateParsed(parse(xml));
 * result.ok; // false
 * result.issues[0]; // { id: 'F-INV133', severity: 'fatal', xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]', ... }
 * ```
 */
export function validateParsed(parsed: UblParseResult): OioublValidationResult {
  const reading = Reflect.get(parsed, READING) as UblReading | undefined;
  if (reading === undefined) {
    throw new TypeError(
      'validateParsed() reads the result of parse() from @einvoice-ts/parser/oioubl as it was returned; a copy of it lacks the tree it was read from.',
    );
  }
  const { findings } = runRuleTable(OIOUBL_RULES, parsed.document.kind, reading.tree);
  const issues = [...parsed.issues, ...findings.map((finding) => issueOf(finding, reading))];
  return {
    document: parsed.document,
    issues,
    ok: !issues.some(isFatal),
    ruleset: OIOUBL_RULESET,
  };
}

/**
 * The issue of a finding.
 *
 * @param finding - The failed check, or the dynamic error it raised.
 * @param reading - What the document was read from, which places the node.
 * @returns The issue.
 */
function issueOf(finding: TableFinding, reading: UblReading): Issue {
  const { check, error, node, rule } = finding;
  const { location, path, pathString, xpath } = reading.place(node);
  const shared = {
    contextXPath: rule.context,
    definedBy: OIOUBL_RULESET.id,
    location,
    path,
    pathString,
    ruleset: OIOUBL_RULESET,
    source: 'rule',
    xpath,
  } as const;
  if (error !== undefined) {
    return createIssue({
      ...shared,
      data: { code: error.code, error: error.message, rule: check.id },
      family: familyOf(check.id),
      id: RULE_ERROR_ID,
      message: `Rule ${check.id} could not be evaluated: ${error.code} ${error.message}`,
      severity: 'fatal',
    });
  }
  return createIssue({
    ...shared,
    family: familyOf(check.id),
    id: check.id,
    message: finding.message,
    severity: check.severity,
  });
}

/**
 * The family of an OIOUBL rule id: the id without its number.
 *
 * @param id - `F-INV133`, `W-LIB223`, `OIOUBL-Common-GP01`.
 * @returns `F-INV`, `W-LIB`, `OIOUBL-Common-GP`.
 */
function familyOf(id: string): string {
  return id.replace(/\d+$/, '');
}
