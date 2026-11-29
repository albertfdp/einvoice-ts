import { describe, expect, it } from 'vitest';

import { validate } from '../../src/index.ts';
import { baseCreditNote, baseInvoice, check, fail, mismatches, pass, patch } from './builders.ts';
import { PEPPOL } from './rulesets.ts';

describe('base examples', () => {
  it('parses the official base example into the unchecked model, attributes included', () => {
    const invoice = baseInvoice();

    expect(invoice).toMatchObject({
      accountingSupplierParty: {
        party: { endpointId: { schemeId: '0088', value: '9482348239847239874' } },
      },
      customizationId: 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
      documentCurrencyCode: 'EUR',
      invoiceTypeCode: '380',
      kind: 'Invoice',
      legalMonetaryTotal: { payableAmount: { currencyId: 'EUR', value: '1656.25' } },
      paymentMeans: [{ paymentMeansCode: { name: 'Credit transfer', value: '30' } }],
    });
    expect(invoice.invoiceLine).toHaveLength(2);
    expect(invoice.invoiceLine?.[1]).toMatchObject({
      invoicedQuantity: { unitCode: 'DAY', value: '-3' },
      item: {
        commodityClassification: [{ itemClassificationCode: { listId: 'SRV', value: '09348023' } }],
      },
    });
    expect(invoice.accountingSupplierParty?.party?.partyTaxScheme).toEqual([
      { companyId: 'GB1232434', taxScheme: { id: 'VAT' } },
    ]);
    expect(baseCreditNote()).toMatchObject({ creditNoteTypeCode: '381', kind: 'CreditNote' });
    expect(baseCreditNote().creditNoteLine).toHaveLength(2);
  });

  it('returns a fresh copy each time', () => {
    const one = baseInvoice();
    one.id = 'changed';

    expect(baseInvoice().id).toBe('Snippet1');
  });
});

describe('patch', () => {
  it('replaces, adds and removes along dotted or model paths without touching the original', () => {
    const invoice = baseInvoice();
    const replaced = patch(invoice, 'invoiceLine[1].price.priceAmount.value', '1');
    const added = patch(invoice, 'payeeParty.partyName.name', 'P');
    const removed = patch(
      invoice,
      ['accountingSupplierParty', 'party', 'partyTaxScheme', 0],
      undefined,
    );
    const removedProp = patch(invoice, 'dueDate', undefined);
    const array = patch({ kind: 'Invoice' }, 'invoiceLine[0].id', '9');

    expect(replaced.invoiceLine?.[1]?.price?.priceAmount?.value).toBe('1');
    expect(invoice.invoiceLine?.[1]?.price?.priceAmount?.value).toBe('500');
    expect(added.payeeParty).toEqual({ partyName: { name: 'P' } });
    expect(removed.accountingSupplierParty?.party?.partyTaxScheme).toEqual([]);
    expect(removedProp.dueDate).toBeUndefined();
    expect(array).toEqual({ invoiceLine: [{ id: '9' }], kind: 'Invoice' });
    expect(() => patch(invoice, [], 1)).toThrow('An empty path cannot be patched.');
    expect(() => patch(invoice, 'a.[x]', 1)).toThrow('Bad path segment `[x]` in `a.[x]`.');
  });
});

describe('fail() / pass() matchers', () => {
  const failing = validate({ kind: 'Invoice' }, { ruleset: PEPPOL });
  const passing = validate(baseInvoice());

  it('describe what a rule should do and explain mismatches', () => {
    expect(fail('BR-01')).toEqual({ id: 'BR-01', kind: 'fail' });
    expect(fail('BR-01', { at: 'customizationId' })).toEqual({
      at: 'customizationId',
      id: 'BR-01',
      kind: 'fail',
    });
    expect(pass('BR-01')).toEqual({ id: 'BR-01', kind: 'pass' });

    expect(check(failing, fail('BR-01'))).toBeUndefined();
    expect(check(failing, fail('BR-01', { at: 'customizationId' }))).toBeUndefined();
    expect(check(failing, fail('BR-01', { at: 'id' }))).toBe(
      'BR-01 should fail at id but was reported at customizationId',
    );
    expect(check(failing, pass('BR-01'))).toBe(
      'BR-01 should pass but was reported at customizationId',
    );
    expect(check(passing, pass('BR-01'))).toBeUndefined();
    expect(check(passing, fail('BR-01'))).toBe('BR-01 should fail but was not reported');
    expect(mismatches(failing, [fail('BR-01'), pass('PEPPOL-EN16931-R001')])).toEqual([
      'PEPPOL-EN16931-R001 should pass but was reported at profileId',
    ]);
  });
});
