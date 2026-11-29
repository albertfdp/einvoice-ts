import type {
  UncheckedAddress,
  UncheckedContact,
  UncheckedCreditNoteLine,
  UncheckedDocument,
  UncheckedIdentifier,
  UncheckedInvoiceLine,
  UncheckedLinePeriod,
  UncheckedPartyName,
  UncheckedPartyTaxScheme,
} from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import {
  countryName,
  PAYMENT_MEANS_LABELS,
  UNIT_LABELS,
  VAT_CATEGORY_LABELS,
  withLabel,
} from '@/lib/labels';

/** Most entries a document-level list (attachments, allowances/charges, preceding invoices) maps. */
export const PDF_LIST_LIMIT = 20;
/** Most entries a per-line list (classifications, allowances/charges) maps. */
export const PDF_LINE_LIST_LIMIT = 3;

export interface PdfParty {
  /** Street, city and country, one printed line each. */
  readonly address: readonly string[];
  readonly companyId?: string;
  /** Contact name, telephone and email, one printed line each. */
  readonly contact: readonly string[];
  /** `scheme:identifier`, e.g. `0106:12345678`. */
  readonly endpointId?: string;
  readonly name?: string;
  readonly vatId?: string;
}

export interface PdfAllowanceCharge {
  readonly amount?: string;
  readonly kind: 'allowance' | 'charge';
  readonly reason?: string;
  readonly vat?: string;
}

export interface PdfLine {
  readonly allowancesCharges: readonly PdfAllowanceCharge[];
  readonly buyerItemId?: string;
  readonly classifications: readonly string[];
  readonly description?: string;
  readonly id?: string;
  readonly name?: string;
  readonly net?: string;
  readonly note?: string;
  readonly orderLineReference?: string;
  readonly period?: string;
  readonly price?: string;
  readonly quantity?: string;
  readonly sellerItemId?: string;
  readonly standardItemId?: string;
  readonly vat?: string;
}

export interface PdfVatRow {
  readonly category?: string;
  readonly exemptionReason?: string;
  readonly rate?: string;
  readonly tax?: string;
  readonly taxable?: string;
}

export interface PdfDelivery {
  readonly address: readonly string[];
  readonly date?: string;
  readonly locationId?: string;
  readonly partyName?: string;
}

export interface PdfPayment {
  readonly accountName?: string;
  readonly bic?: string;
  readonly iban?: string;
  readonly means?: string;
  readonly reference?: string;
  readonly terms?: string;
}

export interface PdfReferences {
  readonly accountingCost?: string;
  readonly buyer?: string;
  readonly contract?: string;
  readonly despatch?: string;
  readonly order?: string;
  readonly originator?: string;
  readonly precedingInvoices: readonly string[];
  readonly project?: string;
  readonly receipt?: string;
  readonly salesOrder?: string;
}

export interface PdfTotals {
  readonly allowances?: string;
  readonly charges?: string;
  readonly net?: string;
  readonly payable?: string;
  readonly prepaid?: string;
  readonly rounding?: string;
  readonly tax?: string;
  readonly taxExclusive?: string;
  readonly taxInclusive?: string;
}

export interface PdfAttachment {
  readonly description?: string;
  readonly filename?: string;
  readonly id?: string;
  readonly mimeCode?: string;
  readonly uri?: string;
}

/**
 * Everything any PDF theme can print, already formatted but without labels: the theme decides what
 * to show and what to call it. A value the document lacks is `undefined`, never a placeholder.
 */
export interface InvoicePdfView {
  readonly allowancesCharges: readonly PdfAllowanceCharge[];
  readonly attachments: readonly PdfAttachment[];
  readonly buyer: PdfParty;
  readonly currency?: string;
  readonly dates: { readonly due?: string; readonly issue?: string; readonly taxPoint?: string };
  readonly delivery?: PdfDelivery;
  readonly footer?: string;
  readonly invoicePeriod?: string;
  readonly kind: UncheckedDocument['kind'];
  readonly lines: readonly PdfLine[];
  readonly notes: readonly string[];
  readonly number?: string;
  readonly payee?: PdfParty;
  readonly payment: PdfPayment;
  readonly references: PdfReferences;
  readonly seller: PdfParty;
  readonly taxRepresentative?: PdfParty;
  readonly totals: PdfTotals;
  readonly vat: readonly PdfVatRow[];
}

type AmountLike = undefined | { readonly currencyId?: string; readonly value?: string };

/** The fields the seller, buyer, payee and tax representative parties have in common. */
interface PartyLike {
  readonly contact?: UncheckedContact;
  readonly endpointId?: UncheckedIdentifier;
  readonly partyLegalEntity?: {
    readonly companyId?: UncheckedIdentifier;
    readonly registrationName?: string;
  };
  readonly partyName?: UncheckedPartyName;
  readonly partyTaxScheme?: readonly UncheckedPartyTaxScheme[] | UncheckedPartyTaxScheme;
  readonly postalAddress?: UncheckedAddress;
}

