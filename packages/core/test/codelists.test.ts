import type { CodeList } from '@einvoice-ts/core/codelists';

import {
  ALLOWANCE_REASON_CODES,
  allowanceReasonCodeList,
  CHARGE_REASON_CODES,
  chargeReasonCodeList,
  COUNTRY_CODES,
  countryCodeList,
  CREDIT_NOTE_TYPE_CODES,
  creditNoteTypeCodeList,
  CURRENCY_CODES,
  currencyCodeList,
  EAS_CODES,
  easCodeList,
  ICD_CODES,
  icdCodeList,
  INVOICE_TYPE_CODES,
  INVOICED_OBJECT_SCHEME_CODES,
  invoicedObjectSchemeCodeList,
  invoiceTypeCodeList,
  isAllowanceReasonCode,
  isChargeReasonCode,
  isCountryCode,
  isCreditNoteTypeCode,
  isCurrencyCode,
  isEasCode,
  isIcdCode,
  isInvoicedObjectSchemeCode,
  isInvoiceTypeCode,
  isItemClassificationSchemeCode,
  isMimeCode,
  isPaymentMeansCode,
  isSepaCode,
  isTaxCategoryCode,
  isUnitCode,
  isVatDateCode,
  isVatExemptionReasonCode,
  ITEM_CLASSIFICATION_SCHEME_CODES,
  itemClassificationSchemeCodeList,
  MIME_CODES,
  mimeCodeList,
  PAYMENT_MEANS_CODES,
  paymentMeansCodeList,
  SEPA_CODES,
  sepaCodeList,
  TAX_CATEGORY_CODES,
  taxCategoryCodeList,
  UNIT_CODES,
  unitCodeList,
  VAT_DATE_CODES,
  VAT_EXEMPTION_REASON_CODES,
  vatDateCodeList,
  vatExemptionReasonCodeList,
} from '@einvoice-ts/core/codelists';
import {
  isTaxCategoryCode as isTaxCategoryCodeFromSubpath,
  taxCategoryCodeList as taxCategoryFromSubpath,
} from '@einvoice-ts/core/codelists/tax-category';
import { describe, expect, it } from 'vitest';

