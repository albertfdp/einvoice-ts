/**
 * The builders: what turns what a caller knows into a document that says what the specification
 * needs it to say.
 *
 * A builder applies the defaults and fixed values of the syntax (`defaults.ts`) and then the
 * calculations of BIS Billing 3.0 (`totals.ts`), so an input only has to carry the facts of the
 * business case: the parties, the lines, their quantities, prices and VAT categories. Anything
 * the caller does state is kept exactly as written - the builder computes, it never corrects.
 */
import type { CreditNote, CreditNoteInput, Invoice, InvoiceInput } from '../model';

import { applyDefaults } from './defaults';
import { computeTotals } from './totals';

/**
 * Creates a canonical invoice from what the caller knows about it.
 *
 * Applies the Peppol customization and profile identifiers, the `VAT` tax schemes, the fixed
 * values of the syntax and the document currency, then computes every amount that is missing:
 * the net amount of each line, the VAT breakdown by category and rate, and the document totals
 * of BR-CO-10 to BR-CO-16.
 *
 * A VAT breakdown line says one thing a line's `classifiedTaxCategory` cannot: why a category is
 * exempt (BT-120 `taxExemptionReasonCode` and BT-121 `taxExemptionReason`, which BR-E-10, BR-AE-10,
 * BR-O-10 and BR-Z-10 ask for). State it by shaping that one `taxSubtotal` and leaving its amounts
 * out; the builder computes them and adds a breakdown line for every other category the document
 * uses, so nothing is lost by shaping one:
 *
 * ```ts
 * taxTotal: [
 *   {
 *     taxSubtotal: [
 *       {
 *         taxCategory: {
 *           id: 'E',
 *           percent: 0,
 *           taxExemptionReasonCode: 'VATEX-EU-O',
 *           taxExemptionReason: 'Not subject to VAT',
 *         },
 *       },
 *     ],
 *   },
 * ];
 * ```
 *
 * The result is not validated: it is a document of the right shape, and
 * `@einvoice-ts/validator` is what says whether it is a legal one.
 *
 * Input the builder cannot compute from is reported as a `TypeError` or `RangeError`, not as an
 * `EInvoiceError`: an `InvoiceInput` is code the caller wrote, so a gap in it is a mistake in the
 * call rather than a bad document.
 *
 * @param input - The invoice, without the amounts that follow from its lines.
 * @returns The canonical invoice.
 * @throws {InvalidDecimalError} When a number the caller wrote is not finite.
 * @throws {RangeError} When a line states a price base quantity (BT-149) of zero.
 * @throws {TypeError} When an allowance or charge of the document or of a line states no `amount`
 * and not both a `multiplierFactorNumeric` and a `baseAmount` to compute it from, or when a tax
 * total other than the first states no `taxAmount`, or one of its tax subtotals no `taxableAmount`
 * or `taxAmount`: the builder computes only the first tax total (the VAT total in the document
 * currency, BT-110).
 * @example
 * ```ts
 * import { createInvoice } from '@einvoice-ts/core';
 *
 * const invoice = createInvoice({
 *   id: 'INV-1',
 *   issueDate: '2026-09-10',
 *   invoiceTypeCode: '380',
 *   documentCurrencyCode: 'EUR',
 *   accountingSupplierParty: supplier,
 *   accountingCustomerParty: customer,
 *   invoiceLine: [
 *     {
 *       id: '1',
 *       invoicedQuantity: { value: 10, unitCode: 'C62' },
 *       item: { name: 'Widget', classifiedTaxCategory: { id: 'S', percent: 25 } },
 *       price: { priceAmount: 41 },
 *     },
 *   ],
 * });
 *
 * invoice.invoiceLine[0].lineExtensionAmount; // { value: '410.00', currencyId: 'EUR' }
 * invoice.legalMonetaryTotal.payableAmount; // { value: '512.50', currencyId: 'EUR' }
 * ```
 */
export function createInvoice(input: InvoiceInput): Invoice {
  const draft = applyDefaults(input, 'Invoice');
  computeTotals(draft);
  // Everything the canonical type requires and the draft made optional is filled in above.
  return draft as Invoice;
}

/**
 * Creates a canonical credit note from what the caller knows about it.
 *
 * The credit note counterpart of {@link createInvoice}: same defaults, same calculations, same way
 * of stating a VAT exemption reason, on credited quantities. Amounts stay positive - a credit note
 * credits what it states. As there, input the builder cannot compute from is a `TypeError` or
 * `RangeError`, because a `CreditNoteInput` is code.
 *
 * @param input - The credit note, without the amounts that follow from its lines.
 * @returns The canonical credit note.
 * @throws {InvalidDecimalError} When a number the caller wrote is not finite.
 * @throws {RangeError} When a line states a price base quantity (BT-149) of zero.
 * @throws {TypeError} When an allowance or charge of the document or of a line states no `amount`
 * and not both a `multiplierFactorNumeric` and a `baseAmount` to compute it from, or when a tax
 * total other than the first states no `taxAmount`, or one of its tax subtotals no `taxableAmount`
 * or `taxAmount`: the builder computes only the first tax total (the VAT total in the document
 * currency, BT-110).
 * @example
 * ```ts
 * import { createCreditNote } from '@einvoice-ts/core';
 *
 * const creditNote = createCreditNote({
 *   id: 'CN-1',
 *   issueDate: '2026-09-10',
 *   creditNoteTypeCode: '381',
 *   documentCurrencyCode: 'EUR',
 *   accountingSupplierParty: supplier,
 *   accountingCustomerParty: customer,
 *   billingReference: [{ invoiceDocumentReference: { id: 'INV-1' } }],
 *   creditNoteLine: [
 *     {
 *       id: '1',
 *       creditedQuantity: { value: 1, unitCode: 'C62' },
 *       item: { name: 'Widget', classifiedTaxCategory: { id: 'S', percent: 25 } },
 *       price: { priceAmount: 41 },
 *     },
 *   ],
 * });
 *
 * creditNote.legalMonetaryTotal.payableAmount; // { value: '51.25', currencyId: 'EUR' }
 * ```
 */
export function createCreditNote(input: CreditNoteInput): CreditNote {
  const draft = applyDefaults(input, 'CreditNote');
  computeTotals(draft);
  // Everything the canonical type requires and the draft made optional is filled in above.
  return draft as CreditNote;
}
