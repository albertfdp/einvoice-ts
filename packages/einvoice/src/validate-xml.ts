/**
 * `validateXml()`: the parser's structural diagnostics and the validator's issues about one UBL
 * document, in one result.
 */
import type { Issue } from '@einvoice-ts/core';
import type { ValidateOptions, ValidationResult } from '@einvoice-ts/validator';

import { isFatal, isWarning } from '@einvoice-ts/core';
import { parse } from '@einvoice-ts/parser';
import { compileRulesets, resolveDocumentRuleset, validate } from '@einvoice-ts/validator';

import { withoutReportedEmptyElements } from './diagnostics';
import { withSourceLocations } from './locations';

/**
 * Options of {@link validateXml}: those of `validate()`, without `diagnostics` and `dropped`,
 * which come from parsing the document.
 *
 * @example
 * ```ts
 * import type { ValidateXmlOptions } from 'einvoice-ts';
 * import { dkRuleset, en16931Ruleset, peppolRuleset } from 'einvoice-ts';
 *
 * const danish: ValidateXmlOptions = { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] };
 * ```
 */
export type ValidateXmlOptions = Omit<ValidateOptions, 'diagnostics' | 'dropped'>;

/**
 * What {@link validateXml} returns: a validation result that includes the parser's diagnostics,
 * plus those diagnostics as the parser reported them. Narrow on `ok` to reach the validated
 * document.
 *
 * `issues` holds, in this order: the parser diagnostics that remain once the composition's
 * structural configuration applied and the empty-element reports a validation issue repeats
 * were dropped, in the order the parser reported them; then the issues of `validate()`, in its
 * order (the `EINV-XSD-LEXICAL` ones, then the rules' in composition order). `fatal` and
 * `warnings` keep that order; `counts.fatal`, `counts.warning` and `ok` are computed from them.
 * Each issue carries a `location` in the source wherever {@link validateXml} could place it.
 *
 * @example
 * ```ts
 * import type { XmlValidationResult } from 'einvoice-ts';
 *
 * const report = (result: XmlValidationResult) =>
 *   result.issues.map((issue) => `${issue.severity} ${issue.id} at line ${String(issue.location?.line)}`);
 * ```
 */
export type XmlValidationResult = ValidationResult & {
  /**
   * Every diagnostic of the parse, in the order the parser reported them and exactly as it did:
   * before the composition disables or overrides structural ids, and before the empty-element
   * reports that a validation issue repeats are dropped.
   */
  readonly diagnostics: readonly Issue[];
};

/**
 * Parses a UBL invoice or credit note and validates it, reporting the parser's structural
 * diagnostics and the validator's issues together.
 *
 * The document is parsed; its composition is resolved as `validate()` resolves it
 * (`resolveDocumentRuleset()`), and the document is validated against exactly that composition,
 * with the diagnostics and the elements the parser dropped, so rules that count what the model
 * cannot hold see the parser's reports, and rules see inside an element the Peppol syntax forbids,
 * as the Schematron does (`BR-CL-14` on the country of a seller `cac:RegistrationAddress`).
 * The diagnostics then join the result ahead of the validation issues - the structure is checked
 * first, as in the official pipeline - with two adjustments:
 * - The composition's configuration of structural ids (`UBL-CR-*`, `UBL-SR-*`, `UBL-DT-*`)
 *   applies (`CompiledRuleset.applyStructural`): a disabled id is dropped, an overridden
 *   `severity` or `message` is applied, and a bespoke `UBL-SR`/`UBL-DT` rule's diagnostics take
 *   the compiled rule's. The library's own `EINV-` diagnostics cannot be disabled or overridden.
 * - An `EINV-XML-EMPTY` warning is dropped where `EINV-XSD-LEXICAL` or `PEPPOL-EN16931-R008`
 *   reports the same element, so each empty element is reported once.
 *
 * `issues` lists the remaining diagnostics in parser order, then `validate()`'s issues in its
 * order. `ok`, `fatal`, `warnings` and the counts follow the merged issues, so a fatal diagnostic
 * makes the result not `ok` even when no rule failed, and one overridden to a warning does not.
 * `validate()` never copies the diagnostics into its own issues, so each appears once. The
 * `diagnostics` field keeps them all, unfiltered.
 *
 * Every issue gets a `location`, the line and column in `xml`, wherever the source has an element
 * it names, tried in this order: `data.xpath`, which a rule sets to name the element the issue is
 * about; its `xpath`; its `contextXPath`, so an issue about a missing element points at the
 * element it is missing from. The parser's diagnostics keep the `location` the parser gave them,
 * and an issue none of those XPaths names has none. An element from another namespace written
 * with a UBL prefix (`<cbc:Note xmlns:cbc="urn:x"/>`) shares its XPath with the UBL element of
 * that name, so an issue that names it by XPath locates to the element the model holds.
 *
 * @param xml - The document, as text.
 * @param options - Which rulesets to run; by default, the composition the document's
 *   `cbc:CustomizationID` resolves to, as for `validate()`.
 * @returns The merged result, with the raw parser diagnostics.
 * @throws {XmlSyntaxError} When the document is not well-formed XML, or its elements nest deeper
 *   than 1,000 levels (the document element is the first).
 * @throws {UnsupportedDocumentError} When the document element is neither a UBL Invoice nor a
 *   UBL CreditNote.
 * @throws {RulesetError} When the `ruleset` option is not a list of ruleset constants or its
 *   composition does not compile; see `validate()` for every case.
 * @example
 * ```ts
 * import { defineRuleset, en16931Ruleset, peppolRuleset, validateXml } from 'einvoice-ts';
 *
 * const result = validateXml(xml);
 * if (result.ok) {
 *   result.document.id;
 * } else {
 *   result.fatal.map((issue) => `${issue.id} at ${issue.xpath}: ${issue.message}`);
 * }
 *
 * const noExtensionsWarning = defineRuleset({ id: 'acme', version: '1.0.0', disable: ['UBL-CR-001'] });
 * validateXml(xml, { ruleset: [en16931Ruleset, peppolRuleset, noExtensionsWarning] });
 * ```
 */
export function validateXml(xml: string, options: ValidateXmlOptions = {}): XmlValidationResult {
  const { diagnostics, document, dropped, locate } = parse(xml);
  const ruleset = resolveDocumentRuleset(document, options);
  const validation = validate(document, { ...options, diagnostics, dropped, ruleset });
  const { applyStructural } = compileRulesets(ruleset);
  const merged = withoutReportedEmptyElements(
    diagnostics.flatMap((diagnostic) => applyStructural(diagnostic) ?? []),
    validation.issues,
  );

  const issues = withSourceLocations([...merged, ...validation.issues], locate);
  const fatal = issues.filter(isFatal);
  const warnings = issues.filter(isWarning);
  const report = {
    counts: { ...validation.counts, fatal: fatal.length, warning: warnings.length },
    diagnostics,
    fatal,
    issues,
    ruleset: validation.ruleset,
    warnings,
  };
  return validation.ok && fatal.length === 0
    ? { ...report, document: validation.document, ok: true }
    : { ...report, document: undefined, ok: false };
}
