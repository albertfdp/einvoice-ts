import type { UncheckedDocument } from '@einvoice-ts/core';

import { RulesetError } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import type { CompiledRuleset, Rule, RuleContext, Ruleset } from '../../src/index.ts';

import { createRuleContext } from '../../src/engine/context.ts';
import { createDocumentView } from '../../src/engine/view.ts';
import {
  compileRulesets,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  peppolRuleset,
  rule,
  validate,
} from '../../src/index.ts';
import { baseInvoice, patch } from '../fixtures/builders.ts';
import { EN16931, ES_FACE, ES_FACE_LENIENT, PEPPOL, PEPPOL_DK } from '../fixtures/rulesets.ts';

/**
 * A custom rule with a given id that always passes.
 *
 * @param id - The rule id.
 * @param when - An optional gate.
 * @returns The rule.
 */
const passing = (id: string, when?: (ctx: RuleContext) => boolean): Rule =>
  rule.custom(id, {
    at: 'document',
    message: id,
    severity: 'fatal',
    test: () => true,
    ...(when === undefined ? {} : { when }),
  });

const ctx = createRuleContext(createDocumentView({ kind: 'Invoice' }));

/**
 * The ids of a compiled composition, with who defined them.
 *
 * @param compiled - The compiled composition.
 * @returns `id@definedBy` per rule.
 */
const ids = (compiled: CompiledRuleset): string[] =>
  compiled.rules.map((entry) => `${entry.rule.id}@${entry.definedBy}`);

/**
 * The compiled `B-1` of a composition.
 *
 * @param composition - The composition.
 * @returns The rule, when it is there.
 */
const b1 = (composition: readonly Ruleset[]): Rule | undefined =>
  compileRulesets(composition).rules.find((entry) => entry.rule.id === 'B-1')?.rule;

const base = defineRuleset({
  id: 'base',
  rules: [passing('B-1'), passing('B-2'), passing('B-3')],
  version: '1',
});