/**
 * Formats any invoice or credit note for printing. It accepts unchecked documents, so a parsed file
 * with missing or malformed elements still renders: gaps stay `undefined` and unparseable amounts
 * are kept verbatim. Embedded attachment content is never copied, and the lists it adds are capped
 * (`PDF_LIST_LIMIT`, `PDF_LINE_LIST_LIMIT`) so the PDF stays bounded.
 */
export function toPdfView(
  document: UncheckedDocument,
  options: { readonly footer?: string } = {},
): InvoicePdfView {
  const isCreditNote = document.kind === 'CreditNote';
  const lines: readonly (UncheckedCreditNoteLine | UncheckedInvoiceLine)[] =
    (isCreditNote ? document.creditNoteLine : document.invoiceLine) ?? [];
  const totals = document.legalMonetaryTotal;
  const payment = document.paymentMeans?.[0];
  const account = payment?.payeeFinancialAccount;
  const taxTotals = document.taxTotal ?? [];
  const taxTotal =
    taxTotals.find((total) => total.taxAmount?.currencyId === document.documentCurrencyCode) ??
    taxTotals.at(0);

  return {
    allowancesCharges: (document.allowanceCharge ?? [])
      .slice(0, PDF_LIST_LIMIT)
      .map((entry) => ({ ...allowanceCharge(entry), vat: vatCode(entry.taxCategory) })),
    attachments: (document.additionalDocumentReference ?? [])
      .slice(0, PDF_LIST_LIMIT)
      .map((reference) => {
        const embedded = reference.attachment?.embeddedDocumentBinaryObject;
        return {
          description: reference.documentDescription,
          filename: embedded?.filename,
          id: reference.id?.value,
          mimeCode: embedded?.mimeCode,
          uri: reference.attachment?.externalReference?.uri,
        };
      })
      .filter((attachment) => Object.values(attachment).some(Boolean)),
    buyer: party(document.accountingCustomerParty?.party),
    currency: document.documentCurrencyCode,
    dates: {
      // UBL credit notes have no cbc:DueDate; their due date sits on the payment means.
      due: isCreditNote ? document.paymentMeans?.[0]?.paymentDueDate : document.dueDate,
      issue: document.issueDate,
      taxPoint: document.taxPointDate,
    },
    delivery: document.delivery && {
      address: addressLines(document.delivery.deliveryLocation?.address),
      date: document.delivery.actualDeliveryDate,
      locationId: identifier(document.delivery.deliveryLocation?.id),
      partyName: document.delivery.deliveryParty?.partyName?.name,
    },
    footer: options.footer ?? 'Peppol BIS Billing 3.0',
    invoicePeriod: period(document.invoicePeriod),
    kind: document.kind,
    lines: lines.map((line) => {
      const item = line.item;
      return {
        allowancesCharges: (line.allowanceCharge ?? [])
          .slice(0, PDF_LINE_LIST_LIMIT)
          .map(allowanceCharge),
        buyerItemId: item?.buyersItemIdentification?.id,
        classifications: (item?.commodityClassification ?? [])
          .slice(0, PDF_LINE_LIST_LIMIT)
          .map(({ itemClassificationCode: code }) =>
            [code?.listId, code?.value].filter(Boolean).join(' '),
          )
          .filter(Boolean),
        description: item?.description,
        id: line.id,
        name: item?.name,
        net: amount(line.lineExtensionAmount),
        note: line.note,
        orderLineReference: line.orderLineReference?.lineId,
        period: period(line.invoicePeriod),
        price: amount(line.price?.priceAmount),
        quantity: quantity(line),
        sellerItemId: item?.sellersItemIdentification?.id,
        standardItemId: identifier(item?.standardItemIdentification?.id),
        vat: vatCode(item?.classifiedTaxCategory),
      };
    }),
    notes: (document.note ?? []).filter(Boolean),
    number: document.id,
    payee: document.payeeParty && party(document.payeeParty),
    payment: {
      accountName: account?.name,
      bic: account?.financialInstitutionBranch?.id,
      iban: account?.id,
      means:
        payment?.paymentMeansCode?.value &&
        withLabel(PAYMENT_MEANS_LABELS, payment.paymentMeansCode.value),
      reference: payment?.paymentId,
      terms: document.paymentTerms?.note,
    },
    references: {
      accountingCost: document.accountingCost,
      buyer: document.buyerReference,
      contract: document.contractDocumentReference?.id,
      despatch: document.despatchDocumentReference?.id,
      order: document.orderReference?.id,
      originator: document.originatorDocumentReference?.id,
      precedingInvoices: (document.billingReference ?? [])
        .slice(0, PDF_LIST_LIMIT)
        .flatMap(({ invoiceDocumentReference: reference }) => {
          if (!reference?.id) return [];
          return [reference.issueDate ? `${reference.id} (${reference.issueDate})` : reference.id];
        }),
      project: isCreditNote ? undefined : document.projectReference?.id,
      receipt: document.receiptDocumentReference?.id,
      salesOrder: document.orderReference?.salesOrderId,
    },
    seller: party(document.accountingSupplierParty?.party),
    taxRepresentative: document.taxRepresentativeParty && party(document.taxRepresentativeParty),
    totals: {
      allowances: amount(totals?.allowanceTotalAmount),
      charges: amount(totals?.chargeTotalAmount),
      net: amount(totals?.lineExtensionAmount),
      payable: amount(totals?.payableAmount),
      prepaid: amount(totals?.prepaidAmount),
      rounding: amount(totals?.payableRoundingAmount),
      tax: amount(taxTotal?.taxAmount),
      taxExclusive: amount(totals?.taxExclusiveAmount),
      taxInclusive: amount(totals?.taxInclusiveAmount),
    },
    vat: (taxTotals.at(0)?.taxSubtotal ?? []).map((subtotal) => {
      const category = subtotal.taxCategory;
      return {
        category: category?.id && withLabel(VAT_CATEGORY_LABELS, category.id),
        exemptionReason: category?.taxExemptionReason ?? category?.taxExemptionReasonCode,
        rate: category?.percent && `${category.percent}%`,
        tax: amount(subtotal.taxAmount),
        taxable: amount(subtotal.taxableAmount),
      };
    }),
  };
}

