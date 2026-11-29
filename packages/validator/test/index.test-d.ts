import type {
  CreditNote,
  Document,
  DocumentPaths,
  DroppedRoot,
  Invoice,
  Issue,
  UncheckedCreditNote,
  UncheckedDocument,
  UncheckedInvoice,
  UncheckedInvoiceLine,
  UncheckedLegalMonetaryTotal,
} from '@einvoice-ts/core';
import type {
  CompiledRuleset,
  Hit,
  Rule,
  RuleContext,
  Ruleset,
  RulesetComposition,
  RulesetRegistration,
  SpecCodeListId,
  ValidateOptions,
  ValidationResult,
  Verdict,
  WithTaxScheme,
} from '@einvoice-ts/validator';

import {
  assertValid,
  compileRulesets,
  createDocumentView,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  PACKAGE_NAME,
  peppolRuleset,
  registerRuleset,
  resolveRuleset,
  rule,
  taxSchemeIsVatExact,
  taxSchemeIsVatNorm,
  validate,
} from '@einvoice-ts/validator';
import { describe, expectTypeOf, it } from 'vitest';

describe('@einvoice-ts/validator types', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@einvoice-ts/validator'>();
  });

  it('narrows the validated document by document kind and on `ok`', () => {
    const unchecked = {} as UncheckedInvoice;
    const result = validate(unchecked);

    expectTypeOf(result).toEqualTypeOf<ValidationResult<Invoice>>();
    if (result.ok) {
      expectTypeOf(result.document).toEqualTypeOf<Invoice>();
    } else {
      expectTypeOf(result.document).toEqualTypeOf<undefined>();
    }
    expectTypeOf(validate({} as UncheckedCreditNote)).toEqualTypeOf<ValidationResult<CreditNote>>();
    expectTypeOf(validate({} as Invoice)).toEqualTypeOf<ValidationResult<Invoice>>();
    expectTypeOf(validate({} as UncheckedDocument)).toEqualTypeOf<ValidationResult>();
    expectTypeOf(assertValid(unchecked)).toEqualTypeOf<Invoice>();
    expectTypeOf(assertValid({} as UncheckedCreditNote)).toEqualTypeOf<CreditNote>();
    expectTypeOf(assertValid({} as Document)).toEqualTypeOf<Document>();
  });

  it('types the node of an `at` rule from the DocumentPaths key', () => {
    const total = rule('BR-CO-10', {
      at: 'legalMonetaryTotal',
      test: (node) => node.payableAmount !== undefined,
    });
    const line = rule('BR-21', {
      at: 'invoiceLine[]',
      test: (node, ctx, hit) => hit.node === node && ctx.kind === 'Invoice',
    });
    const document = rule('BR-01', { at: 'document', test: () => true });

    expectTypeOf(total).toEqualTypeOf<Rule<UncheckedLegalMonetaryTotal>>();
    expectTypeOf(line).toEqualTypeOf<Rule<UncheckedInvoiceLine>>();
    expectTypeOf(document).toEqualTypeOf<Rule<DocumentPaths['document']>>();
    expectTypeOf(total).toExtend<Rule>();
  });

  it('infers the node of a `context` rule from the selector', () => {
    const custom = rule.custom('ACME-R-001', {
      context: (view) => view.lines(),
      message: 'm',
      severity: 'fatal',
      test: (line): Verdict => line.id !== undefined,
    });

    expectTypeOf(custom).toEqualTypeOf<
      Rule<import('@einvoice-ts/core').UncheckedCreditNoteLine | UncheckedInvoiceLine>
    >();
    expectTypeOf<Hit<string>>().toExtend<{ readonly node: string }>();
  });

  it('rejects ids outside the spec table and metadata on spec rules', () => {
    expectTypeOf(rule).toBeFunction();
    // @ts-expect-error - not a rule of the specification the validator implements
    rule('BR-99', { at: 'document', test: () => true });
    // @ts-expect-error - a table-driven structural rule belongs to the parser
    rule('UBL-CR-001', { at: 'document', test: () => true });
    // @ts-expect-error - severity comes from the spec table, not from the definition
    rule('BR-01', { at: 'document', severity: 'fatal', test: () => true });
    // @ts-expect-error - a custom rule needs its message and severity
    rule.custom('ACME-R-001', { at: 'document', test: () => true });
  });

  it('composes ruleset constants as a list, never a single constant', () => {
    expectTypeOf<ValidateOptions['ruleset']>().toEqualTypeOf<RulesetComposition | undefined>();
    expectTypeOf<RulesetComposition>().toEqualTypeOf<readonly Ruleset[]>();
    expectTypeOf(en16931Ruleset).toEqualTypeOf<Ruleset>();
    expectTypeOf(peppolRuleset).toEqualTypeOf<Ruleset>();
    expectTypeOf(dkRuleset).toEqualTypeOf<Ruleset>();
    expectTypeOf(esFaceRuleset).toEqualTypeOf<Ruleset>();
    expectTypeOf(esFaceLenientRuleset).toEqualTypeOf<Ruleset>();
    expectTypeOf(
      defineRuleset({ id: 'acme', requires: [peppolRuleset], version: '1' }),
    ).toEqualTypeOf<Ruleset>();
    expectTypeOf(compileRulesets([en16931Ruleset, peppolRuleset])).toEqualTypeOf<CompiledRuleset>();
    expectTypeOf(resolveRuleset({})).toEqualTypeOf<RulesetComposition>();
    expectTypeOf(registerRuleset).parameter(0).toEqualTypeOf<RulesetRegistration>();
    expectTypeOf<Ruleset['requires']>().toEqualTypeOf<readonly Ruleset[]>();
    expectTypeOf<Ruleset['when']>().toEqualTypeOf<((ctx: RuleContext) => boolean) | undefined>();

    validate({} as UncheckedInvoice, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] });
    validate({} as UncheckedInvoice, { ruleset: [en16931Ruleset] as const });
    validate({} as UncheckedInvoice, {
      ruleset: [en16931Ruleset, esFaceRuleset, esFaceLenientRuleset],
    });
    // @ts-expect-error - a single constant must be wrapped in a list
    validate({} as UncheckedInvoice, { ruleset: peppolRuleset });
    // @ts-expect-error - `extends` is gone; declare the dependency with `requires`
    defineRuleset({ extends: peppolRuleset, id: 'acme', version: '1' });
    // @ts-expect-error - `packs` is gone; a national ruleset is a constant in the list
    defineRuleset({ id: 'acme', packs: [dkRuleset], version: '1' });
  });

  it('exports the types its public signatures are written in', () => {
    expectTypeOf(taxSchemeIsVatExact).parameter(0).toEqualTypeOf<undefined | WithTaxScheme>();
    expectTypeOf(taxSchemeIsVatNorm).parameter(0).toEqualTypeOf<undefined | WithTaxScheme>();
    expectTypeOf<RuleContext['codes']['has']>().parameter(0).toEqualTypeOf<SpecCodeListId>();
    expectTypeOf<'BR-CL-01-1'>().toExtend<SpecCodeListId>();
  });

  it('types the parser diagnostics as an optional input and a context field', () => {
    expectTypeOf<ValidateOptions['diagnostics']>().toEqualTypeOf<readonly Issue[] | undefined>();
    expectTypeOf<RuleContext['diagnostics']>().toEqualTypeOf<readonly Issue[]>();
    validate({} as UncheckedInvoice, { diagnostics: [] as readonly Issue[] });
    // @ts-expect-error - diagnostics are the parser's issues, not ids
    validate({} as UncheckedInvoice, { diagnostics: ['EINV-XML-EMPTY'] });
  });

  it('takes the dropped elements as an optional input, and gives hits their own node type', () => {
    expectTypeOf<ValidateOptions['dropped']>().toEqualTypeOf<readonly DroppedRoot[] | undefined>();
    expectTypeOf(createDocumentView)
      .parameter(1)
      .toEqualTypeOf<undefined | { readonly dropped?: readonly DroppedRoot[] }>();
    expectTypeOf(
      createDocumentView({ kind: 'Invoice' }).match<string>('cac:Country/cbc:IdentificationCode'),
    ).toEqualTypeOf<readonly Hit<string>[]>();
  });
});
