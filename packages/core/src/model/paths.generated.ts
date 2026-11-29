// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-paths.ts — do not edit.

import type {
  UncheckedAccountingCustomerParty,
  UncheckedAccountingSupplierParty,
  UncheckedAdditionalDocumentReference,
  UncheckedAdditionalItemProperty,
  UncheckedAddress,
  UncheckedAddressLine,
  UncheckedAllowanceCharge,
  UncheckedAllowanceChargeTaxCategory,
  UncheckedAttachment,
  UncheckedBillingReference,
  UncheckedBuyersItemIdentification,
  UncheckedCardAccount,
  UncheckedClassifiedTaxCategory,
  UncheckedCommodityClassification,
  UncheckedContact,
  UncheckedContractDocumentReference,
  UncheckedCountry,
  UncheckedCustomerParty,
  UncheckedCustomerPartyLegalEntity,
  UncheckedDelivery,
  UncheckedDeliveryLocation,
  UncheckedDeliveryParty,
  UncheckedDespatchDocumentReference,
  UncheckedDocumentReference,
  UncheckedExternalReference,
  UncheckedFinancialInstitutionBranch,
  UncheckedInvoiceDocumentReference,
  UncheckedInvoicePeriod,
  UncheckedItem,
  UncheckedLegalMonetaryTotal,
  UncheckedLineAllowanceCharge,
  UncheckedLinePeriod,
  UncheckedOrderLineReference,
  UncheckedOrderReference,
  UncheckedOriginCountry,
  UncheckedOriginatorDocumentReference,
  UncheckedPartyIdentification,
  UncheckedPartyName,
  UncheckedPartyTaxScheme,
  UncheckedPayeeFinancialAccount,
  UncheckedPayeeParty,
  UncheckedPayeePartyLegalEntity,
  UncheckedPayerFinancialAccount,
  UncheckedPaymentMandate,
  UncheckedPaymentTerms,
  UncheckedPrice,
  UncheckedPriceAllowanceCharge,
  UncheckedReceiptDocumentReference,
  UncheckedSellersItemIdentification,
  UncheckedStandardItemIdentification,
  UncheckedSupplierParty,
  UncheckedSupplierPartyLegalEntity,
  UncheckedTaxRepresentativeParty,
  UncheckedTaxScheme,
  UncheckedTaxSubtotal,
  UncheckedTaxSubtotalTaxCategory,
  UncheckedTaxTotal,
} from './common.types.generated';
import type {
  UncheckedCreditNote,
  UncheckedCreditNoteLine,
  UncheckedCreditNotePaymentMeans,
} from './credit-note.types.generated';
import type {
  UncheckedInvoice,
  UncheckedInvoiceLine,
  UncheckedInvoicePaymentMeans,
  UncheckedProjectReference,
} from './invoice.types.generated';

/**
 * Every aggregate of the invoice and the credit note by its model path pattern, mapped to the
 * unchecked node type found there. `[]` marks a repeated element; `document` is the root. A
 * pattern the two documents type differently maps to the union of both.
 *
 * @example
 * ```ts
 * import type { DocumentPaths } from '@einvoice-ts/core';
 *
 * type Line = DocumentPaths['invoiceLine[]']; // UncheckedInvoiceLine
 * ```
 */
