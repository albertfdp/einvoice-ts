/**
 * The validation entry points: `validate()` returns every issue a ruleset finds in a document,
 * `assertValid()` returns the document or throws.
 *
 * The engine loop is deliberately simple: a lexical pre-pass over the schema first (one fatal
 * `EINV-XSD-LEXICAL` per decimal, boolean or date leaf the XSD would reject), then for each
 * compiled rule, evaluate its `when` gate once, select its context nodes, test each one. A cast
 * of one of the reported values throws a `LexicalError`: from a test, that context node is
 * skipped; from the gate or the context selection, the whole rule is. Either way the Schematron
 * would never have run on such a document. Whatever else a rule throws becomes one fatal
 * `EINV-RULE-ERROR` issue, so a run always completes and a broken rule can never let an invalid
 * document through.
 */
import type {
  CreditNote,
  Document,
  DroppedRoot,
  Invoice,
  Issue,
  ModelPath,
  RulesetInfo,
  UncheckedCreditNote,
  UncheckedDocument,
  UncheckedInvoice,
} from '@einvoice-ts/core';

import { DocumentKindError, isFatal, isWarning, ValidationError } from '@einvoice-ts/core';

import type { RulesetComposition } from '../rulesets/define';
import type { ResolvedHitPath } from './view';

import { resolveRuleset } from '../rulesets/registry';
import { compileRulesets } from './compile';
import { createRuleContext } from './context';
import { failureIssue, ruleErrorIssue } from './issue';
import { lexicalPrePass } from './lexical';
import { normalizeSpace } from './selectors';
import { createDocumentView, resolveHitPath } from './view';

/**
 * Options of {@link validate} and {@link assertValid}.
 *
 * @example
 * ```ts
 * import { parse } from '@einvoice-ts/parser';
 * import { dkRuleset, en16931Ruleset, peppolRuleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] });
 *
 * const parsed = parse(xml);
 * validate(parsed.document, { diagnostics: parsed.diagnostics, dropped: parsed.dropped });
 * ```
 */
export interface ValidateOptions {
  /**
   * The diagnostics `@einvoice-ts/parser` reported for the document, so that rules can account for
   * what the model cannot hold: `PEPPOL-EN16931-R008` reports the parser's `EINV-XML-EMPTY`
   * diagnostics as empty elements next to the ones it finds in the model, one issue per element.
   * Omit for a built document. The diagnostics themselves are not copied into the result, and
   * their paths refer to the document as parsed, before the composition's `normalize` hooks run.
   */
  readonly diagnostics?: readonly Issue[];
  /**
   * The elements `@einvoice-ts/parser` dropped from the document (`ParseResult.dropped`), so that
   * the rules whose context comes from `view.match()` check them too, as the Schematron does, and
   * report at their XPath: `BR-CL-14` on the country of a registration address the Peppol syntax
   * forbids. Omit for a built document. Their parent paths refer to the document as parsed,
   * before the composition's `normalize` hooks run.
   */
  readonly dropped?: readonly DroppedRoot[];
  /**
   * The ruleset constants to run, as an ordered list of layers: later entries modify earlier
   * ones, and a constant must come after what it `requires` (`[en16931Ruleset, peppolRuleset,
   * dkRuleset]`; the reverse throws). When omitted, the registry
   * resolves a composition from the document's `cbc:CustomizationID`: the Peppol BIS Billing
   * 3.0 id, or an id that starts with it, gives `[en16931Ruleset, peppolRuleset]`; the
   * CIUS-ES-FACE 1.0.0 id gives `[en16931Ruleset, esFaceRuleset]`; every other id (missing,
   * unknown, the plain CEN id, another CIUS) gives `[en16931Ruleset]`, so Peppol rules run only
   * for documents that declare Peppol. A default never includes national rules:
   * pass `dkRuleset` explicitly to validate the way the official Peppol validator does for
   * Danish suppliers.
   */
  readonly ruleset?: RulesetComposition;
}

/**
 * How many rules a run evaluated and what it found.
 *
 * The counts come in two units. `evaluated`, `skippedByGate` and `rulesSkippedByLexical` count
 * rules and add up to the ruleset's size; `testsSkippedByLexical` counts rule x context node
 * tests inside the evaluated rules; `fatal` and `warning` count issues.
 *
 * @example
 * ```ts
 * import type { ValidationCounts } from '@einvoice-ts/validator';
 *
 * const ran = (counts: ValidationCounts) => counts.evaluated + counts.skippedByGate;
 * ```
 */
