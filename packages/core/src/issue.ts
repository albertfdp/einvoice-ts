/**
 * Diagnostics: the single shape every parser diagnostic and rule violation takes.
 *
 * Issues are data, never exceptions - a rule violation is reported, not thrown - so a validation
 * run always completes and returns every problem it found.
 */

import { ruleDocsUrl } from './constants';

/**
 * How serious a diagnostic is, mirroring the Schematron `flag` attribute.
 *
 * A `fatal` issue makes a document invalid; a `warning` is reported but keeps it valid.
 *
 * @example
 * ```ts
 * import type { Severity } from '@einvoice-ts/core';
 *
 * const severity: Severity = 'fatal';
 * ```
 */
export type Severity = 'fatal' | 'warning';

/**
 * Where a diagnostic points inside the document model: property names and array indexes.
 *
 * @example
 * ```ts
 * import type { ModelPath } from '@einvoice-ts/core';
 *
 * const path: ModelPath = ['invoiceLine', 2, 'price', 'priceAmount'];
 * ```
 */
export type ModelPath = readonly (number | string)[];

/**
 * Whether a diagnostic comes from a validation rule or from the structure of the XML itself.
 *
 * `structure` issues are about the XML's structure or lexical content: the parser reports them
 * (unknown elements, cardinality, ordering), and so does the validator's `EINV-XSD-LEXICAL`
 * pre-pass, for a value outside the lexical space of its XSD type. `rule` issues come from a
 * ruleset.
 *
 * @example
 * ```ts
 * import type { IssueSource } from '@einvoice-ts/core';
 *
 * const source: IssueSource = 'structure';
 * ```
 */
export type IssueSource = 'rule' | 'structure';

/**
 * Position of a diagnostic in the source XML.
 *
 * Only available for documents that were parsed; built documents have no source text. `line` and
 * `column` are 1-based, `offset` is a 0-based character offset.
 *
 * @example
 * ```ts
 * import type { IssueLocation } from '@einvoice-ts/core';
 *
 * const location: IssueLocation = { column: 5, line: 42, offset: 1234 };
 * ```
 */
export interface IssueLocation {
  /** 1-based column of the offending node. */
  readonly column: number;
  /** 1-based line of the offending node. */
  readonly line: number;
  /** 0-based character offset of the offending node. */
  readonly offset: number;
}

/**
 * The composition of rulesets a diagnostic was produced by.
 *
 * A document is validated against an ordered list of ruleset constants (EN 16931, then Peppol,
 * then a national or company ruleset). `ids` and `versions` list the members in list order, so
 * a report can tell which version of which ruleset ran; `id` and `version` are display strings
 * that join them with `+`, so `${id}@${version}` still names the composition in one string.
 * Split the arrays, not the strings: an id or a version may itself contain `+` (SemVer build
 * metadata such as `1.0.0+build.7`).
 *
 * @example
 * ```ts
 * import type { RulesetInfo } from '@einvoice-ts/core';
 *
 * const ruleset: RulesetInfo = {
 *   id: 'en16931+peppol',
 *   ids: ['en16931', 'peppol'],
 *   version: '1.3.15+3.0.21',
 *   versions: ['1.3.15', '3.0.21'],
 * };
 * ```
 */
export interface RulesetInfo {
  /** The members' ids joined with `+`, in list order, for example `en16931+peppol`. */
  readonly id: string;
  /** Ids of the composed rulesets, in list order. */
  readonly ids: readonly string[];
  /** The members' versions joined with `+`, in the order of `ids`, for example `1.3.15+3.0.21`. */
  readonly version: string;
  /** Versions of the composed rulesets, parallel to `ids`. */
  readonly versions: readonly string[];
}

/**
 * One diagnostic: a rule violation or a structural problem found in a document.
 *
 * @example
 * ```ts
 * import type { Issue } from '@einvoice-ts/core';
 *
 * const report = (issue: Issue) => `${issue.severity}: [${issue.id}] ${issue.pathString}`;
 * ```
 */
