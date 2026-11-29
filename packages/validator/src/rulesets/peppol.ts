/**
 * `peppolRuleset`: the Peppol BIS Billing 3.0 rules on top of EN 16931 - `PEPPOL-EN16931-R`,
 * `CL`, `P`, `F`, `R008` and `PEPPOL-COMMON`. With `en16931Ruleset` it is what `validate()` runs
 * by default. The national rules of the same Schematron are separate constants (`dkRuleset`).
 */
import { SPEC_VERSIONS } from '@einvoice-ts/core';

import type { Ruleset } from './define';

import { rules as cl } from '../rules/peppol/cl';
import { rules as common } from '../rules/peppol/common';
import { rules as f } from '../rules/peppol/f';
import { rules as p } from '../rules/peppol/p';
import { rules as rAllowances } from '../rules/peppol/r-allowances';
import { rules as rCardinality } from '../rules/peppol/r-cardinality';
import { rules as rCurrency } from '../rules/peppol/r-currency';
import { rules as rDocument } from '../rules/peppol/r-document';
import { rules as rEmptyElements } from '../rules/peppol/r-empty-elements';
import { rules as rLines } from '../rules/peppol/r-lines';
import { rules as rParties } from '../rules/peppol/r-parties';
import { defineRuleset } from './define';
import { en16931Ruleset, SPEC } from './en16931';

/**
 * The Peppol BIS Billing 3.0 rules. Requires `en16931Ruleset`; national rules are opt-in
 * constants of their own, so a composition without them can accept a document that the official
 * Peppol validator, which applies them by supplier country, rejects.
 *
 * @example
 * ```ts
 * import { en16931Ruleset, peppolRuleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset] }).ruleset.ids; // ['en16931', 'peppol']
 * ```
 */
export const peppolRuleset: Ruleset = defineRuleset({
  id: 'peppol',
  requires: [en16931Ruleset],
  rules: [
    ...rDocument,
    ...rEmptyElements,
    ...rParties,
    ...rAllowances,
    ...rLines,
    ...rCurrency,
    ...cl,
    ...p,
    ...f,
    ...common,
    ...rCardinality,
  ],
  spec: SPEC,
  version: SPEC_VERSIONS.peppol,
});
