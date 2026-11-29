import type { UncheckedInvoice } from '@einvoice-ts/core';

import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  createIssue,
  Decimal,
  DocumentKindError,
  RulesetError,
  ValidationError,
} from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import type { Ruleset } from '../../src/index.ts';

import {
  assertValid,
  compileRulesets,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  failureIssue,
  peppolRuleset,
  rule,
  RULE_ERROR_ID,
  ruleErrorIssue,
  validate,
} from '../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../fixtures/builders.ts';
import { EN16931, PEPPOL, PEPPOL_DK } from '../fixtures/rulesets.ts';

/** What a run of a Peppol document, or of `PEPPOL`, reports as its ruleset. */
const PEPPOL_INFO = {
  id: 'en16931+peppol',
  ids: ['en16931', 'peppol'],
  version: '1.3.16+3.0.22',
  versions: ['1.3.16', '3.0.22'],
};

/** What a run of a document that does not declare Peppol reports as its ruleset. */
const EN16931_INFO = { id: 'en16931', ids: ['en16931'], version: '1.3.16', versions: ['1.3.16'] };

describe('validate()', () => {
  it('accepts the official base invoice and credit note', () => {
    const invoice = validate(baseInvoice());
    const creditNote = validate(baseCreditNote());

    expect(invoice.ok).toBe(true);
    expect(invoice.issues).toEqual([]);
    // The default composition has no national rules, so nothing is gated on a country: every
    // rule is evaluated.
    expect(invoice.counts).toEqual({
      evaluated: compileRulesets(PEPPOL).rules.length,
      fatal: 0,
      rulesSkippedByLexical: 0,
      skippedByGate: 0,
      testsSkippedByLexical: 0,
      warning: 0,
    });
    expect(invoice.ruleset).toEqual({
      ...PEPPOL_INFO,
      customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
    });
    expect(invoice.document?.kind).toBe('Invoice');
    expect(creditNote.ok).toBe(true);
    expect(creditNote.document?.kind).toBe('CreditNote');
  });

  it('reports BR-01 and PEPPOL-EN16931-R001 on an empty invoice, with paths, XPaths and docs URLs', () => {
    const result = validate({ kind: 'Invoice' }, { ruleset: PEPPOL });
    const proofRules = new Set(['BR-01', 'PEPPOL-EN16931-R001']);

    expect(result.ok).toBe(false);
    expect(result.document).toBeUndefined();
    expect(result.ruleset).toEqual(PEPPOL_INFO);
    expect(result.counts).toEqual({
      evaluated: compileRulesets(PEPPOL).rules.length,
      fatal: result.issues.length,
      rulesSkippedByLexical: 0,
      skippedByGate: 0,
      testsSkippedByLexical: 0,
      warning: 0,
    });
    expect(result.fatal).toEqual(result.issues);
    expect(result.warnings).toEqual([]);
    expect(result.issues.filter((issue) => proofRules.has(issue.id))).toEqual([
      {
        bt: ['BT-24'],
        contextPath: [],
        contextXPath: '/ubl:Invoice',
        definedBy: 'en16931',
        docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/',
        family: 'BR',
        id: 'BR-01',
        message: 'An Invoice shall have a Specification identifier (BT-24).',
        path: ['customizationId'],
        pathString: 'customizationId',
        ruleset: PEPPOL_INFO,
        severity: 'fatal',
        source: 'rule',
        xpath: '/ubl:Invoice/cbc:CustomizationID',
      },
      {
        bt: [],
        contextPath: [],
        contextXPath: '/ubl:Invoice',
        definedBy: 'peppol',
        docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R001/',
        family: 'PEPPOL-EN16931-R',
        id: 'PEPPOL-EN16931-R001',
        message: 'Business process MUST be provided.',
        path: ['profileId'],
        pathString: 'profileId',
        ruleset: PEPPOL_INFO,
        severity: 'fatal',
        source: 'rule',
        xpath: '/ubl:Invoice/cbc:ProfileID',
      },
    ]);
  });

  it('uses the credit note tree for credit notes', () => {
    const result = validate({ kind: 'CreditNote' }, { ruleset: PEPPOL });

    expect(result.issues.map((issue) => issue.xpath)).toEqual(
      expect.arrayContaining([
        '/ubl:CreditNote/cbc:CustomizationID',
        '/ubl:CreditNote/cbc:ProfileID',
      ]),
    );
    expect(result.issues.every((issue) => issue.xpath.startsWith('/ubl:CreditNote'))).toBe(true);
  });

  it('judges the proof rules the way the Schematron does', () => {
    expect(
      mismatches(validate(patch(baseInvoice(), 'customizationId', '  ')), [
        fail('BR-01', { at: 'customizationId' }),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(patch(baseInvoice(), 'profileId', '')), [
        pass('PEPPOL-EN16931-R001'),
        pass('BR-01'),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(patch(baseInvoice(), 'profileId', undefined)), [
        fail('PEPPOL-EN16931-R001', { at: 'profileId' }),
      ]),
    ).toEqual([]);
  });

  it('resolves the composition from the customization id, or takes the option', () => {
    const cen = validate(patch(baseInvoice(), 'customizationId', 'urn:cen.eu:en16931:2017'));
    const explicit = validate({ kind: 'Invoice' }, { ruleset: EN16931 });

    expect(cen.ruleset).toEqual({ ...EN16931_INFO, customizationId: 'urn:cen.eu:en16931:2017' });
    expect(cen.ok).toBe(true);
    expect(explicit.issues.map((issue) => issue.id)).toContain('BR-01');
    expect(explicit.issues.map((issue) => issue.id)).not.toContain('PEPPOL-EN16931-R001');
    expect(explicit.ruleset.ids).toEqual(['en16931']);
  });

  it('runs Peppol rules only for a document that declares Peppol; every other id gets EN 16931', () => {
    const peppolIds = (issues: readonly { readonly id: string }[]) =>
      issues.map((issue) => issue.id).filter((id) => id.startsWith('PEPPOL-'));
    const missing = validate({ kind: 'Invoice' });
    const unknown = validate(patch(baseInvoice(), 'customizationId', 'urn:acme:unknown'));
    const cius = validate(
      patch(
        baseInvoice(),
        'customizationId',
        'urn:cen.eu:en16931:2017#compliant#urn:xoev-de:kosit:standard:xrechnung_3.0',
      ),
    );
    const suffixed = validate(
      patch(
        baseInvoice(),
        'customizationId',
        'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0#acme',
      ),
    );

    expect(missing.ruleset).toEqual(EN16931_INFO);
    expect(missing.ok).toBe(false);
    expect(missing.issues.map((issue) => issue.id)).toContain('BR-01');
    expect(peppolIds(missing.issues)).toEqual([]);
    expect(missing.counts.evaluated).toBe(compileRulesets(EN16931).rules.length);
    expect(unknown.ruleset).toEqual({ ...EN16931_INFO, customizationId: 'urn:acme:unknown' });
    expect(peppolIds(unknown.issues)).toEqual([]);
    expect(cius.ruleset.ids).toEqual(['en16931']);
    expect(peppolIds(cius.issues)).toEqual([]);
    expect(suffixed.ruleset.ids).toEqual(['en16931', 'peppol']);
    expect(validate(baseInvoice()).ruleset.ids).toEqual(['en16931', 'peppol']);
  });

  it('runs CIUS-ES-FACE for its customization id, without Peppol, and its constants in order', () => {
    const face = validate(patch(baseInvoice(), 'customizationId', CIUS_ES_FACE_CUSTOMIZATION_ID));

    expect(face.ruleset).toEqual({
      customizationId: CIUS_ES_FACE_CUSTOMIZATION_ID,
      id: 'en16931+es-face',
      ids: ['en16931', 'es-face'],
      version: '1.3.16+1.0.0',
      versions: ['1.3.16', '1.0.0'],
    });
    expect(face.issues.map((issue) => issue.id)).toContain('ES-FACE-R005');
    expect(face.issues.some((issue) => issue.id.startsWith('PEPPOL-'))).toBe(false);
    expect(face.issues.find((issue) => issue.id === 'ES-FACE-R005')).toMatchObject({
      definedBy: 'es-face',
      family: 'cius:ES-FACE',
    });
    expect(() => validate(baseInvoice(), { ruleset: [esFaceRuleset] })).toThrow(RulesetError);
    expect(() =>
      validate(baseInvoice(), { ruleset: [en16931Ruleset, esFaceLenientRuleset] }),
    ).toThrow(RulesetError);
  });

  it('runs national rules only when their constant is in the list, after peppolRuleset', () => {
    const danish = patch(
      patch(
        baseInvoice(),
        'accountingSupplierParty.party.postalAddress.country.identificationCode',
        'DK',
      ),
      'accountingSupplierParty.party.partyLegalEntity.companyId',
      undefined,
    );
    const byDefault = validate(danish);
    const withDk = validate(danish, { ruleset: PEPPOL_DK });

    expect(byDefault.issues.map((issue) => issue.id)).not.toContain('DK-R-002');
    expect(byDefault.ruleset.ids).toEqual(['en16931', 'peppol']);
    expect(withDk.issues.map((issue) => issue.id)).toContain('DK-R-002');
    expect(withDk.issues.find((issue) => issue.id === 'DK-R-002')?.definedBy).toBe('dk');
    expect(withDk.ruleset).toEqual({
      customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
      id: 'en16931+peppol+dk',
      ids: ['en16931', 'peppol', 'dk'],
      version: '1.3.16+3.0.22+3.0.22',
      versions: ['1.3.16', '3.0.22', '3.0.22'],
    });
    expect(() => validate(danish, { ruleset: [dkRuleset, peppolRuleset, ...EN16931] })).toThrow(
      new RulesetError('Ruleset `dk` must come after `peppol`.', 'dk'),
    );
    // A non-Danish supplier: the DK rules are in the list but skipped by the ruleset gate.
    expect(validate(baseInvoice(), { ruleset: PEPPOL_DK }).counts.skippedByGate).toBe(
      dkRuleset.rules.length,
    );
  });

  it('reports issues in list order: constant order, then rule order within a constant', () => {
    const failing = (id: string) =>
      rule.custom(id, { at: 'document', message: id, severity: 'warning', test: () => false });
    const x = defineRuleset({ id: 'x', rules: [failing('X-1'), failing('X-2')], version: '1' });
    const y = defineRuleset({ id: 'y', rules: [failing('Y-1')], version: '1' });
    const order = (composition: readonly Ruleset[]) =>
      validate(baseInvoice(), { ruleset: composition }).issues.map((issue) => issue.id);

    expect(order([x, y])).toEqual(['X-1', 'X-2', 'Y-1']);
    expect(order([y, x])).toEqual(['Y-1', 'X-1', 'X-2']);
  });

  it('throws for a composition that does not compile, before looking at the document', () => {
    expect(() => validate(baseInvoice(), { ruleset: [dkRuleset] })).toThrow(RulesetError);
    // An empty list validates nothing, which is never what a caller means.
    expect(() => validate(baseInvoice(), { ruleset: [] })).toThrow(
      new RulesetError('A composition needs at least one ruleset.', ''),
    );
  });

  it('throws for a ruleset option that is not a list of ruleset constants', () => {
    const notAList = new RulesetError(
      '`ruleset` must be a list of ruleset constants, e.g. `[en16931Ruleset, peppolRuleset]`.',
      '',
    );

    expect(() => validate(baseInvoice(), { ruleset: 'peppol' } as never)).toThrow(notAList);
    expect(() => validate(baseInvoice(), { ruleset: en16931Ruleset } as never)).toThrow(notAList);
    expect(() => validate(baseInvoice(), { ruleset: [en16931Ruleset, null] } as never)).toThrow(
      notAList,
    );
    expect(() => validate(baseInvoice(), { ruleset: [{ version: '1' }] } as never)).toThrow(
      notAList,
    );
    expect(() => assertValid(baseInvoice(), { ruleset: peppolRuleset } as never)).toThrow(notAList);
  });

  it('throws only for a document that is neither an invoice nor a credit note', () => {
    expect(() => validate({ kind: 'Order' } as unknown as UncheckedInvoice)).toThrow(
      new DocumentKindError({ actual: 'Order', expected: 'Invoice or CreditNote' }),
    );
    expect(() => validate({} as UncheckedInvoice)).toThrow(
      'Document kind mismatch: expected Invoice or CreditNote, found no `kind`.',
    );
    expect(() => validate({} as UncheckedInvoice)).toThrow(
      expect.objectContaining({ actual: 'no `kind`', expected: 'Invoice or CreditNote' }),
    );
  });

  it('skips gated rules, counts warnings, and stays ok with warnings only', () => {
    const ruleset = defineRuleset({
      id: 'gates',
      rules: [
        rule.custom('T-GATED', {
          at: 'document',
          message: 'never',
          severity: 'fatal',
          test: () => false,
          when: () => false,
        }),
        rule.custom('T-WARN', {
          at: 'document',
          message: 'soft',
          severity: 'warning',
          test: () => ({ data: { actual: 'x' } }),
          when: (ctx) => ctx.kind === 'Invoice',
        }),
      ],
      version: '1',
    });
    const result = validate(baseInvoice(), { ruleset: [ruleset] });

    expect(result.ok).toBe(true);
    expect(result.counts).toEqual({
      evaluated: 1,
      fatal: 0,
      rulesSkippedByLexical: 0,
      skippedByGate: 1,
      testsSkippedByLexical: 0,
      warning: 1,
    });
    expect(result.warnings.map((issue) => [issue.id, issue.data])).toEqual([
      ['T-WARN', { actual: 'x' }],
    ]);
    expect(result.warnings[0]?.docsUrl).toBeUndefined();
    expect(result.document).toBeDefined();
  });

  it('turns a throwing rule into one fatal EINV-RULE-ERROR issue and completes the run', () => {
    const ruleset = defineRuleset({
      id: 'throwing',
      rules: [
        rule.custom('T-THROW', {
          context: () => {
            throw new TypeError('boom');
          },
          message: 'm',
          severity: 'warning',
          test: () => true,
        }),
        rule.custom('T-BAD-AT', {
          at: 'document',
          message: 'm',
          severity: 'warning',
          test: () => ({ at: ['noSuchElement'] }),
        }),
        rule.custom('T-NON-ERROR', {
          at: 'document',
          message: 'm',
          severity: 'warning',
          test: () => {
            // eslint-disable-next-line @typescript-eslint/only-throw-error -- covers non-Error throws
            throw 'plain';
          },
        }),
        rule.custom('T-AFTER', {
          at: 'document',
          message: 'still runs',
          severity: 'warning',
          test: () => false,
        }),
      ],
      version: '1',
    });
    const result = validate(baseInvoice(), { ruleset: [ruleset] });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.id)).toEqual([
      RULE_ERROR_ID,
      RULE_ERROR_ID,
      RULE_ERROR_ID,
      'T-AFTER',
    ]);
    expect(result.issues[0]).toMatchObject({
      data: { error: 'boom', rule: 'T-THROW' },
      definedBy: 'throwing',
      family: 'custom',
      message: 'Rule T-THROW could not be evaluated: boom',
      path: [],
      severity: 'fatal',
      xpath: '/ubl:Invoice',
    });
    expect(result.issues[1]?.data?.['error']).toContain('noSuchElement');
    expect(result.issues[2]?.data).toEqual({ error: 'plain', rule: 'T-NON-ERROR' });
    expect(result.counts).toEqual({
      evaluated: 4,
      fatal: 3,
      rulesSkippedByLexical: 0,
      skippedByGate: 0,
      testsSkippedByLexical: 0,
      warning: 1,
    });
  });

  it('validates the normalized document and returns it on success', () => {
    const ruleset = defineRuleset({
      id: 'defaults',
      normalize: (document) => ({
        ...document,
        profileId: document.profileId ?? 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0',
      }),
      requires: [peppolRuleset],
      version: '1',
    });
    const result = validate(patch(baseInvoice(), 'profileId', undefined), {
      ruleset: [...PEPPOL, ruleset],
    });

    expect(result.ok).toBe(true);
    expect(result.document?.profileId).toBe('urn:fdc:peppol.eu:2017:poacc:billing:01:1.0');
  });

  it('places a refined path under the context node', () => {
    const ruleset = defineRuleset({
      id: 'refined',
      rules: [
        rule('BR-21', {
          at: 'invoiceLine[]',
          test: (line, ctx) => ctx.normSpace(line.id) !== '' || ctx.fail({ at: ['id'] }),
        }),
      ],
      version: '1',
    });
    const result = validate(patch(baseInvoice(), 'invoiceLine[1].id', ' '), {
      ruleset: [ruleset],
    });

    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({
      contextPath: ['invoiceLine', 1],
      contextXPath: '/ubl:Invoice/cac:InvoiceLine[2]',
      path: ['invoiceLine', 1, 'id'],
      xpath: '/ubl:Invoice/cac:InvoiceLine[2]/cbc:ID',
    });
  });
});

