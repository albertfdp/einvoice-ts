import type { UncheckedDocument, UncheckedInvoice } from '@einvoice-ts/core';

import { createIssue, Decimal, PROFILE_IDS } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { createRuleContext } from '../../src/engine/context.ts';
import { LexicalError } from '../../src/engine/issue.ts';
import { createDocumentView } from '../../src/engine/view.ts';
import { SPEC_CODE_LISTS } from '../../src/generated/codelists.generated.ts';
import * as identifiers from '../../src/identifiers/index.ts';
import { baseInvoice } from '../fixtures/builders.ts';

/**
 * The context of a document.
 *
 * @param document - The document.
 * @returns Its rule context.
 */
const contextOf = (document: UncheckedDocument): ReturnType<typeof createRuleContext> =>
  createRuleContext(createDocumentView(document));

/**
 * An invoice with the given supplier, customer and tax representative.
 *
 * @param parties - The parties.
 * @returns The invoice.
 */
const withParties = (parties: Partial<UncheckedInvoice>): UncheckedInvoice => ({
  kind: 'Invoice',
  ...parties,
});

describe('country', () => {
  it('reads $supplierCountry and $customerCountry from the VAT identifier prefix first', () => {
    const ctx = contextOf(
      withParties({
        accountingCustomerParty: {
          party: {
            partyTaxScheme: { companyId: ' se1', taxScheme: { id: 'VAT' } },
            postalAddress: { country: { identificationCode: 'NO' } },
          },
        },
        accountingSupplierParty: {
          party: {
            partyTaxScheme: [
              { companyId: 'NO999', taxScheme: { id: 'TAX' } },
              { companyId: 'gb123', taxScheme: { id: 'VAT' } },
            ],
            postalAddress: { country: { identificationCode: 'DK' } },
          },
        },
      }),
    );

    expect(ctx.country.supplier).toBe('GB');
    expect(ctx.country.accountingSupplier).toBe('GB');
    expect(ctx.country.customer).toBe('S');
  });

  it('falls back to the tax representative for the supplier only, then to the address, then XX', () => {
    const representative = withParties({
      accountingSupplierParty: {
        party: { postalAddress: { country: { identificationCode: ' de ' } } },
      },
      taxRepresentativeParty: { partyTaxScheme: { companyId: 'FR12', taxScheme: { id: 'VAT' } } },
    });
    const ctx = contextOf(representative);

    expect(ctx.country.supplier).toBe('FR');
    expect(ctx.country.accountingSupplier).toBe('DE');
    expect(ctx.country.customer).toBe('XX');
    expect(contextOf(withParties({})).country).toEqual({
      accountingSupplier: 'XX',
      customer: 'XX',
      customerAddress: '',
      customerAddressRaw: '',
      supplier: 'XX',
      supplierAddress: '',
      supplierAddressRaw: '',
      taxRepAddress: '',
    });
  });

  it('ignores a VAT scheme without an identifier and an exact-match miss on the scheme id', () => {
    const ctx = contextOf(
      withParties({
        accountingSupplierParty: {
          party: {
            partyTaxScheme: [{ taxScheme: { id: 'VAT' } }],
            postalAddress: { country: { identificationCode: 'IT' } },
          },
        },
        taxRepresentativeParty: { partyTaxScheme: { companyId: 'FR12', taxScheme: { id: 'vat' } } },
      }),
    );

    expect(ctx.country.supplier).toBe('IT');
  });

  it('keeps an address code that exists but is empty as empty, not XX', () => {
    const ctx = contextOf(
      withParties({
        accountingSupplierParty: {
          party: { postalAddress: { country: { identificationCode: '' } } },
        },
      }),
    );

    expect(ctx.country.supplier).toBe('');
    expect(ctx.country.supplierAddress).toBe('');
    expect(ctx.country.supplierAddressRaw).toBe('');
  });

  it('exposes the raw concat() and the upper-case(normalize-space()) address variants', () => {
    const ctx = contextOf(
      withParties({
        accountingCustomerParty: {
          party: { postalAddress: { country: { identificationCode: 'dk' } } },
        },
        accountingSupplierParty: {
          party: { postalAddress: { country: { identificationCode: ' se ' } } },
        },
        taxRepresentativeParty: { postalAddress: { country: { identificationCode: 'nl\n' } } },
      }),
    );

    expect(ctx.country.supplierAddressRaw).toBe(' se ');
    expect(ctx.country.supplierAddress).toBe('SE');
    expect(ctx.country.customerAddressRaw).toBe('dk');
    expect(ctx.country.customerAddress).toBe('DK');
    expect(ctx.country.taxRepAddress).toBe('NL');
    expect(ctx.country.supplier).toBe('SE');
    expect(ctx.country.customer).toBe('DK');
    expect(Object.isFrozen(ctx.country)).toBe(true);
  });

  it('reads the official base example as GB seller and SE buyer', () => {
    const ctx = contextOf(baseInvoice());

    expect(ctx.country.supplier).toBe('GB');
    expect(ctx.country.customer).toBe('SE');
    expect(ctx.country.supplierAddressRaw).toBe('GB');
  });
});