/** One row per generated code-list module: what it exports and what the pinned spec contains. */
const lists: {
  codes: readonly string[];
  count: number;
  guard: (value: string) => boolean;
  id: string;
  list: CodeList;
  sample: string;
}[] = [
  {
    codes: ALLOWANCE_REASON_CODES,
    count: 19,
    guard: isAllowanceReasonCode,
    id: 'UNCL5189',
    list: allowanceReasonCodeList,
    sample: '95',
  },
  {
    codes: CHARGE_REASON_CODES,
    count: 178,
    guard: isChargeReasonCode,
    id: 'UNCL7161',
    list: chargeReasonCodeList,
    sample: 'AA',
  },
  {
    codes: COUNTRY_CODES,
    count: 251,
    guard: isCountryCode,
    id: 'ISO3166',
    list: countryCodeList,
    sample: 'NO',
  },
  {
    codes: CREDIT_NOTE_TYPE_CODES,
    count: 5,
    guard: isCreditNoteTypeCode,
    id: 'UNCL1001-cn',
    list: creditNoteTypeCodeList,
    sample: '381',
  },
  {
    codes: CURRENCY_CODES,
    count: 178,
    guard: isCurrencyCode,
    id: 'ISO4217',
    list: currencyCodeList,
    sample: 'EUR',
  },
  {
    codes: EAS_CODES,
    count: 83,
    guard: isEasCode,
    id: 'eas',
    list: easCodeList,
    sample: '0088',
  },
  {
    codes: ICD_CODES,
    count: 243,
    guard: isIcdCode,
    id: 'ICD',
    list: icdCodeList,
    sample: '0088',
  },
  {
    codes: INVOICED_OBJECT_SCHEME_CODES,
    count: 818,
    guard: isInvoicedObjectSchemeCode,
    id: 'UNCL1153',
    list: invoicedObjectSchemeCodeList,
    sample: 'AAA',
  },
  {
    codes: INVOICE_TYPE_CODES,
    count: 27,
    guard: isInvoiceTypeCode,
    id: 'UNCL1001-inv',
    list: invoiceTypeCodeList,
    sample: '380',
  },
  {
    codes: ITEM_CLASSIFICATION_SCHEME_CODES,
    count: 185,
    guard: isItemClassificationSchemeCode,
    id: 'UNCL7143',
    list: itemClassificationSchemeCodeList,
    sample: 'SRV',
  },
  {
    codes: MIME_CODES,
    count: 6,
    guard: isMimeCode,
    id: 'MimeCode',
    list: mimeCodeList,
    sample: 'application/pdf',
  },
  {
    codes: PAYMENT_MEANS_CODES,
    count: 84,
    guard: isPaymentMeansCode,
    id: 'UNCL4461',
    list: paymentMeansCodeList,
    sample: '30',
  },
  {
    codes: SEPA_CODES,
    count: 1,
    guard: isSepaCode,
    id: 'SEPA',
    list: sepaCodeList,
    sample: 'SEPA',
  },
  {
    codes: TAX_CATEGORY_CODES,
    count: 10,
    guard: isTaxCategoryCode,
    id: 'UNCL5305',
    list: taxCategoryCodeList,
    sample: 'S',
  },
  {
    codes: UNIT_CODES,
    count: 2162,
    guard: isUnitCode,
    id: 'UNECERec20',
    list: unitCodeList,
    sample: 'C62',
  },
  {
    codes: VAT_DATE_CODES,
    count: 3,
    guard: isVatDateCode,
    id: 'UNCL2005',
    list: vatDateCodeList,
    sample: '35',
  },
  {
    codes: VAT_EXEMPTION_REASON_CODES,
    count: 88,
    guard: isVatExemptionReasonCode,
    id: 'vatex',
    list: vatExemptionReasonCodeList,
    sample: 'VATEX-EU-132',
  },
];

describe('@einvoice-ts/core/codelists', () => {
  it('exports the 17 code lists of Peppol BIS Billing 3.0', () => {
    expect(lists).toHaveLength(17);
    expect(new Set(lists.map((entry) => entry.id)).size).toBe(17);
  });

  it.each(lists)('$id has the codes the pinned specification publishes', (entry) => {
    expect(entry.codes).toHaveLength(entry.count);
    expect(new Set(entry.codes).size).toBe(entry.count);
    expect(entry.codes).toContain(entry.sample);
  });

  it.each(lists)('$id narrows a string with its type guard', (entry) => {
    expect(entry.guard(entry.sample)).toBe(true);
    expect(entry.guard('not-a-code')).toBe(false);
    expect(entry.guard('')).toBe(false);
  });

  it.each(lists)('$id exposes itself as a CodeList', (entry) => {
    expect(entry.list.id).toBe(entry.id);
    expect(entry.list.codes).toBe(entry.codes);
    expect(entry.list.agency).not.toBe('');
    expect(entry.list.title).not.toBe('');
    expect(entry.list.docsUrl).toBe(
      `https://docs.peppol.eu/poacc/billing/3.0/codelist/${entry.id}/`,
    );
  });

  it('records the version only for the lists that publish one', () => {
    expect(taxCategoryCodeList.version).toBe('D.16B');
    expect(currencyCodeList.version).toBe('2018-01-01');
    expect(easCodeList.version).toBeUndefined();
    expect(icdCodeList.version).toBeUndefined();
    expect(vatExemptionReasonCodeList.version).toBeUndefined();
  });
});

describe('@einvoice-ts/core/codelists/<list>', () => {
  it('exports each list on its own subpath, tree-shakably', () => {
    expect(taxCategoryFromSubpath).toBe(taxCategoryCodeList);
    expect(isTaxCategoryCodeFromSubpath('S')).toBe(true);
  });
});
