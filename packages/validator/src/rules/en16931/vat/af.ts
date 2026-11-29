/**
 * EN 16931 VAT category rules for Canary Islands general indirect tax (`BR-AF-*`, category
 * `L`): at least one breakdown, seller identifier under any scheme, non-negative rate, tax
 * within one of taxable times rate, no exemption reason.
 *
 * The family's own readings: `BR-AF-01` looks for the breakdown with a plain `cbc:ID = 'L'`
 * under any scheme; `BR-AF-04` is satisfied by the absence of a charge with a plain
 * `cbc:ID = 'L'` under the `VAT` scheme.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: { scheme: 'vatNorm', subtotal: { id: 'exact', scheme: 'any' } },
  code: 'L',
  exemption: 'forbidden',
  identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
  prefix: 'BR-AF',
  rate: 'nonNegative',
  taxable: 'perRate',
  taxAmount: 'computed',
  triggers: { charge: { unless: { id: 'exact', scheme: 'vatNorm' } } },
});
