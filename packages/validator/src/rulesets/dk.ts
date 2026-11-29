/**
 * `dkRuleset`: the Danish national rules of Peppol BIS Billing 3.0 (`DK-R-*`), opt-in. Add it
 * to a composition to validate the way the official Peppol validator does for Danish suppliers.
 */
import { SPEC_VERSIONS } from '@einvoice-ts/core';

import type { Ruleset } from './define';

import { rules, supplierIsDanish } from '../rules/national/dk';
import { defineRuleset } from './define';
import { SPEC } from './en16931';
import { peppolRuleset } from './peppol';

/**
 * The 14 active `DK-R-*` rules, gated on a Danish supplier address (`$DKSupplierCountry = 'DK'`
 * in the Schematron), as the official Peppol validator applies them. Requires `peppolRuleset`.
 *
 * Without it, `validate()` never runs a Danish rule and can accept an invoice from a Danish
 * supplier that official Peppol validation rejects.
 *
 * @example
 * ```ts
 * import { dkRuleset, en16931Ruleset, peppolRuleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] });
 * ```
 */
export const dkRuleset: Ruleset = defineRuleset({
  id: 'dk',
  requires: [peppolRuleset],
  rules,
  spec: SPEC,
  version: SPEC_VERSIONS.peppol,
  when: supplierIsDanish,
});
