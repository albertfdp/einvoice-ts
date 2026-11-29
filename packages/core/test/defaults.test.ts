import type { InvoiceInput } from '@einvoice-ts/core';

import { InvalidDecimalError } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { applyDefaults } from '../src/create/defaults';
import { invoiceInput } from './fixtures';

const minimalLine: InvoiceInput['invoiceLine'][number] = {
  id: '1',
  invoicedQuantity: { unitCode: 'C62', value: 1 },
  item: { classifiedTaxCategory: { id: 'S', percent: 25 }, name: 'item name' },
  price: { priceAmount: 100 },
};

describe('applyDefaults', () => {
  it('sets the kind and the Peppol customization and profile identifiers', () => {
    const draft = applyDefaults(invoiceInput({ invoiceLine: [minimalLine] }), 'Invoice');

    expect(draft.kind).toBe('Invoice');
    expect(draft.customizationId).toBe(
      'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
    );
    expect(draft.profileId).toBe('urn:fdc:peppol.eu:2017:poacc:billing:01:1.0');
  });

  it('keeps the customization and profile identifiers the caller chose', () => {
    const draft = applyDefaults(
      invoiceInput({
        customizationId: 'urn:example:customization',
        invoiceLine: [minimalLine],
        profileId: 'urn:example:profile',
      }),
      'Invoice',
    );

    expect(draft.customizationId).toBe('urn:example:customization');
    expect(draft.profileId).toBe('urn:example:profile');
  });

  it('defaults every absent tax scheme to VAT and keeps the ones given', () => {
    const draft = applyDefaults(
      invoiceInput({
        allowanceCharge: [
          {
            amount: 10,
            chargeIndicator: 'false',
            taxCategory: { id: 'S', percent: 25, taxScheme: { id: 'GST' } },
          },
        ],
        invoiceLine: [minimalLine],
      }),
      'Invoice',
    );

    expect(draft.accountingSupplierParty.party.partyTaxScheme?.[0]?.taxScheme).toEqual({
      id: 'VAT',
    });
    expect(draft.invoiceLine[0]?.item.classifiedTaxCategory.taxScheme).toEqual({ id: 'VAT' });
    expect(draft.allowanceCharge?.[0]?.taxCategory.taxScheme).toEqual({ id: 'GST' });
  });

  it('expands identifier shorthands and defaults the line document type code', () => {
    const draft = applyDefaults(
      invoiceInput({
        additionalDocumentReference: [{ id: 'ts12345' }],
        invoiceLine: [
          { ...minimalLine, documentReference: { id: { schemeId: 'ABT', value: 'BT-128' } } },
        ],
      }),
      'Invoice',
    );

    expect(draft.invoiceLine[0]?.documentReference).toEqual({
      documentTypeCode: '130',
      id: { schemeId: 'ABT', value: 'BT-128' },
    });
    // BT-122 is a supporting document, not an invoiced object: its optional type code stays out.
    expect(draft.additionalDocumentReference?.[0]).toEqual({ id: { value: 'ts12345' } });
  });

  it('applies the fixed charge indicator of a price allowance', () => {
    const draft = applyDefaults(
      invoiceInput({
        invoiceLine: [
          {
            ...minimalLine,
            price: { allowanceCharge: { amount: 40, baseAmount: 450 }, priceAmount: 410 },
          },
        ],
      }),
      'Invoice',
    );

    expect(draft.invoiceLine[0]?.price.allowanceCharge).toEqual({
      amount: { currencyId: 'EUR', value: '40' },
      baseAmount: { currencyId: 'EUR', value: '450' },
      chargeIndicator: 'false',
    });
  });

  it('stamps the document currency on every amount, the tax currency on the second tax total', () => {
    const draft = applyDefaults(
      invoiceInput({
        invoiceLine: [{ ...minimalLine, lineExtensionAmount: { currencyId: 'USD', value: 100 } }],
        taxCurrencyCode: 'SEK',
        taxTotal: [{ taxAmount: 25 }, { taxAmount: '186.48' }],
      }),
      'Invoice',
    );

    expect(draft.invoiceLine[0]?.lineExtensionAmount).toEqual({ currencyId: 'USD', value: '100' });
    expect(draft.invoiceLine[0]?.price.priceAmount).toEqual({ currencyId: 'EUR', value: '100' });
    expect(draft.taxTotal?.[0]?.taxAmount).toEqual({ currencyId: 'EUR', value: '25' });
    expect(draft.taxTotal?.[1]?.taxAmount).toEqual({ currencyId: 'SEK', value: '186.48' });
  });

  it('falls back to the document currency when there is no tax currency', () => {
    const draft = applyDefaults(
      invoiceInput({
        invoiceLine: [minimalLine],
        taxTotal: [{ taxAmount: 25 }, { taxAmount: 25 }],
      }),
      'Invoice',
    );

    expect(draft.taxTotal?.[1]?.taxAmount).toEqual({ currencyId: 'EUR', value: '25' });
  });

  it('writes numbers as decimals, with the precision the caller used', () => {
    const draft = applyDefaults(
      invoiceInput({
        invoiceLine: [
          {
            ...minimalLine,
            invoicedQuantity: { unitCode: 'C62', value: 0.0000001 },
            item: { classifiedTaxCategory: { id: 'S', percent: 25.5 }, name: 'item name' },
            price: { priceAmount: 1000000000000000000000 },
          },
        ],
      }),
      'Invoice',
    );

    expect(draft.invoiceLine[0]?.invoicedQuantity.value).toBe('0.0000001');
    expect(draft.invoiceLine[0]?.item.classifiedTaxCategory.percent).toBe('25.5');
    expect(draft.invoiceLine[0]?.price.priceAmount.value).toBe('1000000000000000000000');
  });

  it('throws InvalidDecimalError for a number that is not finite', () => {
    expect(() =>
      applyDefaults(
        invoiceInput({
          invoiceLine: [
            { ...minimalLine, invoicedQuantity: { unitCode: 'C62', value: Number.NaN } },
          ],
        }),
        'Invoice',
      ),
    ).toThrow(InvalidDecimalError);
  });

  it('leaves a mandatory aggregate the caller did not supply absent', () => {
    const incomplete = {
      ...invoiceInput({ invoiceLine: [] }),
      invoiceLine: [{ id: '1', invoicedQuantity: { unitCode: 'C62', value: 1 } }],
    } as unknown as InvoiceInput;

    const draft = applyDefaults(incomplete, 'Invoice');

    expect(draft.invoiceLine[0]).toEqual({
      id: '1',
      invoicedQuantity: { unitCode: 'C62', value: '1' },
    });
  });

  it('drops properties the schema does not know', () => {
    const input = { ...invoiceInput({ invoiceLine: [minimalLine] }), bogus: 'no such element' };

    expect(applyDefaults(input, 'Invoice')).not.toHaveProperty('bogus');
  });

  it('never touches the input', () => {
    const input = invoiceInput({ invoiceLine: [minimalLine] });
    const before = structuredClone(input);

    applyDefaults(input, 'Invoice');

    expect(input).toEqual(before);
  });
});
