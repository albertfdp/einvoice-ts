/**
 * `@einvoice-ts/parser`: namespace-aware, schema-driven parsing of Peppol BIS Billing 3.0 UBL
 * documents into the `Unchecked*` model of `@einvoice-ts/core`, with the structural diagnostics the
 * EN 16931 UBL syntax rules describe.
 *
 * The three entry points and the generated structural tables are the whole public surface; the
 * namespace stack, the locator and the table matchers are implementation details of the walk.
 *
 * @module
 */

export type {
  UblCrAttributeRule,
  UblCrRule,
  UblCrSpecial,
  UblDtAttributeRule,
  UblRuleInfo,
  UblSrRule,
  UblSrSpecial,
} from './generated/structural.generated';
export {
  UBL_CR_ATTRIBUTE_TABLE,
  UBL_CR_TABLE,
  UBL_DT_ATTRIBUTE_TABLE,
  UBL_DT_BESPOKE_IDS,
  UBL_RULE_TABLE,
  UBL_SR_BESPOKE_IDS,
  UBL_SR_TABLE,
} from './generated/structural.generated';
export type { ParseResult } from './parse';
export { parse, parseCreditNote, parseInvoice } from './parse';

/**
 * The npm name of this package.
 *
 * @example
 * ```ts
 * import { PACKAGE_NAME } from '@einvoice-ts/parser';
 *
 * console.log(PACKAGE_NAME); // '@einvoice-ts/parser'
 * ```
 */
export const PACKAGE_NAME = '@einvoice-ts/parser' as const;
