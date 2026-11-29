import type { UncheckedInvoice } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import { createRuleContext } from '../../src/engine/context.ts';
import { rule } from '../../src/engine/rule.ts';
import { createDocumentView } from '../../src/engine/view.ts';
import { SPEC_RULES } from '../../src/generated/spec-messages.generated.ts';

const invoice: UncheckedInvoice = {
  customizationId: 'x',
  invoiceLine: [{ id: '1' }, { id: '2' }],
  kind: 'Invoice',
};
const view = createDocumentView(invoice);
const ctx = createRuleContext(view);

describe('rule()', () => {
  it('takes severity, message, family, business terms and docs URL verbatim from the spec table', () => {
    const br01 = rule('BR-01', { at: 'document', test: () => true });

    expect(br01).toMatchObject({
      bt: SPEC_RULES['BR-01'].bt,
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/',
      family: 'BR',
      id: 'BR-01',
      message: 'An Invoice shall have a Specification identifier (BT-24).',
      severity: 'fatal',
    });
    expect(Object.isFrozen(br01)).toBe(true);
    expect(br01.when).toBeUndefined();
  });

  it('anchors an `at` rule at the DocumentPaths key, through the memoized view', () => {
    const lines = rule('BR-21', { at: 'invoiceLine[]', test: (line) => line.id !== undefined });

    expect(lines.context(view, ctx).map((hit) => hit.path)).toEqual([
      ['invoiceLine', 0],
      ['invoiceLine', 1],
    ]);
    expect(lines.context(view, ctx)).toBe(view.select('invoiceLine[]'));
  });

  it('uses a `context` selector as given and keeps `when`', () => {
    const hits: [] = [];
    const context = (): [] => hits;
    const when = (): boolean => false;
    const r = rule('BR-02', { context, test: () => true, when });

    expect(r.context(view, ctx)).toBe(hits);
    expect(r.when).toBe(when);
  });

  it('throws at definition time for an id that is not in the spec table', () => {
    expect(() => rule('BR-99' as 'BR-01', { at: 'document', test: () => true })).toThrow(
      new RangeError(
        'Unknown rule id `BR-99`: not a rule of the pinned specification that the validator implements. Custom rules are built with rule.custom().',
      ),
    );
    // Table-driven structural ids are the parser's, not the engine's.
    expect(() => rule('UBL-CR-001' as 'BR-01', { at: 'document', test: () => true })).toThrow(
      RangeError,
    );
  });

  it('throws for a definition with neither `at` nor `context`', () => {
    expect(() =>
      rule('BR-01', { test: () => true } as unknown as { at: 'document'; test: () => true }),
    ).toThrow(new TypeError('Rule `BR-01` needs either `at` or `context`.'));
  });
});

describe('rule.custom()', () => {
  it('takes its metadata inline, with defaults for what is omitted', () => {
    const custom = rule.custom('ACME-R-001', {
      at: 'document',
      message: 'A purchase order reference is required.',
      severity: 'warning',
      test: (document) => document.orderReference !== undefined,
    });

    expect(custom).toMatchObject({
      bt: [],
      family: 'custom',
      id: 'ACME-R-001',
      message: 'A purchase order reference is required.',
      severity: 'warning',
    });
    expect(custom.docsUrl).toBeUndefined();
    expect(custom.test(invoice, ctx, { node: invoice, path: [] })).toBe(false);
  });

  it('keeps the family, business terms and docs URL it is given', () => {
    const custom = rule.custom('ACME-R-002', {
      bt: ['BT-13'],
      context: () => [],
      docsUrl: 'https://acme.example/rules/ACME-R-002',
      family: 'ACME',
      message: 'm',
      severity: 'fatal',
      test: () => true,
    });

    expect(custom).toMatchObject({
      bt: ['BT-13'],
      docsUrl: 'https://acme.example/rules/ACME-R-002',
      family: 'ACME',
    });
  });

  it('refuses ids of the specification, structural ones included', () => {
    const definition = {
      at: 'document',
      message: 'm',
      severity: 'fatal',
      test: () => true,
    } as const;

    expect(() => rule.custom('BR-01', definition)).toThrow(
      new RangeError(
        'Rule id `BR-01` belongs to the pinned specification and cannot be redefined with rule.custom(); use rule() or a ruleset override.',
      ),
    );
    expect(() => rule.custom('UBL-CR-999', definition)).toThrow(RangeError);
    expect(() => rule.custom('UBL-SR-19', definition)).toThrow(RangeError);
  });

  it.each(['EINV-RULE-ERROR', 'EINV-XML-FOO', 'EINV-'])(
    "refuses %s, an id with the library's reserved EINV- prefix",
    (id) => {
      expect(() =>
        rule.custom(id, { at: 'document', message: 'm', severity: 'fatal', test: () => true }),
      ).toThrow(
        new RangeError(
          `Rule id \`${id}\` starts with \`EINV-\`, which is reserved for the library's own ids; give a custom rule another prefix.`,
        ),
      );
    },
  );
});
