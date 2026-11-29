/**
 * Turns what the engine observes - a failed test, a rule that threw, or a leaf the XSD would
 * reject - into issues, filling in everything a report needs: the refined path and XPath, the
 * Schematron context path and XPath, the rule's business terms, documentation URL and family,
 * and which ruleset the rule came from.
 */
import type { DocumentKind, Issue, ModelPath, RulesetInfo } from '@einvoice-ts/core';

import { createIssue, nonXmlChar } from '@einvoice-ts/core';
import { nodeAt, toXPath } from '@einvoice-ts/core/schema';

import type { Hit, Rule, Verdict } from './rule';

/**
 * Id of the issue the engine reports when a rule throws instead of returning a verdict.
 *
 * @example
 * ```ts
 * import { RULE_ERROR_ID } from '@einvoice-ts/validator';
 *
 * const crashed = result.issues.filter((issue) => issue.id === RULE_ERROR_ID);
 * ```
 */
export const RULE_ERROR_ID = 'EINV-RULE-ERROR';

/**
 * Id of the issue the engine reports for a leaf whose text is not in the lexical space of its
 * XSD datatype: an amount, quantity, percentage or numeric that is not an `xs:decimal`, a
 * `cbc:ChargeIndicator` that is not an `xs:boolean`, a date that is not an `xs:date`, or any
 * other text or attribute value that holds a character XML 1.0 does not allow (`xs:string`). It
 * stands for the XSD validation step that runs before the Schematron in the official pipeline,
 * and the rules that cast the value are skipped, as the Schematron would never have run.
 *
 * Overlap with the parser, for a caller that merges `parse()` diagnostics with `validate()`
 * issues (the umbrella `validateXml()`):
 * - An empty, whitespace-only or self-closing leaf is `EINV-XML-EMPTY` from the parser, at the
 *   same XPath, and `validate()` fires `PEPPOL-EN16931-R008` on it as well (R008 is the union
 *   of the model's empty elements and those parser diagnostics). Dropping `EINV-XML-EMPTY`
 *   wherever `EINV-XSD-LEXICAL` or `PEPPOL-EN16931-R008` exists at the same XPath leaves one
 *   finding per leaf.
 * - The parser emits nothing for text that is merely outside the lexical space (`-1E2`,
 *   `2017-02-30`, `TRUE`), so nothing else can coincide. A character XML does not allow never
 *   reaches `validate()` from `parse()`, which throws an `XmlSyntaxError` on it instead.
 * - Rules that read the text without casting it still fire on the same leaf and are separate
 *   findings, not duplicates: `PEPPOL-EN16931-F001` (date format), `PEPPOL-EN16931-R043` and
 *   `R044` (the literal `true`/`false` of a charge indicator), `BR-03` and `PEPPOL-EN16931-R008`
 *   (presence and emptiness).
 *
 * @example
 * ```ts
 * import { XSD_LEXICAL_ID } from '@einvoice-ts/validator';
 *
 * const rejectedByXsd = result.issues.filter((issue) => issue.id === XSD_LEXICAL_ID);
 * ```
 */
export const XSD_LEXICAL_ID = 'EINV-XSD-LEXICAL';

/** Family of the {@link XSD_LEXICAL_ID} issues, next to the parser's `xml`. */
const XSD_FAMILY = 'xsd';

/**
 * The XSD datatypes whose lexical space the engine checks, named as the schema names them.
 * `xs:string` is every text and attribute value without one of the other three, and its only
 * constraint is the characters of XML 1.0.
 *
 * @example
 * ```ts
 * import type { LexicalSpace } from '@einvoice-ts/validator';
 *
 * const space: LexicalSpace = 'xs:decimal';
 * ```
 */
export type LexicalSpace = 'xs:boolean' | 'xs:date' | 'xs:decimal' | 'xs:string';