describe('assertValid()', () => {
  it('returns the document when valid', () => {
    expect(assertValid(baseInvoice()).id).toBe('Snippet1');
    expect(assertValid(baseCreditNote()).kind).toBe('CreditNote');
  });

  it('throws a ValidationError carrying the issues and the ruleset', () => {
    expect(() => assertValid({ kind: 'Invoice' })).toThrow(ValidationError);

    const caught = ((): unknown => {
      try {
        return assertValid(patch(baseInvoice(), 'customizationId', undefined), {
          ruleset: EN16931,
        });
      } catch (error) {
        return error;
      }
    })();

    expect(caught).toBeInstanceOf(ValidationError);
    const error = caught as ValidationError;
    expect(error.issues.map((issue) => issue.id)).toEqual(['BR-01']);
    expect(error.ruleset.id).toBe('en16931');
    expect(error.message).toBe(
      'Validation against en16931@1.3.16 failed with 1 fatal issue(s): BR-01.',
    );
  });
});

describe('issue construction', () => {
  const env = {
    definedBy: 'x',
    kind: 'Invoice',
    ruleset: { id: 'x', ids: ['x'], version: '1', versions: ['1'] },
  } as const;
  const custom = rule.custom('T-1', {
    at: 'document',
    docsUrl: 'https://acme.example/T-1',
    message: 'm',
    severity: 'warning',
    test: () => false,
  });

  it('omits data and docsUrl when there are none, and keeps them when there are', () => {
    const bare = failureIssue(custom, { node: {}, path: [] }, false, env);
    const rich = failureIssue(
      custom,
      { node: {}, path: ['invoiceLine', 0] },
      { at: ['id'], data: { expected: '1' } },
      env,
    );

    expect(bare).toEqual({
      bt: [],
      contextPath: [],
      contextXPath: '/ubl:Invoice',
      definedBy: 'x',
      docsUrl: 'https://acme.example/T-1',
      family: 'custom',
      id: 'T-1',
      message: 'm',
      path: [],
      pathString: '',
      ruleset: env.ruleset,
      severity: 'warning',
      source: 'rule',
      xpath: '/ubl:Invoice',
    });
    expect(rich).toMatchObject({
      data: { expected: '1' },
      path: ['invoiceLine', 0, 'id'],
      xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cbc:ID',
    });
    expect(ruleErrorIssue(custom, new Error('e'), env).docsUrl).toBeUndefined();
  });
});

