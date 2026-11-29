import type { Ruleset, RulesetComposition, ValidationRulesetInfo } from 'einvoice-ts';

import {
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  peppolRuleset,
} from 'einvoice-ts';

/** A country whose national rules the demo offers. */
export type NationalCode = 'DK';

/**
 * Which rulesets validation runs, as the rules picker holds it. The custom toggles are kept while
 * Auto is chosen, so choosing Custom again restores them.
 */
export interface RulesChoice {
  /**
   * CIUS-ES-FACE: `strict` adds `esFaceRuleset`, `lenient` adds `esFaceLenientRuleset` too. It
   * builds on EN 16931 alone, so it is independent of Peppol.
   */
  readonly face: 'lenient' | 'off' | 'strict';
  /** Adds {@link hideUblCrRuleset}, which drops the parser's `UBL-CR-*` warnings. */
  readonly hideUblCr: boolean;
  /** `auto` validates without `ruleset`: the document's customization id picks the rulesets. */
  readonly mode: 'auto' | 'custom';
  /** The national rulesets, in {@link NATIONAL_RULESETS} order. Each one requires Peppol. */
  readonly national: readonly NationalCode[];
  readonly peppol: boolean;
}

/** The initial choice: Auto, with Peppol ticked for when Custom is chosen. */
export const AUTO_RULES: RulesChoice = {
  face: 'off',
  hideUblCr: false,
  mode: 'auto',
  national: [],
  peppol: true,
};

/** The national rulesets the library ships, in the order they join a composition. */
export const NATIONAL_RULESETS: readonly {
  readonly code: NationalCode;
  readonly country: string;
  readonly ruleset: Ruleset;
}[] = [{ code: 'DK', country: 'Denmark', ruleset: dkRuleset }];

/** National rulesets postponed past v0.1.0 (#1, #2, #44); the picker lists them as unavailable. */
export const POSTPONED_COUNTRIES: readonly { readonly code: string; readonly country: string }[] = [
  { code: 'DE', country: 'Germany' },
  { code: 'GR', country: 'Greece' },
  { code: 'IS', country: 'Iceland' },
  { code: 'IT', country: 'Italy' },
  { code: 'NL', country: 'Netherlands' },
  { code: 'NO', country: 'Norway' },
  { code: 'SE', country: 'Sweden' },
  { code: 'SK', country: 'Slovakia' },
];

export const HIDE_UBL_CR_ID = 'demo-hide-ubl-cr';

/**
 * A ruleset without rules that only configures the structural checks: it disables every
 * `UBL-CR-*` id, so `validateXml` leaves those diagnostics out of `issues` (the raw
 * `diagnostics` keep them). A built invoice has no parser diagnostics, so it changes nothing there.
 */
export const hideUblCrRuleset: Ruleset = defineRuleset({
  disable: ['UBL-CR-*'],
  id: HIDE_UBL_CR_ID,
  requires: [en16931Ruleset],
  version: '1',
});

export function withMode(choice: RulesChoice, mode: RulesChoice['mode']): RulesChoice {
  return { ...choice, mode };
}

/** Unticking Peppol also unticks the national rulesets, which require it. */
export function withPeppol(choice: RulesChoice, on: boolean): RulesChoice {
  return { ...choice, national: on ? choice.national : [], peppol: on };
}

/** Ticking a national ruleset also ticks Peppol, which it requires. */
export function withNational(choice: RulesChoice, code: NationalCode, on: boolean): RulesChoice {
  const chosen = new Set(choice.national);
  if (on) chosen.add(code);
  else chosen.delete(code);
  const national = NATIONAL_RULESETS.map((entry) => entry.code).filter((entry) =>
    chosen.has(entry),
  );
  return { ...choice, national, peppol: choice.peppol || on };
}

/**
 * Ticks or unticks CIUS-ES-FACE (`strict`) or its lenient buyer reference (`lenient`): ticking
 * the lenient one also ticks CIUS-ES-FACE, which it requires, and unticking CIUS-ES-FACE also
 * unticks it.
 */
export function withFace(
  choice: RulesChoice,
  which: 'lenient' | 'strict',
  on: boolean,
): RulesChoice {
  return { ...choice, face: faceAfter(choice.face, which, on) };
}

function faceAfter(
  face: RulesChoice['face'],
  which: 'lenient' | 'strict',
  on: boolean,
): RulesChoice['face'] {
  if (which === 'lenient') {
    if (on) return 'lenient';
    return face === 'lenient' ? 'strict' : face;
  }
  if (!on) return 'off';
  return face === 'off' ? 'strict' : face;
}

export function withHideUblCr(choice: RulesChoice, on: boolean): RulesChoice {
  return { ...choice, hideUblCr: on };
}

/**
 * The `ruleset` option for a choice: `undefined` for Auto, otherwise the chosen constants in
 * dependency order (EN 16931, CIUS-ES-FACE, Peppol, the national rulesets, then the UBL-CR
 * configuration).
 */
export function compositionFor(choice: RulesChoice): RulesetComposition | undefined {
  if (choice.mode === 'auto') return undefined;
  const national = NATIONAL_RULESETS.filter(({ code }) => choice.national.includes(code));
  return [
    en16931Ruleset,
    ...(choice.face === 'off' ? [] : [esFaceRuleset]),
    ...(choice.face === 'lenient' ? [esFaceLenientRuleset] : []),
    ...(choice.peppol ? [peppolRuleset, ...national.map(({ ruleset }) => ruleset)] : []),
    ...(choice.hideUblCr ? [hideUblCrRuleset] : []),
  ];
}

const LABELS: Readonly<Partial<Record<string, string>>> = {
  dk: 'Danish national rules',
  en16931: 'EN 16931',
  'es-face': 'CIUS-ES-FACE',
  'es-face-lenient': 'lenient DIR3 units',
  peppol: 'Peppol BIS Billing 3.0',
};

/** The display name of a ruleset id; an unknown id is shown as it is. */
export function rulesetLabel(id: string): string {
  return LABELS[id] ?? id;
}

/** Whether a ruleset defines rules, rather than only configuring the structural checks. */
export function definesRules(id: string): boolean {
  return id !== HIDE_UBL_CR_ID;
}

/** The rulesets that ran, by name: `EN 16931 + Peppol BIS Billing 3.0`. */
export function rulesetNames(ids: readonly string[]): string {
  return ids.filter(definesRules).map(rulesetLabel).join(' + ');
}

/** What Auto resolved a document to, and from what. */
export function describeAuto(info: Pick<ValidationRulesetInfo, 'customizationId' | 'ids'>): string {
  const source =
    info.customizationId === undefined ? 'no customization id' : 'from the customization id';
  return `${rulesetNames(info.ids)} (${source})`;
}