export interface ValidationCounts {
  /**
   * Rules whose gate passed, whose context was selected and whose context nodes were tested, or
   * that crashed in their gate or context selection (reported as `EINV-RULE-ERROR`).
   */
  readonly evaluated: number;
  /** Fatal issues found, the `EINV-XSD-LEXICAL` ones included. */
  readonly fatal: number;
  /**
   * Rules skipped as a whole because their `when` gate or `context` selection cast a value the
   * lexical pre-pass reported. No built-in rule casts there, so only custom rules add to it.
   */
  readonly rulesSkippedByLexical: number;
  /** Rules whose `when` gate returned `false`. */
  readonly skippedByGate: number;
  /**
   * Tests skipped because they cast a value the lexical pre-pass reported: one per context
   * node of an evaluated rule, so a rule with three lines and one bad price counts as
   * evaluated and adds one here.
   */
  readonly testsSkippedByLexical: number;
  /** Warnings found. */
  readonly warning: number;
}

/**
 * The composition a run resolved, plus the customization id it was resolved from.
 *
 * @example
 * ```ts
 * import type { ValidationRulesetInfo } from '@einvoice-ts/validator';
 *
 * const describe = (info: ValidationRulesetInfo) => `${info.id}@${info.version}`;
 * ```
 */
export interface ValidationRulesetInfo extends RulesetInfo {
  /** `normalize-space(cbc:CustomizationID)` of the document, when it has one. */
  readonly customizationId?: string;
}

/** What both outcomes of a run share. */
interface ValidationReport {
  /** How many rules ran and what they found. */
  readonly counts: ValidationCounts;
  /** The fatal issues, in evaluation order. */
  readonly fatal: readonly Issue[];
  /** Every issue, fatal and warning, in evaluation order. */
  readonly issues: readonly Issue[];
  /** The composition that ran. */
  readonly ruleset: ValidationRulesetInfo;
  /** The warnings, in evaluation order. */
  readonly warnings: readonly Issue[];
}

/**
 * The outcome of a run without fatal issues: the document, narrowed to its canonical type.
 *
 * @example
 * ```ts
 * import type { ValidationSuccess } from '@einvoice-ts/validator';
 * ```
 */
export interface ValidationSuccess<D extends Document> extends ValidationReport {
  /** The validated document, with the composition's defaults applied. */
  readonly document: D;
  /** No fatal issue was found (warnings may still be present). */
  readonly ok: true;
}

/**
 * The outcome of a run with at least one fatal issue.
 *
 * @example
 * ```ts
 * import type { ValidationFailure } from '@einvoice-ts/validator';
 * ```
 */
export interface ValidationFailure extends ValidationReport {
  /** Not available: the document did not validate. */
  readonly document: undefined;
  /** At least one fatal issue was found. */
  readonly ok: false;
}

/**
 * What {@link validate} returns; narrow on `ok` to reach the validated document.
 *
 * @example
 * ```ts
 * import { validate } from '@einvoice-ts/validator';
 *
 * const result = validate(parsed.document);
 * if (result.ok) {
 *   result.document.id; // typed as Invoice
 * } else {
 *   result.fatal.map((issue) => issue.id);
 * }
 * ```
 */
export type ValidationResult<D extends Document = Document> =
  | ValidationFailure
  | ValidationSuccess<D>;

/**
 * Whether a value is one of the two document kinds.
 *
 * @param kind - The `kind` discriminant of the document.
 * @returns `true` for `Invoice` or `CreditNote`.
 */
function isDocumentKind(kind: unknown): kind is Document['kind'] {
  return kind === 'Invoice' || kind === 'CreditNote';
}

/**
 * The composition {@link validate} runs for a document: the `ruleset` option when it is given,
 * otherwise the one the registry resolves from `normalize-space(cbc:CustomizationID)` (see
 * `resolveRuleset()`). A caller that needs the composition next to the result - the umbrella's
 * `validateXml()` applies its structural configuration to parser diagnostics - resolves it here
 * and passes it as `ruleset`, so both use the same one.
 *
 * @param document - A parsed or built document.
 * @param options - The `ruleset` option, if any.
 * @returns The composition.
 * @example
 * ```ts
 * import { resolveDocumentRuleset, validate } from '@einvoice-ts/validator';
 *
 * const ruleset = resolveDocumentRuleset(parsed.document);
 * ruleset.map((constant) => constant.id); // ['en16931', 'peppol'] for a Peppol invoice
 * validate(parsed.document, { ruleset });
 * ```
 */