function allowanceCharge(entry: {
  readonly allowanceChargeReason?: string;
  readonly allowanceChargeReasonCode?: string;
  readonly amount?: AmountLike;
  readonly chargeIndicator?: string;
}): PdfAllowanceCharge {
  return {
    amount: amount(entry.amount),
    kind: entry.chargeIndicator === 'true' ? 'charge' : 'allowance',
    reason: entry.allowanceChargeReason ?? entry.allowanceChargeReasonCode,
  };
}

function quantity(line: UncheckedCreditNoteLine | UncheckedInvoiceLine): string | undefined {
  let value: undefined | { readonly unitCode?: string; readonly value?: string };
  if ('invoicedQuantity' in line) value = line.invoicedQuantity;
  else if ('creditedQuantity' in line) value = line.creditedQuantity;
  if (!value?.value) return undefined;
  const unit = UNIT_LABELS[value.unitCode ?? ''] ?? value.unitCode ?? '';
  return `${value.value} ${unit}`.trim();
}

function vatCode(
  category: undefined | { readonly id?: string; readonly percent?: string },
): string | undefined {
  if (!category?.id) return undefined;
  return category.percent ? `${category.id} ${category.percent}%` : category.id;
}

function period(value: UncheckedLinePeriod | undefined): string | undefined {
  if (!value?.startDate && !value?.endDate) return undefined;
  return `${value.startDate ?? ''} – ${value.endDate ?? ''}`.trim();
}

function identifier(value: UncheckedIdentifier | undefined): string | undefined {
  if (!value?.value) return undefined;
  return value.schemeId ? `${value.schemeId}:${value.value}` : value.value;
}

function addressLines(address: UncheckedAddress | undefined): string[] {
  const country = address?.country?.identificationCode;
  return [
    address?.streetName,
    address?.additionalStreetName,
    address?.addressLine?.line,
    [address?.postalZone, address?.cityName].filter(Boolean).join(' '),
    address?.countrySubentity,
    country && countryName(country),
  ].filter((line): line is string => Boolean(line));
}

function party(value: PartyLike | undefined): PdfParty {
  const contact = value?.contact;
  return {
    address: addressLines(value?.postalAddress),
    companyId: value?.partyLegalEntity?.companyId?.value,
    contact: [contact?.name, contact?.telephone, contact?.electronicMail].filter(
      (line): line is string => Boolean(line),
    ),
    endpointId: identifier(value?.endpointId),
    name: value?.partyLegalEntity?.registrationName ?? value?.partyName?.name,
    vatId: [value?.partyTaxScheme].flat()[0]?.companyId,
  };
}

// Intl formats a decimal string exactly (no binary float in between) when given it as a string.
function amount(value: AmountLike): string | undefined {
  if (!value?.value) return undefined;
  const currency = value.currencyId ?? '';
  if (Decimal.parse(value.value) === null) return `${value.value} ${currency}`.trim();
  try {
    return new Intl.NumberFormat('en', {
      currency,
      currencyDisplay: 'code',
      minimumFractionDigits: 2,
      style: 'currency',
    }).format(value.value as `${number}`);
  } catch {
    // Unknown or missing currency code: Intl throws RangeError/TypeError.
    return `${value.value} ${currency}`.trim();
  }
}
