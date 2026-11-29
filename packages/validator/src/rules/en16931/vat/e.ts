/**
 * EN 16931 VAT category rules for exempt from VAT (`BR-E-*`): exactly one breakdown, seller
 * identifier under any scheme, zero rate and zero tax, an exemption reason required.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: 'exactlyOne',
  code: 'E',
  exemption: 'required',
  identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
  prefix: 'BR-E',
  rate: 'zero',
  taxable: 'exact',
  taxAmount: 'zero',
});