describe('compileRulesets', () => {
  it('applies the layers left to right: rules, then disable, then override', () => {
    const child = defineRuleset({
      disable: ['B-2'],
      id: 'child',
      override: { 'B-1': { severity: 'warning' } },
      requires: [base],
      rules: [passing('C-1')],
      version: '2',
    });
    const compiled = compileRulesets([base, child]);

    expect(ids(compiled)).toEqual(['B-1@base', 'B-3@base', 'C-1@child']);
    expect(compiled.info).toEqual({
      id: 'base+child',
      ids: ['base', 'child'],
      version: '1+2',
      versions: ['1', '2'],
    });
    expect(compiled.rules[0]?.rule.severity).toBe('warning');
    expect(compiled.rules[0]?.rule.message).toBe('B-1');
    expect(compiled.normalize).toBeUndefined();
    expect(Object.isFrozen(compiled)).toBe(true);
    expect(Object.isFrozen(compiled.info)).toBe(true);
    expect(Object.isFrozen(compiled.info.ids)).toBe(true);
    expect(Object.isFrozen(compiled.info.versions)).toBe(true);
    expect(Object.isFrozen(compiled.rules)).toBe(true);
    expect(Object.isFrozen(compiled.rules[0])).toBe(true);
    expect(Object.isFrozen(compiled.rules[0]?.rule)).toBe(true);
  });

  it('keeps list order for rules, ids and versions', () => {
    const a = defineRuleset({ id: 'a', rules: [passing('A')], version: '1' });
    const c = defineRuleset({ id: 'c', rules: [passing('C')], version: '3' });

    expect(ids(compileRulesets([a, c]))).toEqual(['A@a', 'C@c']);
    expect(ids(compileRulesets([c, a]))).toEqual(['C@c', 'A@a']);
    expect(compileRulesets([c, a]).info).toEqual({
      id: 'c+a',
      ids: ['c', 'a'],
      version: '3+1',
      versions: ['3', '1'],
    });
    expect(compileRulesets(PEPPOL_DK).info).toEqual({
      id: 'en16931+peppol+dk',
      ids: ['en16931', 'peppol', 'dk'],
      version: '1.3.16+3.0.22+3.0.22',
      versions: ['1.3.16', '3.0.22', '3.0.22'],
    });
    const built = defineRuleset({ id: 'built', version: '1.0.0+build.7' });
    expect(compileRulesets([base, built]).info).toMatchObject({
      version: '1+1.0.0+build.7',
      versions: ['1', '1.0.0+build.7'],
    });
  });

  it('requires a required constant to come earlier in the list', () => {
    expect(() => compileRulesets([peppolRuleset, en16931Ruleset])).toThrow(
      new RulesetError('Ruleset `peppol` must come after `en16931`.', 'peppol'),
    );
    expect(() => compileRulesets([en16931Ruleset, dkRuleset, peppolRuleset])).toThrow(
      new RulesetError('Ruleset `dk` must come after `peppol`.', 'dk'),
    );
    expect(() => compileRulesets([en16931Ruleset, dkRuleset])).toThrow(
      new RulesetError('Ruleset `dk` requires `peppol`, which is not in the composition.', 'dk'),
    );
    expect(() => compileRulesets([peppolRuleset])).toThrow(
      new RulesetError(
        'Ruleset `peppol` requires `en16931`, which is not in the composition.',
        'peppol',
      ),
    );
    // A different constant with the required id does not satisfy the requirement.
    const impostor = defineRuleset({ id: 'base', version: '1' });
    const dependent = defineRuleset({ id: 'dependent', requires: [base], version: '1' });
    expect(() => compileRulesets([impostor, dependent])).toThrow(
      new RulesetError(
        'Ruleset `dependent` requires `base`, which is not in the composition.',
        'dependent',
      ),
    );
    expect(compileRulesets(PEPPOL_DK).info.ids).toEqual(['en16931', 'peppol', 'dk']);
  });

  it('refuses an empty list, a constant listed twice and two constants with one id', () => {
    const twin = defineRuleset({ id: 'base', version: '9' });

    expect(() => compileRulesets([])).toThrow(
      new RulesetError('A composition needs at least one ruleset.', ''),
    );
    expect(() => compileRulesets([base, base])).toThrow(
      new RulesetError('Ruleset `base` is listed twice.', 'base'),
    );
    expect(() => compileRulesets([base, twin])).toThrow(
      new RulesetError('Two different rulesets with id `base` are in the composition.', 'base'),
    );
  });

  it('refuses a composition that is not a list of ruleset constants', () => {
    const notAList = new RulesetError(
      '`ruleset` must be a list of ruleset constants, e.g. `[en16931Ruleset, peppolRuleset]`.',
      '',
    );

    expect(() => compileRulesets(en16931Ruleset as never)).toThrow(notAList);
    expect(() => compileRulesets('peppol' as never)).toThrow(notAList);
    expect(() => compileRulesets([base, 'peppol'] as never)).toThrow(notAList);
    expect(() => compileRulesets([base, undefined] as never)).toThrow(notAList);
    expect(() => compileRulesets([{ id: 7, version: '1' }] as never)).toThrow(notAList);
  });

  it('caches per list, by member identity, and returns the same frozen object', () => {
    const a = defineRuleset({ id: 'a', version: '1' });
    const c = defineRuleset({ id: 'c', version: '1' });
    const other = defineRuleset({ id: 'base', rules: [passing('B-1')], version: '1' });

    expect(compileRulesets([base])).toBe(compileRulesets([base]));
    expect(compileRulesets([en16931Ruleset, peppolRuleset])).toBe(compileRulesets([...PEPPOL]));
    expect(compileRulesets([a, c])).not.toBe(compileRulesets([c, a]));
    expect(compileRulesets([other])).not.toBe(compileRulesets([base]));
    expect(compileRulesets(PEPPOL)).not.toBe(compileRulesets(PEPPOL_DK));
  });

  it('ANDs a ruleset gate into every rule of the ruleset', () => {
    const open = defineRuleset({
      id: 'open',
      rules: [passing('O-1'), passing('O-2', () => false)],
      version: '1',
      when: () => true,
    });
    const closed = defineRuleset({
      id: 'closed',
      rules: [passing('X-1')],
      version: '1',
      when: () => false,
    });
    const [o1, o2, x1] = compileRulesets([open, closed]).rules.map((entry) => entry.rule);

    expect(o1?.when?.(ctx)).toBe(true);
    expect(o2?.when?.(ctx)).toBe(false);
    expect(x1?.when?.(ctx)).toBe(false);
  });

  it('keeps the ruleset gate when a patch replaces the rule gate', () => {
    const gated = defineRuleset({
      id: 'gated',
      rules: [passing('G-1', () => false), passing('G-2')],
      version: '1',
      when: () => false,
    });
    const patched = defineRuleset({
      id: 'patched',
      override: { 'G-1': { when: () => true }, 'G-2': { severity: 'warning' } },
      requires: [gated],
      version: '1',
    });
    const [g1, g2] = compileRulesets([gated, patched]).rules.map((entry) => entry.rule);

    expect(g1?.when?.(ctx)).toBe(false);
    expect(g2?.when?.(ctx)).toBe(false);
    expect(g2?.severity).toBe('warning');

    const opened = defineRuleset({
      id: 'opened',
      override: { 'B-1': { when: () => false } },
      version: '1',
    });
    expect(b1([base, opened])?.when?.(ctx)).toBe(false);
  });

  it('applies a patch unconditionally, whatever the patching constant is gated on', () => {
    const closedPatcher = defineRuleset({
      id: 'closed-patcher',
      override: { 'B-1': { severity: 'warning' } },
      version: '1',
      when: () => false,
    });

    expect(b1([base, closedPatcher])?.severity).toBe('warning');
    expect(b1([base, closedPatcher])?.when).toBeUndefined();
  });

  it('keeps the Danish supplier gate on a patched DK rule', () => {
    const softer = defineRuleset({
      id: 'softer',
      override: { 'DK-R-002': { severity: 'warning', when: () => true } },
      requires: [dkRuleset],
      version: '1',
    });
    const compiled = compileRulesets([...PEPPOL_DK, softer]);
    const entry = compiled.rules.find((candidate) => candidate.rule.id === 'DK-R-002');
    const british = createRuleContext(createDocumentView(baseInvoice()));

    expect(entry?.definedBy).toBe('dk');
    expect(entry?.rule.severity).toBe('warning');
    expect(entry?.rule.when?.(british)).toBe(false);
  });

  it('keeps the Danish supplier gate on a replaced DK rule', () => {
    // A replacement that always fails: without the gate it would fire for every supplier.
    const acme = defineRuleset({
      id: 'acme',
      override: { 'DK-R-002': {} },
      requires: [dkRuleset],
      rules: [rule('DK-R-002', { at: 'document', test: () => false })],
      version: '1',
    });
    const composition = [...PEPPOL_DK, acme];
    const dk002 = (document: UncheckedDocument) =>
      validate(document, { ruleset: composition }).issues.filter(
        (issue) => issue.id === 'DK-R-002',
      );
    const danish = patch(
      baseInvoice(),
      'accountingSupplierParty.party.postalAddress.country.identificationCode',
      'DK',
    );

    expect(
      compileRulesets(composition).rules.find((entry) => entry.rule.id === 'DK-R-002')?.definedBy,
    ).toBe('acme');
    expect(dk002(baseInvoice())).toEqual([]);
    expect(dk002(danish).map((issue) => issue.definedBy)).toEqual(['acme']);
  });

  it('replaces in place, ANDing the replaced gate with the replacing gate', () => {
    const replacement = rule.custom('B-1', {
      at: 'document',
      message: 'replaced',
      severity: 'fatal',
      test: () => false,
    });
    const replacing = defineRuleset({
      id: 'replacing',
      override: { 'B-1': { severity: 'warning' } },
      rules: [replacement, passing('R-2')],
      version: '1',
    });
    const compiled = compileRulesets([base, replacing]);

    expect(ids(compiled)).toEqual(['B-1@replacing', 'B-2@base', 'B-3@base', 'R-2@replacing']);
    expect(compiled.rules[0]?.rule).toMatchObject({ message: 'replaced', severity: 'warning' });

    const gatedBase = defineRuleset({
      id: 'gated-base',
      rules: [passing('G-1')],
      version: '1',
      when: () => true,
    });
    const openReplacer = defineRuleset({
      id: 'open-replacer',
      override: { 'G-1': {} },
      rules: [passing('G-1')],
      version: '1',
    });
    const closedReplacer = defineRuleset({
      id: 'closed-replacer',
      override: { 'G-1': {} },
      rules: [passing('G-1')],
      version: '1',
      when: () => false,
    });
    const g1 = (composition: readonly Ruleset[]) => compileRulesets(composition).rules[0]?.rule;

    expect(g1([gatedBase, openReplacer])?.when?.(ctx)).toBe(true);
    expect(g1([gatedBase, closedReplacer])?.when?.(ctx)).toBe(false);
    // A replacement of a replacement keeps every gate so far.
    expect(g1([gatedBase, openReplacer, closedReplacer])?.when?.(ctx)).toBe(false);
  });

  it('refuses a rule id defined earlier unless the constant lists it in override', () => {
    const clash = defineRuleset({ id: 'clash', rules: [passing('B-1')], version: '1' });

    expect(() => compileRulesets([base, clash])).toThrow(
      new RulesetError(
        'Rule `B-1` is defined by both `base` and `clash`; list it in `override` to replace it.',
        'clash',
      ),
    );
    expect(() => compileRulesets([clash, base])).toThrow(
      new RulesetError(
        'Rule `B-1` is defined by both `clash` and `base`; list it in `override` to replace it.',
        'base',
      ),
    );
  });

  it('refuses a later constant defining a rule id an earlier one disabled', () => {
    const disabler = defineRuleset({ disable: ['B-*'], id: 'disabler', version: '1' });
    const redefiner = defineRuleset({ id: 'redefiner', rules: [passing('B-1')], version: '1' });

    expect(() => compileRulesets([base, disabler, redefiner])).toThrow(
      new RulesetError(
        'Rule `B-1` was disabled by `disabler`; a later constant cannot define it again. To replace a rule, list it in `override` instead of disabling it.',
        'redefiner',
      ),
    );
    // Not even as a replacement: the rule to replace is gone.
    const replacer = defineRuleset({
      id: 'replacer',
      override: { 'B-1': {} },
      rules: [passing('B-1')],
      version: '1',
    });
    expect(() => compileRulesets([base, disabler, replacer])).toThrow(RulesetError);
    // A redefined DK rule would otherwise lose the Danish supplier gate.
    const noDk002 = defineRuleset({ disable: ['DK-R-002'], id: 'no-dk-002', version: '1' });
    const dk002Again = defineRuleset({
      id: 'dk-002-again',
      rules: [rule('DK-R-002', { at: 'document', test: () => false })],
      version: '1',
    });
    expect(() => compileRulesets([...PEPPOL_DK, noDk002, dk002Again])).toThrow(
      new RulesetError(
        'Rule `DK-R-002` was disabled by `no-dk-002`; a later constant cannot define it again. To replace a rule, list it in `override` instead of disabling it.',
        'dk-002-again',
      ),
    );
  });

  it('applies disable by exact id or glob to earlier rules only, and refuses a miss', () => {
    const disabling = (disable: readonly string[]) =>
      defineRuleset({ disable, id: 'disabling', version: '1' });

    expect(ids(compileRulesets([base, disabling(['B-*'])]))).toEqual([]);
    expect(ids(compileRulesets([base, disabling(['B-1', 'B-3'])]))).toEqual(['B-2@base']);
    const special = defineRuleset({
      id: 'special',
      rules: [passing('P-(1)'), passing('P-[1]'), passing('Q')],
      version: '1',
    });
    expect(ids(compileRulesets([special, disabling(['P-[1]'])]))).toEqual([
      'P-(1)@special',
      'Q@special',
    ]);
    expect(ids(compileRulesets([special, disabling(['P-(*'])]))).toEqual([
      'P-[1]@special',
      'Q@special',
    ]);
    expect(() => compileRulesets([base, disabling(['B-9'])])).toThrow(
      new RulesetError(
        '`disable` names `B-9`, which matches no rule earlier in the composition.',
        'disabling',
      ),
    );
    expect(() => compileRulesets([base, disabling(['Q-*'])])).toThrow(RulesetError);
    // A later constant's rules are not there yet.
    expect(() => compileRulesets([disabling(['B-1']), base])).toThrow(
      new RulesetError(
        '`disable` names `B-1`, which matches no rule earlier in the composition.',
        'disabling',
      ),
    );
  });

  it('refuses a disable that matches a rule the same constant defines or replaces', () => {
    const ownRule = (pattern: string, id: string, owner: string) =>
      new RulesetError(
        `\`disable\` names \`${pattern}\`, which matches \`${id}\`, a rule of \`${owner}\` itself; a constant cannot disable a rule it defines or replaces.`,
        owner,
      );
    const selfDisabling = defineRuleset({
      disable: ['S-*'],
      id: 'self',
      rules: [passing('S-1')],
      version: '1',
    });
    expect(() => compileRulesets([selfDisabling])).toThrow(ownRule('S-*', 'S-1', 'self'));
    // Also when the glob matches earlier rules as well.
    const alongside = defineRuleset({
      disable: ['B-*'],
      id: 'alongside',
      rules: [passing('B-9')],
      version: '1',
    });
    expect(() => compileRulesets([base, alongside])).toThrow(ownRule('B-*', 'B-9', 'alongside'));
    // A replacement would run in validate() while its structural diagnostics were dropped.
    const replaceAndDisable = defineRuleset({
      disable: ['UBL-SR-*'],
      id: 'acme',
      override: { 'UBL-SR-19': {} },
      rules: [rule('UBL-SR-19', { at: 'document', test: () => true })],
      version: '1',
    });
    expect(() => compileRulesets([en16931Ruleset, replaceAndDisable])).toThrow(
      ownRule('UBL-SR-*', 'UBL-SR-19', 'acme'),
    );
    const replaceAndDisableExactly = defineRuleset({
      disable: ['B-1'],
      id: 'exactly',
      override: { 'B-1': {} },
      rules: [passing('B-1')],
      version: '1',
    });
    expect(() => compileRulesets([base, replaceAndDisableExactly])).toThrow(
      ownRule('B-1', 'B-1', 'exactly'),
    );
  });

  it('applies override to earlier rules only, and refuses a miss', () => {
    const overriding = defineRuleset({
      id: 'overriding',
      override: { 'B-1': { severity: 'warning' } },
      version: '1',
    });
    const miss = new RulesetError(
      '`override` names `B-1`, which is not a rule earlier in the composition.',
      'overriding',
    );

    expect(b1([base, overriding])?.severity).toBe('warning');
    expect(() => compileRulesets([overriding, base])).toThrow(miss);
    expect(() => compileRulesets([overriding])).toThrow(miss);
    expect(() =>
      compileRulesets([
        base,
        defineRuleset({
          id: 'overriding',
          override: { 'B-9': { severity: 'warning' } },
          version: '1',
        }),
      ]),
    ).toThrow(
      new RulesetError(
        '`override` names `B-9`, which is not a rule earlier in the composition.',
        'overriding',
      ),
    );
    // A constant's own new rule is not "earlier" either; only a replacement may be listed.
    const own = defineRuleset({
      id: 'own',
      override: { 'O-1': { severity: 'warning' } },
      rules: [passing('O-1')],
      version: '1',
    });
    expect(() => compileRulesets([own])).toThrow(
      new RulesetError(
        '`override` names `O-1`, which is not a rule earlier in the composition.',
        'own',
      ),
    );
  });

  it('cannot undo a disable later in the list', () => {
    const disabler = defineRuleset({ disable: ['B-1'], id: 'disabler', version: '1' });
    const softer = defineRuleset({
      id: 'softer',
      override: { 'B-1': { severity: 'warning' } },
      version: '1',
    });

    expect(() => compileRulesets([base, disabler, softer])).toThrow(
      new RulesetError(
        '`override` names `B-1`, which is not a rule earlier in the composition.',
        'softer',
      ),
    );
  });

  it('lets the later of two patches of the same field win', () => {
    const o1 = defineRuleset({
      id: 'o1',
      override: { 'B-1': { severity: 'warning' } },
      version: '1',
    });
    const o2 = defineRuleset({
      id: 'o2',
      override: { 'B-1': { message: 'changed', severity: 'fatal' } },
      version: '1',
    });

    expect(b1([base, o1, o2])).toMatchObject({ message: 'changed', severity: 'fatal' });
    expect(b1([base, o2, o1])).toMatchObject({ message: 'changed', severity: 'warning' });
  });

  describe('the structural base layer', () => {
    /**
     * A parser diagnostic.
     *
     * @param id - Its id.
     * @returns The diagnostic.
     */
    const diagnostic = (id: string): Parameters<CompiledRuleset['applyStructural']>[0] => ({
      id,
      message: `${id} from the parser`,
      path: [],
      pathString: '',
      severity: 'fatal',
      source: 'structure',
      xpath: '/ubl:Invoice',
    });

    /**
     * A constant with only `disable` and `override`.
     *
     * @param definition - Its `disable` and `override`.
     * @param id - Its id.
     * @returns The constant.
     */
    const layer = (
      definition: Pick<Parameters<typeof defineRuleset>[0], 'disable' | 'override'>,
      id = 'layer',
    ): Ruleset => defineRuleset({ ...definition, id, version: '1' });

    const libraryIdError = (key: string, entry: string): RulesetError =>
      new RulesetError(
        `\`${key}\` names \`${entry}\`, which can match the library's own \`EINV-\` ids. They report data the library could not read or check, and cannot be disabled or overridden.`,
        'layer',
      );

    it('lets disable match structural ids by exact id or glob, before the first constant', () => {
      const compiled = compileRulesets([layer({ disable: ['UBL-CR-*', 'UBL-SR-01'] })]);
      const kept = diagnostic('UBL-SR-02');

      expect(compiled.rules).toEqual([]);
      expect(compiled.applyStructural(diagnostic('UBL-CR-001'))).toBeUndefined();
      expect(compiled.applyStructural(diagnostic('UBL-SR-01'))).toBeUndefined();
      expect(compiled.applyStructural(kept)).toBe(kept);
      // A disabled rule id that is not structural leaves issues with that id alone.
      const b1Issue = diagnostic('B-1');
      expect(compileRulesets([base, layer({ disable: ['B-1'] })]).applyStructural(b1Issue)).toBe(
        b1Issue,
      );
    });

    it('disables a bespoke structural id both as a rule and as a diagnostic', () => {
      const compiled = compileRulesets([...EN16931, layer({ disable: ['UBL-SR-04'] })]);

      expect(compiled.rules.map((entry) => entry.rule.id)).not.toContain('UBL-SR-04');
      expect(compiled.applyStructural(diagnostic('UBL-SR-04'))).toBeUndefined();
    });

    it('refuses a structural disable that matches nothing, and cannot undo one', () => {
      const first = layer({ disable: ['UBL-CR-001'] }, 'first');

      expect(() => compileRulesets([layer({ disable: ['UBL-CR-9999'] })])).toThrow(
        new RulesetError(
          '`disable` names `UBL-CR-9999`, which matches no rule earlier in the composition.',
          'layer',
        ),
      );
      expect(() => compileRulesets([layer({ disable: ['UBL-XX-*'] })])).toThrow(RulesetError);
      expect(() => compileRulesets([first, layer({ disable: ['UBL-CR-001'] }, 'again')])).toThrow(
        RulesetError,
      );
      expect(
        compileRulesets([first, layer({ disable: ['UBL-CR-*'] }, 'rest')]).applyStructural(
          diagnostic('UBL-CR-002'),
        ),
      ).toBeUndefined();
      expect(() =>
        compileRulesets([first, layer({ override: { 'UBL-CR-001': { severity: 'fatal' } } })]),
      ).toThrow(
        new RulesetError(
          '`override` names `UBL-CR-001`, which is not a rule earlier in the composition.',
          'layer',
        ),
      );
      // Nor can the constant that implements a bespoke structural rule define it once disabled.
      expect(() =>
        compileRulesets([layer({ disable: ['UBL-SR-04'] }, 'early'), en16931Ruleset]),
      ).toThrow(
        new RulesetError(
          'Rule `UBL-SR-04` was disabled by `early`; a later constant cannot define it again. To replace a rule, list it in `override` instead of disabling it.',
          'en16931',
        ),
      );
    });

    it('overrides the severity and message of a structural id, the later patch winning', () => {
      const softer = layer(
        { override: { 'UBL-SR-01': { message: 'softer', severity: 'warning' } } },
        'softer',
      );
      const reworded = layer({ override: { 'UBL-SR-01': { message: 'reworded' } } }, 'reworded');
      const sr01 = diagnostic('UBL-SR-01');

      expect(compileRulesets([softer, reworded]).applyStructural(sr01)).toEqual({
        ...sr01,
        message: 'reworded',
        severity: 'warning',
      });
      expect(compileRulesets([reworded, softer]).applyStructural(sr01)).toEqual({
        ...sr01,
        message: 'softer',
        severity: 'warning',
      });
    });

    it("gives a bespoke structural rule's diagnostics the compiled rule's final severity and message", () => {
      const dt01 = (composition: readonly Ruleset[]): Rule =>
        compileRulesets(composition).rules.find((entry) => entry.rule.id === 'UBL-DT-01')!.rule;
      const asReported = {
        ...diagnostic('UBL-DT-01'),
        message: dt01(EN16931).message,
        severity: dt01(EN16931).severity,
      };

      // The parser reports what the rule says: nothing to change.
      expect(compileRulesets(EN16931).applyStructural(asReported)).toBe(asReported);
      expect(compileRulesets(EN16931).applyStructural(diagnostic('UBL-DT-01'))).toEqual(asReported);
      // An override of the rule, `test` included, patches it; the diagnostic takes the severity.
      const patched = [
        ...EN16931,
        layer({ override: { 'UBL-DT-01': { severity: 'warning', test: () => true } } }),
      ];
      expect(dt01(patched).severity).toBe('warning');
      expect(compileRulesets(patched).applyStructural(asReported)).toEqual({
        ...asReported,
        severity: 'warning',
      });
      // A replacement and a later override both count.
      const replacing = defineRuleset({
        id: 'replacing',
        override: { 'UBL-DT-01': { message: 'replaced' } },
        rules: [rule('UBL-DT-01', { at: 'document', test: () => true })],
        version: '1',
      });
      const softer = layer({ override: { 'UBL-DT-01': { severity: 'warning' } } }, 'softer');
      expect(compileRulesets([...EN16931, replacing, softer]).applyStructural(asReported)).toEqual({
        ...asReported,
        message: 'replaced',
        severity: 'warning',
      });
      // A rule defined after a structural override is what counts.
      const early = layer({ override: { 'UBL-DT-01': { severity: 'warning' } } }, 'early');
      expect(compileRulesets([early, en16931Ruleset]).applyStructural(asReported)).toBe(asReported);
    });

    it('refuses test, when or context on a structural rule only the parser checks', () => {
      expect(() =>
        compileRulesets([layer({ override: { 'UBL-SR-01': { test: () => false } } })]),
      ).toThrow(
        new RulesetError(
          '`override` sets `test` on the structural rule `UBL-SR-01`, which the parser checks; only its `severity` and `message` can change.',
          'layer',
        ),
      );
      expect(() =>
        compileRulesets([layer({ override: { 'UBL-CR-001': { when: () => true } } })]),
      ).toThrow(RulesetError);
    });

    it.each([
      ['UBL-DT-06', 'test'],
      ['UBL-SR-04', 'when'],
      ['UBL-DT-01', 'context'],
    ] as const)(
      'says en16931Ruleset must come earlier to override the bespoke rule %s with %s',
      (id, field) => {
        const override = { [field]: field === 'context' ? () => [] : () => true };

        expect(() => compileRulesets([layer({ override: { [id]: override } })])).toThrow(
          new RulesetError(
            `\`override\` sets \`${field}\` on \`${id}\`, a rule of \`en16931Ruleset\`, which must come earlier in the composition to change its \`${field}\`.`,
            'layer',
          ),
        );
      },
    );

    it.each(['EINV-XML-EMPTY', 'EINV-XML-*', 'EINV-*', 'E*'])(
      "refuses disable: ['%s'], which can match the library's own ids",
      (entry) => {
        expect(() => compileRulesets([base, layer({ disable: [entry] })])).toThrow(
          libraryIdError('disable', entry),
        );
      },
    );

    it.each(['*', '*-CR-001'])(
      "refuses disable: ['%s'], saying a glob must not start with *",
      (entry) => {
        expect(() => compileRulesets([base, layer({ disable: [entry] })])).toThrow(
          new RulesetError(
            `\`disable\` names \`${entry}\`: a glob that starts with \`*\` could match the library's \`EINV-\` ids; start it with a family prefix such as \`UBL-CR-*\`.`,
            'layer',
          ),
        );
      },
    );

    it("refuses an override of the library's own ids, and leaves other globs alone", () => {
      expect(() =>
        compileRulesets([layer({ override: { 'EINV-XSD-LEXICAL': { severity: 'warning' } } })]),
      ).toThrow(libraryIdError('override', 'EINV-XSD-LEXICAL'));
      expect(() =>
        compileRulesets([layer({ override: { 'EINV-RULE-ERROR': { severity: 'warning' } } })]),
      ).toThrow(libraryIdError('override', 'EINV-RULE-ERROR'));
      expect(ids(compileRulesets([base, layer({ disable: ['B*'] })]))).toEqual([]);
    });
  });

  it('composes the normalize hooks in list order', () => {
    const tag = (label: string) => (document: UncheckedDocument) => ({
      ...document,
      id: `${document.id ?? ''}${label}`,
    });
    const first = defineRuleset({ id: 'first', normalize: tag('a'), version: '1' });
    const middle = defineRuleset({ id: 'middle', version: '1' });
    const last = defineRuleset({ id: 'last', normalize: tag('b'), version: '1' });

    expect(compileRulesets([first, middle]).normalize).toBe(first.normalize);
    expect(compileRulesets([first, middle, last]).normalize?.({ kind: 'Invoice' })).toEqual({
      id: 'ab',
      kind: 'Invoice',
    });
    expect(compileRulesets([last, first]).normalize?.({ kind: 'Invoice' })).toEqual({
      id: 'ba',
      kind: 'Invoice',
    });
  });

  it('keeps the built-in compositions free of national rules unless asked', () => {
    const national = (compiled: CompiledRuleset) =>
      compiled.rules.filter((entry) => entry.rule.id.startsWith('DK-')).map((e) => e.definedBy);

    expect(national(compileRulesets(EN16931))).toEqual([]);
    expect(national(compileRulesets(PEPPOL))).toEqual([]);
    expect(new Set(national(compileRulesets(PEPPOL_DK)))).toEqual(new Set(['dk']));
    expect(compileRulesets(PEPPOL_DK).rules.length).toBe(compileRulesets(PEPPOL).rules.length + 14);
  });

  it('keeps the CIUS-ES-FACE rules out of every composition that does not list them', () => {
    const face = (compiled: CompiledRuleset) =>
      compiled.rules
        .filter((entry) => entry.rule.id.startsWith('ES-FACE-'))
        .map((e) => e.definedBy);

    expect(face(compileRulesets(EN16931))).toEqual([]);
    expect(face(compileRulesets(PEPPOL_DK))).toEqual([]);
    expect(new Set(face(compileRulesets(ES_FACE)))).toEqual(new Set(['es-face']));
    // The lenient constant only removes the trailing-pipe rule.
    expect(compileRulesets(ES_FACE_LENIENT).rules.map((entry) => entry.rule.id)).toEqual(
      compileRulesets(ES_FACE)
        .rules.map((entry) => entry.rule.id)
        .filter((id) => id !== 'ES-FACE-R007'),
    );
  });
});

