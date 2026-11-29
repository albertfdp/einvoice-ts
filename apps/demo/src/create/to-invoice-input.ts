import type {
  AddressInput,
  ClassifiedTaxCategoryInput,
  CustomerPartyInput,
  InvoiceInput,
  InvoiceLineInput,
  InvoicePaymentMeansInput,
  SupplierPartyInput,
  TaxSubtotalInput,
} from '@einvoice-ts/core';
import type { TaxCategoryCode } from '@einvoice-ts/core/codelists/tax-category';

import { Decimal } from '@einvoice-ts/core';

import type { InvoiceFormValues, LineFormValues, PartyFormValues } from './form-schema';

/**
 * VAT categories whose VAT breakdown must state an exemption reason (BR-AE-10, BR-E-10, BR-G-10,
 * BR-IC-10, BR-O-10).
 */
export const EXEMPT_CATEGORIES: readonly TaxCategoryCode[] = ['AE', 'E', 'G', 'K', 'O'];

/**
 * Maps the form onto the builder input; empty optional fields are omitted, never emitted empty.
 *
 * @param values
 */
export function toInvoiceInput(values: InvoiceFormValues): InvoiceInput {
  const taxSubtotal = exemptionSubtotals(values);
  return {
    accountingCustomerParty: { party: customerParty(values.buyer) },
    accountingSupplierParty: { party: supplierParty(values.seller) },
    documentCurrencyCode: values.currency,
    id: values.id,
    invoiceLine: values.lines.map(toLine),
    invoiceTypeCode: values.invoiceTypeCode,
    issueDate: values.issueDate,
    paymentMeans: [paymentMeans(values.payment)],
    ...ifFilled(values.buyerReference, (buyerReference) => ({ buyerReference })),
    ...ifFilled(values.dueDate, (dueDate) => ({ dueDate })),
    ...ifFilled(values.note, (note) => ({ note: [note] })),
    ...ifFilled(values.orderReference, (id) => ({ orderReference: { id } })),
    ...ifFilled(values.payment.terms, (note) => ({ paymentTerms: { note } })),
    ...(taxSubtotal.length > 0 && { taxTotal: [{ taxSubtotal }] }),
  };
}

function ifFilled<T extends object>(value: string, build: (value: string) => T): Partial<T> {
  return value === '' ? {} : build(value);
}

function address(party: PartyFormValues): AddressInput {
  return {
    country: { identificationCode: party.country },
    ...ifFilled(party.street, (streetName) => ({ streetName })),
    ...ifFilled(party.city, (cityName) => ({ cityName })),
    ...ifFilled(party.postalCode, (postalZone) => ({ postalZone })),
  };
}

function supplierParty(party: PartyFormValues): SupplierPartyInput {
  return {
    endpointId: { schemeId: party.endpointScheme, value: party.endpointId },
    partyLegalEntity: {
      registrationName: party.name,
      ...ifFilled(party.companyId, (companyId) => ({ companyId })),
    },
    postalAddress: address(party),
    ...ifFilled(party.vatId, (companyId) => ({ partyTaxScheme: [{ companyId }] })),
    ...ifFilled(party.email, (electronicMail) => ({ contact: { electronicMail } })),
  };
}

function customerParty(party: PartyFormValues): CustomerPartyInput {
  return {
    endpointId: { schemeId: party.endpointScheme, value: party.endpointId },
    partyLegalEntity: {
      registrationName: party.name,
      ...ifFilled(party.companyId, (companyId) => ({ companyId })),
    },
    postalAddress: address(party),
    ...ifFilled(party.vatId, (companyId) => ({ partyTaxScheme: { companyId } })),
    ...ifFilled(party.email, (electronicMail) => ({ contact: { electronicMail } })),
  };
}

// Category O ("not subject to VAT") must not carry a rate (BR-O-05).
function taxCategory(line: LineFormValues): ClassifiedTaxCategoryInput {
  return line.vatCategory === 'O' ? { id: 'O' } : { id: line.vatCategory, percent: line.vatRate };
}

function toLine(line: LineFormValues, index: number): InvoiceLineInput {
  return {
    id: String(index + 1),
    invoicedQuantity: { unitCode: line.unitCode, value: line.quantity },
    item: { classifiedTaxCategory: taxCategory(line), name: line.name },
    price: { priceAmount: line.price },
  };
}

function paymentMeans(payment: InvoiceFormValues['payment']): InvoicePaymentMeansInput {
  return {
    paymentMeansCode: payment.meansCode,
    ...ifFilled(payment.reference, (paymentId) => ({ paymentId })),
    ...ifFilled(payment.iban, (id) => ({
      payeeFinancialAccount: { id, ...ifFilled(payment.accountName, (name) => ({ name })) },
    })),
  };
}

// The builder computes every VAT breakdown amount; a stated subtotal only adds what it cannot know,
// the exemption reason, once per (category, rate) pair in use.
function exemptionSubtotals(values: InvoiceFormValues): TaxSubtotalInput[] {
  const subtotals: TaxSubtotalInput[] = [];
  for (const line of values.lines) {
    const reason = values.exemptionReasons[line.vatCategory]?.trim() ?? '';
    if (!EXEMPT_CATEGORIES.includes(line.vatCategory) || reason === '') continue;
    const category = taxCategory(line);
    if (!subtotals.some(({ taxCategory }) => sameCategory(taxCategory, category))) {
      subtotals.push({ taxCategory: { ...category, taxExemptionReason: reason } });
    }
  }
  return subtotals;
}

// Rates compare as numbers, the way the builder groups categories: `0` and `0.00` are one category.
function sameCategory(
  left: Pick<ClassifiedTaxCategoryInput, 'id' | 'percent'>,
  right: Pick<ClassifiedTaxCategoryInput, 'id' | 'percent'>,
): boolean {
  if (left.id !== right.id) return false;
  if (left.percent === undefined || right.percent === undefined) {
    return left.percent === right.percent;
  }
  return Decimal.from(left.percent).eq(Decimal.from(right.percent));
}
