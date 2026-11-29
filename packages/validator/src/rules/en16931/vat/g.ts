/**
 * EN 16931 VAT category rules for export outside the EU (`BR-G-*`): exactly one breakdown, a
 * seller *VAT* identifier (or the tax representative's), zero rate and zero tax, an exemption
 * reason required.
 *
 * The family's own reading: `BR-G-03` and `BR-G-04` trigger on a `G` allowance or charge under
 * any tax scheme but are satisfied by the absence of one under the `VAT` scheme.
 */
import type { Rule } from '../../../engine/rule';

import { ANY_SCHEME, VAT_NORM, vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: 'exactlyOne',
  code: 'G',
  exemption: 'required',
  identifiers: (ids) => ids.supplierVat || ids.taxRepresentativeVat,
  prefix: 'BR-G',
  rate: 'zero',
  taxable: 'exact',
  taxAmount: 'zero',
  triggers: {
    allowance: { match: ANY_SCHEME, unless: VAT_NORM },
    charge: { match: ANY_SCHEME, unless: VAT_NORM },
  },
});