/**
 * What a cast throws for a value outside its lexical space: `ctx.dec()` and `ctx.sum()` for a
 * decimal, the `xs:date` helpers for a date, and the document view's allowance and charge
 * selectors under `{ unreadable: 'throw' }` for a `cbc:ChargeIndicator`. That is what makes a
 * rule *dependent* on the value: when the value (in that lexical space) is one the pre-pass
 * reported, the engine skips the context node whose test threw, or the whole rule when its gate
 * or context selection threw, so the rule neither fails nor crashes. A lexical error about any
 * other value is a rule error, as it means the rule cast something the schema does not type
 * that way.
 *
 * Built-in rules only cast in their tests, so a bad value costs one node, never a whole rule.
 * Selecting allowances and charges as a context does not cast: by default the view leaves an
 * unreadable indicator's node out (per node, like a test skip), and only the rules that sum a
 * selection (`BR-CO-11`/`12`, `PEPPOL-EN16931-R120`, the `BR-*-08` VAT sums) ask it to throw.
 *
 * @example
 * ```ts
 * import { LexicalError } from '@einvoice-ts/validator';
 *
 * throw new LexicalError('-1E2', 'xs:decimal');
 * ```
 */
export class LexicalError extends Error {
  /** The lexical space the value is not in. */
  readonly expected: LexicalSpace;
  /** The value, exactly as it appears in the document. */
  readonly value: string;

  /**
   * Builds the error.
   *
   * @param value - The value, exactly as it appears in the document.
   * @param expected - The lexical space it is not in.
   */
  constructor(value: string, expected: LexicalSpace) {
    super(`Value \`${value}\` is not in the lexical space of ${expected}.`);
    this.name = 'LexicalError';
    this.expected = expected;
    this.value = value;
  }
}

/**
 * What {@link lexicalIssue} needs.
 *
 * @example
 * ```ts
 * import type { LexicalIssueInput } from '@einvoice-ts/validator';
 *
 * const input: LexicalIssueInput = {
 *   expected: 'xs:decimal',
 *   kind: 'Invoice',
 *   path: ['legalMonetaryTotal', 'payableAmount'],
 *   value: 'INF',
 * };
 * ```
 */
export interface LexicalIssueInput {
  /** The lexical space the value is not in. */
  readonly expected: LexicalSpace;
  /** Which document the leaf is in. */
  readonly kind: DocumentKind;
  /** Model path of the leaf, or of the leaf's attribute. */
  readonly path: ModelPath;
  /** The leaf's text or the attribute's value, exactly as it appears in the document. */
  readonly value: string;
}

/**
 * The fatal issue for a leaf whose text, or an attribute whose value, the XSD datatype would
 * reject.
 *
 * The issue is a `structure` one of family `xsd`: it belongs to no ruleset, so it carries no
 * `ruleset` or `definedBy`, and its `bt` comes from the schema node when the leaf has one (an
 * attribute has none of its own). The message quotes the value, unless the value holds a
 * character XML does not allow: then it names that code point (`U+000C`) instead of carrying
 * a control character into a log or a page, and `data.value` keeps the text as it is.
 *
 * @param input - The leaf, its text and the lexical space it is not in.
 * @returns The issue.
 * @throws {RangeError} When the path does not exist in the schema.
 * @example
 * ```ts
 * import { lexicalIssue } from '@einvoice-ts/validator';
 *
 * lexicalIssue({ expected: 'xs:date', kind: 'Invoice', path: ['dueDate'], value: '2017-02-30' })
 *   .message;
 * // 'cbc:DueDate value `2017-02-30` is not in the lexical space of xs:date.'
 *
 * lexicalIssue({ expected: 'xs:string', kind: 'Invoice', path: ['note', 0], value: '\f' })
 *   .message;
 * // 'cbc:Note[1] value holds U+000C, which is not an XML character, so it is not in the
 * // lexical space of xs:string.'
 * ```
 */
export function lexicalIssue(input: LexicalIssueInput): Issue {
  const { expected, kind, path, value } = input;
  const xpath = toXPath(path, kind);
  const node = nodeAt(path, kind);
  // The last element step, followed by the attribute step when the path ends at an attribute.
  const element = xpath.replace(/^.*\/(?=[^/@][^/]*(?:\/@[^/]+)?$)/, '');
  const offending = nonXmlChar(value);
  const message =
    offending === undefined
      ? `${element} value \`${value}\` is not in the lexical space of ${expected}.`
      : `${element} value holds U+${offending.toString(16).toUpperCase().padStart(4, '0')}, which is not an XML character, so it is not in the lexical space of ${expected}.`;
  return createIssue({
    ...(node?.bt === undefined ? {} : { bt: node.bt }),
    data: { expected, value },
    family: XSD_FAMILY,
    id: XSD_LEXICAL_ID,
    message,
    path,
    severity: 'fatal',
    source: 'structure',
    xpath,
  });
}

