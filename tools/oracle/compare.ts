/**
 * Compares what the Schematron reports about a document with what `validateXml()` reports.
 *
 * **Locations.** Both sides are canonicalized to one XPath form: prefixed steps (`ubl`, `cn`,
 * `cac`, `cbc`, `ext`) with an explicit position on every element step, and attribute steps as
 * `@name`. The SVRL location `/Q{…Invoice-2}Invoice[1]/Q{…CommonAggregateComponents-2}InvoiceLine[2]`
 * and the library's `/ubl:Invoice/cac:InvoiceLine[2]` both become
 * `/ubl:Invoice[1]/cac:InvoiceLine[2]`. The library's location of an issue is its `contextXPath`
 * (the rule context, which is what the Schematron's `location` names), or its `xpath` when it has
 * none (parser diagnostics, whose `xpath` is the context).
 *
 * **Policy.** Per document, for every rule id either side reports (the library's own `EINV-*`
 * ids excepted, which have no Schematron counterpart and are counted apart):
 * - the id must be reported by both sides, or by neither;
 * - with the same flag (`fatal` or `warning`);
 * - and, unless the rule's context is the document element, at the same multiset of locations.
 *
 * A rule whose context is the document element (`/ubl:Invoice | /cn:CreditNote`, with or without
 * a predicate) fails at most once per document in the Schematron, at the root, while the parser
 * reports a forbidden element (`UBL-CR-*`) once per occurrence, at the element; so such ids are
 * compared as distinct (id, context) pairs, which for a document means reported or not.
 * The union of the parser's diagnostics and the validator's issues is what `validateXml()`
 * returns, so ids both packages report (`UBL-SR-12`, `13`, `19`, `20`, `21`, `UBL-DT-01`) are
 * compared as that union.
 */
import type { Issue } from '@einvoice-ts/core';

import type { FailedAssert } from './svrl.ts';

/** The namespace prefixes the canonical form uses. */
export const NAMESPACE_PREFIXES: Readonly<Record<string, string>> = {
  'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2': 'cac',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2': 'cbc',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2': 'ext',
  'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2': 'cn',
  'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2': 'ubl',
};

/** The prefix of the library's own diagnostics, which the Schematron has no counterpart for. */
export const OWN_ID_PREFIX = 'EINV-';

/** How the two sides disagree about one rule id in one document. */
export type DifferenceKind = 'error' | 'flag' | 'location' | 'missing' | 'unexpected';

/** The id of the difference recorded for a document the Schematron could not evaluate. */
export const SCHEMATRON_ERROR_ID = '(schematron error)';

/**
 * The id of the difference recorded when the verdicts differ through the XSD step: the XSD rejects
 * a document the library accepts, or accepts one the library rejects through a fatal structural
 * check (`EINV-XML-*`, with or without fatal rules beside it) or through its own ids alone.
 */
export const XSD_ID = '(xsd)';

/** One disagreement about one rule id in one document. */
export interface Difference {
  /** The rule id. */
  readonly id: string;
  /**
   * `missing`: only the Schematron reports the id; `unexpected`: only the library does;
   * `location`: both do, at different locations; `flag`: both do, with different severities;
   * `error`: the Schematron could not evaluate the document at all (the id is
   * {@link SCHEMATRON_ERROR_ID}, `oracle` holds the reason and `ours` the library's ids).
   */
  readonly kind: DifferenceKind;
  /** The Schematron's canonical locations of the id, sorted. */
  readonly oracle: readonly string[];
  /** The library's canonical locations of the id, sorted. */
  readonly ours: readonly string[];
}

/** The comparison of one document. */
export interface DocumentComparison {
  /** The disagreements, by id. */
  readonly differences: readonly Difference[];
  /** How often the Schematron reported each id. */
  readonly oracle: ReadonlyMap<string, number>;
  /** How often the library reported each id, its own `EINV-*` ids included. */
  readonly ours: ReadonlyMap<string, number>;
}

/**
 * Splits an XPath into its steps, keeping `Q{…}` namespace URIs (which may contain `/`) whole.
 *
 * @param xpath - An absolute path.
 * @returns The steps, without the separators.
 */
function steps(xpath: string): string[] {
  const result: string[] = [];
  let current = '';
  let depth = 0;
  for (const char of xpath) {
    if (char === '{' || char === '[') {
      depth += 1;
    } else if (char === '}' || char === ']') {
      depth -= 1;
    }
    if (char === '/' && depth === 0) {
      if (current !== '') {
        result.push(current);
      }
      current = '';
    } else {
      current += char;
    }
  }
  if (current !== '') {
    result.push(current);
  }
  return result;
}

/**
 * Canonicalizes one step: a known namespace URI becomes its prefix, and an element step without
 * a position gets `[1]`.
 *
 * @param step - The step.
 * @returns The canonical step.
 */
function canonicalStep(step: string): string {
  const attribute = step.startsWith('@');
  const body = attribute ? step.slice(1) : step;
  const named = /^Q\{([^}]*)\}(.*)$/.exec(body);
  let name = body;
  if (named !== null) {
    const [, uri = '', rest = ''] = named;
    const prefix = NAMESPACE_PREFIXES[uri];
    name = uri === '' ? rest : prefix === undefined ? body : `${prefix}:${rest}`;
  }
  if (attribute) {
    return `@${name}`;
  }
  return /\[\d+\]$/.test(name) ? name : `${name}[1]`;
}

/**
 * The canonical form of an SVRL `location` or of a library XPath.
 *
 * @param xpath - The location.
 * @returns The canonical location.
 * @example
 * ```ts
 * canonicalLocation('/ubl:Invoice/cac:InvoiceLine[2]/cbc:ID'); // '/ubl:Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]'
 * ```
 */
