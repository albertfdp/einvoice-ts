import { SPEC_VERSIONS } from '@einvoice-ts/core';
import * as validator from '@einvoice-ts/validator';
import { describe, expect, it } from 'vitest';

describe('@einvoice-ts/validator', () => {
  it('exports its package name', () => {
    expect(validator.PACKAGE_NAME).toBe('@einvoice-ts/validator');
  });

  it('exports the engine, the extension API, the rulesets and the identifier checks', () => {
    expect(Object.keys(validator).sort()).toEqual([
      'LexicalError',
      'PACKAGE_NAME',
      'RULE_ERROR_ID',
      'SPEC',
      'XSD_LEXICAL_ID',
      'assertValid',
      'chargeIndicatorKind',
      'compileRulesets',
      'createDocumentView',
      'createRuleContext',
      'defineRuleset',
      'dkRuleset',
      'en16931Ruleset',
      'esFaceLenientRuleset',
      'esFaceRuleset',
      'failureIssue',
      'identifiers',
      'normalizeSpace',
      'peppolRuleset',
      'registerRuleset',
      'registeredRulesets',
      'resolveDocumentRuleset',
      'resolveRuleset',
      'rule',
      'ruleErrorIssue',
      'selectPath',
      'taxSchemeIsVatExact',
      'taxSchemeIsVatNorm',
      'validate',
    ]);
    expect(Object.keys(validator.identifiers).sort()).toEqual([
      'abn',
      'checkCF',
      'checkCodiceIPA',
      'checkPIVAseIT',
      'dkCvr',
      'dkPNumber',
      'dkSeNumber',
      'gln',
      'luhnSe',
      'mod11',
      'mod97Be',
      'nlKvk',
      'nlOin',
      'nlVat',
      'tinGr',
    ]);
  });

  it('carries the specification versions and requirements on the built-in rulesets', () => {
    expect(validator.SPEC).toEqual({
      cen: '1.3.15',
      cenTests: '1.3.16',
      peppol: '3.0.21',
      release: '2026-05',
    });
    expect(validator.en16931Ruleset).toMatchObject({
      id: 'en16931',
      requires: [],
      spec: validator.SPEC,
      version: SPEC_VERSIONS.cen,
    });
    expect(validator.peppolRuleset).toMatchObject({
      id: 'peppol',
      requires: [validator.en16931Ruleset],
      spec: validator.SPEC,
      version: '3.0.21',
    });
    expect(validator.dkRuleset).toMatchObject({
      id: 'dk',
      requires: [validator.peppolRuleset],
      spec: validator.SPEC,
      version: '3.0.21',
    });
    expect(validator.esFaceRuleset).toMatchObject({
      id: 'es-face',
      requires: [validator.en16931Ruleset],
      spec: { ...validator.SPEC, ciusEsFace: '1.0.0' },
      version: '1.0.0',
    });
    expect(validator.esFaceLenientRuleset).toMatchObject({
      disable: ['ES-FACE-R007'],
      id: 'es-face-lenient',
      requires: [validator.esFaceRuleset],
      rules: [],
      version: '1.0.0',
    });
    expect(validator.en16931Ruleset.when).toBeUndefined();
    expect(validator.peppolRuleset.when).toBeUndefined();
    expect(validator.dkRuleset.when).toBeTypeOf('function');
    expect(validator.esFaceRuleset.when).toBeUndefined();
  });

  it('wires every family file into its ruleset constant', () => {
    const ids = (ruleset: validator.Ruleset) => ruleset.rules.map((rule) => rule.id);

    expect(ids(validator.en16931Ruleset)).toContain('BR-01');
    expect(ids(validator.en16931Ruleset)).not.toContain('PEPPOL-EN16931-R001');
    expect(ids(validator.peppolRuleset)).toContain('PEPPOL-EN16931-R001');
    expect(ids(validator.peppolRuleset)).not.toContain('DK-R-002');
    expect(ids(validator.dkRuleset)).toContain('DK-R-002');
    expect(ids(validator.esFaceRuleset)).toEqual(
      expect.arrayContaining(['ES-FACE-R001', 'ES-FACE-R101', 'ES-FACE-R201']),
    );
    expect(ids(validator.en16931Ruleset).some((id) => id.startsWith('ES-FACE-'))).toBe(false);
    expect(
      validator
        .compileRulesets([validator.en16931Ruleset, validator.peppolRuleset])
        .rules.map((entry) => `${entry.rule.id}@${entry.definedBy}`),
    ).toEqual(expect.arrayContaining(['BR-01@en16931', 'PEPPOL-EN16931-R001@peppol']));
  });
});
