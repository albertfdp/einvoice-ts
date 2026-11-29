/**
 * The representation of one validation rule and the two constructors that build them.
 *
 * A rule is data plus two functions: `context` selects the nodes it applies to (the Schematron
 * `<rule context>`), `test` judges one of them (the `<assert test>`). There is no XPath engine at
 * runtime; selectors are TypeScript over the document model, memoized by the document view.
 *
 * `rule(id, ...)` builds a specification rule: its severity, message, family and business terms
 * come verbatim from the generated spec table, so an implementation can carry logic only.
 * `rule.custom(id, ...)` is the one constructor that accepts inline metadata, for rules of a
 * company or country CIUS; it refuses ids that belong to the specification and ids starting with
 * the library's reserved `EINV-` prefix.
 */
import type { DocumentPaths, ModelPath, Severity } from '@einvoice-ts/core';

import type { SpecRuleId } from '../generated/spec-messages.generated';
import type { RuleContext } from './context';
import type { DocumentView } from './view';

import { SPEC_RULES } from '../generated/spec-messages.generated';

/**
 * What a rule's `test` returns: `true` passes, `false` fails at the context node, and an object
 * fails with a refinement - `at` is a model path *relative to the context node* that points at
 * the offending element, `data` carries the values that explain the failure.
 *
 * @example
 * ```ts
 * import type { Verdict } from '@einvoice-ts/validator';
 *
 * const verdict: Verdict = { at: ['payableAmount'], data: { actual: '99.00', expected: '100.00' } };
 * ```
 */
export type Verdict =
  | boolean
  | { readonly at?: ModelPath; readonly data?: Readonly<Record<string, string>> };

/**
 * One node a rule's `context` selected: the node, where it is, and (when it is not the root)
 * the aggregate that contains it.
 *
 * @example
 * ```ts
 * import type { Hit, UncheckedTaxSubtotal } from '@einvoice-ts/validator';
 *
 * const hit: Hit<UncheckedTaxSubtotal> = {
 *   node: subtotal,
 *   parent: taxTotal,
 *   path: ['taxTotal', 0, 'taxSubtotal', 0],
 * };
 * ```
 */
export interface Hit<N = unknown, P = unknown> {
  /** The selected node. */
  readonly node: N;
  /** The aggregate the node sits in, when the node is not the document root. */
  readonly parent?: P;
  /**
   * Model path of the node, from the document root. A node `view.match()` found in an element
   * the parser dropped has no model path: its path starts with its XPath instead
   * (`['/ubl:Invoice/cac:Signature/cbc:ID']`), and model steps after it name its children and
   * attributes, so `[...hit.path, 'currencyId']` still names its `@currencyID`. `ctx.xpath()`
   * and the issues resolve both kinds.
   */
  readonly path: ModelPath;
  /**
   * XPath of the node, when its model path cannot name it: an element the parser dropped, whose
   * path is the one the model would have given it. The issue's `xpath` and `contextXPath` use it.
   */
  readonly xpath?: string;
}

/**
 * A compiled validation rule: the specification's metadata and the logic that evaluates it.
 *
 * `when` is a document-level gate evaluated once per document; `context` selects the nodes;
 * `test` judges each one. The engine catches anything they throw and reports it as a fatal
 * `EINV-RULE-ERROR` issue, so a rule can never abort a validation run.
 *
 * @example
 * ```ts
 * import type { Rule } from '@einvoice-ts/validator';
 *
 * const ids = (rules: readonly Rule[]) => rules.map((rule) => rule.id);
 * ```
 */
export interface Rule<N = unknown> {
  /** Business terms (`BT-*`) the rule is about. */
  readonly bt: readonly string[];
  /**
   * The nodes the rule applies to, with their model paths.
   *
   * @param view - The document view, whose selectors are memoized.
   * @param ctx - The rule context.
   * @returns The hits, in document order.
   */
  context(view: DocumentView, ctx: RuleContext): readonly Hit<N>[];
  /** Documentation page of the rule, when it has one. */
  readonly docsUrl?: string;
  /** Rule family, e.g. `BR-CO`, `PEPPOL-EN16931-R` or `national:DK`; `custom` by default. */
  readonly family: string;
  /** Rule id, e.g. `BR-CO-10`. */
  readonly id: string;
  /** Message reported on failure, verbatim from the specification for spec rules. */
  readonly message: string;
  /** Whether a failure makes the document invalid. */
  readonly severity: Severity;
  /**
   * Judges one selected node.
   *
   * @param node - The node.
   * @param ctx - The rule context.
   * @param hit - The node together with its path and parent.
   * @returns The verdict.
   */
  test(node: N, ctx: RuleContext, hit: Hit<N>): Verdict;
  /**
   * Document-level gate, evaluated once: when it returns `false` the rule is skipped.
   *
   * @param ctx - The rule context.
   * @returns Whether the rule applies to the document.
   */
  readonly when?: (ctx: RuleContext) => boolean;
}