export function canonicalLocation(xpath: string): string {
  const canonical = steps(xpath).map(canonicalStep);
  // The library writes the document element of either kind with the `ubl` prefix
  // (`/ubl:CreditNote`); the Schematron binds the credit note namespace to `cn`.
  if (canonical[0] === 'ubl:CreditNote[1]') {
    canonical[0] = 'cn:CreditNote[1]';
  }
  return `/${canonical.join('/')}`;
}

/**
 * Removes predicates (`[…]`, nested included) from an XPath expression.
 *
 * @param expression - The expression.
 * @returns The expression without predicates.
 */
function withoutPredicates(expression: string): string {
  let result = '';
  let depth = 0;
  for (const char of expression) {
    if (char === '[') {
      depth += 1;
    } else if (char === ']') {
      depth -= 1;
    } else if (depth === 0) {
      result += char;
    }
  }
  return result;
}

/**
 * Whether a Schematron rule context selects only the document element: every alternative is an
 * `Invoice` or `CreditNote` root step (`/ubl:Invoice`, `ubl-creditnote:CreditNote`, …), with or
 * without predicates and parentheses.
 *
 * @param context - The rule's `context`.
 * @returns `true` for a document-element context.
 * @example
 * ```ts
 * isDocumentContext('/ubl:Invoice | /cn:CreditNote'); // true
 * isDocumentContext('cac:InvoiceLine | cac:CreditNoteLine'); // false
 * ```
 */
export function isDocumentContext(context: string): boolean {
  return withoutPredicates(context)
    .replaceAll(/[()\s]/g, '')
    .split('|')
    .every((alternative) =>
      /^\/?(?:ubl|cn|ubl-invoice|ubl-creditnote):(?:Invoice|CreditNote)$/.test(alternative),
    );
}

/**
 * Removes one occurrence of each value of `remove` from `from`.
 *
 * @param from - The multiset to subtract from.
 * @param remove - The multiset to subtract.
 * @returns What remains, in `from`'s order.
 */
function subtract(from: readonly string[], remove: readonly string[]): string[] {
  const left = new Map<string, number>();
  for (const value of remove) {
    left.set(value, (left.get(value) ?? 0) + 1);
  }
  return from.filter((value) => {
    const count = left.get(value) ?? 0;
    if (count === 0) {
      return true;
    }
    left.set(value, count - 1);
    return false;
  });
}

/**
 * The Schematron's locations of a difference that the library does not report.
 *
 * @param difference - The difference.
 * @returns The locations, as a multiset difference.
 */
export function onlyInOracle(difference: Pick<Difference, 'oracle' | 'ours'>): string[] {
  return subtract(difference.oracle, difference.ours);
}

/**
 * The library's locations of a difference that the Schematron does not report.
 *
 * @param difference - The difference.
 * @returns The locations, as a multiset difference.
 */
export function onlyInOurs(difference: Pick<Difference, 'oracle' | 'ours'>): string[] {
  return subtract(difference.ours, difference.oracle);
}

/**
 * Groups values by a key.
 *
 * @param items - The items.
 * @param key - The key of an item.
 * @param value - The value of an item.
 * @returns The values per key.
 */
function groupBy<T, V>(
  items: readonly T[],
  key: (item: T) => string,
  value: (item: T) => V,
): Map<string, V[]> {
  const groups = new Map<string, V[]>();
  for (const item of items) {
    const values = groups.get(key(item)) ?? [];
    values.push(value(item));
    groups.set(key(item), values);
  }
  return groups;
}

/**
 * Compares the Schematron's failed asserts about a document with the library's issues.
 *
 * @param oracle - The failed asserts of every Schematron file run on the document.
 * @param ours - `validateXml()`'s issues.
 * @param contextOf - The Schematron context of a rule id, when the index knows it.
 * @returns The differences and the counts per id.
 */
export function compareDocument(
  oracle: readonly FailedAssert[],
  ours: readonly Pick<Issue, 'contextXPath' | 'id' | 'severity' | 'xpath'>[],
  contextOf: (id: string) => string | undefined,
): DocumentComparison {
  const theirs = groupBy(
    oracle,
    (failed) => failed.id,
    (failed) => failed,
  );
  const mine = groupBy(
    ours,
    (issue) => issue.id,
    (issue) => issue,
  );
  const ids = [...new Set([...theirs.keys(), ...mine.keys()])]
    .filter((id) => !id.startsWith(OWN_ID_PREFIX))
    .sort();

  const differences: Difference[] = [];
  for (const id of ids) {
    const asserts = theirs.get(id) ?? [];
    const issues = mine.get(id) ?? [];
    const oracleLocations = asserts.map((failed) => canonicalLocation(failed.location)).sort();
    const ourLocations = issues
      .map((issue) => canonicalLocation(issue.contextXPath ?? issue.xpath))
      .sort();
    const difference = (kind: DifferenceKind): Difference => ({
      id,
      kind,
      oracle: oracleLocations,
      ours: ourLocations,
    });

    if (issues.length === 0) {
      differences.push(difference('missing'));
    } else if (asserts.length === 0) {
      differences.push(difference('unexpected'));
    } else {
      const context = contextOf(id);
      if (
        (context === undefined || !isDocumentContext(context)) &&
        oracleLocations.join('\n') !== ourLocations.join('\n')
      ) {
        differences.push(difference('location'));
      }
      const flags = [...new Set(asserts.map((failed) => failed.flag))].sort().join(',');
      const severities = [...new Set(issues.map((issue) => issue.severity))].sort().join(',');
      if (flags !== severities) {
        differences.push(difference('flag'));
      }
    }
  }

  return {
    differences,
    oracle: new Map([...theirs].map(([id, list]) => [id, list.length])),
    ours: new Map([...mine].map(([id, list]) => [id, list.length])),
  };
}
