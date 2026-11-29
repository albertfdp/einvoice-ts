/**
 * The ruleset compositions the tests run: EN 16931 alone (the CEN testSets and what `validate()`
 * resolves for a document that does not declare Peppol), EN 16931 plus Peppol (what it resolves
 * for a Peppol customization id), both plus the Danish rules (the DK table tests), both plus
 * every national constant the package exports (the official national testSets and the coverage
 * gates, so that a new national constant is picked up in one place), and EN 16931 plus
 * CIUS-ES-FACE, strict (what it resolves for the CIUS-ES-FACE id) and lenient.
 */
import type { RulesetComposition } from '../../src/index.ts';

import {
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  peppolRuleset,
} from '../../src/index.ts';

/** EN 16931 alone. */
export const EN16931: RulesetComposition = Object.freeze([en16931Ruleset]);

/** EN 16931 and Peppol BIS Billing 3.0, without national rules. */
export const PEPPOL: RulesetComposition = Object.freeze([en16931Ruleset, peppolRuleset]);

/** EN 16931, Peppol BIS Billing 3.0 and the Danish national rules. */
export const PEPPOL_DK: RulesetComposition = Object.freeze([...PEPPOL, dkRuleset]);

/**
 * EN 16931, Peppol BIS Billing 3.0 and every national constant the package exports. Add each new
 * national constant here: the official runner, the coverage gate and the rules-have-tests guard
 * all read this list.
 */
export const PEPPOL_NATIONAL: RulesetComposition = Object.freeze([...PEPPOL, dkRuleset]);

/**
 * EN 16931 and CIUS-ES-FACE. Not part of {@link PEPPOL_NATIONAL}: the CIUS has no gate, so its
 * rules would run over every official Peppol testSet; the rules-have-tests guard reads it too.
 */
export const ES_FACE: RulesetComposition = Object.freeze([en16931Ruleset, esFaceRuleset]);

/** EN 16931 and CIUS-ES-FACE with the lenient buyer reference. */
export const ES_FACE_LENIENT: RulesetComposition = Object.freeze([
  ...ES_FACE,
  esFaceLenientRuleset,
]);