/** The logic part of a rule definition. */
interface RuleLogic<N> {
  /** Judges one selected node; see {@link Rule.test}. */
  readonly test: (node: N, ctx: RuleContext, hit: Hit<N>) => Verdict;
  /** Document-level gate, evaluated once; see {@link Rule.when}. */
  readonly when?: (ctx: RuleContext) => boolean;
}

/**
 * A rule definition whose context is a selector function.
 *
 * @example
 * ```ts
 * import type { ContextRuleDefinition, UncheckedTaxSubtotal } from '@einvoice-ts/validator';
 *
 * const definition: ContextRuleDefinition<UncheckedTaxSubtotal> = {
 *   context: (view) => view.taxSubtotals(),
 *   test: (subtotal, ctx) => ctx.dec(subtotal.taxAmount) !== null,
 * };
 * ```
 */
export interface ContextRuleDefinition<N> extends RuleLogic<N> {
  /** Not used with a `context` selector. */
  readonly at?: undefined;
  /** Selects the nodes the rule applies to; see {@link Rule.context}. */
  readonly context: (view: DocumentView, ctx: RuleContext) => readonly Hit<N>[];
}

/**
 * A rule definition anchored at a `DocumentPaths` key: the common case of a Schematron context
 * that is a plain element path. The node type follows from the key.
 *
 * @example
 * ```ts
 * import type { AtRuleDefinition } from '@einvoice-ts/validator';
 *
 * const definition: AtRuleDefinition<'legalMonetaryTotal'> = {
 *   at: 'legalMonetaryTotal',
 *   test: (total) => total.payableAmount !== undefined,
 * };
 * ```
 */
export interface AtRuleDefinition<K extends keyof DocumentPaths> extends RuleLogic<
  DocumentPaths[K]
> {
  /** The aggregate the rule applies to, as a `DocumentPaths` key. */
  readonly at: K;
  /** Not used with `at`. */
  readonly context?: undefined;
}

/**
 * The metadata a custom rule supplies inline; a specification rule reads it from the spec table.
 *
 * @example
 * ```ts
 * import type { CustomRuleMetadata } from '@einvoice-ts/validator';
 *
 * const metadata: CustomRuleMetadata = { message: 'A PO number is required.', severity: 'fatal' };
 * ```
 */
export interface CustomRuleMetadata {
  /** Business terms the rule is about; none by default. */
  readonly bt?: readonly string[];
  /** Documentation page of the rule. */
  readonly docsUrl?: string;
  /** Rule family; `custom` by default. */
  readonly family?: string;
  /** Message reported on failure. */
  readonly message: string;
  /** Whether a failure makes the document invalid. */
  readonly severity: Severity;
}

/**
 * The two rule constructors: `rule(id, definition)` for specification rules and
 * `rule.custom(id, definition)` for rules with inline metadata.
 *
 * @example
 * ```ts
 * import type { RuleFactory } from '@einvoice-ts/validator';
 *
 * const build = (factory: RuleFactory) => factory('BR-02', { at: 'document', test: (d) => d.id !== undefined });
 * ```
 */
export interface RuleFactory {
  /**
   * Builds a specification rule anchored at a `DocumentPaths` key.
   *
   * @param id - A rule id of the pinned specification.
   * @param definition - The gate, anchor and test.
   * @returns The rule.
   */
  <K extends keyof DocumentPaths>(
    id: SpecRuleId,
    definition: AtRuleDefinition<K>,
  ): Rule<DocumentPaths[K]>;
  /**
   * Builds a specification rule with a selector function as context.
   *
   * @param id - A rule id of the pinned specification.
   * @param definition - The gate, selector and test.
   * @returns The rule.
   */
  <N>(id: SpecRuleId, definition: ContextRuleDefinition<N>): Rule<N>;
  /** Builds a rule with inline metadata; the id must not belong to the specification. */
  readonly custom: {
    /**
     * Builds a custom rule anchored at a `DocumentPaths` key.
     *
     * @param id - The rule id.
     * @param definition - The metadata, gate, anchor and test.
     * @returns The rule.
     */
    <K extends keyof DocumentPaths>(
      id: string,
      definition: AtRuleDefinition<K> & CustomRuleMetadata,
    ): Rule<DocumentPaths[K]>;
    /**
     * Builds a custom rule with a selector function as context.
     *
     * @param id - The rule id.
     * @param definition - The metadata, gate, selector and test.
     * @returns The rule.
     */
    <N>(id: string, definition: ContextRuleDefinition<N> & CustomRuleMetadata): Rule<N>;
  };
}

/** Either shape of definition, once the generics have been erased. */
interface AnyDefinition extends RuleLogic<unknown> {
  readonly at?: string | undefined;
  readonly context?: ((view: DocumentView, ctx: RuleContext) => readonly Hit[]) | undefined;
}