describe('defineRuleset', () => {
  it('records the definition, frozen, with defaults for what is omitted', () => {
    const normalize = (document: UncheckedDocument) => document;
    const when = () => true;
    const own = passing('ACME-R-001');
    const acme = defineRuleset({
      disable: ['PEPPOL-EN16931-R001'],
      id: 'acme',
      normalize,
      override: { 'BR-01': { severity: 'warning' } },
      requires: [peppolRuleset],
      rules: [own],
      spec: { acme: '1' },
      version: '1.0.0',
      when,
    });
    const bare = defineRuleset({ id: 'bare', version: '0' });

    expect(acme).toEqual({
      disable: ['PEPPOL-EN16931-R001'],
      id: 'acme',
      normalize,
      override: { 'BR-01': { severity: 'warning' } },
      requires: [peppolRuleset],
      rules: [own],
      spec: { acme: '1' },
      version: '1.0.0',
      when,
    });
    expect(Object.isFrozen(acme)).toBe(true);
    expect(Object.isFrozen(acme.disable)).toBe(true);
    expect(Object.isFrozen(acme.override)).toBe(true);
    expect(Object.isFrozen(acme.requires)).toBe(true);
    expect(Object.isFrozen(acme.rules)).toBe(true);
    expect(Object.isFrozen(acme.spec)).toBe(true);
    expect(bare).toEqual({
      disable: [],
      id: 'bare',
      override: {},
      requires: [],
      rules: [],
      spec: {},
      version: '0',
    });
    expect('normalize' in bare).toBe(false);
    expect('when' in bare).toBe(false);
  });

  it('refuses a rule id that appears twice in the same definition', () => {
    expect(() =>
      defineRuleset({ id: 'twice', rules: [passing('A'), passing('A')], version: '1' }),
    ).toThrow(new RulesetError('Rule `A` appears twice in ruleset `twice`.', 'twice'));
  });

  it('applies the documented company constant: custom rule, disable, override and normalize', () => {
    const acme = defineRuleset({
      disable: ['PEPPOL-EN16931-R001'],
      id: 'acme',
      normalize: (document) => ({
        ...document,
        customizationId: document.customizationId ?? 'urn:acme',
      }),
      override: { 'BR-01': { severity: 'warning' } },
      requires: [peppolRuleset],
      rules: [
        rule.custom('ACME-R-001', {
          at: 'document',
          message: 'PO required',
          severity: 'fatal',
          test: (d) => d.orderReference !== undefined,
        }),
      ],
      version: '1.0.0',
    });
    const compiled = compileRulesets([...PEPPOL, acme]);
    const byId = new Map(compiled.rules.map((entry) => [entry.rule.id, entry]));

    expect(compiled.info.ids).toEqual(['en16931', 'peppol', 'acme']);
    expect(byId.has('PEPPOL-EN16931-R001')).toBe(false);
    expect(byId.get('BR-01')?.rule.severity).toBe('warning');
    expect(byId.get('BR-01')?.definedBy).toBe('en16931');
    expect(byId.get('ACME-R-001')?.definedBy).toBe('acme');
    expect(compiled.normalize?.({ kind: 'Invoice' })).toEqual({
      customizationId: 'urn:acme',
      kind: 'Invoice',
    });
  });
});
