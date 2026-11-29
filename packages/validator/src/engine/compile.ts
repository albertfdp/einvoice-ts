/**
 * Compiles a composition of ruleset constants into the flat, frozen list of rules the engine
 * runs.
 *
 * A composition is an ordered list of layers: later entries modify earlier ones, as in an
 * ESLint flat config or `Object.assign`. Each constant is applied in turn - its `rules` are
 * added (a rule id already defined earlier is an error unless the constant lists it in
 * `override`, in which case its rule replaces the earlier one in place), then its `disable`
 * removes rules defined earlier, then its `override` patches rules defined earlier. A constant's
 * `when` gate is AND-ed into each of its own rules; patches apply unconditionally and never
 * touch a gate. `requires` means "must appear earlier in the list". Every mistake a composition
 * can make - a wrong order, a missing requirement, a duplicate, a `disable` or `override` that
 * names nothing earlier - is a `RulesetError`, not a silent merge. The result is cached per
 * composition (by identity of its members, in list order) and frozen.
 *
 * Under every composition lies a base layer: the structural rules of the UBL syntax binding
 * (`UBL-CR-*`, `UBL-SR-*`, `UBL-DT-*`), most of which `@einvoice-ts/parser` checks. Their ids count
 * as defined before the first constant, so `disable` and `override` may name them; an `override`
 * of one the parser checks may change only its `severity` and `message`. The library's own
 * `EINV-` ids report data it could not read or check, and no composition may name them.
 */
import type { Issue, RulesetInfo, UncheckedDocument } from '@einvoice-ts/core';

import { RulesetError } from '@einvoice-ts/core';

import type { Normalizer, RuleOverride, Ruleset, RulesetComposition } from '../rulesets/define';
import type { RuleContext } from './context';
import type { Rule } from './rule';

import { SPEC_RULES } from '../generated/spec-messages.generated';
import { STRUCTURAL_RULES } from '../generated/structural-messages.generated';

/**
 * One rule of a compiled composition and who defined it.
 *
 * @example
 * ```ts
 * import type { CompiledRule } from '@einvoice-ts/validator';
 *
 * const ids = (compiled: readonly CompiledRule[]) => compiled.map((entry) => entry.rule.id);
 * ```
 */
export interface CompiledRule {
  /** Id of the ruleset the rule came from (the replacing one, for a replaced rule). */
  readonly definedBy: string;
  /** The rule, with the ruleset gate and any override applied. */
  readonly rule: Rule;
}

/**
 * A compiled composition: the rules in evaluation order, the composed defaults hook, the
 * resolved configuration of the structural rules and what the issues report as `ruleset`.
 *
 * @example
 * ```ts
 * import type { CompiledRuleset } from '@einvoice-ts/validator';
 *
 * const size = (compiled: CompiledRuleset) => compiled.rules.length;
 * ```
 */
export interface CompiledRuleset {
  /**
   * Applies the composition's configuration of structural rule ids (`UBL-CR-*`, `UBL-SR-*`,
   * `UBL-DT-*`) to an issue, typically a diagnostic of `@einvoice-ts/parser`. `validate()` reports
   * no parser diagnostics, so it never calls this; the umbrella's `validateXml()` does, for the
   * diagnostics it merges into its result.
   *
   * @param issue - The issue.
   * @returns `undefined` when a constant disabled the issue's structural id. For a structural id
   *   that is also a rule of the composition (a bespoke `UBL-SR` or `UBL-DT` rule), the issue
   *   with that compiled rule's final `severity` and `message`, after every replacement and
   *   override. For any other structural id, the issue with the `severity` and `message` the
   *   constants' overrides set, the later one winning per field. The issue itself when nothing
   *   changes, for an id that is not structural included.
   */
  readonly applyStructural: (issue: Issue) => Issue | undefined;
  /** The composed ids and versions, in list order. */
  readonly info: RulesetInfo;
  /** The defaults hooks of the composition, run in list order; `undefined` when there is none. */
  readonly normalize: Normalizer | undefined;
  /** The rules, in evaluation order: list order, then rule order within each constant. */
  readonly rules: readonly CompiledRule[];
}

/** A document-level gate. */
type Gate = (ctx: RuleContext) => boolean;

/** A rule before its ruleset gate is applied, with the constant that defined it and that gate. */
interface Entry {
  readonly gate: Gate | undefined;
  readonly owner: Ruleset;
  readonly rule: Rule;
}

