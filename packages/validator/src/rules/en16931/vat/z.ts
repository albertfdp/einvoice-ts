/**
 * EN 16931 VAT category rules for zero rated (`BR-Z-*`): exactly one breakdown, seller
 * identifier under any scheme, zero rate and zero tax, no exemption reason.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: 'exactlyOne',
  code: 'Z',
  exemption: 'forbidden',
  identifiers: (ids) => ids.supplierAny || ids.taxRepresentativeVat,
  prefix: 'BR-Z',
  rate: 'zero',
  taxable: 'exact',
  taxAmount: 'zero',
});
