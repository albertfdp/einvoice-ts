/**
 * Fixtures for the VAT category table tests: the official base examples with every VAT
 * category (the lines' classified categories, the document charge's category and the one VAT
 * breakdown) rewritten to a single category code, so that each family's tests start from a
 * document that is consistent for that category and patch one thing at a time.
 *
 * The base examples have two lines (net 2800 and -1500) and one document charge of 25, so the
 * taxable amount is 1325 and the tax amount is 1325 times the rate.
 */
import type { UncheckedCreditNote, UncheckedDocument, UncheckedInvoice } from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import { baseCreditNote, baseInvoice } from '../../../fixtures/builders.ts';

/** How the rewritten categories look. */
export interface CategoryOptions {
  /** `cbc:Percent` of every category; absent when omitted. */
  readonly percent?: string;
  /** `cbc:TaxExemptionReason` of the VAT breakdown; absent when omitted. */
  readonly reason?: string;
}

/**
 * Rewrites every VAT category of a document to one code.
 *
 * @param document - The document; mutated and returned.
 * @param code - The category code.
 * @param options - Rate and exemption reason.
 * @returns The document.
 */
function rewrite<D extends UncheckedDocument>(
  document: D,
  code: string,
  options: CategoryOptions,
): D {
  // A fresh object each time: `patch()` clones with `structuredClone`, which keeps shared
  // references shared, so one category object would make a patch of one scheme hit them all.
  const category = () => ({
    id: code,
    ...(options.percent === undefined ? {} : { percent: options.percent }),
    taxScheme: { id: 'VAT' },
  });
  const lines = document.kind === 'Invoice' ? document.invoiceLine : document.creditNoteLine;
  for (const line of lines ?? []) {
    line.item!.classifiedTaxCategory = category();
  }
  for (const allowanceCharge of document.allowanceCharge ?? []) {
    allowanceCharge.taxCategory = category();
  }
  const total = document.taxTotal![0]!;
  const subtotal = total.taxSubtotal![0]!;
  const taxable = Decimal.from(subtotal.taxableAmount!.value!);
  const tax =
    options.percent === undefined
      ? Decimal.ZERO
      : taxable.mul(Decimal.from(options.percent)).div(Decimal.from(100)).round(2);
  subtotal.taxAmount = { currencyId: 'EUR', value: tax.toFixed(2) };
  total.taxAmount = { currencyId: 'EUR', value: tax.toFixed(2) };
  subtotal.taxCategory = {
    ...category(),
    ...(options.reason === undefined ? {} : { taxExemptionReason: options.reason }),
  };
  return document;
}

/**
 * The base invoice with every VAT category rewritten to `code`.
 *
 * @param code - The category code.
 * @param options - Rate and exemption reason.
 * @returns The invoice.
 */
export function invoiceOf(code: string, options: CategoryOptions = {}): UncheckedInvoice {
  return rewrite(baseInvoice(), code, options);
}

/**
 * The base credit note with every VAT category rewritten to `code`.
 *
 * @param code - The category code.
 * @param options - Rate and exemption reason.
 * @returns The credit note.
 */
export function creditNoteOf(code: string, options: CategoryOptions = {}): UncheckedCreditNote {
  return rewrite(baseCreditNote(), code, options);
}

/** A VAT category as the fixtures write it. */
export interface CategoryValue {
  readonly id?: string;
  readonly percent?: string;
  readonly taxScheme?: { readonly id?: string };
}

/**
 * A VAT category value for a patch.
 *
 * @param id - `cbc:ID`.
 * @param percent - `cbc:Percent`; absent when omitted.
 * @param scheme - `cac:TaxScheme/cbc:ID`; `VAT` by default.
 * @returns The category.
 */
export function category(id: string, percent?: string, scheme = 'VAT'): CategoryValue {
  return { id, ...(percent === undefined ? {} : { percent }), taxScheme: { id: scheme } };
}

/**
 * A document level allowance or charge value for a patch.
 *
 * @param chargeIndicator - `cbc:ChargeIndicator`, as text.
 * @param amount - `cbc:Amount`.
 * @param taxCategory - Its VAT category; none when omitted.
 * @returns The allowance or charge.
 */
export function allowanceCharge(
  chargeIndicator: string,
  amount: string,
  taxCategory?: CategoryValue,
): object {
  return {
    amount: { currencyId: 'EUR', value: amount },
    chargeIndicator,
    ...(taxCategory === undefined ? {} : { taxCategory }),
  };
}

/** The model path of the first VAT breakdown's category, as the tests render it. */
export const BREAKDOWN = 'taxTotal[0].taxSubtotal[0]';

/** The model path of the first line's category, as the tests render it. */
export const LINE_CATEGORY = 'invoiceLine[0].item.classifiedTaxCategory';
