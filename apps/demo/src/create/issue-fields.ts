import type { Invoice, Issue, ModelPath } from '@einvoice-ts/core';
import type { FieldPath } from 'react-hook-form';

import type { InvoiceFormValues } from './form-schema';

import { EXEMPT_CATEGORIES } from './to-invoice-input';

export type FormField = FieldPath<InvoiceFormValues>;

type Party = 'buyer' | 'seller';
type TaxTotals = Pick<Invoice, 'taxTotal'>;

// Rules reported on the document root (or on a computed total) still have one field that fixes
// them; the rest are mapped from the issue's model path.
const RULE_FIELDS: Readonly<Partial<Record<string, FormField>>> = {
  'BR-AE-02': 'seller.vatId',
  'BR-CO-25': 'dueDate',
  'BR-E-02': 'seller.vatId',
  'BR-G-02': 'seller.vatId',
  'BR-IC-02': 'seller.vatId',
  'BR-O-02': 'seller.vatId',
  'BR-S-02': 'seller.vatId',
  'BR-Z-02': 'seller.vatId',
};

/**
 * The form field a validation issue belongs to, or `undefined` when no single field fixes it (for
 * example a computed total). `document` resolves VAT breakdown paths to their category.
 *
 * @param issue
 * @param document
 */
export function issueField(
  issue: Pick<Issue, 'id' | 'path'>,
  document?: TaxTotals,
): FormField | undefined {
  return RULE_FIELDS[issue.id] ?? fieldAt(issue.path, document);
}

/**
 * Groups issues by the field they belong to; issues without a field are left out.
 *
 * @param issues
 * @param document
 */
export function issuesByField(
  issues: readonly Issue[],
  document?: TaxTotals,
): ReadonlyMap<FormField, readonly Issue[]> {
  const grouped = new Map<FormField, Issue[]>();
  for (const issue of issues) {
    const field = issueField(issue, document);
    if (field === undefined) continue;
    grouped.set(field, [...(grouped.get(field) ?? []), issue]);
  }
  return grouped;
}

function fieldAt(path: ModelPath, document: TaxTotals | undefined): FormField | undefined {
  const [head, index, ...rest] = path;
  switch (head) {
    case 'accountingCustomerParty':
      return partyField('buyer', rest);
    case 'accountingSupplierParty':
      return partyField('seller', rest);
    case 'buyerReference':
    case 'dueDate':
    case 'id':
    case 'invoiceTypeCode':
    case 'issueDate':
    case 'note':
    case 'orderReference':
      return head;
    case 'documentCurrencyCode':
      return 'currency';
    case 'invoiceLine':
      return typeof index === 'number' ? lineField(index, rest) : 'lines';
    case 'paymentMeans':
      return paymentField(rest);
    case 'paymentTerms':
      return 'payment.terms';
    case 'taxTotal':
      return exemptionField(rest, document);
    default:
      return undefined;
  }
}

function partyField(party: Party, [element, child]: ModelPath): FormField | undefined {
  switch (element) {
    case 'contact':
      return `${party}.email`;
    case 'endpointId':
      return child === 'schemeId' ? `${party}.endpointScheme` : `${party}.endpointId`;
    case 'partyLegalEntity':
      return child === 'companyId' ? `${party}.companyId` : `${party}.name`;
    case 'partyTaxScheme':
      return `${party}.vatId`;
    case 'postalAddress':
      return addressField(party, child);
    default:
      return undefined;
  }
}

function addressField(party: Party, element: ModelPath[number] | undefined): FormField {
  switch (element) {
    case 'cityName':
      return `${party}.city`;
    case 'postalZone':
      return `${party}.postalCode`;
    case 'streetName':
      return `${party}.street`;
    default:
      return `${party}.country`;
  }
}

function lineField(index: number, [element, child, grandchild]: ModelPath): FormField | undefined {
  switch (element) {
    case 'invoicedQuantity':
      return child === 'unitCode' ? `lines.${index}.unitCode` : `lines.${index}.quantity`;
    case 'item':
      if (child === 'name') return `lines.${index}.name`;
      if (child !== 'classifiedTaxCategory') return undefined;
      return grandchild === 'percent' ? `lines.${index}.vatRate` : `lines.${index}.vatCategory`;
    case 'price':
      return `lines.${index}.price`;
    default:
      return undefined;
  }
}

function paymentField([element, child]: ModelPath): FormField | undefined {
  switch (element) {
    case 'payeeFinancialAccount':
      return child === 'name' ? 'payment.accountName' : 'payment.iban';
    case 'paymentId':
      return 'payment.reference';
    case 'paymentMeansCode':
      return 'payment.meansCode';
    default:
      return undefined;
  }
}

// ['taxSubtotal', n, 'taxCategory', ...] under taxTotal[0]: the exemption reason of that category.
function exemptionField(
  [element, index, child]: ModelPath,
  document: TaxTotals | undefined,
): FormField | undefined {
  if (element !== 'taxSubtotal' || typeof index !== 'number' || child !== 'taxCategory') {
    return undefined;
  }
  const category = document?.taxTotal[0]?.taxSubtotal?.[index]?.taxCategory.id;
  return category !== undefined && EXEMPT_CATEGORIES.includes(category)
    ? `exemptionReasons.${category}`
    : undefined;
}