describe('validate() with parser diagnostics', () => {
  const diagnostic = createIssue({
    data: { element: 'cbc:UUID' },
    id: 'EINV-XML-EMPTY',
    message: 'Element cbc:UUID is empty.',
    path: [],
    severity: 'warning',
    source: 'structure',
    xpath: '/ubl:Invoice/cbc:UUID',
  });

  it('hands the diagnostics to the rules through the context, none by default', () => {
    const seen: (readonly string[])[] = [];
    const ruleset = defineRuleset({
      id: 'diagnostics',
      rules: [
        rule.custom('T-DIAG', {
          at: 'document',
          message: 'm',
          severity: 'warning',
          test: (document, ctx) => {
            seen.push(ctx.diagnostics.map((issue) => issue.id));
            return document.kind === 'Invoice';
          },
        }),
      ],
      version: '1',
    });

    validate(baseInvoice(), { ruleset: [ruleset] });
    const result = validate(baseInvoice(), { diagnostics: [diagnostic], ruleset: [ruleset] });

    expect(seen).toEqual([[], ['EINV-XML-EMPTY']]);
    expect(result.issues).toEqual([]);
  });

  it('does not copy the diagnostics into the result, only what the rules make of them', () => {
    const result = validate(baseInvoice(), { diagnostics: [diagnostic] });

    expect(result.issues.map((issue) => issue.id)).toEqual(['PEPPOL-EN16931-R008']);
    expect(result.issues[0]).toMatchObject({
      data: { element: 'cbc:UUID' },
      path: [],
      severity: 'fatal',
      source: 'rule',
      xpath: '/ubl:Invoice/cbc:UUID',
    });
    expect(assertValid(baseInvoice(), { diagnostics: [] }).id).toBe('Snippet1');
  });
});