describe('profile', () => {
  it('knows the billing profile ids the pinned $profile let lists, and no others', () => {
    const billing = Object.entries(PROFILE_IDS)
      .filter(([, code]) => code === '01')
      .map(([id]) => id)
      .sort();

    expect(billing).toEqual([...SPEC_CODE_LISTS.profile].sort());
  });

  it.each([
    ['urn:fdc:peppol.eu:2017:poacc:billing:01:1.0', '01'],
    ['  urn:fdc:peppol.eu:2017:poacc:billing:01:1.0\n', '01'],
    ['urn:peppol:bis:billing_with_response', '02'],
    ['urn:peppol:france:billing:regulated', '01'],
    ['urn:peppol:france:billing:non-regulated', '01'],
    ['urn:something:else', 'Unknown'],
    ['', 'Unknown'],
    [undefined, 'Unknown'],
  ])('computes $profile of %j as %s', (profileId, expected) => {
    expect(
      contextOf({ kind: 'Invoice', ...(profileId === undefined ? {} : { profileId }) }).profile,
    ).toBe(expected);
  });
});

describe('decimals', () => {
  const ctx = contextOf({ documentCurrencyCode: 'EUR', kind: 'Invoice' });

  it('parses leaves and raw strings, collapsing XSD whitespace, and reads the rest as absent', () => {
    expect(ctx.dec({ currencyId: 'EUR', value: '100.50' })?.toString()).toBe('100.50');
    expect(ctx.dec(' 1.0\n')?.toString()).toBe('1.0');
    expect(ctx.dec({ currencyId: 'EUR' })).toBeNull();
    expect(ctx.dec({ value: 1 })).toBeNull();
    expect(ctx.dec(undefined)).toBeNull();
    expect(ctx.dec(null)).toBeNull();
    expect(ctx.dec(42)).toBeNull();
  });

  it('throws a LexicalError naming the raw text for what is not a lexical decimal', () => {
    expect(() => ctx.dec('1e3')).toThrow(new LexicalError('1e3', 'xs:decimal'));
    expect(() => ctx.dec({ value: ' abc ' })).toThrow(new LexicalError(' abc ', 'xs:decimal'));
    expect(() => ctx.dec('')).toThrow(LexicalError);
  });

  it('caches the parse per leaf object, and re-throws for a bad one on every use', () => {
    const leaf = { value: '2.5' };
    const bad = { value: 'x' };

    expect(ctx.dec(leaf)).toBe(ctx.dec(leaf));
    expect(() => ctx.dec(bad)).toThrow(LexicalError);
    expect(() => ctx.dec(bad)).toThrow(LexicalError);
    expect(ctx.dec('2.5')).not.toBe(ctx.dec('2.5'));
  });

  it('sums decimals and leaves, skipping what is absent', () => {
    expect(
      ctx
        .sum([{ value: '1.5' }, Decimal.from('2'), undefined, { currencyId: 'EUR' }, '0.5'])
        .toString(),
    ).toBe('4.0');
    expect(ctx.sum([]).toString()).toBe('0');
    expect(() => ctx.sum([{ value: '1.5' }, { value: 'x' }])).toThrow(LexicalError);
  });

  it('rounds to two decimals with halves toward positive infinity', () => {
    expect(ctx.round2(Decimal.from('1.005')).toString()).toBe('1.01');
    expect(ctx.round2(Decimal.from('-1.005')).toString()).toBe('-1.00');
    expect(ctx.round2(Decimal.from('2')).eq(Decimal.from('2.00'))).toBe(true);
  });

  it('applies u:slack inclusively and the ±1 comparison strictly', () => {
    const expected = Decimal.from('100.00');

    expect(ctx.slack(expected, Decimal.from('100.02'), '0.02')).toBe(true);
    expect(ctx.slack(expected, Decimal.from('99.98'), 0.02)).toBe(true);
    expect(ctx.slack(expected, Decimal.from('100.03'), Decimal.from('0.02'))).toBe(false);
    expect(ctx.slack(expected, Decimal.from('99.97'), '0.02')).toBe(false);

    expect(ctx.within1(Decimal.from('10'), Decimal.from('10.99'))).toBe(true);
    expect(ctx.within1(Decimal.from('10'), Decimal.from('9.01'))).toBe(true);
    expect(ctx.within1(Decimal.from('10'), Decimal.from('11'))).toBe(false);
    expect(ctx.within1(Decimal.from('10'), Decimal.from('9'))).toBe(false);
  });

  it('counts fraction digits of the raw text', () => {
    expect(ctx.fractionDigits('100.500')).toBe(3);
    expect(ctx.fractionDigits('100')).toBe(0);
    expect(ctx.fractionDigits(undefined)).toBe(0);
  });
});