/**
 * What every issue of a validation run shares.
 *
 * @example
 * ```ts
 * import type { IssueEnvironment } from '@einvoice-ts/validator';
 *
 * const env: IssueEnvironment = { definedBy: 'peppol', kind: 'Invoice', ruleset };
 * ```
 */
export interface IssueEnvironment {
  /** Id of the ruleset that defined the rule. */
  readonly definedBy: string;
  /** Which document is being validated. */
  readonly kind: DocumentKind;
  /**
   * Where a hit path points: the model path and the XPath an issue carries. `validate()` resolves
   * the paths of the hits `view.match()` finds in dropped elements, which start with an XPath.
   * Without it, a path is a model path, rendered through the schema.
   */
  readonly resolve?: (path: ModelPath) => { readonly path: ModelPath; readonly xpath: string };
  /** The ruleset being run. */
  readonly ruleset: RulesetInfo;
}

/**
 * The issue for a rule that failed on one of its context nodes.
 *
 * The context XPath is the hit's own `xpath` when it has one, else the XPath of its hit path.
 * The issue's `xpath` is the context XPath, or the XPath of the hit refined by `at`. Its `path`
 * and `contextPath` are model paths: the hit's, refined by `at`, or, for a hit in an element the
 * parser dropped, the path of the element the model holds it in.
 *
 * @param rule - The rule.
 * @param hit - The context node.
 * @param verdict - The failing verdict: `false`, or a refinement.
 * @param env - The run's shared fields.
 * @returns The issue.
 * @throws {RangeError} When the refinement's `at` does not exist in the schema.
 * @example
 * ```ts
 * import { failureIssue } from '@einvoice-ts/validator';
 *
 * failureIssue(br01, { node: invoice, path: [] }, { at: ['customizationId'] }, env).xpath;
 * // '/ubl:Invoice/cbc:CustomizationID'
 * ```
 */
export function failureIssue(
  rule: Rule,
  hit: Hit,
  verdict: Exclude<Verdict, true>,
  env: IssueEnvironment,
): Issue {
  const refinement = verdict === false ? {} : verdict;
  const resolve = env.resolve ?? ((path: ModelPath) => ({ path, xpath: toXPath(path, env.kind) }));
  const context =
    hit.xpath === undefined ? resolve(hit.path) : { path: hit.path, xpath: hit.xpath };
  const target = refinement.at === undefined ? context : resolve([...hit.path, ...refinement.at]);
  return createIssue({
    bt: rule.bt,
    contextPath: context.path,
    contextXPath: context.xpath,
    ...(refinement.data === undefined ? {} : { data: refinement.data }),
    definedBy: env.definedBy,
    ...(rule.docsUrl === undefined ? {} : { docsUrl: rule.docsUrl }),
    family: rule.family,
    id: rule.id,
    message: rule.message,
    path: target.path,
    ruleset: env.ruleset,
    severity: rule.severity,
    source: 'rule',
    xpath: target.xpath,
  });
}

/**
 * The fatal issue for a rule that threw while being evaluated. Validation always completes; a
 * broken rule is reported as one issue naming it, and the document is not judged valid.
 *
 * @param rule - The rule.
 * @param error - What it threw.
 * @param env - The run's shared fields.
 * @returns The issue.
 * @example
 * ```ts
 * import { ruleErrorIssue } from '@einvoice-ts/validator';
 *
 * ruleErrorIssue(rule, new TypeError('boom'), env).message;
 * // 'Rule BR-01 could not be evaluated: boom'
 * ```
 */
export function ruleErrorIssue(rule: Rule, error: unknown, env: IssueEnvironment): Issue {
  const reason = error instanceof Error ? error.message : String(error);
  return createIssue({
    bt: rule.bt,
    data: { error: reason, rule: rule.id },
    definedBy: env.definedBy,
    family: rule.family,
    id: RULE_ERROR_ID,
    message: `Rule ${rule.id} could not be evaluated: ${reason}`,
    path: [],
    ruleset: env.ruleset,
    severity: 'fatal',
    source: 'rule',
    xpath: toXPath([], env.kind),
  });
}
