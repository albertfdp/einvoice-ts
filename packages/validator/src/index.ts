/**
 * `@einvoice-ts/validator`: the rule engine, the `rule()` / `defineRuleset()` extension API and
 * the `en16931Ruleset`, `peppolRuleset`, `dkRuleset`, `esFaceRuleset` and `esFaceLenientRuleset`
 * constants, composed as a list, for validating invoices and credit notes.
 *
 * Validating an in-memory model never pulls in an XML parser: the package depends on
 * `@einvoice-ts/core` only.
 */
export type { CompiledRule, CompiledRuleset } from './engine/compile';
export { compileRulesets } from './engine/compile';
export type {
  CountryContext,
  FailureRefinement,
  IdentifierChecks,
  Profile,
  RuleContext,
} from './engine/context';
export { createRuleContext } from './engine/context';
export type { IssueEnvironment } from './engine/issue';
export { failureIssue, RULE_ERROR_ID, ruleErrorIssue } from './engine/issue';
export type { LexicalSpace } from './engine/issue';
export { LexicalError, XSD_LEXICAL_ID } from './engine/issue';
export type {
  AtRuleDefinition,
  ContextRuleDefinition,
  CustomRuleMetadata,
  Hit,
  Rule,
  RuleFactory,
  Verdict,
} from './engine/rule';
export { rule } from './engine/rule';
export type {
  AllowanceOrCharge,
  ChargeIndicatorSemantics,
  WithTaxScheme,
} from './engine/selectors';
export {
  chargeIndicatorKind,
  normalizeSpace,
  selectPath,
  taxSchemeIsVatExact,
  taxSchemeIsVatNorm,
} from './engine/selectors';
export type {
  ValidateOptions,
  ValidationCounts,
  ValidationFailure,
  ValidationResult,
  ValidationRulesetInfo,
  ValidationSuccess,
} from './engine/validate';
export { assertValid, resolveDocumentRuleset, validate } from './engine/validate';
export type {
  AllowanceChargeSelection,
  AmountLeaf,
  AttributeLeaf,
  DocumentView,
  EmptyElement,
  Parties,
  UncheckedLine,
  VatCategoryIndex,
  VatSchemeMatch,
} from './engine/view';
export { createDocumentView } from './engine/view';
export type { SpecCodeListId } from './generated/codelists.generated';
export type { SpecRule, SpecRuleFamily, SpecRuleId } from './generated/spec-messages.generated';
export * as identifiers from './identifiers';
export type {
  Normalizer,
  RuleOverride,
  Ruleset,
  RulesetComposition,
  RulesetDefinition,
} from './rulesets/define';
export { defineRuleset } from './rulesets/define';
export { dkRuleset } from './rulesets/dk';
export { en16931Ruleset, SPEC } from './rulesets/en16931';
export { esFaceLenientRuleset, esFaceRuleset } from './rulesets/es-face';
export { peppolRuleset } from './rulesets/peppol';
export type { RulesetRegistration } from './rulesets/registry';
export { registeredRulesets, registerRuleset, resolveRuleset } from './rulesets/registry';

/**
 * The npm name of this package.
 *
 * @example
 * ```ts
 * import { PACKAGE_NAME } from '@einvoice-ts/validator';
 *
 * console.log(PACKAGE_NAME); // '@einvoice-ts/validator'
 * ```
 */
export const PACKAGE_NAME = '@einvoice-ts/validator' as const;