describe('validate() lexical pre-pass', () => {
  const price = 'invoiceLine[0].price.priceAmount';
  const LEXICAL = 'EINV-XSD-LEXICAL';

  it('reports one fatal EINV-XSD-LEXICAL per invalid leaf, first, and skips the dependent rules', () => {
    const valid = validate(baseInvoice());
    const result = validate(patch(baseInvoice(), `${price}.value`, 'abc'));
    const ids = result.issues.map((issue) => issue.id);

    expect(result.ok).toBe(false);
    expect(ids.filter((id) => id === LEXICAL)).toHaveLength(1);
    expect(ids[0]).toBe(LEXICAL);
    expect(ids).not.toContain(RULE_ERROR_ID);
    // BR-27 (price >= 0) and R120 (line arithmetic) cast the price on that line: two tests
    // skipped, nothing reported. The line amounts themselves are fine, so BR-CO-10 runs.
    expect(ids).not.toContain('BR-27');
    expect(ids).not.toContain('PEPPOL-EN16931-R120');
    expect(ids.filter((id) => id !== LEXICAL)).toEqual([]);
    expect(result.issues[0]).toMatchObject({
      data: { expected: 'xs:decimal', value: 'abc' },
      family: 'xsd',
      path: ['invoiceLine', 0, 'price', 'priceAmount'],
      severity: 'fatal',
      source: 'structure',
      xpath: '/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:PriceAmount',
    });
    expect(result.counts).toEqual({
      ...valid.counts,
      fatal: 1,
      testsSkippedByLexical: 2,
    });
  });

  it('skips only the context node that depends on the invalid value', () => {
    const ruleset = defineRuleset({
      id: 'per-hit',
      rules: [
        rule('BR-27', {
          context: (view) => view.lines(),
          test: (line, ctx) =>
            ctx.dec(line.price?.priceAmount)?.ge(Decimal.ZERO) === true || ctx.fail(),
        }),
      ],
      version: '1',
    });
    const document = patch(
      patch(baseInvoice(), `${price}.value`, 'INF'),
      'invoiceLine[1].price.priceAmount.value',
      '-1',
    );
    const result = validate(document, { ruleset: [ruleset] });

    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, price],
      ['BR-27', 'invoiceLine[1]'],
    ]);
    expect(result.counts).toEqual({
      evaluated: 1,
      fatal: 2,
      rulesSkippedByLexical: 0,
      skippedByGate: 0,
      testsSkippedByLexical: 1,
      warning: 0,
    });
  });

  it('skips a whole rule whose context or gate casts the invalid value', () => {
    const ruleset = defineRuleset({
      id: 'casting-context',
      rules: [
        rule.custom('T-CONTEXT', {
          context: (view, ctx) =>
            view
              .lines()
              .filter((line) => ctx.dec(line.node.price?.priceAmount)?.isZero() === false),
          message: 'm',
          severity: 'fatal',
          test: () => false,
        }),
        rule.custom('T-GATE', {
          at: 'document',
          message: 'm',
          severity: 'fatal',
          test: () => false,
          when: (ctx) => ctx.dec(ctx.view.root.legalMonetaryTotal?.payableAmount) !== null,
        }),
        rule.custom('T-AFTER', {
          at: 'document',
          message: 'still runs',
          severity: 'warning',
          test: () => false,
        }),
      ],
      version: '1',
    });
    const document = patch(
      patch(baseInvoice(), `${price}.value`, 'abc'),
      'legalMonetaryTotal.payableAmount.value',
      'NaN',
    );
    const result = validate(document, { ruleset: [ruleset] });

    expect(result.issues.map((issue) => issue.id)).toEqual([LEXICAL, LEXICAL, 'T-AFTER']);
    expect(result.counts).toEqual({
      evaluated: 1,
      fatal: 2,
      rulesSkippedByLexical: 2,
      skippedByGate: 0,
      testsSkippedByLexical: 0,
      warning: 1,
    });
  });

  it('reports a lexical error about a value it did not find as EINV-RULE-ERROR', () => {
    const ruleset = defineRuleset({
      id: 'uncovered',
      rules: [
        rule.custom('T-LEX', {
          at: 'document',
          message: 'm',
          severity: 'warning',
          test: (_document, ctx) => ctx.dec('not-in-the-document') !== null,
        }),
      ],
      version: '1',
    });
    const result = validate(baseInvoice(), { ruleset: [ruleset] });

    expect(result.issues.map((issue) => issue.id)).toEqual([RULE_ERROR_ID]);
    expect(result.issues[0]?.data?.['error']).toContain('not-in-the-document');
    expect(result.counts.testsSkippedByLexical).toBe(0);
    expect(result.counts.rulesSkippedByLexical).toBe(0);
  });

  it('treats a date the same way, and leaves the format rule to judge a timezone', () => {
    const valid = validate(baseInvoice());
    const document = patch(
      patch(baseInvoice(), 'invoicePeriod', { endDate: '2017-02-30', startDate: '2017-11-02' }),
      'issueDate',
      '2017-11-13Z',
    );
    const result = validate(document);
    const ids = result.issues.map((issue) => issue.id);

    // The timezone is lexically fine (PEPPOL-EN16931-F001 alone rejects it); F001 is a format
    // check, not a cast, so it also reports the impossible date. BR-29 casts the period's end
    // date and is the one test skipped.
    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'invoicePeriod.endDate'],
      ['PEPPOL-EN16931-F001', 'issueDate'],
      ['PEPPOL-EN16931-F001', 'invoicePeriod.endDate'],
    ]);
    expect(ids).not.toContain('BR-29');
    expect(result.counts).toEqual({ ...valid.counts, fatal: 3, testsSkippedByLexical: 1 });
  });

  it('skips the tests that sum by a charge indicator it cannot read', () => {
    const valid = validate(baseInvoice());
    const charge = patch(baseInvoice(), 'allowanceCharge[0].chargeIndicator', 'TRUE');
    const result = validate(charge);

    // Only the pre-pass and the literal format check (R043) report: no BR-CO-11/12 on the
    // totals, no BR-S-08 on the VAT breakdown, no crash. Those three tests are the ones skipped;
    // the rules whose context is the charge itself just have no node to test.
    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'allowanceCharge[0].chargeIndicator'],
      ['PEPPOL-EN16931-R043', 'allowanceCharge[0].chargeIndicator'],
    ]);
    expect(result.counts).toEqual({
      ...valid.counts,
      fatal: 2,
      rulesSkippedByLexical: 0,
      testsSkippedByLexical: 3,
    });
    expect(
      result.counts.evaluated + result.counts.skippedByGate + result.counts.rulesSkippedByLexical,
    ).toBe(compileRulesets(PEPPOL).rules.length);
    for (const indicator of ['yes', '']) {
      const ids = validate(patch(charge, 'allowanceCharge[0].chargeIndicator', indicator))
        .issues.map((issue) => issue.id)
        .filter((id) => id !== 'PEPPOL-EN16931-R008');
      expect(ids).toEqual([LEXICAL, 'PEPPOL-EN16931-R043']);
    }
  });

  it('skips the line arithmetic for a line allowance it cannot read, and reads 1 and 0', () => {
    // A 10.00 allowance and a 10.00 charge net to zero, so the line and document totals hold.
    const withAllowance = patch(baseInvoice(), 'invoiceLine[0].allowanceCharge', [
      {
        allowanceChargeReason: 'Discount',
        amount: { currencyId: 'EUR', value: '10.00' },
        chargeIndicator: 'false',
      },
      {
        allowanceChargeReason: 'Freight',
        amount: { currencyId: 'EUR', value: '10.00' },
        chargeIndicator: 'true',
      },
    ]);
    expect(validate(withAllowance).issues.map((issue) => issue.id)).toEqual([]);

    const unreadable = validate(
      patch(withAllowance, 'invoiceLine[0].allowanceCharge[0].chargeIndicator', 'FALSE'),
    );
    expect(unreadable.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'invoiceLine[0].allowanceCharge[0].chargeIndicator'],
      ['PEPPOL-EN16931-R043', 'invoiceLine[0].allowanceCharge[0].chargeIndicator'],
    ]);

    // `0` is an xs:boolean the CEN reading accepts and the Peppol reading only formats.
    const zero = validate(
      patch(withAllowance, 'invoiceLine[0].allowanceCharge[0].chargeIndicator', '0'),
    );
    expect(zero.issues.map((issue) => issue.id)).not.toContain(LEXICAL);
    expect(zero.counts.rulesSkippedByLexical + zero.counts.testsSkippedByLexical).toBe(0);
  });

  it('still judges the other document allowances and charges next to an unreadable indicator', () => {
    const rules = compileRulesets(PEPPOL).rules.length;
    const [insurance] = baseInvoice().allowanceCharge ?? [];
    // [0] the base example's valid charge, [1] an allowance with nothing but its indicator,
    // [2] a charge with an unknown reason code and a zero standard rate.
    const document = patch(baseInvoice(), 'allowanceCharge', [
      insurance,
      { chargeIndicator: 'false' },
      {
        ...insurance,
        allowanceChargeReasonCode: 'XXX',
        taxCategory: { id: 'S', percent: '0', taxScheme: { id: 'VAT' } },
      },
    ]);
    const others = [
      ['BR-31', 'allowanceCharge[1].amount'],
      ['BR-32', 'allowanceCharge[1].taxCategory.id'],
      ['BR-33', 'allowanceCharge[1].allowanceChargeReason'],
      ['BR-CO-21', 'allowanceCharge[1]'],
      ['BR-CL-20', 'allowanceCharge[2].allowanceChargeReasonCode'],
      ['BR-S-07', 'allowanceCharge[2].taxCategory.percent'],
      ['PEPPOL-EN16931-CL003', 'allowanceCharge[2].allowanceChargeReasonCode'],
    ];
    const valid = validate(document);
    expect(valid.issues.map((issue) => [issue.id, issue.pathString])).toEqual(
      expect.arrayContaining([
        ...others,
        ['BR-CO-11', 'legalMonetaryTotal.allowanceTotalAmount'],
        ['BR-CO-12', 'legalMonetaryTotal.chargeTotalAmount'],
      ]),
    );

    const result = validate(patch(document, 'allowanceCharge[0].chargeIndicator', 'TRUE'));

    // Every finding on [1] and [2] survives; only the sums that read [0]'s indicator are skipped:
    // BR-CO-11, BR-CO-12 and BR-S-08 ([0] is standard rated).
    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'allowanceCharge[0].chargeIndicator'],
      ...others.slice(0, 6),
      ['PEPPOL-EN16931-R043', 'allowanceCharge[0].chargeIndicator'],
      others[6],
    ]);
    expect(result.counts).toMatchObject({ rulesSkippedByLexical: 0, testsSkippedByLexical: 3 });
    expect(
      result.counts.evaluated + result.counts.skippedByGate + result.counts.rulesSkippedByLexical,
    ).toBe(rules);
  });

  it('still judges the allowances of other lines next to an unreadable line indicator', () => {
    const rules = compileRulesets(PEPPOL).rules.length;
    const document = patch(
      patch(baseInvoice(), 'invoiceLine[0].allowanceCharge', [
        {
          allowanceChargeReason: 'Discount',
          amount: { currencyId: 'EUR', value: '10.00' },
          chargeIndicator: 'false',
        },
        {
          allowanceChargeReason: 'Freight',
          amount: { currencyId: 'EUR', value: '10.00' },
          chargeIndicator: 'true',
        },
      ]),
      'invoiceLine[1].allowanceCharge',
      [{ chargeIndicator: 'false' }],
    );
    const lineOne = [
      ['BR-41', 'invoiceLine[1].allowanceCharge[0].amount'],
      ['BR-42', 'invoiceLine[1].allowanceCharge[0].allowanceChargeReason'],
      ['BR-CO-23', 'invoiceLine[1].allowanceCharge[0]'],
    ];
    expect(validate(document).issues.map((issue) => [issue.id, issue.pathString])).toEqual(lineOne);

    const result = validate(
      patch(document, 'invoiceLine[0].allowanceCharge[0].chargeIndicator', 'FALSE'),
    );

    // Line 1 keeps BR-41, BR-42 and BR-CO-23; line 0 skips only R120, and nothing else.
    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'invoiceLine[0].allowanceCharge[0].chargeIndicator'],
      ...lineOne,
      ['PEPPOL-EN16931-R043', 'invoiceLine[0].allowanceCharge[0].chargeIndicator'],
    ]);
    expect(result.counts).toMatchObject({ rulesSkippedByLexical: 0, testsSkippedByLexical: 1 });
    expect(
      result.counts.evaluated + result.counts.skippedByGate + result.counts.rulesSkippedByLexical,
    ).toBe(rules);
  });

  it('reports a character XML does not allow in a note as one issue more, at the note', () => {
    const valid = validate(patch(baseInvoice(), 'note', ['Pasted text']));
    const result = validate(patch(baseInvoice(), 'note', ['Pasted text\u0001']));

    expect(valid.ok).toBe(true);
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => [issue.id, issue.pathString])).toEqual([
      [LEXICAL, 'note[0]'],
      ...valid.issues.map((issue) => [issue.id, issue.pathString]),
    ]);
  });

  it('runs on the normalized document and accepts whitespace the cast collapses', () => {
    const ruleset = defineRuleset({
      id: 'normalizing',
      normalize: (document) => patch(document, `${price}.value`, ' 400 '),
      requires: [peppolRuleset],
      version: '1',
    });
    const result = validate(patch(baseInvoice(), `${price}.value`, 'NaN'), {
      ruleset: [...PEPPOL, ruleset],
    });

    expect(result.issues.map((issue) => issue.id)).not.toContain(LEXICAL);
    expect(result.counts.testsSkippedByLexical).toBe(0);
  });
});
