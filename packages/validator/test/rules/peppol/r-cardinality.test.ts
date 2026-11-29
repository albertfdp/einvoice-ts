/**
 * Table tests for the Peppol inferred-cardinality rules (`PEPPOL-EN16931-R140`..`R276`): each
 * context element must have exactly one of its counted child, counting the model and the
 * occurrences the parser dropped. The official testSet covers only `R257` and `R258`.
 */
import type { ModelPath, UncheckedDocument } from '@einvoice-ts/core';

import { createIssue, pathToString } from '@einvoice-ts/core';
import { nodeAt } from '@einvoice-ts/core/schema';
import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { INFERRED_CARDINALITY } from '../../../src/generated/inferred-cardinality.generated.ts';
import { compileRulesets, validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { EN16931, PEPPOL } from '../../fixtures/rulesets.ts';

const SELLER_LEGAL_ENTITY = 'PEPPOL-EN16931-R221';
const SELLER_REGISTRATION_NAME = 'PEPPOL-EN16931-R222';
const LINE_PRICE = 'PEPPOL-EN16931-R249';
const CREDIT_NOTE_TYPE_CODE = 'PEPPOL-EN16931-R205';
const PAYEE_NAME = 'PEPPOL-EN16931-R256';

const SELLER_PARTY_XPATH = '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party';

/**
 * Makes sure a document has the element a model selector names, creating empty aggregates (and
 * the first item of a repeated one) where it has none.
 *
 * @param document - The document, changed in place.
 * @param context - The selector, `document` for the document element.
 * @returns The element and its model path (the first item of each repeated step).
 */
function withContext(
  document: UncheckedDocument,
  context: string,
): { node: Record<string, unknown>; path: ModelPath } {
  let node = document as unknown as Record<string, unknown>;
  const path: (number | string)[] = [];
  for (const prop of context === 'document' ? [] : context.split('.')) {
    if ((nodeAt([...path, prop], document.kind)?.max ?? 1) > 1) {
      const list = (node[prop] ??= []) as Record<string, unknown>[];
      const first = list.at(0) ?? {};
      if (list.length === 0) {
        list.push(first);
      }
      node = first;
      path.push(prop, 0);
    } else {
      node = (node[prop] ??= {}) as Record<string, unknown>;
      path.push(prop);
    }
  }
  return { node, path };
}

/**
 * Validates a document with the Peppol ruleset and lists the unmet expectations.
 *
 * @param document - The document.
 * @param expectations - What the rules should do.
 * @param xpaths - XPaths of parser diagnostics to pass along, as dropped elements.
 * @returns The mismatches; empty when every expectation holds.
 */
function run(
  document: UncheckedDocument,
  expectations: readonly Expectation[],
  xpaths: readonly string[] = [],
): string[] {
  const diagnostics = xpaths.map((xpath) =>
    createIssue({
      id: 'EINV-XML-CARDINALITY',
      message: 'dropped',
      path: [],
      severity: 'fatal',
      source: 'structure',
      xpath,
    }),
  );
  return mismatches(validate(document, { diagnostics, ruleset: PEPPOL }), expectations);
}

describe('PEPPOL-EN16931 inferred-cardinality rules', () => {
  it('are all part of the Peppol ruleset, and of no other', () => {
    const ids = (ruleset: typeof PEPPOL) =>
      compileRulesets(ruleset).rules.map((entry) => entry.rule.id);

    expect(INFERRED_CARDINALITY).toHaveLength(137);
    expect(ids(PEPPOL)).toEqual(expect.arrayContaining(INFERRED_CARDINALITY.map((row) => row.id)));
    expect(ids(EN16931).filter((id) => /^PEPPOL-EN16931-R(1[4-9]|2)\d\d$/.test(id))).toEqual([]);
  });

  it('each fail at its context element when the child is missing, and only there', () => {
    const wrong = INFERRED_CARDINALITY.flatMap((row) => {
      const document = row.document === 'Invoice' ? baseInvoice() : baseCreditNote();
      const { node, path } = withContext(document, row.context);
      node[row.prop] = undefined;
      const reported = validate(document, { ruleset: PEPPOL })
        .issues.filter((issue) => issue.id === row.id)
        .map((issue) => issue.pathString);
      const expected = [pathToString(path)];
      return JSON.stringify(reported) === JSON.stringify(expected)
        ? []
        : [{ expected, id: row.id, reported }];
    });

    expect(wrong).toEqual([]);
  });

  it('pass on the base invoice and credit note', () => {
    for (const document of [baseInvoice(), baseCreditNote()]) {
      const issues = validate(document, { ruleset: PEPPOL }).issues.filter((issue) =>
        INFERRED_CARDINALITY.some((row) => row.id === issue.id),
      );

      expect(issues).toEqual([]);
    }
  });

  it('fail at the context element that misses its child', () => {
    expect(
      run(patch(baseInvoice(), 'accountingSupplierParty.party.partyLegalEntity', undefined), [
        fail(SELLER_LEGAL_ENTITY, { at: 'accountingSupplierParty.party' }),
        pass(SELLER_REGISTRATION_NAME),
      ]),
    ).toEqual([]);
    expect(
      run(
        patch(
          baseInvoice(),
          'accountingSupplierParty.party.partyLegalEntity.registrationName',
          undefined,
        ),
        [fail(SELLER_REGISTRATION_NAME, { at: 'accountingSupplierParty.party.partyLegalEntity' })],
      ),
    ).toEqual([]);
    expect(
      run(patch(baseInvoice(), 'invoiceLine[1].price', undefined), [
        fail(LINE_PRICE, { at: 'invoiceLine[1]' }),
      ]),
    ).toEqual([]);
  });

  it('count an empty child as present', () => {
    expect(
      run(
        patch(baseInvoice(), 'accountingSupplierParty.party.partyLegalEntity.registrationName', ''),
        [pass(SELLER_REGISTRATION_NAME)],
      ),
    ).toEqual([]);
  });

  it('apply to their own document only', () => {
    expect(
      run(patch(baseCreditNote(), 'creditNoteTypeCode', undefined), [
        fail(CREDIT_NOTE_TYPE_CODE, { at: '' }),
        pass('PEPPOL-EN16931-R275'),
      ]),
    ).toEqual([]);
    expect(
      run(patch(baseInvoice(), 'invoiceTypeCode', undefined), [
        fail('PEPPOL-EN16931-R275', { at: '' }),
        pass(CREDIT_NOTE_TYPE_CODE),
      ]),
    ).toEqual([]);
  });

  it('have nothing to check when the context element is absent', () => {
    expect(run(patch(baseInvoice(), 'payeeParty', undefined), [pass(PAYEE_NAME)])).toEqual([]);
    expect(
      run(patch(baseInvoice(), 'payeeParty', {}), [fail(PAYEE_NAME, { at: 'payeeParty' })]),
    ).toEqual([]);
  });

  it('count a second occurrence the model holds, in a leniently built document', () => {
    const legalEntity = { registrationName: 'Seller' };

    expect(
      run(
        patch(baseInvoice(), 'accountingSupplierParty.party.partyLegalEntity', [
          legalEntity,
          legalEntity,
        ]),
        [fail(SELLER_LEGAL_ENTITY, { at: 'accountingSupplierParty.party' })],
      ),
    ).toEqual([]);
  });

  it('count an occurrence the parser dropped below the context element', () => {
    expect(
      run(
        baseInvoice(),
        [fail(SELLER_LEGAL_ENTITY, { at: 'accountingSupplierParty.party' })],
        [`${SELLER_PARTY_XPATH}/cac:PartyLegalEntity[2]`],
      ),
    ).toEqual([]);
  });

  it('ignore diagnostics on other elements', () => {
    expect(
      run(
        baseInvoice(),
        [pass(SELLER_LEGAL_ENTITY)],
        [
          `${SELLER_PARTY_XPATH}/cac:PartyLegalEntity[2]/cbc:RegistrationName`,
          `${SELLER_PARTY_XPATH}/cac:PartyLegalEntity`,
          '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party[2]/cac:PartyLegalEntity[2]',
          `${SELLER_PARTY_XPATH}/cac:PartyLegalEntityX[2]`,
        ],
      ),
    ).toEqual([]);
  });

  it('take their severity and message from the specification table', () => {
    const issue = validate(patch(baseInvoice(), 'invoiceLine[1].price', undefined), {
      ruleset: PEPPOL,
    }).issues.find((candidate) => candidate.id === LINE_PRICE);

    expect(issue?.severity).toBe('fatal');
    expect(issue?.message).toBe(
      'ubl-invoice:Invoice/cac:InvoiceLine MUST contain exactly one cac:Price.',
    );
  });
});