export interface Issue {
  /** Business terms (`BT-*`) the rule is about, verbatim from the specification. */
  readonly bt?: readonly string[];
  /** Model path of the rule context, when the reported path was refined to a child. */
  readonly contextPath?: ModelPath;
  /** XPath of the rule context, as written in the Schematron. */
  readonly contextXPath?: string;
  /** Values that explain the failure, for example `{ actual: '99.00', expected: '100.00' }`. */
  readonly data?: Readonly<Record<string, string>>;
  /** Id of the ruleset constant that defined the rule (the replacing one, for a replaced rule). */
  readonly definedBy?: string;
  /** Documentation page of the rule, when it has one. */
  readonly docsUrl?: string;
  /** Rule family the id belongs to, for example `BR-CO` or `PEPPOL-EN16931`. */
  readonly family?: string;
  /** Rule id, for example `BR-CO-10`, `PEPPOL-EN16931-R001` or `EINV-XML-ORDER`. */
  readonly id: string;
  /** Position in the source XML, when the document was parsed. */
  readonly location?: IssueLocation;
  /** Human-readable message, verbatim from the specification for spec rules. */
  readonly message: string;
  /** Where the issue is, as a model path. */
  readonly path: ModelPath;
  /** {@link path} rendered for humans, for example `invoiceLine[2].price.priceAmount`. */
  readonly pathString: string;
  /** The ruleset that produced the issue. */
  readonly ruleset?: RulesetInfo;
  /** Whether the issue makes the document invalid. */
  readonly severity: Severity;
  /** Whether the issue comes from a rule or from the document structure. */
  readonly source: IssueSource;
  /** Where the issue is, as an XPath into the UBL document. */
  readonly xpath: string;
}

/**
 * Everything {@link createIssue} needs; `pathString` is derived from `path` when omitted.
 *
 * @example
 * ```ts
 * import type { IssueInput } from '@einvoice-ts/core';
 *
 * const input: IssueInput = {
 *   id: 'BR-01',
 *   message: 'An Invoice shall have a Specification identifier.',
 *   path: ['customizationId'],
 *   severity: 'fatal',
 *   source: 'rule',
 *   xpath: '/Invoice/cbc:CustomizationID',
 * };
 * ```
 */
export type IssueInput = Omit<Issue, 'pathString'> & { readonly pathString?: string };

/**
 * Renders a model path the way it would be written in TypeScript.
 *
 * @param path - Property names and array indexes, outermost first.
 * @returns The rendered path; the empty string for the document root.
 * @example
 * ```ts
 * import { pathToString } from '@einvoice-ts/core';
 *
 * pathToString(['invoiceLine', 2, 'price', 'priceAmount']); // 'invoiceLine[2].price.priceAmount'
 * ```
 */
export function pathToString(path: ModelPath): string {
  let rendered = '';
  for (const segment of path) {
    if (typeof segment === 'number') {
      rendered += `[${String(segment)}]`;
    } else {
      rendered += rendered === '' ? segment : `.${segment}`;
    }
  }
  return rendered;
}

/**
 * Builds an {@link Issue}, filling in what can be derived from the rest.
 *
 * `pathString` is rendered from `path` and `docsUrl` is resolved from the rule id, both only when
 * the caller did not supply them. Rule ids without an upstream documentation page (custom rules,
 * this library's own `EINV-*` diagnostics) simply get no `docsUrl`.
 *
 * @param input - The issue, without the fields that can be derived.
 * @returns The complete issue. The input is not mutated.
 * @example
 * ```ts
 * import { createIssue } from '@einvoice-ts/core';
 *
 * const issue = createIssue({
 *   id: 'BR-CO-10',
 *   message: 'Sum of Invoice line net amount must equal the sum of the line amounts.',
 *   path: ['legalMonetaryTotal', 'lineExtensionAmount'],
 *   severity: 'fatal',
 *   source: 'rule',
 *   xpath: '/Invoice/cac:LegalMonetaryTotal/cbc:LineExtensionAmount',
 * });
 * issue.pathString; // 'legalMonetaryTotal.lineExtensionAmount'
 * ```
 */
export function createIssue(input: IssueInput): Issue {
  const issue: Issue = { ...input, pathString: input.pathString ?? pathToString(input.path) };
  if (issue.docsUrl !== undefined) {
    return issue;
  }
  const docsUrl = ruleDocsUrl(issue.id);
  return docsUrl === undefined ? issue : { ...issue, docsUrl };
}

/**
 * Whether an issue makes the document invalid.
 *
 * @param issue - The issue to inspect.
 * @returns `true` for fatal issues.
 * @example
 * ```ts
 * import { isFatal } from '@einvoice-ts/core';
 *
 * const blocking = issues.filter(isFatal);
 * ```
 */
export function isFatal(issue: Issue): boolean {
  return issue.severity === 'fatal';
}

/**
 * Whether an issue is only a warning.
 *
 * @param issue - The issue to inspect.
 * @returns `true` for warnings.
 * @example
 * ```ts
 * import { isWarning } from '@einvoice-ts/core';
 *
 * const advisory = issues.filter(isWarning);
 * ```
 */
export function isWarning(issue: Issue): boolean {
  return issue.severity === 'warning';
}