/** The metadata of a rule, once resolved. */
type Metadata = Omit<Rule, 'context' | 'test' | 'when'>;

/** Ids of the structural rules the parser reports; reserved even where no such id exists. */
const STRUCTURAL_ID = /^UBL-(CR|SR|DT)-/;

/**
 * Whether an id is a rule of the pinned specification that the validator implements.
 *
 * @param id - Rule id.
 * @returns `true` when the spec table has it.
 */
function isSpecRuleId(id: string): id is SpecRuleId {
  return Object.hasOwn(SPEC_RULES, id);
}

/**
 * Assembles a frozen rule from its metadata and definition.
 *
 * @param metadata - The resolved metadata.
 * @param definition - The gate, context and test.
 * @returns The rule.
 * @throws {TypeError} When the definition has neither `at` nor `context`.
 */
function assemble(metadata: Metadata, definition: AnyDefinition): Rule {
  const { at, context, test, when } = definition;
  const select = at === undefined ? context : (view: DocumentView) => view.select(at);
  if (select === undefined) {
    throw new TypeError(`Rule \`${metadata.id}\` needs either \`at\` or \`context\`.`);
  }
  return Object.freeze({
    ...metadata,
    ...(when === undefined ? {} : { when }),
    context: select,
    test,
  });
}

/**
 * Builds a specification rule.
 *
 * @param id - A rule id of the pinned specification.
 * @param definition - The gate, context and test.
 * @returns The rule.
 * @throws {RangeError} When the id is not a rule the validator implements.
 */
function specRule(id: string, definition: AnyDefinition): Rule {
  if (!isSpecRuleId(id)) {
    throw new RangeError(
      `Unknown rule id \`${id}\`: not a rule of the pinned specification that the validator implements. Custom rules are built with rule.custom().`,
    );
  }
  const spec = SPEC_RULES[id];
  return assemble(
    {
      bt: spec.bt,
      docsUrl: spec.docsUrl,
      family: spec.family,
      id,
      message: spec.message,
      severity: spec.severity,
    },
    definition,
  );
}

/**
 * Builds a custom rule.
 *
 * @param id - The rule id.
 * @param definition - The metadata, gate, context and test.
 * @returns The rule.
 * @throws {RangeError} When the id belongs to the specification, or starts with the library's
 *   reserved `EINV-` prefix.
 */
function customRule(id: string, definition: AnyDefinition & CustomRuleMetadata): Rule {
  if (id.startsWith('EINV-')) {
    throw new RangeError(
      `Rule id \`${id}\` starts with \`EINV-\`, which is reserved for the library's own ids; give a custom rule another prefix.`,
    );
  }
  if (isSpecRuleId(id) || STRUCTURAL_ID.test(id)) {
    throw new RangeError(
      `Rule id \`${id}\` belongs to the pinned specification and cannot be redefined with rule.custom(); use rule() or a ruleset override.`,
    );
  }
  return assemble(
    {
      bt: definition.bt ?? [],
      ...(definition.docsUrl === undefined ? {} : { docsUrl: definition.docsUrl }),
      family: definition.family ?? 'custom',
      id,
      message: definition.message,
      severity: definition.severity,
    },
    definition,
  );
}

/**
 * Builds a validation rule.
 *
 * `rule(id, definition)` looks the id up in the generated spec table and takes severity,
 * message, family, business terms and documentation URL from there; an unknown id throws when the
 * module defining the rule loads, never at validation time. `rule.custom(id, definition)` takes
 * the metadata inline and refuses ids of the specification and the library's reserved `EINV-`
 * prefix.
 *
 * The `at` form anchors the rule at a `DocumentPaths` key; the `context` form takes a selector
 * over the document view.
 *
 * @example
 * ```ts
 * import { rule } from '@einvoice-ts/validator';
 *
 * const br01 = rule('BR-01', {
 *   at: 'document',
 *   test: (document, ctx) =>
 *     ctx.normSpace(document.customizationId) !== '' || { at: ['customizationId'] },
 * });
 *
 * const poNumber = rule.custom('ACME-R-001', {
 *   at: 'document',
 *   message: 'A purchase order reference is required.',
 *   severity: 'fatal',
 *   test: (document) => document.orderReference?.id !== undefined,
 * });
 * ```
 * @throws {RangeError} `rule()` when the id is not in the spec table; `rule.custom()` when it is,
 *   or when it starts with `EINV-`.
 */
export const rule: RuleFactory = Object.assign(
  (id: string, definition: AnyDefinition): Rule => specRule(id, definition),
  {
    custom: (id: string, definition: AnyDefinition & CustomRuleMetadata): Rule =>
      customRule(id, definition),
  },
) as RuleFactory;
