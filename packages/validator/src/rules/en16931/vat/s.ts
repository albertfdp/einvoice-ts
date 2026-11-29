/**
 * EN 16931 VAT category rules for standard rated (`BR-S-*`).
 *
 * The family's own readings: `BR-S-01` counts sources and breakdowns under any tax scheme;
 * `BR-S-02` is satisfied by the absence of `S` lines under *any* scheme, so an `S` line under
 * another scheme fails it whatever the seller carries; `BR-S-08` requires a line or an
 * allowance/charge at the breakdown rate.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: { scheme: 'any', subtotal: { scheme: 'any' } },
  code: 'S',
  exemption: 'forbidden',
  identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
  prefix: 'BR-S',
  rate: 'positive',
  taxable: 'perRateWithSource',
  taxAmount: 'computed',
  triggers: { line: { unless: { scheme: 'any' } } },
});
