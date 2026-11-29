/**
 * `defineRuleset()`: the one way to write a ruleset constant, whether it is a built-in one
 * (`en16931Ruleset`, `peppolRuleset`, `dkRuleset`) or a company's own.
 *
 * A ruleset is a frozen, immutable group of rules with metadata. It does nothing on its own:
 * callers compose constants in a list, `validate(doc, { ruleset: [en16931Ruleset,
 * peppolRuleset, acme] })`, and `compileRulesets()` turns the list into the rules the engine
 * runs. There is no inheritance; a constant that builds on another declares it in `requires`.
 */
import type { UncheckedDocument } from '@einvoice-ts/core';

import { RulesetError } from '@einvoice-ts/core';

import type { RuleContext } from '../engine/context';
import type { Rule } from '../engine/rule';

/**
 * What a ruleset may change about a rule of the composition. `when` replaces the rule's own
 * gate; the gate of the ruleset that defined the rule is kept.
 *
 * @example
 * ```ts
 * import type { RuleOverride } from '@einvoice-ts/validator';
 *
 * const softer: RuleOverride = { severity: 'warning' };
 * ```
 */
export type RuleOverride = Partial<
  Pick<Rule, 'context' | 'message' | 'severity' | 'test' | 'when'>
>;

/**
 * The defaults hook of a ruleset: given a document, returns the document to validate.
 *
 * @example
 * ```ts
 * import type { Normalizer } from '@einvoice-ts/validator';
 *
 * const withProfile: Normalizer = (document) => ({ ...document, profileId: document.profileId ?? '...' });
 * ```
 */
export type Normalizer = (document: UncheckedDocument) => UncheckedDocument;

/**
 * What `defineRuleset()` takes.
 *
 * @example
 * ```ts
 * import type { RulesetDefinition } from '@einvoice-ts/validator';
 *
 * const definition: RulesetDefinition = { id: 'acme', requires: [peppolRuleset], version: '1.0.0' };
 * ```
 */
export interface RulesetDefinition {
  /**
   * Rule ids or globs (`BR-CO-*`, `UBL-CR-*`) to remove; they match rules defined by constants
   * earlier in the list and the structural ids (`UBL-CR-*`, `UBL-SR-*`, `UBL-DT-*`) of the base
   * layer that precedes every composition, and each entry must match at least one that is not
   * already disabled. A disabled id is gone for every later constant, and disabling cannot be
   * undone: a later `override` of it throws, and so does a later constant defining the same id
   * again. To replace a rule, list it in `override` instead. An entry that can match one of the
   * library's own `EINV-` ids (`EINV-XML-EMPTY`, `EINV-*`, `E*`) throws: those report data the
   * library could not read or check. A glob that starts with `*` throws, and so does an entry
   * matching a rule this constant itself defines or replaces.
   */
  readonly disable?: readonly string[];
  /** Ruleset id, e.g. `peppol` or `acme`; reported as `definedBy` on the issues of its rules. */
  readonly id: string;
  /** Defaults hook, run before validation; the hooks of a composition run in list order. */
  readonly normalize?: Normalizer;
  /**
   * Patches to rules defined by constants earlier in the list, or to structural ids of the base
   * layer, by id; each must exist there and not be disabled. When two constants patch the same
   * field, the later one in the list wins. Patches apply unconditionally, whatever this
   * constant's `when`, and never remove or replace the gate of the constant that defined the
   * rule. A structural rule that the parser checks takes only `severity` and `message`
   * (`validateXml()` applies them to its diagnostics); `test`, `when` or `context` on one throws,
   * and so does an `EINV-` id.
   */
  readonly override?: Readonly<Record<string, RuleOverride>>;
  /** Rulesets that must appear earlier in every list this one is in. */
  readonly requires?: readonly Ruleset[];
  /**
   * The rules. An id already defined by a constant earlier in the list is an error unless it is
   * also listed in `override`, in which case this rule replaces the earlier one, in the earlier
   * one's position, gated by the earlier constant's `when` AND this one's.
   */
  readonly rules?: readonly Rule[];
  /** The specification versions the ruleset implements, for reports and documentation. */
  readonly spec?: Readonly<Record<string, string>>;
  /** Ruleset version, e.g. `3.0.21`. */
  readonly version: string;
  /**
   * Document-level gate AND-ed into every one of this constant's own `rules`, e.g. the Danish
   * supplier check of `dkRuleset`; a replacement keeps the replaced rule's gate and adds this
   * one. It does not gate `disable` or `override`, which apply unconditionally, and no later
   * `override` removes it: `override.when` replaces only a rule's own `when`, never a ruleset
   * gate.
   *
   * @param ctx - The rule context.
   * @returns Whether the ruleset applies to the document.
   */
  readonly when?: (ctx: RuleContext) => boolean;
}

