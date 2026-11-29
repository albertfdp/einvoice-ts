/**
 * How the parser's diagnostics join the validation issues in `validateXml()`: once the
 * composition's structural configuration has applied, the empty-element reports that a
 * validation issue already makes about the same element are dropped.
 */
import type { Issue } from '@einvoice-ts/core';
import type { SpecRuleId } from '@einvoice-ts/validator';

import { XSD_LEXICAL_ID } from '@einvoice-ts/validator';

/** The parser's diagnostic for an element with neither child elements nor text. */
const EMPTY_ELEMENT_ID = 'EINV-XML-EMPTY';

/** The Peppol rule that reports empty elements, the parser's included. */
const EMPTY_ELEMENTS_RULE: SpecRuleId = 'PEPPOL-EN16931-R008';

/**
 * The XPath of the element an issue reports as empty or lexically invalid, when it is one of
 * the two issues that stand for the parser's `EINV-XML-EMPTY`.
 *
 * @param issue - A validation issue.
 * @returns The element's XPath: the issue's own for `EINV-XSD-LEXICAL`, `data.xpath` for
 *   `PEPPOL-EN16931-R008` (which reports an element the model does not hold at its parent's
 *   path) or its own when an override left it without data; `undefined` for any other issue.
 */
function reportedElement(issue: Issue): string | undefined {
  if (issue.id === XSD_LEXICAL_ID) {
    return issue.xpath;
  }
  if (issue.id === EMPTY_ELEMENTS_RULE) {
    return issue.data?.['xpath'] ?? issue.xpath;
  }
  return undefined;
}

/**
 * Drops the parser's `EINV-XML-EMPTY` diagnostics that a validation issue already reports.
 *
 * An empty leaf or aggregate is `EINV-XML-EMPTY` (a warning) from the parser, and
 * `PEPPOL-EN16931-R008` (fatal, under a Peppol composition) from the validator; an empty decimal,
 * boolean or date leaf is also `EINV-XSD-LEXICAL` (fatal, under any composition). Each of those
 * says what the parser's warning says, and more precisely, so the warning is dropped wherever
 * one of them is reported for the same XPath. Under a composition that reports neither (EN 16931
 * alone, or one that disables R008), the warning is the only report of the element and stays.
 *
 * @param diagnostics - The parser diagnostics.
 * @param issues - The validation issues.
 * @returns The diagnostics, without the empty-element ones already reported.
 * @example
 * ```ts
 * import { withoutReportedEmptyElements } from './diagnostics';
 *
 * withoutReportedEmptyElements(parsed.diagnostics, validate(parsed.document).issues);
 * ```
 */
export function withoutReportedEmptyElements(
  diagnostics: readonly Issue[],
  issues: readonly Issue[],
): Issue[] {
  const reported = new Set(issues.map(reportedElement));
  return diagnostics.filter(
    (diagnostic) => diagnostic.id !== EMPTY_ELEMENT_ID || !reported.has(diagnostic.xpath),
  );
}
