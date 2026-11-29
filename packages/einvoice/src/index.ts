/**
 * `einvoice-ts`: everything `@einvoice-ts/core`, `@einvoice-ts/parser`,
 * `@einvoice-ts/serializer` and `@einvoice-ts/validator` export, plus `validateXml()`, which parses
 * and validates a UBL document in one call. The code lists and the runtime schema are the
 * `./codelists` and `./schema` subpaths, as in `@einvoice-ts/core`.
 *
 * The packages share one public name: each exports a `PACKAGE_NAME`, and so does the umbrella.
 * Core and serializer are re-exported whole, and the umbrella's own `PACKAGE_NAME` declaration
 * takes precedence over theirs; parser and validator name what they re-export. Either way
 * `PACKAGE_NAME` is the umbrella's own and no name is ambiguous. `test/public-names.test.ts`
 * fails when a package gains a public name that is not re-exported here, or when a name stops
 * reaching its original declaration.
 */

export type { ValidateXmlOptions, XmlValidationResult } from './validate-xml';
export { validateXml } from './validate-xml';
// eslint-disable-next-line import-x/export -- core's PACKAGE_NAME is shadowed by the umbrella's own
export * from '@einvoice-ts/core';
export type {
  ParseResult,
  UblCrAttributeRule,
  UblCrRule,
  UblCrSpecial,
  UblDtAttributeRule,
  UblRuleInfo,
  UblSrRule,
  UblSrSpecial,
} from '@einvoice-ts/parser';
export {
  parse,
  parseCreditNote,
  parseInvoice,
  UBL_CR_ATTRIBUTE_TABLE,
  UBL_CR_TABLE,
  UBL_DT_ATTRIBUTE_TABLE,
  UBL_DT_BESPOKE_IDS,
  UBL_RULE_TABLE,
  UBL_SR_BESPOKE_IDS,
  UBL_SR_TABLE,
} from '@einvoice-ts/parser';
// eslint-disable-next-line import-x/export -- serializer's PACKAGE_NAME is shadowed by the umbrella's own
export * from '@einvoice-ts/serializer';
export type {
  AllowanceChargeSelection,
  AllowanceOrCharge,
  AmountLeaf,
  AtRuleDefinition,
  AttributeLeaf,
  ChargeIndicatorSemantics,
  CompiledRule,
  CompiledRuleset,
  ContextRuleDefinition,
  CountryContext,
  CustomRuleMetadata,
  DocumentView,
  EmptyElement,
  FailureRefinement,
  Hit,
  IdentifierChecks,
  IssueEnvironment,
  LexicalSpace,
  Normalizer,
  Parties,
  Profile,
  Rule,
  RuleContext,
  RuleFactory,
  RuleOverride,
  Ruleset,
  RulesetComposition,
  RulesetDefinition,
  RulesetRegistration,
  SpecCodeListId,
  SpecRule,
  SpecRuleFamily,
  SpecRuleId,
  UncheckedLine,
  ValidateOptions,
  ValidationCounts,
  ValidationFailure,
  ValidationResult,
  ValidationRulesetInfo,
  ValidationSuccess,
  VatCategoryIndex,
  VatSchemeMatch,
  Verdict,
  WithTaxScheme,
} from '@einvoice-ts/validator';
export {
  assertValid,
  chargeIndicatorKind,
  compileRulesets,
  createDocumentView,
  createRuleContext,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  failureIssue,
  identifiers,
  LexicalError,
  normalizeSpace,
  peppolRuleset,
  registeredRulesets,
  registerRuleset,
  resolveDocumentRuleset,
  resolveRuleset,
  rule,
  RULE_ERROR_ID,
  ruleErrorIssue,
  selectPath,
  SPEC,
  taxSchemeIsVatExact,
  taxSchemeIsVatNorm,
  validate,
  XSD_LEXICAL_ID,
} from '@einvoice-ts/validator';

/**
 * The npm name of this package.
 *
 * @example
 * ```ts
 * import { PACKAGE_NAME } from 'einvoice-ts';
 *
 * console.log(PACKAGE_NAME); // 'einvoice-ts'
 * ```
 */
// eslint-disable-next-line import-x/export -- a local export shadows the star re-exports' PACKAGE_NAME
export const PACKAGE_NAME = 'einvoice-ts' as const;
