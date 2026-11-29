/**
 * How the issues of `validateXml()` get the position in the source XML of the element they are
 * about, which only the parser's diagnostics carry on their own.
 */
import type { Issue, IssueLocation } from '@einvoice-ts/core';

/**
 * The XPaths an issue can be located at, most precise first:
 * - `data.xpath`, when a rule sets it (and it is a string), names the element the issue is about.
 *   `PEPPOL-EN16931-R008` sets it for an empty element the model does not hold, whose `xpath` is
 *   the model path the element would have had and can name another element.
 * - then its own `xpath`;
 * - then the context the rule was evaluated on, for an element the document lacks.
 *
 * @param issue - The issue.
 * @returns The XPaths, `undefined` where the issue has none.
 */
function candidatesOf(issue: Issue): readonly (string | undefined)[] {
  const data = issue.data?.['xpath'];
  return [typeof data === 'string' ? data : undefined, issue.xpath, issue.contextXPath];
}

/**
 * Gives each issue without a `location` the position of the first of its XPaths that names an
 * element of the source: `data.xpath`, which a rule sets to name the element the issue is about,
 * then `xpath`, then `contextXPath`.
 *
 * An issue that already has a `location` (a parser diagnostic) keeps it, and one none of its
 * XPaths names keeps having none; both are returned as they were.
 *
 * @param issues - The issues, in order.
 * @param locate - The source's XPath lookup, `ParseResult.locate`.
 * @returns The issues, in the same order, located where possible.
 * @example
 * ```ts
 * import { withSourceLocations } from './locations';
 *
 * const { document, locate } = parse(xml);
 * withSourceLocations(validate(document).issues, locate)[0]?.location; // { column: 9, line: 144, offset: 6552 }
 * ```
 */
export function withSourceLocations(
  issues: readonly Issue[],
  locate: (xpath: string) => IssueLocation | undefined,
): Issue[] {
  return issues.map((issue) => {
    if (issue.location !== undefined) {
      return issue;
    }
    for (const xpath of candidatesOf(issue)) {
      const location = xpath === undefined ? undefined : locate(xpath);
      if (location !== undefined) {
        return { ...issue, location };
      }
    }
    return issue;
  });
}
