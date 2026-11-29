import { isCreditNoteTypeCode } from '@einvoice-ts/core/codelists/credit-note-type';
import { isCurrencyCode } from '@einvoice-ts/core/codelists/currency';
import { isEasCode } from '@einvoice-ts/core/codelists/eas';
import { isInvoiceTypeCode } from '@einvoice-ts/core/codelists/invoice-type';
import { isPaymentMeansCode } from '@einvoice-ts/core/codelists/payment-means';
import { isUnitCode } from '@einvoice-ts/core/codelists/unit';
import { describe, expect, it } from 'vitest';

import {
  COMMON_CURRENCIES,
  countryName,
  CREDIT_NOTE_TYPE_LABELS,
  currencyName,
  EAS_LABELS,
  INVOICE_TYPE_LABELS,
  PAYMENT_MEANS_LABELS,
  UNIT_LABELS,
  withLabel,
} from '@/lib/labels';

describe('labels', () => {
  // Labels are hand-written; the code lists are generated from the pinned spec. Every labelled code
  // must still exist there, so a re-pin that retires a code fails here instead of in a select.
  it.each([
    ['invoice type', INVOICE_TYPE_LABELS, isInvoiceTypeCode],
    ['credit note type', CREDIT_NOTE_TYPE_LABELS, isCreditNoteTypeCode],
    ['payment means', PAYMENT_MEANS_LABELS, isPaymentMeansCode],
    ['unit', UNIT_LABELS, isUnitCode],
    ['EAS', EAS_LABELS, isEasCode],
  ])('only labels %s codes of the pinned code list', (_name, labels, isCode) => {
    expect(Object.keys(labels).filter((code) => !isCode(code))).toEqual([]);
  });

  it('only offers valid currencies', () => {
    expect(COMMON_CURRENCIES.filter((code) => !isCurrencyCode(code))).toEqual([]);
  });

  it('names countries and currencies, falling back to the code', () => {
    expect(countryName('BE')).toBe('Belgium');
    expect(countryName('not a code')).toBe('not a code');
    expect(currencyName('EUR')).toBe('Euro');
    expect(currencyName('??')).toBe('??');
  });

  it('prefixes a label with its code', () => {
    expect(withLabel(UNIT_LABELS, 'DAY')).toBe('DAY · day');
    expect(withLabel(UNIT_LABELS, 'XYZ')).toBe('XYZ');
  });
});
