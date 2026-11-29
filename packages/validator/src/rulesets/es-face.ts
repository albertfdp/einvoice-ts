/**
 * `esFaceRuleset` and `esFaceLenientRuleset`: CIUS-ES-FACE 1.0.0, the CIUS for EN 16931 invoices
 * sent to Spanish public administrations through FACe. `validate()` runs `esFaceRuleset` for a
 * document that declares the CIUS's specification identifier.
 */
import type { Ruleset } from './define';

import { rules } from '../rules/cius/es-face';
import { defineRuleset } from './define';
import { en16931Ruleset, SPEC } from './en16931';

/** The CIUS-ES-FACE version these rules implement. */
const CIUS_ES_FACE_VERSION = '1.0.0';

/**
 * The CIUS-ES-FACE 1.0.0 rules (`ES-FACE-R*`) on top of EN 16931: invoice type `380` or `384`,
 * PDF and HTML attachments only, at most one preceding invoice, the DIR3 units of the accounting
 * (`01`), managing (`02`) and executing (`03`) offices in the buyer reference (BT-10) as
 * `ID|CODE|`, and the field lengths of FacturaE. Requires `en16931Ruleset`; amounts keep EN
 * 16931's two decimals.
 *
 * `validate()` resolves a document whose `cbc:CustomizationID` is
 * `CIUS_ES_FACE_CUSTOMIZATION_ID` to `[en16931Ruleset, esFaceRuleset]`.
 *
 * @example
 * ```ts
 * import { en16931Ruleset, esFaceRuleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, esFaceRuleset] }).ruleset.ids; // ['en16931', 'es-face']
 * ```
 */
export const esFaceRuleset: Ruleset = defineRuleset({
  id: 'es-face',
  requires: [en16931Ruleset],
  rules,
  spec: { ...SPEC, ciusEsFace: CIUS_ES_FACE_VERSION },
  version: CIUS_ES_FACE_VERSION,
});

/**
 * Relaxes `esFaceRuleset` to accept a buyer reference (BT-10) whose last DIR3 unit lacks the
 * closing `|`, as in FACe's own samples (`03|U00000001|02|U00000002|01|U00000003`): it disables
 * `ES-FACE-R007` and nothing else. Requires `esFaceRuleset`; never applied by default.
 *
 * @example
 * ```ts
 * import {
 *   en16931Ruleset,
 *   esFaceLenientRuleset,
 *   esFaceRuleset,
 *   validate,
 * } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, esFaceRuleset, esFaceLenientRuleset] });
 * ```
 */
export const esFaceLenientRuleset: Ruleset = defineRuleset({
  disable: ['ES-FACE-R007'],
  id: 'es-face-lenient',
  requires: [esFaceRuleset],
  version: CIUS_ES_FACE_VERSION,
});
