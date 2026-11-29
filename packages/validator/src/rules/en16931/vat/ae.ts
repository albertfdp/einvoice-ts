/**
 * EN 16931 VAT category rules for reverse charge (`BR-AE-*`): exactly one breakdown, a seller
 * identifier (any scheme, or the tax representative's VAT one) *and* a buyer VAT or legal
 * registration identifier, zero rate and zero tax, an exemption reason required.
 */
import type { Rule } from '../../../engine/rule';

import { vatRules } from './template';

/** The rules of this family. */
export const rules: readonly Rule[] = vatRules({
  breakdown: 'exactlyOne',
  code: 'AE',
  exemption: 'required',
  identifiers: (ids) =>
    (ids.supplierAny || ids.taxRepresentativeVat) && (ids.customerVat || ids.customerLegal),
  prefix: 'BR-AE',
  rate: 'zero',
  taxable: 'exact',
  taxAmount: 'zero',
});