/**
 * A ruleset constant: the frozen definition, with defaults filled in. Compose constants in a
 * list to validate against them.
 *
 * @example
 * ```ts
 * import { dkRuleset, en16931Ruleset, peppolRuleset, validate } from '@einvoice-ts/validator';
 *
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] });
 * dkRuleset.requires.map((ruleset) => ruleset.id); // ['peppol']
 * ```
 */
export interface Ruleset {
  /** Rule ids or globs to remove from what earlier constants defined. */
  readonly disable: readonly string[];
  /** Ruleset id. */
  readonly id: string;
  /** Defaults hook, when the ruleset has one. */
  readonly normalize?: Normalizer;
  /** Patches to rules earlier constants defined, by id. */
  readonly override: Readonly<Record<string, RuleOverride>>;
  /** Rulesets that must appear earlier in every list this one is in. */
  readonly requires: readonly Ruleset[];
  /** The rules. */
  readonly rules: readonly Rule[];
  /** The specification versions the ruleset implements. */
  readonly spec: Readonly<Record<string, string>>;
  /** Ruleset version. */
  readonly version: string;
  /**
   * Document-level gate of every rule of the ruleset, when it has one.
   *
   * @param ctx - The rule context.
   * @returns Whether the ruleset applies to the document.
   */
  readonly when?: (ctx: RuleContext) => boolean;
}

/**
 * An ordered list of ruleset constants to validate against: layers, where later entries modify
 * earlier ones (as in an ESLint flat config or `Object.assign`). A constant must come after
 * what it `requires`; rules evaluate, and issues are reported, in list order.
 *
 * @example
 * ```ts
 * import type { RulesetComposition } from '@einvoice-ts/validator';
 * import { dkRuleset, en16931Ruleset, peppolRuleset } from '@einvoice-ts/validator';
 *
 * const peppol: RulesetComposition = [en16931Ruleset, peppolRuleset];
 * const danish: RulesetComposition = [en16931Ruleset, peppolRuleset, dkRuleset];
 * ```
 */
export type RulesetComposition = readonly Ruleset[];

/**
 * Defines a ruleset constant.
 *
 * The definition is checked for a rule id that appears twice and frozen; everything that
 * involves other rulesets - `requires`, `disable`, `override`, duplicate ids across constants -
 * is checked when a composition is compiled, that is on the first `validate()` with it or on
 * `registerRuleset()`. See the design's "Rulesets & extension API" for the full semantics.
 *
 * @param definition - The definition.
 * @returns The frozen ruleset.
 * @throws {RulesetError} When a rule id appears twice in `rules`.
 * @example
 * ```ts
 * import { defineRuleset, en16931Ruleset, peppolRuleset, rule, validate } from '@einvoice-ts/validator';
 *
 * const acme = defineRuleset({
 *   id: 'acme',
 *   version: '1.0.0',
 *   requires: [peppolRuleset],
 *   rules: [
 *     rule.custom('ACME-R-001', {
 *       at: 'document',
 *       message: 'A purchase order reference is required.',
 *       severity: 'fatal',
 *       test: (document) => document.orderReference?.id !== undefined,
 *     }),
 *   ],
 *   disable: ['PEPPOL-EN16931-R003'],
 *   override: { 'BR-52': { severity: 'warning' } },
 * });
 *
 * validate(invoice, { ruleset: [en16931Ruleset, peppolRuleset, acme] });
 * ```
 */
export function defineRuleset(definition: RulesetDefinition): Ruleset {
  const rules = definition.rules ?? [];
  const seen = new Set<string>();
  for (const { id } of rules) {
    if (seen.has(id)) {
      throw new RulesetError(
        `Rule \`${id}\` appears twice in ruleset \`${definition.id}\`.`,
        definition.id,
      );
    }
    seen.add(id);
  }
  return Object.freeze({
    disable: Object.freeze([...(definition.disable ?? [])]),
    id: definition.id,
    ...(definition.normalize === undefined ? {} : { normalize: definition.normalize }),
    override: Object.freeze({ ...definition.override }),
    requires: Object.freeze([...(definition.requires ?? [])]),
    rules: Object.freeze([...rules]),
    spec: Object.freeze({ ...definition.spec }),
    version: definition.version,
    ...(definition.when === undefined ? {} : { when: definition.when }),
  });
}