/** What an `override` may change about a structural rule the parser checks. */
type StructuralPatch = Pick<RuleOverride, 'message' | 'severity'>;

/** One level of the cache: the compiled result for the path so far and the next members. */
interface CacheNode {
  compiled?: CompiledRuleset;
  readonly next: WeakMap<Ruleset, CacheNode>;
}

/** The state of a composition being compiled. */
interface Layers {
  /** The ids disabled so far, rule and structural ones, with the constant that disabled each. */
  readonly disabled: Map<string, Ruleset>;
  /** The rules so far, by id, in evaluation order. */
  readonly entries: Map<string, Entry>;
  /** The patches of structural ids that are not rules, so far, by id. */
  readonly structural: Map<string, StructuralPatch>;
}

const cache: CacheNode = { next: new WeakMap() };

/**
 * The base layer: every structural rule id, those the parser reports from its tables and the
 * bespoke ones this package implements as rules.
 */
const STRUCTURAL_IDS: ReadonlySet<string> = new Set([
  ...Object.keys(STRUCTURAL_RULES),
  ...Object.keys(SPEC_RULES).filter((id) => /^UBL-(?:CR|SR|DT)-/.test(id)),
]);

/** The prefix of the library's own ids, which no composition may configure. */
const LIBRARY_PREFIX = 'EINV-';

/** The parts of an override that only a rule evaluated by this package has. */
const RULE_ONLY_FIELDS = ['context', 'test', 'when'] as const;

/**
 * Checks that a composition is well formed: no constant twice, no two constants with one id,
 * and every `requires` satisfied by an earlier entry.
 *
 * @param composition - The constants, in order.
 * @throws {RulesetError} When the list is empty, a constant is listed twice, two different
 *   constants share an id, a required constant is missing, or a required constant comes later.
 */
function checkComposition(composition: RulesetComposition): void {
  if (composition.length === 0) {
    throw new RulesetError('A composition needs at least one ruleset.', '');
  }
  const byId = new Map<string, Ruleset>();
  for (const ruleset of composition) {
    const existing = byId.get(ruleset.id);
    if (existing === ruleset) {
      throw new RulesetError(`Ruleset \`${ruleset.id}\` is listed twice.`, ruleset.id);
    }
    if (existing !== undefined) {
      throw new RulesetError(
        `Two different rulesets with id \`${ruleset.id}\` are in the composition.`,
        ruleset.id,
      );
    }
    byId.set(ruleset.id, ruleset);
  }
  for (const [index, ruleset] of composition.entries()) {
    for (const required of ruleset.requires) {
      const position = composition.indexOf(required);
      if (position === -1) {
        throw new RulesetError(
          `Ruleset \`${ruleset.id}\` requires \`${required.id}\`, which is not in the composition.`,
          ruleset.id,
        );
      }
      if (position > index) {
        throw new RulesetError(
          `Ruleset \`${ruleset.id}\` must come after \`${required.id}\`.`,
          ruleset.id,
        );
      }
    }
  }
}

/**
 * A rule with a ruleset gate AND-ed into its own.
 *
 * @param rule - The rule.
 * @param gate - The ruleset's gate.
 * @returns The gated rule.
 */
function gated(rule: Rule, gate: Gate): Rule {
  const own = rule.when;
  return Object.freeze({
    ...rule,
    when: (ctx: RuleContext): boolean => gate(ctx) && (own === undefined || own(ctx)),
  });
}

/**
 * Both gates, when both are defined; the one that is, otherwise.
 *
 * @param first - A gate, or none.
 * @param second - Another gate, or none.
 * @returns The combined gate, or `undefined` when there is none.
 */
function both(first: Gate | undefined, second: Gate | undefined): Gate | undefined {
  if (first === undefined || second === undefined) {
    return first ?? second;
  }
  return (ctx: RuleContext): boolean => first(ctx) && second(ctx);
}

/**
 * The matcher of a `disable` entry: exact id, or a glob where `*` matches anything.
 *
 * @param pattern - The entry.
 * @returns Whether an id matches it.
 */
function matcher(pattern: string): (id: string) => boolean {
  if (!pattern.includes('*')) {
    return (id) => id === pattern;
  }
  const regexp = new RegExp(
    `^${pattern
      .split('*')
      .map((literal) => literal.replace(/[$()+.?[\\\]^{|}]/g, '\\$&'))
      .join('.*')}$`,
  );
  return (id) => regexp.test(id);
}