describe('the rest of the context', () => {
  const invoice = baseInvoice();
  const view = createDocumentView(invoice);
  const ctx = createRuleContext(view);

  it('exposes the kind, the view, the raw document currency code and the identifier checks', () => {
    expect(ctx.kind).toBe('Invoice');
    expect(ctx.view).toBe(view);
    expect(ctx.documentCurrencyCode).toBe('EUR');
    expect(ctx.ids).toBe(identifiers);
    expect(ctx.ids.gln('5901234123457')).toBe(true);
    expect(contextOf({ kind: 'CreditNote' }).documentCurrencyCode).toBeUndefined();
  });

  it('normalizes whitespace and checks code lists', () => {
    expect(ctx.normSpace(' a  b ')).toBe('a b');
    expect(ctx.normSpace(undefined)).toBe('');
    expect(ctx.codes.has('BR-CL-24', 'image/png')).toBe(true);
    expect(ctx.codes.has('BR-CL-24', 'image/gif')).toBe(false);
    expect(ctx.codes.has('BR-CL-24', undefined)).toBe(false);
  });

  it('translates model paths to XPaths of the right document', () => {
    expect(ctx.xpath(['invoiceLine', 1, 'item', 'name'])).toBe(
      '/ubl:Invoice/cac:InvoiceLine[2]/cac:Item/cbc:Name',
    );
    expect(contextOf({ kind: 'CreditNote' }).xpath(['id'])).toBe('/ubl:CreditNote/cbc:ID');
  });

  it('builds failing verdicts', () => {
    expect(ctx.fail()).toBe(false);
    expect(ctx.fail({ at: ['id'] })).toEqual({ at: ['id'] });
    expect(ctx.fail({ data: { actual: '1' } })).toEqual({ data: { actual: '1' } });
    expect(Object.isFrozen(ctx)).toBe(true);
  });

  it('carries the parser diagnostics the caller passed, none by default', () => {
    const diagnostic = createIssue({
      id: 'EINV-XML-EMPTY',
      message: 'Element cbc:Note is empty.',
      path: ['note', 0],
      severity: 'warning',
      source: 'structure',
      xpath: '/ubl:Invoice/cbc:Note[1]',
    });
    const view = createDocumentView(baseInvoice());

    expect(createRuleContext(view).diagnostics).toEqual([]);
    expect(createRuleContext(view, {}).diagnostics).toEqual([]);
    expect(createRuleContext(view, { diagnostics: [diagnostic] }).diagnostics).toEqual([
      diagnostic,
    ]);
  });
});