export interface DocumentPaths {
  accountingCustomerParty: UncheckedAccountingCustomerParty;
  'accountingCustomerParty.party': UncheckedCustomerParty;
  'accountingCustomerParty.party.contact': UncheckedContact;
  'accountingCustomerParty.party.partyIdentification': UncheckedPartyIdentification;
  'accountingCustomerParty.party.partyLegalEntity': UncheckedCustomerPartyLegalEntity;
  'accountingCustomerParty.party.partyName': UncheckedPartyName;
  'accountingCustomerParty.party.partyTaxScheme': UncheckedPartyTaxScheme;
  'accountingCustomerParty.party.partyTaxScheme.taxScheme': UncheckedTaxScheme;
  'accountingCustomerParty.party.postalAddress': UncheckedAddress;
  'accountingCustomerParty.party.postalAddress.addressLine': UncheckedAddressLine;
  'accountingCustomerParty.party.postalAddress.country': UncheckedCountry;
  accountingSupplierParty: UncheckedAccountingSupplierParty;
  'accountingSupplierParty.party': UncheckedSupplierParty;
  'accountingSupplierParty.party.contact': UncheckedContact;
  'accountingSupplierParty.party.partyIdentification[]': UncheckedPartyIdentification;
  'accountingSupplierParty.party.partyLegalEntity': UncheckedSupplierPartyLegalEntity;
  'accountingSupplierParty.party.partyName': UncheckedPartyName;
  'accountingSupplierParty.party.partyTaxScheme[]': UncheckedPartyTaxScheme;
  'accountingSupplierParty.party.partyTaxScheme[].taxScheme': UncheckedTaxScheme;
  'accountingSupplierParty.party.postalAddress': UncheckedAddress;
  'accountingSupplierParty.party.postalAddress.addressLine': UncheckedAddressLine;
  'accountingSupplierParty.party.postalAddress.country': UncheckedCountry;
  'additionalDocumentReference[]': UncheckedAdditionalDocumentReference;
  'additionalDocumentReference[].attachment': UncheckedAttachment;
  'additionalDocumentReference[].attachment.externalReference': UncheckedExternalReference;
  'allowanceCharge[]': UncheckedAllowanceCharge;
  'allowanceCharge[].taxCategory': UncheckedAllowanceChargeTaxCategory;
  'allowanceCharge[].taxCategory.taxScheme': UncheckedTaxScheme;
  'billingReference[]': UncheckedBillingReference;
  'billingReference[].invoiceDocumentReference': UncheckedInvoiceDocumentReference;
  contractDocumentReference: UncheckedContractDocumentReference;
  'creditNoteLine[]': UncheckedCreditNoteLine;
  'creditNoteLine[].allowanceCharge[]': UncheckedLineAllowanceCharge;
  'creditNoteLine[].documentReference': UncheckedDocumentReference;
  'creditNoteLine[].invoicePeriod': UncheckedLinePeriod;
  'creditNoteLine[].item': UncheckedItem;
  'creditNoteLine[].item.additionalItemProperty[]': UncheckedAdditionalItemProperty;
  'creditNoteLine[].item.buyersItemIdentification': UncheckedBuyersItemIdentification;
  'creditNoteLine[].item.classifiedTaxCategory': UncheckedClassifiedTaxCategory;
  'creditNoteLine[].item.classifiedTaxCategory.taxScheme': UncheckedTaxScheme;
  'creditNoteLine[].item.commodityClassification[]': UncheckedCommodityClassification;
  'creditNoteLine[].item.originCountry': UncheckedOriginCountry;
  'creditNoteLine[].item.sellersItemIdentification': UncheckedSellersItemIdentification;
  'creditNoteLine[].item.standardItemIdentification': UncheckedStandardItemIdentification;
  'creditNoteLine[].orderLineReference': UncheckedOrderLineReference;
  'creditNoteLine[].price': UncheckedPrice;
  'creditNoteLine[].price.allowanceCharge': UncheckedPriceAllowanceCharge;
  delivery: UncheckedDelivery;
  'delivery.deliveryLocation': UncheckedDeliveryLocation;
  'delivery.deliveryLocation.address': UncheckedAddress;
  'delivery.deliveryLocation.address.addressLine': UncheckedAddressLine;
  'delivery.deliveryLocation.address.country': UncheckedCountry;
  'delivery.deliveryParty': UncheckedDeliveryParty;
  'delivery.deliveryParty.partyName': UncheckedPartyName;
  despatchDocumentReference: UncheckedDespatchDocumentReference;
  document: UncheckedCreditNote | UncheckedInvoice;
  'invoiceLine[]': UncheckedInvoiceLine;
  'invoiceLine[].allowanceCharge[]': UncheckedLineAllowanceCharge;
  'invoiceLine[].documentReference': UncheckedDocumentReference;
  'invoiceLine[].invoicePeriod': UncheckedLinePeriod;
  'invoiceLine[].item': UncheckedItem;
  'invoiceLine[].item.additionalItemProperty[]': UncheckedAdditionalItemProperty;
  'invoiceLine[].item.buyersItemIdentification': UncheckedBuyersItemIdentification;
  'invoiceLine[].item.classifiedTaxCategory': UncheckedClassifiedTaxCategory;
  'invoiceLine[].item.classifiedTaxCategory.taxScheme': UncheckedTaxScheme;
  'invoiceLine[].item.commodityClassification[]': UncheckedCommodityClassification;
  'invoiceLine[].item.originCountry': UncheckedOriginCountry;
  'invoiceLine[].item.sellersItemIdentification': UncheckedSellersItemIdentification;
  'invoiceLine[].item.standardItemIdentification': UncheckedStandardItemIdentification;
  'invoiceLine[].orderLineReference': UncheckedOrderLineReference;
  'invoiceLine[].price': UncheckedPrice;
  'invoiceLine[].price.allowanceCharge': UncheckedPriceAllowanceCharge;
  invoicePeriod: UncheckedInvoicePeriod;
  legalMonetaryTotal: UncheckedLegalMonetaryTotal;
  orderReference: UncheckedOrderReference;
  originatorDocumentReference: UncheckedOriginatorDocumentReference;
  payeeParty: UncheckedPayeeParty;
  'payeeParty.partyIdentification': UncheckedPartyIdentification;
  'payeeParty.partyLegalEntity': UncheckedPayeePartyLegalEntity;
  'payeeParty.partyName': UncheckedPartyName;
  'paymentMeans[]': UncheckedCreditNotePaymentMeans | UncheckedInvoicePaymentMeans;
  'paymentMeans[].cardAccount': UncheckedCardAccount;
  'paymentMeans[].payeeFinancialAccount': UncheckedPayeeFinancialAccount;
  'paymentMeans[].payeeFinancialAccount.financialInstitutionBranch': UncheckedFinancialInstitutionBranch;
  'paymentMeans[].paymentMandate': UncheckedPaymentMandate;
  'paymentMeans[].paymentMandate.payerFinancialAccount': UncheckedPayerFinancialAccount;
  paymentTerms: UncheckedPaymentTerms;
  projectReference: UncheckedProjectReference;
  receiptDocumentReference: UncheckedReceiptDocumentReference;
  taxRepresentativeParty: UncheckedTaxRepresentativeParty;
  'taxRepresentativeParty.partyName': UncheckedPartyName;
  'taxRepresentativeParty.partyTaxScheme': UncheckedPartyTaxScheme;
  'taxRepresentativeParty.partyTaxScheme.taxScheme': UncheckedTaxScheme;
  'taxRepresentativeParty.postalAddress': UncheckedAddress;
  'taxRepresentativeParty.postalAddress.addressLine': UncheckedAddressLine;
  'taxRepresentativeParty.postalAddress.country': UncheckedCountry;
  'taxTotal[]': UncheckedTaxTotal;
  'taxTotal[].taxSubtotal[]': UncheckedTaxSubtotal;
  'taxTotal[].taxSubtotal[].taxCategory': UncheckedTaxSubtotalTaxCategory;
  'taxTotal[].taxSubtotal[].taxCategory.taxScheme': UncheckedTaxScheme;
}

/**
 * A model path pattern of {@link DocumentPaths}.
 *
 * @example
 * ```ts
 * import type { DocumentPath } from '@einvoice-ts/core';
 *
 * const at: DocumentPath = 'taxTotal[].taxSubtotal[]';
 * ```
 */
export type DocumentPath = keyof DocumentPaths;