export function resolveDocumentRuleset(
  document: Document | UncheckedDocument,
  options: Pick<ValidateOptions, 'ruleset'> = {},
): RulesetComposition {
  const customizationId = normalizeSpace(document.customizationId);
  return resolveRuleset({
    ...(customizationId === '' ? {} : { customizationId }),
    ...(options.ruleset === undefined ? {} : { ruleset: options.ruleset }),
  });
}

/**
 * Runs a composition of rulesets over a document and reports every issue it finds.
 *
 * Never throws for a document problem: a document missing its `cbc:CustomizationID` still gets
 * its `BR-01` and is validated against `[en16931Ruleset]`. The `ruleset` option lists the
 * constants explicitly; otherwise the registry resolves a composition from the customization
 * id: Peppol rules run only for a document that declares the Peppol BIS Billing 3.0 id (or an
 * id starting with it), CIUS-ES-FACE rules only for one that declares the CIUS-ES-FACE 1.0.0 id,
 * and every other document gets EN 16931 alone. Defaults carry no national rules, so without
 * `dkRuleset` a Danish invoice the official Peppol validator rejects can pass here.
 *
 * @param document - A parsed (`Unchecked*`) or built document.
 * @param options - Which rulesets to run.
 * @returns The outcome; `ok` when no fatal issue was found.
 * @throws {DocumentKindError} When `document.kind` is neither `Invoice` nor `CreditNote`.
 * @throws {RulesetError} When the `ruleset` composition does not compile: a `ruleset` that is not
 *   a list of ruleset constants, an empty list, a constant listed twice, a required constant
 *   missing or listed later, a duplicate rule id, a rule id defined again after an earlier
 *   constant disabled it, a `disable` or `override` that names nothing earlier in the list (a
 *   rule, or a structural id of the base layer) or can match one of the library's own `EINV-`
 *   ids, a `disable` entry that starts with `*` or matches a rule its own constant defines or
 *   replaces, or an `override` that sets `test`, `when` or `context` on a structural id that is
 *   not a rule defined earlier.
 * @example
 * ```ts
 * import { dkRuleset, en16931Ruleset, peppolRuleset, validate } from '@einvoice-ts/validator';
 *
 * const result = validate({ kind: 'Invoice' }); // no customization id: EN 16931 alone
 * result.ok; // false
 * result.fatal.map((issue) => issue.id); // ['BR-01', 'BR-02', ...]
 * result.ruleset.ids; // ['en16931']
 *
 * validate(peppolInvoice).ruleset.ids; // ['en16931', 'peppol'], from its cbc:CustomizationID
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] }); // with the Danish rules
 * ```
 */
export function validate(
  document: Invoice | UncheckedInvoice,
  options?: ValidateOptions,
): ValidationResult<Invoice>;
/**
 * Runs a ruleset over a credit note; see the invoice overload.
 *
 * @param document - A parsed or built credit note.
 * @param options - Which ruleset to run.
 * @returns The outcome, with the document narrowed to `CreditNote` when `ok`.
 */
export function validate(
  document: CreditNote | UncheckedCreditNote,
  options?: ValidateOptions,
): ValidationResult<CreditNote>;
/**
 * Runs a ruleset over a document of either kind; see the invoice overload.
 *
 * @param document - A parsed or built document.
 * @param options - Which ruleset to run.
 * @returns The outcome, with the document narrowed to `Document` when `ok`.
 */
export function validate(
  document: Document | UncheckedDocument,
  options?: ValidateOptions,
): ValidationResult;
/**
 * The implementation behind the overloads.
 *
 * @param document - A parsed or built document.
 * @param options - Which ruleset to run.
 * @returns The outcome.
 */
