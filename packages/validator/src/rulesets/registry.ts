/**
 * The ruleset registry: which composition validates a document that does not name one.
 *
 * Resolution never fails: an explicit composition wins, then an exact `cbc:CustomizationID`
 * match, then the longest registered prefix among registrations that opted into prefix
 * matching, then the EN 16931 default `[en16931Ruleset]` - so a document without `BT-24` still
 * gets its `BR-01` report. Peppol rules run only when a document declares Peppol. There are two
 * built-in registrations: the Peppol BIS Billing 3.0 id, and ids that start with it, map to
 * `[en16931Ruleset, peppolRuleset]`, and the CIUS-ES-FACE 1.0.0 id, exactly, maps to
 * `[en16931Ruleset, esFaceRuleset]`; every other id (missing, unknown, the plain CEN id, another
 * CIUS) gets EN 16931 alone. National rules, and `esFaceLenientRuleset`, are never part of a
 * default.
 */
import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  RulesetError,
} from '@einvoice-ts/core';

import type { RulesetComposition } from './define';

import { compileRulesets } from '../engine/compile';
import { en16931Ruleset } from './en16931';
import { esFaceRuleset } from './es-face';
import { peppolRuleset } from './peppol';

/**
 * A composition registered for a customization id.
 *
 * @example
 * ```ts
 * import type { RulesetRegistration } from '@einvoice-ts/validator';
 *
 * const registration: RulesetRegistration = {
 *   customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0#acme',
 *   ruleset: [en16931Ruleset, peppolRuleset, acme],
 * };
 * ```
 */
export interface RulesetRegistration {
  /** The `cbc:CustomizationID` documents must carry to resolve to the composition. */
  readonly customizationId: string;
  /**
   * Whether documents whose customization id merely starts with `customizationId` resolve to
   * it too (the `PEPPOL-EN16931-R004` semantics of a suffixed CIUS id). Off by default.
   */
  readonly matchPrefix?: boolean;
  /** The composition to run. */
  readonly ruleset: RulesetComposition;
}

/** The fallback: EN 16931 alone, for every document that does not declare Peppol. */
const EN16931_DEFAULT: RulesetComposition = Object.freeze([en16931Ruleset]);

/** What a Peppol BIS Billing 3.0 customization id resolves to; no national rules. */
const PEPPOL_COMPOSITION: RulesetComposition = Object.freeze([en16931Ruleset, peppolRuleset]);

/** What the CIUS-ES-FACE 1.0.0 customization id resolves to; the strict BT-10 reading. */
const ES_FACE_COMPOSITION: RulesetComposition = Object.freeze([en16931Ruleset, esFaceRuleset]);

const registrations = new Map<string, Required<RulesetRegistration>>();

/**
 * Registers a composition for a customization id, so that documents carrying it resolve to it.
 *
 * The composition is compiled on registration, so a broken one fails here rather than on the
 * first document.
 *
 * @param registration - The customization id, the composition and whether to match by prefix.
 * @throws {RulesetError} When the customization id is already registered, or when the
 *   composition does not compile.
 * @example
 * ```ts
 * import { en16931Ruleset, peppolRuleset, registerRuleset } from '@einvoice-ts/validator';
 *
 * registerRuleset({
 *   customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0#acme',
 *   ruleset: [en16931Ruleset, peppolRuleset, acme],
 * });
 * ```
 */
export function registerRuleset(registration: RulesetRegistration): void {
  const { customizationId } = registration;
  const compiled = compileRulesets(registration.ruleset);
  if (registrations.has(customizationId)) {
    throw new RulesetError(
      `Customization id \`${customizationId}\` is already registered.`,
      compiled.info.id,
    );
  }
  registrations.set(
    customizationId,
    Object.freeze({
      customizationId,
      matchPrefix: registration.matchPrefix ?? false,
      ruleset: Object.freeze([...registration.ruleset]),
    }),
  );
}

/**
 * Every registration, in registration order; the built-in Peppol and CIUS-ES-FACE ones come
 * first.
 *
 * @returns The registrations, `matchPrefix` filled in.
 * @example
 * ```ts
 * import { registeredRulesets } from '@einvoice-ts/validator';
 *
 * registeredRulesets().map((registration) => registration.customizationId);
 * // ['urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0', ...]
 * ```
 */
export function registeredRulesets(): readonly Required<RulesetRegistration>[] {
  return [...registrations.values()];
}

/**
 * Resolves the composition for a document: explicit option, exact customization id, longest
 * registered prefix with `matchPrefix`, else `[en16931Ruleset]`.
 *
 * @param options - The explicit composition and/or the document's normalized customization id.
 * @param options.customizationId - `normalize-space(cbc:CustomizationID)`, when present.
 * @param options.ruleset - A composition chosen by the caller; always wins.
 * @returns The composition to run.
 * @example
 * ```ts
 * import { CIUS_ES_FACE_CUSTOMIZATION_ID, PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID } from '@einvoice-ts/core';
 * import { resolveRuleset } from '@einvoice-ts/validator';
 *
 * resolveRuleset({ customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID }).map((ruleset) => ruleset.id); // ['en16931', 'peppol']
 * resolveRuleset({ customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID }).map((ruleset) => ruleset.id); // ['en16931', 'es-face']
 * resolveRuleset({ customizationId: 'urn:cen.eu:en16931:2017' }).map((ruleset) => ruleset.id); // ['en16931']
 * resolveRuleset({}).map((ruleset) => ruleset.id); // ['en16931']
 * ```
 */
export function resolveRuleset(options: {
  readonly customizationId?: string;
  readonly ruleset?: RulesetComposition;
}): RulesetComposition {
  if (options.ruleset !== undefined) {
    return options.ruleset;
  }
  const { customizationId } = options;
  if (customizationId === undefined) {
    return EN16931_DEFAULT;
  }
  const exact = registrations.get(customizationId);
  if (exact !== undefined) {
    return exact.ruleset;
  }
  let best: Required<RulesetRegistration> | undefined;
  for (const registration of registrations.values()) {
    if (
      registration.matchPrefix &&
      customizationId.startsWith(registration.customizationId) &&
      (best === undefined || registration.customizationId.length > best.customizationId.length)
    ) {
      best = registration;
    }
  }
  return best?.ruleset ?? EN16931_DEFAULT;
}

registerRuleset({
  customizationId: PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  matchPrefix: true,
  ruleset: PEPPOL_COMPOSITION,
});

registerRuleset({
  customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID,
  ruleset: ES_FACE_COMPOSITION,
});
