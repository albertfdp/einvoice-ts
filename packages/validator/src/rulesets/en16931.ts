/**
 * `en16931Ruleset`: the EN 16931 rules for UBL - the `BR-*` business rules and the bespoke
 * `UBL-SR`/`UBL-DT`/`UBL-CR` syntax rules the validator implements (the table-driven ones are
 * reported by the parser). Every composition starts with it.
 */
import { SPEC_VERSIONS } from '@einvoice-ts/core';

import type { Ruleset } from './define';

import { rules as cl } from '../rules/en16931/cl';
import { rules as co } from '../rules/en16931/co';
import { rules as coreAllowances } from '../rules/en16931/core-allowances';
import { rules as coreDocument } from '../rules/en16931/core-document';
import { rules as coreLines } from '../rules/en16931/core-lines';
import { rules as coreParties } from '../rules/en16931/core-parties';
import { rules as corePayment } from '../rules/en16931/core-payment';
import { rules as dec } from '../rules/en16931/dec';
import { rules as vatAe } from '../rules/en16931/vat/ae';
import { rules as vatAf } from '../rules/en16931/vat/af';
import { rules as vatAg } from '../rules/en16931/vat/ag';
import { rules as vatB } from '../rules/en16931/vat/b';
import { rules as vatE } from '../rules/en16931/vat/e';
import { rules as vatG } from '../rules/en16931/vat/g';
import { rules as vatIc } from '../rules/en16931/vat/ic';
import { rules as vatO } from '../rules/en16931/vat/o';
import { rules as vatS } from '../rules/en16931/vat/s';
import { rules as vatZ } from '../rules/en16931/vat/z';
import { rules as crConditional } from '../rules/ubl/cr-conditional';
import { rules as dt } from '../rules/ubl/dt';
import { rules as srBespoke } from '../rules/ubl/sr-bespoke';
import { defineRuleset } from './define';

/**
 * Version of the CEN unit-test corpus (`ConnectingEurope/eInvoicing-EN16931` tag
 * `validation-1.3.16`). The rules themselves come from the Schematron embedded in the pinned
 * Peppol release, which declares `SPEC_VERSIONS.cen` (1.3.16).
 */
const CEN_TESTS_VERSION = '1.3.16';

/**
 * Name of the Peppol release the pinned artefacts belong to: `PEPPOL-EN16931-UBL.sch` 3.0.22 calls
 * itself the "2026 October hotfix".
 */
const PEPPOL_RELEASE = '2026-10';

/**
 * The specification versions the built-in rulesets implement.
 *
 * `cen` is the version the EN 16931 Schematron embedded in the Peppol release declares (the copy
 * Peppol validators run); `cenTests` the CEN repository tag that supplies the unit-test corpus.
 *
 * @example
 * ```ts
 * import { SPEC } from '@einvoice-ts/validator';
 *
 * SPEC; // { cen: '1.3.16', cenTests: '1.3.16', peppol: '3.0.22', release: '2026-10' }
 * ```
 */
export const SPEC: Readonly<Record<'cen' | 'cenTests' | 'peppol' | 'release', string>> =
  Object.freeze({
    cen: SPEC_VERSIONS.cen,
    cenTests: CEN_TESTS_VERSION,
    peppol: SPEC_VERSIONS.peppol,
    release: PEPPOL_RELEASE,
  });

/**
 * The EN 16931 rules for UBL: `BR-*` and the bespoke `UBL-*` rules. On its own it is what
 * `validate()` runs for the plain EN 16931 customization id; every other ruleset requires it.
 *
 * @example
 * ```ts
 * import { en16931Ruleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset] });
 * ```
 */
export const en16931Ruleset: Ruleset = defineRuleset({
  id: 'en16931',
  rules: [
    ...coreDocument,
    ...coreParties,
    ...coreLines,
    ...corePayment,
    ...coreAllowances,
    ...co,
    ...cl,
    ...dec,
    ...vatS,
    ...vatZ,
    ...vatE,
    ...vatAe,
    ...vatIc,
    ...vatG,
    ...vatO,
    ...vatAf,
    ...vatAg,
    ...vatB,
    ...srBespoke,
    ...dt,
    ...crConditional,
  ],
  spec: SPEC,
  version: SPEC_VERSIONS.cen,
});
