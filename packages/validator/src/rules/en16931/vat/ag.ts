/**
 * EN 16931 VAT category rules for Ceuta and Melilla tax on production, services and imports
 * (`BR-AG-*`, category `M`): at least one breakdown, seller identifier under any scheme,
 * non-negative rate, tax within one of taxable times rate, no exemption reason.
 *
 * The family's own reading: `BR-AG-01` looks for the breakdown with a plain `cbc:ID = 'M'`
 * under the `VAT` scheme.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: { scheme: 'vatNorm', subtotal: { id: 'exact', scheme: 'vatNorm' } },
  code: 'M',
  exemption: 'forbidden',
  identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
  prefix: 'BR-AG',
  rate: 'nonNegative',
  taxable: 'perRate',
  taxAmount: 'computed',
});