export function validate(
  document: Document | UncheckedDocument,
  options: ValidateOptions = {},
): ValidationResult {
  const { kind } = document as { readonly kind?: unknown };
  if (!isDocumentKind(kind)) {
    // Stringified before `kind === undefined` narrows it to `{} | null`.
    const found = String(kind);
    throw new DocumentKindError({
      actual: kind === undefined ? 'no `kind`' : found,
      expected: 'Invoice or CreditNote',
    });
  }

  const customizationId = normalizeSpace(document.customizationId);
  const compiled = compileRulesets(resolveDocumentRuleset(document, options));
  const normalized = compiled.normalize === undefined ? document : compiled.normalize(document);
  const view = createDocumentView(normalized, options);
  const ctx = createRuleContext(view, options);
  const resolve = (path: ModelPath): ResolvedHitPath => resolveHitPath(view, path);
  const lexical = lexicalPrePass(normalized, kind);

  const issues: Issue[] = [...lexical.issues];
  let evaluated = 0;
  let skippedByGate = 0;
  let rulesSkippedByLexical = 0;
  let testsSkippedByLexical = 0;
  for (const { definedBy, rule } of compiled.rules) {
    const env = { definedBy, kind, resolve, ruleset: compiled.info };
    let counted = false;
    try {
      if (rule.when !== undefined && !rule.when(ctx)) {
        skippedByGate += 1;
        continue;
      }
      const hits = rule.context(view, ctx);
      evaluated += 1;
      counted = true;
      for (const hit of hits) {
        try {
          const verdict = rule.test(hit.node, ctx, hit);
          if (verdict !== true) {
            issues.push(failureIssue(rule, hit, verdict, env));
          }
        } catch (error) {
          // A cast of a value the pre-pass reported: the XSD would have stopped here, so the
          // test is skipped for this node. Anything else, a lexical error about some other
          // value included, is the rule's own problem.
          if (!lexical.covers(error)) {
            throw error;
          }
          testsSkippedByLexical += 1;
        }
      }
    } catch (error) {
      // The same cast from the gate or the context selection skips the whole rule, which then
      // does not count as evaluated. A rule that crashed there does: it ran, and is reported.
      if (lexical.covers(error)) {
        rulesSkippedByLexical += 1;
        continue;
      }
      if (!counted) {
        evaluated += 1;
      }
      issues.push(ruleErrorIssue(rule, error, env));
    }
  }

  const fatal = issues.filter(isFatal);
  const warnings = issues.filter(isWarning);
  const report: ValidationReport = {
    counts: {
      evaluated,
      fatal: fatal.length,
      rulesSkippedByLexical,
      skippedByGate,
      testsSkippedByLexical,
      warning: warnings.length,
    },
    fatal,
    issues,
    ruleset: { ...compiled.info, ...(customizationId === '' ? {} : { customizationId }) },
    warnings,
  };
  return fatal.length === 0
    ? { ...report, document: normalized as Document, ok: true }
    : { ...report, document: undefined, ok: false };
}

/**
 * Validates a document and returns it, narrowed to its canonical type, or throws.
 *
 * @param document - A parsed (`Unchecked*`) or built document.
 * @param options - Which rulesets to run.
 * @returns The validated document, with the composition's defaults applied.
 * @throws {ValidationError} When a fatal issue is found; carries every issue and the ruleset.
 * @throws {DocumentKindError} When `document.kind` is neither `Invoice` nor `CreditNote`.
 * @throws {RulesetError} When the `ruleset` option is not a list of ruleset constants or its
 *   composition does not compile; see `validate()` for every case.
 * @example
 * ```ts
 * import { assertValid } from '@einvoice-ts/validator';
 *
 * const invoice = assertValid(parsed.document); // Invoice
 * ```
 */
export function assertValid(
  document: Invoice | UncheckedInvoice,
  options?: ValidateOptions,
): Invoice;
/**
 * Validates a credit note and returns it, or throws; see the invoice overload.
 *
 * @param document - A parsed or built credit note.
 * @param options - Which ruleset to run.
 * @returns The validated credit note.
 */
export function assertValid(
  document: CreditNote | UncheckedCreditNote,
  options?: ValidateOptions,
): CreditNote;
/**
 * Validates a document of either kind and returns it, or throws; see the invoice overload.
 *
 * @param document - A parsed or built document.
 * @param options - Which ruleset to run.
 * @returns The validated document.
 */
export function assertValid(
  document: Document | UncheckedDocument,
  options?: ValidateOptions,
): Document;
/**
 * The implementation behind the overloads.
 *
 * @param document - A parsed or built document.
 * @param options - Which ruleset to run.
 * @returns The validated document.
 */
export function assertValid(
  document: Document | UncheckedDocument,
  options?: ValidateOptions,
): Document {
  const result = validate(document, options);
  if (!result.ok) {
    throw new ValidationError(result.issues, result.ruleset);
  }
  return result.document;
}
