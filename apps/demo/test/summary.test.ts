import type { Issue } from '@albertfdp/core';

import { dkRuleset, en16931Ruleset, peppolRuleset } from '@albertfdp/einvoice';
import { describe, expect, it } from 'vitest';

import { type InspectOptions, inspectXml } from '@/inspect/inspect-xml';
import { brokenSampleXml, validSampleXml } from '@/inspect/samples';
import { issueLayer, layerStatuses } from '@/inspect/summary';
import { HIDE_UBL_CR_ID } from '@/lib/rules-choice';

function parsed(xml: string, options: InspectOptions = {}) {
  const result = inspectXml(xml, options);
  if (result.status !== 'parsed') throw new Error(result.message);
  return result;
}

describe('issueLayer', () => {
  it.each<[Pick<Issue, 'definedBy' | 'source'>, string]>([
    [{ source: 'structure' }, 'structure'],
    [{ definedBy: 'peppol', source: 'structure' }, 'structure'],
    [{ definedBy: 'dk', source: 'rule' }, 'dk'],
    [{ source: 'rule' }, 'en16931'],
  ])('puts %j in %s', (issue, layer) => {
    expect(issueLayer(issue)).toBe(layer);
  });
});

describe('layerStatuses', () => {
  it('splits the broken sample by layer', () => {
    const result = parsed(brokenSampleXml());

    expect(layerStatuses(result.issues, result.validation.ruleset.ids)).toEqual([
      { fatal: 2, id: 'structure', label: 'UBL structure', warnings: 0 },
      { fatal: 1, id: 'en16931', label: 'EN 16931', warnings: 0 },
      { fatal: 2, id: 'peppol', label: 'Peppol BIS Billing 3.0', warnings: 0 },
    ]);
  });

  it('lists the national layer when it ran, and passes a valid invoice everywhere', () => {
    const result = parsed(validSampleXml(), {
      ruleset: [en16931Ruleset, peppolRuleset, dkRuleset],
    });

    expect(layerStatuses(result.issues, result.validation.ruleset.ids)).toEqual([
      { fatal: 0, id: 'structure', label: 'UBL structure', warnings: 0 },
      { fatal: 0, id: 'en16931', label: 'EN 16931', warnings: 0 },
      { fatal: 0, id: 'peppol', label: 'Peppol BIS Billing 3.0', warnings: 0 },
      { fatal: 0, id: 'dk', label: 'Danish national rules', warnings: 0 },
    ]);
  });

  it('shows no layer for the UBL-CR configuration, which defines no rules', () => {
    expect(layerStatuses([], ['en16931', HIDE_UBL_CR_ID]).map(({ id }) => id)).toEqual([
      'structure',
      'en16931',
    ]);
  });

  it('counts warnings apart from fatal issues and labels unknown rulesets by id', () => {
    const issues = [
      { definedBy: 'custom', severity: 'warning', source: 'rule' },
      { definedBy: 'custom', severity: 'fatal', source: 'rule' },
    ] as Issue[];

    expect(layerStatuses(issues, ['custom'])[1]).toEqual({
      fatal: 1,
      id: 'custom',
      label: 'custom',
      warnings: 1,
    });
  });
});
