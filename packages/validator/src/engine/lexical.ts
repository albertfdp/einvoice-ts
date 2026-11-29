/**
 * The lexical pre-pass: the part of XSD validation that a document model can still fail.
 *
 * In the official pipeline the XSD runs before the Schematron, so a leaf whose text is not in
 * the lexical space of its datatype (`-1E2` or `NaN` for an amount, `TRUE` for a charge
 * indicator, `2017-02-30` for a date) stops validation before any business rule sees it. This
 * library validates a model, parsed or built, so the pre-pass walks the runtime schema, reports
 * every such leaf as one fatal `EINV-XSD-LEXICAL` issue, and remembers the offending texts so
 * that the engine loop can tell a rule skipped over one of them from a rule that is broken.
 *
 * The datatypes come from the schema's representation terms: `Amount`, `Quantity`, `Percent`
 * and `Numeric` are `xs:decimal`, `Boolean` is `xs:boolean`, `Date` is `xs:date`. Nothing
 * else is checked: identifiers, codes and text have no lexical constraints, and `Binary`
 * (base64) and `Time` do not occur in Peppol BIS Billing 3.0 documents.
 */
import type { DocumentKind, Issue } from '@einvoice-ts/core';
import type { SchemaNode, SchemaNodeType } from '@einvoice-ts/core/schema';

import { Decimal } from '@einvoice-ts/core';
import { walk } from '@einvoice-ts/core/schema';

import type { LexicalSpace } from './issue';

import { xsDateInstant } from './dates';
import { LexicalError, lexicalIssue } from './issue';

/**
 * What the pre-pass found: the issues to report and a test for the errors they cover.
 *
 * @example
 * ```ts
 * import type { LexicalFindings } from '@einvoice-ts/validator';
 *
 * const rejected = (findings: LexicalFindings) => findings.issues.length > 0;
 * ```
 */
export interface LexicalFindings {
  /**
   * Whether an error thrown while evaluating a rule is a {@link LexicalError} about one of the
   * values the pre-pass reported, in the same lexical space, i.e. whether the rule may be
   * skipped quietly. A decimal finding does not cover a date error with the same text: that
   * rule cast a leaf the schema does not type as a date, which is its own problem.
   *
   * @param error - What the rule threw.
   * @returns `true` when the value and space are one of the reported pairs.
   */
  covers(error: unknown): boolean;
  /** One fatal `EINV-XSD-LEXICAL` issue per invalid leaf, in schema order. */
  readonly issues: readonly Issue[];
}

/** The lexical space of each representation term that has one. */
const SPACE_OF_TYPE: Readonly<Partial<Record<SchemaNodeType, LexicalSpace>>> = {
  Amount: 'xs:decimal',
  Boolean: 'xs:boolean',
  Date: 'xs:date',
  Numeric: 'xs:decimal',
  Percent: 'xs:decimal',
  Quantity: 'xs:decimal',
};

/** The XML whitespace the `collapse` facet strips from both ends before the lexical check. */
const EDGE_WHITESPACE = /^[\t\n\r ]+|[\t\n\r ]+$/g;

/** The lexical space of `xs:boolean`. */
const XS_BOOLEAN = /^(?:true|false|1|0)$/;

/**
 * The lexical space a schema node's text must be in, if the engine checks one.
 *
 * @param node - The schema node.
 * @returns `xs:decimal`, `xs:boolean` or `xs:date`; `undefined` for aggregates and for text
 * without a lexical constraint.
 * @example
 * ```ts
 * import { nodeAt } from '@einvoice-ts/core/schema';
 * import { lexicalSpaceOf } from '@einvoice-ts/validator';
 *
 * lexicalSpaceOf(nodeAt(['dueDate'], 'Invoice')!); // 'xs:date'
 * lexicalSpaceOf(nodeAt(['id'], 'Invoice')!); // undefined
 * ```
 */
export function lexicalSpaceOf(node: SchemaNode): LexicalSpace | undefined {
  return node.type === undefined ? undefined : SPACE_OF_TYPE[node.type];
}

/**
 * Whether a text is in the lexical space of a datatype, after the `collapse` whitespace facet
 * XSD applies to all three: `xs:decimal` allows an optional sign, digits and one point but no
 * exponent, `INF` or `NaN`; `xs:boolean` is `true`, `false`, `1` or `0`; `xs:date` is a real
 * calendar date with an optional timezone.
 *
 * @param space - The datatype.
 * @param raw - The text, exactly as it appears in the document.
 * @returns `true` when the text is in the lexical space.
 * @example
 * ```ts
 * import { isLexical } from '@einvoice-ts/validator';
 *
 * isLexical('xs:decimal', ' 1.0 '); // true
 * isLexical('xs:decimal', '-1E2'); // false
 * isLexical('xs:boolean', 'TRUE'); // false
 * isLexical('xs:date', '2024-02-30'); // false
 * ```
 */
export function isLexical(space: LexicalSpace, raw: string): boolean {
  const text = raw.replace(EDGE_WHITESPACE, '');
  switch (space) {
    case 'xs:boolean':
      return XS_BOOLEAN.test(text);
    case 'xs:date':
      return xsDateInstant(text) !== undefined;
    case 'xs:decimal':
      return Decimal.parse(text) !== null;
  }
}

/**
 * The text of a leaf value: the string itself, or the `value` of an amount-like object.
 *
 * @param value - The value at a text node.
 * @returns The text, or `undefined` when there is none to check.
 */
function textOf(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { value: raw } = value as { readonly value?: unknown };
  return typeof raw === 'string' ? raw : undefined;
}

/**
 * Walks a document in schema order and reports every decimal, boolean and date leaf whose text
 * is outside its lexical space, once each, at the leaf's path.
 *
 * Only strings are judged: a leaf object without a string `value` has nothing the XSD could
 * reject, and the rules treat it as absent.
 *
 * @param document - A parsed or built document, after the ruleset's `normalize` hook.
 * @param kind - Which document it is.
 * @returns The issues, and a test for the lexical errors they cover.
 * @example
 * ```ts
 * import { lexicalPrePass } from '@einvoice-ts/validator';
 *
 * const findings = lexicalPrePass(invoice, 'Invoice');
 * findings.issues.map((issue) => issue.xpath); // e.g. ['/ubl:Invoice/cbc:DueDate']
 * ```
 */
export function lexicalPrePass(document: object, kind: DocumentKind): LexicalFindings {
  const issues: Issue[] = [];
  const reported = new Set<string>();
  const key = (expected: LexicalSpace, value: string): string => `${expected} ${value}`;
  walk(document, kind, (node, value, path) => {
    const expected = lexicalSpaceOf(node);
    if (expected === undefined) {
      return;
    }
    const raw = textOf(value);
    if (raw === undefined || isLexical(expected, raw)) {
      return;
    }
    issues.push(lexicalIssue({ expected, kind, path, value: raw }));
    reported.add(key(expected, raw));
  });
  return Object.freeze({
    covers: (error: unknown): boolean =>
      error instanceof LexicalError && reported.has(key(error.expected, error.value)),
    issues,
  });
}
