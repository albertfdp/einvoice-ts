import type { Issue } from '@einvoice-ts/core';

import { definesRules, rulesetLabel } from '@/lib/rules-choice';

/** The outcome of one validation layer: UBL structure, or one ruleset of the composition. */
export interface LayerStatus {
  readonly fatal: number;
  /** `structure`, or a ruleset id such as `en16931`, `peppol` or `dk`. */
  readonly id: string;
  readonly label: string;
  readonly warnings: number;
}

/** The layer an issue belongs to: `structure` for syntax diagnostics, else its ruleset. */
export function issueLayer(issue: Pick<Issue, 'definedBy' | 'source'>): string {
  return issue.source === 'structure' ? 'structure' : (issue.definedBy ?? 'en16931');
}

/**
 * One status per layer that ran: UBL structure first, then each ruleset that defines rules, in
 * composition order. A ruleset that only configures the structural checks gets no layer.
 */
export function layerStatuses(
  issues: readonly Issue[],
  rulesetIds: readonly string[],
): LayerStatus[] {
  return ['structure', ...rulesetIds.filter(definesRules)].map((id) => {
    const own = issues.filter((issue) => issueLayer(issue) === id);
    const fatal = own.filter((issue) => issue.severity === 'fatal').length;
    const label = id === 'structure' ? 'UBL structure' : rulesetLabel(id);
    return { fatal, id, label, warnings: own.length - fatal };
  });
}