/**
 * Whether a `disable` entry can match one of the library's own `EINV-` ids: an exact id that
 * starts with `EINV-`, or a glob whose text before its first `*` does (`EINV-XML-*`) or is the
 * start of `EINV-` itself (`EINV-*`, `E*`). A glob that starts with `*` is refused before this
 * check, with its own reason.
 *
 * @param pattern - The entry.
 * @returns `true` when some `EINV-` id matches it.
 */
function canMatchLibraryId(pattern: string): boolean {
  const star = pattern.indexOf('*');
  const literal = star === -1 ? pattern : pattern.slice(0, star);
  return literal.startsWith(LIBRARY_PREFIX) || (star !== -1 && LIBRARY_PREFIX.startsWith(literal));
}

/**
 * The error for a `disable` or `override` entry that names one of the library's own ids.
 *
 * @param key - `disable` or `override`.
 * @param entry - The entry.
 * @param ruleset - The constant it belongs to.
 * @returns The error.
 */
function libraryIdError(
  key: 'disable' | 'override',
  entry: string,
  ruleset: Ruleset,
): RulesetError {
  return new RulesetError(
    `\`${key}\` names \`${entry}\`, which can match the library's own \`EINV-\` ids. They report data the library could not read or check, and cannot be disabled or overridden.`,
    ruleset.id,
  );
}

/**
 * The composed defaults hook of constants in list order.
 *
 * @param composition - The constants.
 * @returns One hook running each constant's hook in turn, or `undefined` when none has one.
 */
function composedNormalizer(composition: RulesetComposition): Normalizer | undefined {
  const hooks = composition.flatMap((ruleset) =>
    ruleset.normalize === undefined ? [] : [ruleset.normalize],
  );
  if (hooks.length <= 1) {
    return hooks[0];
  }
  return (document: UncheckedDocument): UncheckedDocument =>
    hooks.reduce((current, hook) => hook(current), document);
}

/**
 * Applies one layer's `disable`: each entry removes the rules defined earlier that it matches
 * and disables the structural ids of the base layer it matches.
 *
 * @param layers - The state so far; mutated.
 * @param ruleset - The layer.
 * @throws {RulesetError} When an entry is a glob that starts with `*`, can match an `EINV-` id,
 *   matches a rule the layer itself defines or replaces, or matches no rule defined earlier and
 *   no structural id that is not already disabled.
 */
function applyDisable(layers: Layers, ruleset: Ruleset): void {
  const { disabled, entries } = layers;
  for (const pattern of ruleset.disable) {
    if (pattern.startsWith('*')) {
      throw new RulesetError(
        `\`disable\` names \`${pattern}\`: a glob that starts with \`*\` could match the library's \`EINV-\` ids; start it with a family prefix such as \`UBL-CR-*\`.`,
        ruleset.id,
      );
    }
    if (canMatchLibraryId(pattern)) {
      throw libraryIdError('disable', pattern, ruleset);
    }
    const matches = matcher(pattern);
    // Disabling a rule the layer itself defines or replaces would keep it running in validate()
    // while dropping its structural id's parser diagnostics.
    const own = [...entries].find(([id, entry]) => entry.owner === ruleset && matches(id));
    if (own !== undefined) {
      throw new RulesetError(
        `\`disable\` names \`${pattern}\`, which matches \`${own[0]}\`, a rule of \`${ruleset.id}\` itself; a constant cannot disable a rule it defines or replaces.`,
        ruleset.id,
      );
    }
    const ids = [...entries.keys()].filter((id) => matches(id));
    const structural = [...STRUCTURAL_IDS].filter((id) => !disabled.has(id) && matches(id));
    if (ids.length === 0 && structural.length === 0) {
      throw new RulesetError(
        `\`disable\` names \`${pattern}\`, which matches no rule earlier in the composition.`,
        ruleset.id,
      );
    }
    for (const id of ids) {
      entries.delete(id);
    }
    for (const id of [...ids, ...structural]) {
      disabled.set(id, ruleset);
    }
  }
}

/**
 * Applies one layer's `override`: each entry patches the rule defined earlier with its id, or,
 * for a structural id of the base layer that is not such a rule, records the `severity` and
 * `message` it sets.
 *
 * @param layers - The state so far; mutated.
 * @param ruleset - The layer.
 * @param replaced - The ids of the rules this layer replaced.
 * @throws {RulesetError} When an entry names an `EINV-` id, names neither a rule defined earlier
 *   nor a structural id that is not disabled, or sets `test`, `when` or `context` on a structural
 *   id that is not a rule defined earlier.
 */
