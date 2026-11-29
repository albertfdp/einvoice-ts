import type { Issue, ModelPath } from '@einvoice-ts/core';

import { pathToString } from '@einvoice-ts/core';

/** Whether `path` names a node present in `document`; rule issues can point at missing elements. */
export function pathExists(document: unknown, path: ModelPath): boolean {
  let node = document;
  for (const segment of path) {
    if (node === null || typeof node !== 'object' || !(segment in node)) return false;
    node = (node as Record<number | string, unknown>)[segment];
  }
  return true;
}

/** Issues keyed by their rendered model path (`invoiceLine[1].price`), `''` being the document. */
export function issuesByPath(issues: readonly Issue[]): ReadonlyMap<string, readonly Issue[]> {
  return groupBy(issues, (issue) => issue.pathString);
}

/** Issues keyed by the 1-based source line they were found on; issues without one are left out. */
export function issuesByLine(issues: readonly Issue[]): ReadonlyMap<number, readonly Issue[]> {
  return groupBy(issues, (issue) => issue.location?.line);
}

/** Every strict ancestor path of an issue, so a collapsed tree can be opened down to it. */
export function issueAncestors(issues: readonly Issue[]): ReadonlySet<string> {
  const ancestors = new Set<string>();
  for (const { path } of issues) {
    for (let length = 0; length < path.length; length++) {
      ancestors.add(pathToString(path.slice(0, length)));
    }
  }
  return ancestors;
}

function groupBy<K>(
  issues: readonly Issue[],
  keyOf: (issue: Issue) => K | undefined,
): ReadonlyMap<K, readonly Issue[]> {
  const grouped = new Map<K, Issue[]>();
  for (const issue of issues) {
    const key = keyOf(issue);
    if (key === undefined) continue;
    grouped.set(key, [...(grouped.get(key) ?? []), issue]);
  }
  return grouped;
}
