import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  RulesetError,
} from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import {
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  peppolRuleset,
  registeredRulesets,
  registerRuleset,
  resolveRuleset,
} from '../../src/index.ts';
import { EN16931, PEPPOL, PEPPOL_DK } from '../fixtures/rulesets.ts';

const PEPPOL_ID = PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID;
const CEN_ID = 'urn:cen.eu:en16931:2017';

/**
 * The ids of a composition.
 *
 * @param composition - The composition.
 * @returns The ids, in the order listed.
 */
const ids = (composition: readonly { readonly id: string }[]): string[] =>
  composition.map((ruleset) => ruleset.id);

describe('registry', () => {
  it('pre-registers the Peppol id (prefix) and the CIUS-ES-FACE id (exact), without national rules', () => {
    expect(registeredRulesets().slice(0, 2)).toEqual([
      {
        customizationId: PEPPOL_ID,
        matchPrefix: true,
        ruleset: [en16931Ruleset, peppolRuleset],
      },
      {
        customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID,
        matchPrefix: false,
        ruleset: [en16931Ruleset, esFaceRuleset],
      },
    ]);
    expect(
      registeredRulesets().filter((registration) => registration.customizationId === CEN_ID),
    ).toEqual([]);
    expect(registeredRulesets().every((registration) => Object.isFrozen(registration))).toBe(true);
    expect(
      registeredRulesets().some(
        (registration) =>
          registration.ruleset.includes(dkRuleset) ||
          registration.ruleset.includes(esFaceLenientRuleset),
      ),
    ).toBe(false);
  });

  it('resolves the CIUS-ES-FACE id exactly to EN 16931 plus CIUS-ES-FACE, never by prefix', () => {
    expect(ids(resolveRuleset({ customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID }))).toEqual([
      'en16931',
      'es-face',
    ]);
    expect(ids(resolveRuleset({ customizationId: `${CIUS_ES_FACE_CUSTOMIZATION_ID}#x` }))).toEqual([
      'en16931',
    ]);
  });

  it('resolves an explicit composition first, whatever the customization id', () => {
    expect(resolveRuleset({ customizationId: CEN_ID, ruleset: PEPPOL_DK })).toBe(PEPPOL_DK);
    expect(resolveRuleset({ customizationId: PEPPOL_ID, ruleset: EN16931 })).toBe(EN16931);
  });

  it('resolves the Peppol id to EN 16931 plus Peppol, and the plain CEN id to EN 16931 alone', () => {
    expect(ids(resolveRuleset({ customizationId: PEPPOL_ID }))).toEqual(['en16931', 'peppol']);
    expect(ids(resolveRuleset({ customizationId: CEN_ID }))).toEqual(['en16931']);
  });

  it('resolves the longest registered prefix among registrations that match by prefix', () => {
    const acme = defineRuleset({ id: 'acme', requires: [peppolRuleset], version: '1' });
    const sub = defineRuleset({ id: 'acme-sub', requires: [acme], version: '1' });
    registerRuleset({
      customizationId: `${PEPPOL_ID}#acme`,
      matchPrefix: true,
      ruleset: [...PEPPOL, acme],
    });
    registerRuleset({ customizationId: `${PEPPOL_ID}#acme#sub`, ruleset: [...PEPPOL, acme, sub] });

    expect(ids(resolveRuleset({ customizationId: `${PEPPOL_ID}#acme#other` }))).toEqual([
      'en16931',
      'peppol',
      'acme',
    ]);
    expect(ids(resolveRuleset({ customizationId: `${PEPPOL_ID}#acme#sub` }))).toEqual([
      'en16931',
      'peppol',
      'acme',
      'acme-sub',
    ]);
    expect(ids(resolveRuleset({ customizationId: `${PEPPOL_ID}#acme#sub#deeper` }))).toEqual([
      'en16931',
      'peppol',
      'acme',
    ]);
    expect(ids(resolveRuleset({ customizationId: `${PEPPOL_ID}#other` }))).toEqual([
      'en16931',
      'peppol',
    ]);
  });

  it('falls back to EN 16931 alone without a customization id, or for an id that does not declare Peppol', () => {
    const fallback = resolveRuleset({});

    expect(fallback).toEqual(EN16931);
    expect(Object.isFrozen(fallback)).toBe(true);
    expect(resolveRuleset({ customizationId: 'urn:unknown' })).toBe(fallback);
    expect(resolveRuleset({ customizationId: `${CEN_ID}#compliant#urn:x` })).toBe(fallback);
    expect(
      resolveRuleset({
        customizationId: `${CEN_ID}#compliant#urn:xoev-de:kosit:standard:xrechnung_3.0`,
      }),
    ).toBe(fallback);
  });

  it('lets a caller register the CEN id, and refuses a duplicate customization id', () => {
    const cen = defineRuleset({ id: 'cen-extra', requires: [en16931Ruleset], version: '1' });
    registerRuleset({ customizationId: CEN_ID, ruleset: [...EN16931, cen] });

    expect(ids(resolveRuleset({ customizationId: CEN_ID }))).toEqual(['en16931', 'cen-extra']);
    expect(() => {
      registerRuleset({ customizationId: PEPPOL_ID, ruleset: PEPPOL_DK });
    }).toThrow(
      new RulesetError(
        `Customization id \`${PEPPOL_ID}\` is already registered.`,
        'en16931+peppol+dk',
      ),
    );
    expect(() => {
      registerRuleset({ customizationId: CEN_ID, ruleset: EN16931 });
    }).toThrow(RulesetError);
  });

  it('compiles on registration so a broken composition fails early', () => {
    const broken = defineRuleset({
      disable: ['NOPE'],
      id: 'broken',
      requires: [peppolRuleset],
      version: '1',
    });

    expect(() => {
      registerRuleset({ customizationId: 'urn:broken', ruleset: [...PEPPOL, broken] });
    }).toThrow(RulesetError);
    expect(() => {
      registerRuleset({ customizationId: 'urn:missing', ruleset: [dkRuleset] });
    }).toThrow(
      new RulesetError('Ruleset `dk` requires `peppol`, which is not in the composition.', 'dk'),
    );
    expect(registeredRulesets().map((registration) => registration.customizationId)).not.toContain(
      'urn:broken',
    );
    expect(ids(resolveRuleset({ customizationId: 'urn:broken' }))).toEqual(['en16931']);
  });

  it('copies the registered composition, so the caller array cannot change it later', () => {
    const acme = defineRuleset({ id: 'acme-copy', requires: [peppolRuleset], version: '1' });
    const composition = [...PEPPOL, acme];
    registerRuleset({ customizationId: 'urn:acme-copy', ruleset: composition });
    composition.pop();

    expect(ids(resolveRuleset({ customizationId: 'urn:acme-copy' }))).toEqual([
      'en16931',
      'peppol',
      'acme-copy',
    ]);
  });
});