function applyOverride(layers: Layers, ruleset: Ruleset, replaced: ReadonlySet<string>): void {
  const { disabled, entries, structural } = layers;
  for (const [id, override] of Object.entries(ruleset.override)) {
    if (id.startsWith(LIBRARY_PREFIX)) {
      throw libraryIdError('override', id, ruleset);
    }
    const existing = entries.get(id);
    if (existing !== undefined && (existing.owner !== ruleset || replaced.has(id))) {
      // A bespoke structural rule's diagnostics follow the compiled rule (structuralApplier).
      entries.set(id, { ...existing, rule: { ...existing.rule, ...override } });
      continue;
    }
    if (!STRUCTURAL_IDS.has(id) || disabled.has(id)) {
      throw new RulesetError(
        `\`override\` names \`${id}\`, which is not a rule earlier in the composition.`,
        ruleset.id,
      );
    }
    const field = RULE_ONLY_FIELDS.find((name) => override[name] !== undefined);
    if (field !== undefined) {
      // A bespoke structural id is a rule of en16931Ruleset, which only has to come earlier.
      throw new RulesetError(
        Object.hasOwn(STRUCTURAL_RULES, id)
          ? `\`override\` sets \`${field}\` on the structural rule \`${id}\`, which the parser checks; only its \`severity\` and \`message\` can change.`
          : `\`override\` sets \`${field}\` on \`${id}\`, a rule of \`en16931Ruleset\`, which must come earlier in the composition to change its \`${field}\`.`,
        ruleset.id,
      );
    }
    structural.set(id, {
      ...structural.get(id),
      ...(override.message === undefined ? {} : { message: override.message }),
      ...(override.severity === undefined ? {} : { severity: override.severity }),
    });
  }
}

/**
 * Applies one layer: its rules (and replacements), then its `disable`, then its `override`.
 *
 * @param layers - The state so far; mutated.
 * @param ruleset - The layer.
 * @throws {RulesetError} On a duplicate rule id without an `override`, a rule id an earlier
 *   constant disabled, or a `disable` or `override` entry that is not allowed.
 */
function applyLayer(layers: Layers, ruleset: Ruleset): void {
  const { disabled, entries } = layers;
  const replaced = new Set<string>();
  for (const rule of ruleset.rules) {
    const disabler = disabled.get(rule.id);
    if (disabler !== undefined) {
      throw new RulesetError(
        `Rule \`${rule.id}\` was disabled by \`${disabler.id}\`; a later constant cannot define it again. To replace a rule, list it in \`override\` instead of disabling it.`,
        ruleset.id,
      );
    }
    const existing = entries.get(rule.id);
    if (existing === undefined) {
      entries.set(rule.id, { gate: ruleset.when, owner: ruleset, rule });
      continue;
    }
    if (!Object.hasOwn(ruleset.override, rule.id)) {
      throw new RulesetError(
        `Rule \`${rule.id}\` is defined by both \`${existing.owner.id}\` and \`${ruleset.id}\`; list it in \`override\` to replace it.`,
        ruleset.id,
      );
    }
    // The replacement keeps the earlier rule's position and its gate (dkRuleset's Danish supplier
    // check), and adds this constant's own gate.
    entries.set(rule.id, { gate: both(existing.gate, ruleset.when), owner: ruleset, rule });
    replaced.add(rule.id);
  }
  applyDisable(layers, ruleset);
  applyOverride(layers, ruleset, replaced);
}

/**
 * The function that applies the resolved structural configuration to an issue.
 *
 * @param layers - The compiled state.
 * @returns The function {@link CompiledRuleset.applyStructural} exposes.
 */
function structuralApplier(layers: Layers): (issue: Issue) => Issue | undefined {
  const dropped = new Set<string>();
  const patches = new Map<string, StructuralPatch>();
  for (const id of STRUCTURAL_IDS) {
    if (layers.disabled.has(id)) {
      dropped.add(id);
      continue;
    }
    const rule = layers.entries.get(id)?.rule;
    const patch =
      rule === undefined
        ? layers.structural.get(id)
        : { message: rule.message, severity: rule.severity };
    if (patch !== undefined) {
      patches.set(id, patch);
    }
  }
  return (issue: Issue): Issue | undefined => {
    if (dropped.has(issue.id)) {
      return undefined;
    }
    const patch = patches.get(issue.id);
    const message = patch?.message ?? issue.message;
    const severity = patch?.severity ?? issue.severity;
    return message === issue.message && severity === issue.severity
      ? issue
      : { ...issue, message, severity };
  };
}

/**
 * Compiles a checked composition, layer by layer.
 *
 * @param composition - The constants, in order.
 * @returns The frozen, compiled composition.
 */
function compile(composition: RulesetComposition): CompiledRuleset {
  const layers: Layers = { disabled: new Map(), entries: new Map(), structural: new Map() };
  for (const ruleset of composition) {
    applyLayer(layers, ruleset);
  }
  const ids = composition.map((ruleset) => ruleset.id);
  const versions = composition.map((ruleset) => ruleset.version);
  return Object.freeze({
    applyStructural: structuralApplier(layers),
    info: Object.freeze({
      id: ids.join('+'),
      ids: Object.freeze(ids),
      version: versions.join('+'),
      versions: Object.freeze(versions),
    }),
    normalize: composedNormalizer(composition),
    rules: Object.freeze(
      [...layers.entries.values()].map(({ gate, owner, rule }) =>
        Object.freeze({
          definedBy: owner.id,
          rule: gate === undefined ? Object.freeze(rule) : gated(rule, gate),
        }),
      ),
    ),
  });
}

/**
 * Compiles an ordered composition of ruleset constants and caches the result.
 *
 * Later entries modify earlier ones: a constant may replace, disable or patch only rules that
 * constants before it defined, and when two constants patch the same field of a rule the later
 * one wins. A rule disabled by one constant is gone for every later one: neither an `override`
 * nor a redefinition of it is allowed.
 *
 * The structural rule ids (`UBL-CR-*`, `UBL-SR-*`, `UBL-DT-*`) form a base layer before the
 * first constant: `disable` entries match them as well as earlier rules, and `override` may
 * change the `severity` and `message` of one, resolved into
 * {@link CompiledRuleset.applyStructural}. An `EINV-` id can be named by neither.
 *
 * @param composition - The constants, in order; at least one.
 * @returns The frozen, compiled composition; the same object for the same list.
 * @throws {RulesetError} When `composition` is not a list of ruleset constants (one constant on
 *   its own, a name, a member without a string `id`), the list is empty, a constant is listed
 *   twice, two different constants share an id, a required constant is missing or comes later,
 *   a rule id is defined twice without an `override`, a rule id an earlier constant disabled is
 *   defined again, a `disable` or `override` entry names no rule defined earlier and no
 *   structural id that is not disabled, a `disable` entry starts with `*` or matches a rule its
 *   own constant defines or replaces, an entry can match an `EINV-` id, or an `override` sets
 *   `test`, `when` or `context` on a structural id that is not a rule defined earlier.
 * @example
 * ```ts
 * import { compileRulesets, defineRuleset, en16931Ruleset, peppolRuleset } from '@einvoice-ts/validator';
 *
 * const compiled = compileRulesets([en16931Ruleset, peppolRuleset]);
 * compiled.info.ids; // ['en16931', 'peppol']
 * compiled.rules.map((entry) => entry.rule.id);
 * compileRulesets([peppolRuleset, en16931Ruleset]); // throws: `peppol` must come after `en16931`
 *
 * const quiet = defineRuleset({ id: 'quiet', version: '1', disable: ['UBL-CR-*'] });
 * compileRulesets([en16931Ruleset, quiet]).applyStructural(ublCr001Diagnostic); // undefined
 * ```
 */
export function compileRulesets(composition: RulesetComposition): CompiledRuleset {
  // JavaScript callers, and `as` casts, can pass one constant or a name: say so, rather than
  // failing later with "not iterable" or a ruleset id `undefined`. The check reads an `unknown`
  // binding, so that `Array.isArray` does not narrow `composition` itself to `any[]`.
  const list: unknown = composition;
  if (
    !Array.isArray(list) ||
    list.some(
      (member: unknown) => typeof (member as null | { readonly id?: unknown })?.id !== 'string',
    )
  ) {
    throw new RulesetError(
      '`ruleset` must be a list of ruleset constants, e.g. `[en16931Ruleset, peppolRuleset]`.',
      '',
    );
  }
  checkComposition(composition);
  let node = cache;
  for (const ruleset of composition) {
    let next = node.next.get(ruleset);
    if (next === undefined) {
      next = { next: new WeakMap() };
      node.next.set(ruleset, next);
    }
    node = next;
  }
  node.compiled ??= compile(composition);
  return node.compiled;
}
