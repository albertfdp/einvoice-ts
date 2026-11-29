// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-model.ts — do not edit.
// Interfaces shared by the invoice and the credit note, and the datatype objects.
// Licence: business terms and descriptions of EN 16931-1 (© CEN) as reproduced in Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { MimeCode } from '../codelists/mime';
import type { TaxCategoryCode } from '../codelists/tax-category';
import type { VatDateCode } from '../codelists/vat-date';

// ---- Canonical model (validated documents) ----

/**
 * An identifier with an optional identification scheme (`schemeID`).
 */
export interface Identifier {
  /**
   * The identifier.
   */
  value: string;
  /**
   * Attribute `schemeID`.
   *
   * @codelist UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @codelist eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @codelist ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   */
  schemeId?: string;
}

/**
 * An embedded document: base64 content with its MIME type and file name.
 */
export interface BinaryObject {
  /**
   * The content, base64-encoded.
   */
  value: string;
  /**
   * Attribute `mimeCode`.
   *
   * @codelist MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   */
  mimeCode: MimeCode;
  /**
   * Attribute `filename`.
   */
  filename: string;
}

/**
 * A payment means code with an optional free-text description (`name`).
 */
export interface PaymentMeansCode {
  /**
   * The code.
   */
  value: string;
  /**
   * Attribute `name`.
   */
  name?: string;
}

/**
 * An amount: a decimal with the currency it is expressed in (`currencyID`).
 */
export interface Amount {
  /**
   * The amount, as a decimal string such as `100.00`.
   */
  value: string;
  /**
   * Attribute `currencyID`.
   *
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   */
  currencyId: string;
}

/**
 * A quantity: a decimal with its unit of measure (`unitCode`).
 */
export interface Quantity {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value: string;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode: string;
}

/**
 * A classification code with the list (and optionally the list version) it comes from.
 */
export interface ClassificationCode {
  /**
   * The code.
   */
  value: string;
  /**
   * Attribute `listID`.
   *
   * @codelist UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   */
  listId: string;
  /**
   * Attribute `listVersionID`.
   */
  listVersionId?: string;
}

/**
 * A quantity whose unit of measure (`unitCode`) is optional, such as the base quantity of a price.
 */
export interface BaseQuantity {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value: string;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode?: string;
}

/**
 * BG-14 DELIVERY OR INVOICE PERIOD.
 *
 * A group of business terms providing information on the invoice period. Also called delivery
 * period. If the group is used, the invoiceing period start date and/or end date must be used.
 *
 * @rules BR-IC-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/
 */
export interface InvoicePeriod {
  /**
   * BT-73 Invoicing period start date.
   *
   * The date when the Invoice period starts. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules BR-CO-19, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-74 Invoicing period end date.
   *
   * The date when the Invoice period ends. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001, BR-29, BR-CO-19
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
  /**
   * BT-8 Value added tax point date code.
   *
   * The code of the date when the VAT becomes accountable for the Seller and for the Buyer.
   *
   * @cardinality 0..1
   * @codelist UNCL2005 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
   * @rules BR-CO-03, BR-CL-06, PEPPOL-EN16931-CL006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-DescriptionCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-DescriptionCode/
   */
  descriptionCode?: VatDateCode;
}

/**
 * ORDER AND SALES ORDER REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/
 */
export interface OrderReference {
  /**
   * BT-13 Purchase order reference.
   *
   * An identifier of a referenced purchase order, issued by the Buyer. An invoice must have buyer
   * reference (BT-10) or purchase order reference. In cases where sales order reference is
   * provided, but there's no purchase order reference, then use value "NA" as this element is
   * mandatory in UBL.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-ID/
   */
  id: string;
  /**
   * BT-14 Sales order reference.
   *
   * An identifier of a referenced sales order, issued by the Seller. In cases where sales order
   * reference is provided, but there's no purchase order reference, then set
   * cac:OrderReference/cbc:ID to value "NA" as this element is mandatory in UBL.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-SalesOrderID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-SalesOrderID/
   */
  salesOrderId?: string;
}

/**
 * BG-3 PRECEDING INVOICE REFERENCE.
 *
 * A group of business terms providing information on one or more preceding Invoices.
 *
 * @rules DE-R-026
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/
 */
export interface BillingReference {
  /**
   * INVOICE DOCUMENT REFERENCE.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
   */
  invoiceDocumentReference: InvoiceDocumentReference;
}

/**
 * INVOICE DOCUMENT REFERENCE.
 *
 * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
 */
export interface InvoiceDocumentReference {
  /**
   * BT-25 Preceding Invoice number.
   *
   * The identification of an Invoice that was previously sent by the Seller.
   *
   * @cardinality 1..1
   * @rules BR-55
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   */
  id: string;
  /**
   * BT-26 Preceding Invoice issue date.
   *
   * The date when the Preceding Invoice was issued.Shall be provided in case the Preceding Invoice
   * identifier is not unique. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   */
  issueDate?: string;
}

/**
 * DESPATCH ADVICE REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/
 */
export interface DespatchDocumentReference {
  /**
   * BT-16 Despatch advice reference.
   *
   * An identifier of a referenced despatch advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * RECEIPT ADVICE REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/
 */
export interface ReceiptDocumentReference {
  /**
   * BT-15 Receiving advice reference.
   *
   * An identifier of a referenced receiving advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * TENDER OR LOT REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/
 */
export interface OriginatorDocumentReference {
  /**
   * BT-17 Tender or lot reference.
   *
   * The identification of the call for tender or lot the invoice relates to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * CONTRACT REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/
 */
export interface ContractDocumentReference {
  /**
   * BT-12 Contract reference.
   *
   * The identification of a contract.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
 *
 * A group of business terms providing information about additional supporting documents
 * substantiating the claims made in the Invoice. The additional supporting documents can be used
 * for both referencing a document number which is expected to be known by the receiver, an external
 * document (referenced by a URL) or as an embedded document, Base64 encoded (such as a time
 * report).
 *
 * @rules PEPPOL-EN16931-R080, DE-R-022
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/
 */
export interface AdditionalDocumentReference {
  /**
   * BT-18, BT-122 Invoiced object identifier, Supporting document reference; BT-18, BT-122 Invoiced
   * object identifier, Supporting document reference or project reference.
   *
   * An identifier for an object on which the invoice is based, given by the Seller, or the
   * identifier for the supporting document.
   *
   * Attribute `schemeID` (Scheme identifier): The identification scheme identifier of the Invoiced
   * object identifier.
   *
   * @cardinality 1..1
   * @rules BR-52
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @rules schemeID: BR-CL-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-ID/
   */
  id: Identifier;
  /**
   * BT-18 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 0..1
   * @default 130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode?: string;
  /**
   * BT-123 Supporting document description.
   *
   * A description of the supporting document, such as: timesheet, usage report etc.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   */
  documentDescription?: string;
  /**
   * ATTACHMENT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
   */
  attachment?: Attachment;
}

/**
 * ATTACHMENT.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
 */
export interface Attachment {
  /**
   * BT-125 Attached document.
   *
   * An attached document embedded as binary object (Base64) or sent together with the invoice.
   *
   * Attribute `mimeCode` (Attached document Mime code): The mime code of the attached document.
   *
   * Attribute `filename` (Attached document Filename): The file name of the attached document
   *
   * @cardinality 0..1
   * @codelist mimeCode: MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   * @rules mimeCode: PEPPOL-EN16931-CL001, UBL-DT-06, BR-CL-24
   * @rules filename: UBL-DT-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   */
  embeddedDocumentBinaryObject?: BinaryObject;
  /**
   * EXTERNAL REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   */
  externalReference?: ExternalReference;
}

/**
 * EXTERNAL REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 */
export interface ExternalReference {
  /**
   * BT-124 External document location.
   *
   * The URL (Uniform Resource Locator) that identifies where the external document is located. A
   * means of locating the resource, including its primary access mechanism, e.g. http:// or ftp://.
   *
   * @cardinality 1..1
   * @rules DE-R-T02, PEPPOL-EN16931-R230, PEPPOL-EN16931-R161
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   */
  uri: string;
}

/**
 * BG-4 SELLER.
 *
 * A group of business terms providing information about the Seller.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/
 */
export interface AccountingSupplierParty {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
   */
  party: SupplierParty;
}

/**
 * PARTY.
 *
 * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
 */
export interface SupplierParty {
  /**
   * BT-34 Seller electronic address.
   *
   * Identifies the Seller's electronic address to which the application level response to the
   * invoice may be delivered.
   *
   * Attribute `schemeID` (Seller electronic address identification scheme identifier): The
   * identification scheme identifier of the Seller electronic address
   *
   * @cardinality 1..1
   * @rules BR-62, BR-CL-25, PEPPOL-EN16931-R020, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R160, PEPPOL-EN16931-R229
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   */
  endpointId: Identifier;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentification[];
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   */
  partyName?: PartyName;
  /**
   * BG-5 SELLER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the address of the Seller. Sufficient
   * components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   */
  postalAddress: Address;
  /**
   * PARTY VAT/TAX IDENTIFIERS.
   *
   * @cardinality 0..2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: PartyTaxScheme[];
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity: SupplierPartyLegalEntity;
  /**
   * BG-6 SELLER CONTACT.
   *
   * A group of business terms providing contact information about the Seller.
   *
   * @cardinality 0..1
   * @rules DE-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   */
  contact?: Contact;
}

/**
 * PARTY IDENTIFICATION.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
 */
export interface PartyIdentification {
  /**
   * BT-29, BT-90 Seller identifier or bank assigned creditor identifier; BT-46 Buyer identifier;
   * BT-60, BT-90 Payee identifier or bank assigned creditor identifier.
   *
   * This element is used for both the identification of the Seller, or the unique banking reference
   * identifier of Seller (assigned by the Seller bank.). For seller identification use ICD code
   * list, for SEPA bank assigned creditor reference, use SEPA. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller or bank assigned creditor identifier identification scheme
   * identifier; Buyer identifier identification scheme identifier; Payee or bank assigned creditor
   * identifier identification scheme identifier): The identification scheme identifier of the
   * Seller identifier. For bank assigned creditor identifier (BT-90), value MUST be "SEPA"
   *
   * @cardinality 1..1
   * @rules BR-CO-26, DE-R-030, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist schemeID: SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   * @rules schemeID: BR-CL-10, DK-R-013
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   */
  id: Identifier;
}

/**
 * PARTY NAME.
 *
 * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256, PEPPOL-EN16931-R193, PEPPOL-EN16931-R261, PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 */
export interface PartyName {
  /**
   * BT-28 Seller trading name; BT-45 Buyer trading name; BT-59 Payee name; BT-62 Seller tax
   * representative name; BT-70 Deliver to party name.
   *
   * A name by which the Seller is known, other than Seller name (also known as Business name).
   *
   * @cardinality 1..1
   * @rules BR-17, BR-18
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   */
  name: string;
}

/**
 * BG-5 SELLER POSTAL ADDRESS; BG-8 BUYER POSTAL ADDRESS; BG-12 SELLER TAX REPRESENTATIVE POSTAL
 * ADDRESS; BG-15 DELIVER TO ADDRESS.
 *
 * A group of business terms providing information about the address of the Seller. Sufficient
 * components of the address are to be filled to comply with legal requirements.
 *
 * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225, BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215, BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
 */
export interface Address {
  /**
   * BT-35 Seller address line 1; BT-50 Buyer address line 1; BT-64 Tax representative address line
   * 1; BT-75 Deliver to address line 1.
   *
   * The main address line in an address.
   *
   * @cardinality 0..1
   * @rules IT-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   */
  streetName?: string;
  /**
   * BT-36 Seller address line 2; BT-51 Buyer address line 2; BT-65 Tax representative address line
   * 2; BT-76 Deliver to address line 2.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   */
  additionalStreetName?: string;
  /**
   * BT-37 Seller city; BT-52 Buyer city; BT-66 Tax representative city; BT-77 Deliver to city.
   *
   * The common name of the city, town or village, where the Seller address is located.
   *
   * @cardinality 0..1
   * @rules IT-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   */
  cityName?: string;
  /**
   * BT-38 Seller post code; BT-53 Buyer post code; BT-67 Tax representative post code; BT-78
   * Deliver to post code.
   *
   * The identifier for an addressable group of properties according to the relevant postal service.
   *
   * @cardinality 0..1
   * @rules IT-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   */
  postalZone?: string;
  /**
   * BT-39 Seller country subdivision; BT-54 Buyer country subdivision; BT-68 Tax representative
   * country subdivision; BT-79 Deliver to country subdivision.
   *
   * The subdivision of a country.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   */
  countrySubentity?: string;
  /**
   * ADDRESS LINE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   */
  addressLine?: AddressLine;
  /**
   * COUNTRY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   */
  country: Country;
}

/**
 * ADDRESS LINE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 */
export interface AddressLine {
  /**
   * BT-162 Seller address line 3; BT-163 Buyer address line 3; BT-164 Tax representative address
   * line 3; BT-165 Deliver to address line 3.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R157, PEPPOL-EN16931-R226, PEPPOL-EN16931-R147, PEPPOL-EN16931-R216, PEPPOL-EN16931-R198, PEPPOL-EN16931-R266, PEPPOL-EN16931-R180, PEPPOL-EN16931-R236
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   */
  line: string;
}

/**
 * COUNTRY.
 *
 * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 */
export interface Country {
  /**
   * BT-40 Seller country code; BT-55 Buyer country code; BT-69 Tax representative country code;
   * BT-80 Deliver to country code.
   *
   * A code that identifies the country.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-09, BR-CL-14, PEPPOL-EN16931-R159, PEPPOL-EN16931-R228, BR-11, PEPPOL-EN16931-R149, PEPPOL-EN16931-R218, BR-20, PEPPOL-EN16931-R200, PEPPOL-EN16931-R268, BR-57, BR-IC-12, PEPPOL-EN16931-R182, PEPPOL-EN16931-R238
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   */
  identificationCode: string;
}

/**
 * PARTY VAT/TAX IDENTIFIERS; PARTY VAT IDENTIFIER.
 *
 * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 */
export interface PartyTaxScheme {
  /**
   * BT-31, BT-32 Seller VAT identifier, Seller tax registration identifier; BT-48 Buyer VAT
   * identifier; BT-63 Seller tax representative VAT identifier.
   *
   * The Seller's VAT identifier (also known as Seller VAT identification number) or the local
   * identification (defined by the Seller’s address) of the Seller for tax purposes or a reference
   * that enables the Seller to state his registered tax status. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * @cardinality 1..1
   * @rules BR-CO-09, BR-CO-26, BR-S-02, BR-S-03, BR-S-04, BR-Z-02, BR-Z-03, BR-Z-04, BR-E-02, BR-E-03, BR-E-04, BR-AE-02, BR-AE-03, BR-AE-04, BR-IC-02, BR-IC-03, BR-IC-04, BR-G-02, BR-G-03, BR-G-04, BR-O-02, BR-O-03, BR-O-04, IT-R-001, NO-R-001, NO-R-002, SE-R-001, SE-R-002, SE-R-005, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-R155, PEPPOL-EN16931-R224, PEPPOL-EN16931-R145, PEPPOL-EN16931-R214, BR-56, PEPPOL-EN16931-R196, PEPPOL-EN16931-R264
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   */
  companyId: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   */
  taxScheme: TaxScheme;
}

/**
 * TAX SCHEME.
 *
 * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232, PEPPOL-EN16931-R201, PEPPOL-EN16931-R269, PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 */
export interface TaxScheme {
  /**
   * `cbc:ID`.
   *
   * Mandatory element. For Seller VAT identifier (BT-31), use value “VAT”, for the seller tax
   * registration identifier (BT-32), use != "VAT"
   *
   * @cardinality 1..1
   * @default VAT
   * @rules PEPPOL-EN16931-R154, PEPPOL-EN16931-R223, PEPPOL-EN16931-R144, PEPPOL-EN16931-R213, PEPPOL-EN16931-R195, PEPPOL-EN16931-R263, PEPPOL-EN16931-R164, PEPPOL-EN16931-R233, PEPPOL-EN16931-R202, PEPPOL-EN16931-R270, PEPPOL-EN16931-R172, PEPPOL-EN16931-R244
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   */
  id: string;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 */
export interface SupplierPartyLegalEntity {
  /**
   * BT-27 Seller name.
   *
   * The full formal name by which the Seller is registered in the national registry of legal
   * entities or as a Taxable person or otherwise trades as a person or persons.
   *
   * @cardinality 1..1
   * @rules BR-06, PEPPOL-EN16931-R153, PEPPOL-EN16931-R222
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName: string;
  /**
   * BT-30 Seller legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Seller as a legal entity or
   * person. In order for the buyer to automatically identify a supplier, the Seller identifier
   * (BT-29), the Seller legal registration identifier (BT-30) and/or the Seller VAT identifier
   * (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Seller legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-CO-26, BR-CL-11, DK-R-002, DK-R-014, SE-R-003, SE-R-004, SE-R-013
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: Identifier;
  /**
   * BT-33 Seller additional legal information.
   *
   * Additional legal information relevant for the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   */
  companyLegalForm?: string;
}

/**
 * BG-6 SELLER CONTACT; BG-9 BUYER CONTACT.
 *
 * A group of business terms providing contact information about the Seller.
 *
 * @rules DE-R-002
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 */
export interface Contact {
  /**
   * BT-41 Seller contact point; BT-56 Buyer contact point.
   *
   * A contact point for a legal entity or person.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   */
  name?: string;
  /**
   * BT-42 Seller contact telephone number; BT-57 Buyer contact telephone number.
   *
   * A phone number for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-027
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   */
  telephone?: string;
  /**
   * BT-43 Seller contact email address; BT-58 Buyer contact email address.
   *
   * An e-mail address for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-028
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   */
  electronicMail?: string;
}

/**
 * BG-7 BUYER.
 *
 * A group of business terms providing information about the Buyer.
 *
 * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/
 */
export interface AccountingCustomerParty {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
   */
  party: CustomerParty;
}

/**
 * PARTY.
 *
 * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
 */
export interface CustomerParty {
  /**
   * BT-49 Buyer electronic address.
   *
   * Identifies the Buyer's electronic address to which the invoice is delivered.
   *
   * Attribute `schemeID` (Buyer electronic address identification scheme identifier): The
   * identification scheme identifier of the Buyer electronic address.
   *
   * @cardinality 1..1
   * @rules BR-63, BR-CL-25, PEPPOL-EN16931-R010, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R150, PEPPOL-EN16931-R219
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   */
  endpointId: Identifier;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentification;
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   */
  partyName?: PartyName;
  /**
   * BG-8 BUYER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the Buyer.
   * Sufficient components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   */
  postalAddress: Address;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: PartyTaxScheme;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity: CustomerPartyLegalEntity;
  /**
   * BG-9 BUYER CONTACT.
   *
   * A group of business terms providing contact information relevant for the Buyer.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   */
  contact?: Contact;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 */
export interface CustomerPartyLegalEntity {
  /**
   * BT-44 Buyer name.
   *
   * The full name of the Buyer.
   *
   * @cardinality 1..1
   * @rules BR-07, PEPPOL-EN16931-R143, PEPPOL-EN16931-R212
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName: string;
  /**
   * BT-47 Buyer legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Buyer as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Buyer legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Buyer legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-AE-02, BR-AE-03, BR-AE-04, BR-CL-11, DK-R-014
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: Identifier;
}

/**
 * BG-10 PAYEE.
 *
 * A group of business terms providing information about the Payee, i.e. the role that receives the
 * payment. Shall be used when the Payee is different from the Seller.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/
 */
export interface PayeeParty {
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentification;
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
   */
  partyName: PartyName;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
   */
  partyLegalEntity?: PayeePartyLegalEntity;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
 */
export interface PayeePartyLegalEntity {
  /**
   * BT-61 Payee legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Payee as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Payee legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Payee legal registration identifier.
   *
   * @cardinality 1..1
   * @rules BR-CL-11, PEPPOL-EN16931-R187, PEPPOL-EN16931-R255
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @rules schemeID: BR-CL-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId: Identifier;
}

/**
 * BG-11 SELLER TAX REPRESENTATIVE PARTY.
 *
 * A group of business terms providing information about the Seller's tax representative.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/
 */
export interface TaxRepresentativeParty {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R193, PEPPOL-EN16931-R261
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
   */
  partyName: PartyName;
  /**
   * BG-12 SELLER TAX REPRESENTATIVE POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the tax
   * representative party. Sufficient components of the address are to be filled to comply with
   * legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
   */
  postalAddress: Address;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   */
  partyTaxScheme: PartyTaxScheme;
}

/**
 * BG-13 DELIVERY INFORMATION.
 *
 * A group of business terms providing information about where and when the goods and services
 * invoiced are delivered.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/
 */
export interface Delivery {
  /**
   * BT-72 Actual delivery date.
   *
   * The date on which the supply of goods or services was made or completed. Format = "YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-IC-11, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cbc-ActualDeliveryDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cbc-ActualDeliveryDate/
   */
  actualDeliveryDate?: string;
  /**
   * `cac:DeliveryLocation`.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
   */
  deliveryLocation?: DeliveryLocation;
  /**
   * DELIVER PARTY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
   */
  deliveryParty?: DeliveryParty;
}

/**
 * `cac:DeliveryLocation`.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
 */
export interface DeliveryLocation {
  /**
   * BT-71 Deliver to location identifier.
   *
   * An identifier for the location at which the goods and services are delivered.
   *
   * Attribute `schemeID` (Deliver to location identifier identification scheme identifier): The
   * identification scheme identifier of the Deliver to location identifier.
   *
   * @cardinality 0..1
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   */
  id?: Identifier;
  /**
   * BG-15 DELIVER TO ADDRESS.
   *
   * A group of business terms providing information about the address to which goods and services
   * invoiced were or are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
   */
  address?: Address;
}

/**
 * DELIVER PARTY.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
 */
export interface DeliveryParty {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   */
  partyName: PartyName;
}

/**
 * BG-18 PAYMENT CARD INFORMATION.
 *
 * A group of business terms providing information about card used for payment contemporaneous with
 * invoice issuance.
 *
 * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/
 */
export interface CardAccount {
  /**
   * BT-87 Payment card primary account number.
   *
   * The Primary Account Number (PAN) of the card used for payment.In accordance with card payments
   * security standards, an invoice should never include a full card primary account number.
   *
   * @cardinality 1..1
   * @rules BR-51
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   */
  primaryAccountNumberId: string;
  /**
   * `cbc:NetworkID`.
   *
   * Syntax required element not related to a business term.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   */
  networkId: string;
  /**
   * BT-88 Payment card holder name.
   *
   * The name of the payment card holder.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   */
  holderName?: string;
}

/**
 * BG-17 CREDIT TRANSFER.
 *
 * A group of business terms to specify credit transfer payments.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/
 */
export interface PayeeFinancialAccount {
  /**
   * BT-84 Payment account identifier.
   *
   * A unique identifier of the financial payment account, at a payment service provider, to which
   * payment should be made. Such as IBAN or BBAN.
   *
   * @cardinality 1..1
   * @rules BR-50, BR-61, PEPPOL-EN16931-R190, PEPPOL-EN16931-R258
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   */
  id: string;
  /**
   * BT-85 Payment account name.
   *
   * The name of the payment account, at a payment service provider, to which payment should be
   * made.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   */
  name?: string;
  /**
   * FINANCIAL INSTITUTION BRANCH.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   */
  financialInstitutionBranch?: FinancialInstitutionBranch;
}

/**
 * FINANCIAL INSTITUTION BRANCH.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 */
export interface FinancialInstitutionBranch {
  /**
   * BT-86 Payment service provider identifier.
   *
   * An identifier for the payment service provider where a payment account is located. Such as a
   * BIC or a national clearing code where required. No identification scheme Identifier to be used.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R189, PEPPOL-EN16931-R257
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   */
  id: string;
}

/**
 * BG-19 DIRECT DEBIT.
 *
 * A group of business terms to specify a direct debit.
 *
 * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/
 */
export interface PaymentMandate {
  /**
   * BT-89 Mandate reference identifier.
   *
   * Unique identifier assigned by the Payee for referencing the direct debit mandate. Used in order
   * to pre-notify the Buyer of a SEPA direct debit.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R061, DE-R-030
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   */
  id?: string;
  /**
   * PAYER FINANCIAL ACCOUNT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   */
  payerFinancialAccount?: PayerFinancialAccount;
}

/**
 * PAYER FINANCIAL ACCOUNT.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 */
export interface PayerFinancialAccount {
  /**
   * BT-91 Debited account identifier.
   *
   * The account to be debited by the direct debit.
   *
   * @cardinality 1..1
   * @rules DE-R-031, PEPPOL-EN16931-R191, PEPPOL-EN16931-R259
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   */
  id: string;
}

/**
 * PAYMENT TERMS.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/
 */
export interface PaymentTerms {
  /**
   * BT-20 Payment terms.
   *
   * A textual description of the payment terms that apply to the amount due for payment (Including
   * description of possible penalties). In case the Amount due for payment (BT-115) is positive,
   * either the Payment due date (BT-9) or the Payment terms (BT-20) shall be present.
   *
   * @cardinality 1..1
   * @rules DE-R-018, PEPPOL-EN16931-R260, PEPPOL-EN16931-R192
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/cbc-Note/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/cbc-Note/
   */
  note: string;
}

/**
 * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
 *
 * A group of business terms providing information about allowances applicable to the Invoice as a
 * whole. A group of business terms providing information about charges and taxes other than VAT,
 * applicable to the Invoice as a whole.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/
 */
export interface AllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator: string;
  /**
   * BT-98, BT-105 Document level allowance or charge reason code.
   *
   * The reason for the document level allowance or charge, expressed as a code. For allowances a
   * subset of codelist UNCL5189 is to be used, and for charges codelist UNCL7161 applies. The
   * Document level allowance reason code and the Document level allowance reason shall indicate the
   * same allowance reason
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-97, BT-104 Document level allowance or charge reason.
   *
   * The reason for the document level allowance or charge, expressed as text. The Document level
   * allowance reason code and the Document level allowance reason shall indicate the same allowance
   * reason
   *
   * @cardinality 0..1
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-94, BT-101 Document level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the document level allowance base amount,
   * to calculate the document level allowance or charge amount. To state 20%, use value 20.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string;
  /**
   * BT-92, BT-99 Document level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-31, BR-36, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-01, BR-DEC-05, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-Amount/
   */
  amount: Amount;
  /**
   * BT-93, BT-100 Document level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the document level allowance or charge
   * percentage, to calculate the document level allowance or charge amount. Must be rounded to
   * maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-02, BR-DEC-06, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: Amount;
  /**
   * TAX CATEGORY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
   */
  taxCategory: AllowanceChargeTaxCategory;
}

/**
 * TAX CATEGORY.
 *
 * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
 */
export interface AllowanceChargeTaxCategory {
  /**
   * BT-95, BT-102 Document level allowance or charge VAT category code.
   *
   * A coded identification of what VAT category applies to the document level allowance or charge.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-32, BR-37, BR-O-13, BR-O-14, BR-CL-17, DE-R-016, PEPPOL-EN16931-R165, PEPPOL-EN16931-R234
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-96, BT-103 Document level allowance or charge VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the document level allowance or charge.
   *
   * @cardinality 0..1
   * @rules BR-S-06, BR-S-07, BR-Z-06, BR-Z-07, BR-E-06, BR-E-07, BR-AE-06, BR-AE-07, BR-IC-06, BR-IC-07, BR-G-06, BR-G-07, BR-O-06, BR-O-07, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme: TaxScheme;
}

/**
 * TAX TOTAL.
 *
 * When tax currency code is provided, two instances of the tax total must be present, but only one
 * with tax subtotal.
 *
 * @rules PEPPOL-EN16931-R054
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/
 */
export interface TaxTotal {
  /**
   * BT-110, BT-111 Invoice total VAT amount, Invoice total VAT amount in accounting currency.
   *
   * The total VAT amount for the Invoice or the VAT total amount expressed in the accounting
   * currency accepted or required in the country of the Seller. Must be rounded to maximum 2
   * decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5 or BT-6.
   *
   * @cardinality 1..1
   * @rules BR-53, BR-CO-14, BR-DEC-13, BR-DEC-15, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cbc-TaxAmount/
   */
  taxAmount: Amount;
  /**
   * BG-23 VAT BREAKDOWN.
   *
   * A group of business terms providing information about VAT breakdown by different categories,
   * rates and exemption reasons
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
   */
  taxSubtotal?: TaxSubtotal[];
}

/**
 * BG-23 VAT BREAKDOWN.
 *
 * A group of business terms providing information about VAT breakdown by different categories,
 * rates and exemption reasons
 *
 * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
 */
export interface TaxSubtotal {
  /**
   * BT-116 VAT category taxable amount.
   *
   * Sum of all taxable amounts subject to a specific VAT category code and VAT category rate (if
   * the VAT category rate is applicable). Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-45, BR-S-08, BR-Z-08, BR-E-08, BR-AE-08, BR-IC-08, BR-G-08, BR-O-08, BR-DEC-19, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R204, PEPPOL-EN16931-R272
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   */
  taxableAmount: Amount;
  /**
   * BT-117 VAT category tax amount.
   *
   * The total VAT amount for a given VAT category. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-46, BR-CO-17, BR-S-09, BR-Z-09, BR-E-09, BR-AE-09, BR-IC-09, BR-G-09, BR-O-09, BR-DEC-20, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   */
  taxAmount: Amount;
  /**
   * VAT CATEGORY.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   */
  taxCategory: TaxSubtotalTaxCategory;
}

/**
 * VAT CATEGORY.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 */
export interface TaxSubtotalTaxCategory {
  /**
   * BT-118 VAT category code.
   *
   * Coded identification of a VAT category.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-47, BR-S-01, BR-Z-01, BR-E-01, BR-AE-01, BR-IC-01, BR-G-01, BR-O-10, BR-CL-17, PEPPOL-EN16931-R203, PEPPOL-EN16931-R271
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-119 VAT category rate.
   *
   * The VAT rate, represented as percentage that applies for the relevant VAT category.
   *
   * @cardinality 0..1
   * @rules BR-48, SE-R-006, DE-R-014
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * BT-121 VAT exemption reason code.
   *
   * A coded statement of the reason for why the amount is exempted from VAT.
   *
   * @cardinality 0..1
   * @codelist vatex https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
   * @rules BR-CL-22, BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10, PEPPOL-EN16931-P0104, PEPPOL-EN16931-P0105, PEPPOL-EN16931-P0106, PEPPOL-EN16931-P0107, PEPPOL-EN16931-P0108, PEPPOL-EN16931-P0109, PEPPOL-EN16931-P0110, PEPPOL-EN16931-P0111
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   */
  taxExemptionReasonCode?: string;
  /**
   * BT-120 VAT exemption reason text.
   *
   * A textual statement of the reason why the amount is exempted from VAT or why no VAT is being
   * charged.
   *
   * @cardinality 0..1
   * @rules BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   */
  taxExemptionReason?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R201, PEPPOL-EN16931-R269
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme: TaxScheme;
}

/**
 * BG-22 DOCUMENT TOTALS.
 *
 * A group of business terms providing the monetary totals for the Invoice.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/
 */
export interface LegalMonetaryTotal {
  /**
   * BT-106 Sum of Invoice line net amount.
   *
   * Sum of all Invoice line net amounts in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-12, BR-CO-10, BR-DEC-09, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R184, PEPPOL-EN16931-R252
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   */
  lineExtensionAmount: Amount;
  /**
   * BT-109 Invoice total amount without VAT.
   *
   * The total amount of the Invoice without VAT. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-13, BR-CO-13, BR-DEC-12, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R185, PEPPOL-EN16931-R253
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   */
  taxExclusiveAmount: Amount;
  /**
   * BT-112 Invoice total amount with VAT.
   *
   * The total amount of the Invoice with VAT. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-14, BR-CO-15, BR-DEC-14, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R186, PEPPOL-EN16931-R254
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   */
  taxInclusiveAmount: Amount;
  /**
   * BT-107 Sum of allowances on document level.
   *
   * Sum of all allowances on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-11, BR-DEC-10, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   */
  allowanceTotalAmount?: Amount;
  /**
   * BT-108 Sum of charges on document level.
   *
   * Sum of all charges on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-12, BR-DEC-11, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   */
  chargeTotalAmount?: Amount;
  /**
   * BT-113 Paid amount.
   *
   * The sum of amounts which have been paid in advance. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-DEC-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   */
  prepaidAmount?: Amount;
  /**
   * BT-114 Rounding amount.
   *
   * The amount to be added to the invoice total to round the amount to be paid. Must be rounded to
   * maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-DEC-17, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   */
  payableRoundingAmount?: Amount;
  /**
   * BT-115 Amount due for payment.
   *
   * The outstanding amount that is requested to be paid. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-15, BR-CO-16, BR-DEC-18, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableAmount/
   */
  payableAmount: Amount;
}

/**
 * BG-26 INVOICE LINE PERIOD.
 *
 * A group of business terms providing information about the period relevant for the Invoice line.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/
 */
export interface LinePeriod {
  /**
   * BT-134 Invoice line period start date.
   *
   * The date when the Invoice period for this Invoice line starts. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-CO-20, PEPPOL-EN16931-R110, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-135 Invoice line period end date.
   *
   * The date when the Invoice period for this Invoice line ends. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-30, BR-CO-20, PEPPOL-EN16931-R111, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
}

/**
 * ORDER LINE REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/
 */
export interface OrderLineReference {
  /**
   * BT-132 Referenced purchase order line reference.
   *
   * An identifier for a referenced line within a purchase order, issued by the Buyer.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/cbc-LineID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/cbc-LineID/
   */
  lineId: string;
}

/**
 * LINE OBJECT IDENTIFIER.
 *
 * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/
 */
export interface DocumentReference {
  /**
   * BT-128 Invoice line object identifier.
   *
   * An identifier for an object on which the invoice line is based, given by the Seller.
   *
   * Attribute `schemeID` (Invoice line object identifier identification scheme identifier): The
   * identification scheme identifier of the Invoice line object identifier.
   *
   * @cardinality 1..1
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-ID/
   */
  id: Identifier;
  /**
   * BT-128 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 1..1
   * @default 130
   * @rules PEPPOL-EN16931-R240, PEPPOL-EN16931-R167
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode: string;
}

/**
 * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
 *
 * A group of business terms providing information about allowances or charges applicable to the
 * individual Invoice line.
 *
 * @rules BR-CO-23, BR-CO-24
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/
 */
export interface LineAllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator: string;
  /**
   * BT-140, BT-145 Line level allowance or charge reason code.
   *
   * The reason for the line level allowance or charge, expressed as a code.
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-139, BT-144 Line level allowance or charge reason.
   *
   * The reason for the line level allowance or charge, expressed as text.
   *
   * @cardinality 0..1
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-138, BT-143 Line level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the line level allowance base amount, to
   * calculate the line level allowance or charge amount.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string;
  /**
   * BT-136, BT-141 Line level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-41, BR-43, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-24, BR-DEC-27, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-Amount/
   */
  amount: Amount;
  /**
   * BT-137, BT-142 Line level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the line level allowance or charge
   * percentage, to calculate the line level allowance or charge amount. Must be rounded to maximum
   * 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-25, BR-DEC-28, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: Amount;
}

/**
 * BG-31 ITEM INFORMATION.
 *
 * A group of business terms providing information about the goods and services invoiced.
 *
 * @rules PEPPOL-EN16931-R168
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/
 */
export interface Item {
  /**
   * BT-154 Item description.
   *
   * A description for an item.The item description allows for describing the item and its features
   * in more detail than the Item name.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Description/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Description/
   */
  description?: string;
  /**
   * BT-153 Item name.
   *
   * A name for an item.
   *
   * @cardinality 1..1
   * @rules BR-25, PEPPOL-EN16931-R176, PEPPOL-EN16931-R248
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Name/
   */
  name: string;
  /**
   * BUYERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
   */
  buyersItemIdentification?: BuyersItemIdentification;
  /**
   * SELLERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
   */
  sellersItemIdentification?: SellersItemIdentification;
  /**
   * STANDARD ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
   */
  standardItemIdentification?: StandardItemIdentification;
  /**
   * ORIGIN COUNTRY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
   */
  originCountry?: OriginCountry;
  /**
   * COMMODITY CLASSIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
   */
  commodityClassification?: CommodityClassification[];
  /**
   * BG-30 LINE VAT INFORMATION.
   *
   * A group of business terms providing information about the VAT applicable for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
   */
  classifiedTaxCategory: ClassifiedTaxCategory;
  /**
   * BG-32 ITEM ATTRIBUTES.
   *
   * A group of business terms providing information about properties of the goods and services
   * invoiced.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
   */
  additionalItemProperty?: AdditionalItemProperty[];
}

/**
 * BUYERS ITEM IDENTIFICATION.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
 */
export interface BuyersItemIdentification {
  /**
   * BT-156 Item Buyer's identifier.
   *
   * An identifier, assigned by the Buyer, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   */
  id: string;
}

/**
 * SELLERS ITEM IDENTIFICATION.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
 */
export interface SellersItemIdentification {
  /**
   * BT-155 Item Seller's identifier.
   *
   * An identifier, assigned by the Seller, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   */
  id: string;
}

/**
 * STANDARD ITEM IDENTIFICATION.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
 */
export interface StandardItemIdentification {
  /**
   * BT-157 Item standard identifier.
   *
   * An item identifier based on a registered scheme.
   *
   * Attribute `schemeID` (Item standard identifier identification scheme identifier): The
   * identification scheme identifier of the Item standard identifier
   *
   * @cardinality 1..1
   * @rules BR-64, BR-CL-21
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   */
  id: Identifier;
}

/**
 * ORIGIN COUNTRY.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
 */
export interface OriginCountry {
  /**
   * BT-159 Item country of origin.
   *
   * The code identifying the country from which the item originates.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-CL-15, PEPPOL-EN16931-R175, PEPPOL-EN16931-R247
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   */
  identificationCode: string;
}

/**
 * COMMODITY CLASSIFICATION.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
 */
export interface CommodityClassification {
  /**
   * BT-158 Item classification identifier.
   *
   * A code for classifying the item by its type or nature.
   *
   * Attribute `listID` (Item classification identifier identification scheme identifier): The
   * identification scheme identifier of the Item classification identifier
   *
   * Attribute `listVersionID` (Item classification identifier version identification scheme
   * identifier): The identification scheme version identifier of the Item classification identifier
   *
   * @cardinality 1..1
   * @rules BR-65, PEPPOL-EN16931-R174, PEPPOL-EN16931-R246
   * @codelist listID: UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   * @rules listID: BR-CL-13
   * @rules listVersionID: DK-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   */
  itemClassificationCode: ClassificationCode;
}

/**
 * BG-30 LINE VAT INFORMATION.
 *
 * A group of business terms providing information about the VAT applicable for the goods and
 * services invoiced on the Invoice line.
 *
 * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
 */
export interface ClassifiedTaxCategory {
  /**
   * BT-151 Invoiced item VAT category code.
   *
   * The VAT category code for the invoiced item.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-CO-04, BR-O-12, BR-CL-18, PEPPOL-EN16931-R173, PEPPOL-EN16931-R245
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-152 Invoiced item VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the invoiced item.
   *
   * @cardinality 0..1
   * @rules BR-S-05, BR-Z-05, BR-E-05, BR-AE-05, BR-IC-05, BR-G-05, BR-O-05, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   */
  taxScheme: TaxScheme;
}

/**
 * BG-32 ITEM ATTRIBUTES.
 *
 * A group of business terms providing information about properties of the goods and services
 * invoiced.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
 */
export interface AdditionalItemProperty {
  /**
   * BT-160 Item attribute name.
   *
   * The name of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   */
  name: string;
  /**
   * BT-161 Item attribute value.
   *
   * The value of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54, PEPPOL-EN16931-R169, PEPPOL-EN16931-R241
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   */
  value: string;
}

/**
 * BG-29 PRICE DETAILS.
 *
 * A group of business terms providing information about the price applied for the goods and
 * services invoiced on the Invoice line.
 *
 * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/
 */
export interface Price {
  /**
   * BT-146 Item net price.
   *
   * The price of an item, exclusive of VAT, after subtracting item price discount. The Item net
   * price has to be equal with the Item gross price less the Item price discount, if they are both
   * provided. Item price can not be negative.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-26, BR-27, BR-CL-03, PEPPOL-EN16931-R046
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-PriceAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-PriceAmount/
   */
  priceAmount: Amount;
  /**
   * BT-149 Item price base quantity.
   *
   * The number of item units to which the price applies.
   *
   * Attribute `unitCode` (Item price base quantity unit of measure code): The unit of measure that
   * applies to the Item price base quantity, must be the same as the unit code of the
   * Invoiced/credited quantity. Codes for unit of packaging from UNECE Recommendation No. 21 can be
   * used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation 20,
   * Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21 shall
   * be used. To avoid duplication with existing code values in UNECE Recommendation No. 20, each
   * code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R121, BR-CL-23
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: PEPPOL-EN16931-R130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-BaseQuantity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-BaseQuantity/
   */
  baseQuantity?: BaseQuantity;
  /**
   * ALLOWANCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
   */
  allowanceCharge?: PriceAllowanceCharge;
}

/**
 * ALLOWANCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
 */
export interface PriceAllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Mandatory element. Value must be “false”
   *
   * @cardinality 1..1
   * @fixed false
   * @rules PEPPOL-EN16931-R044
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator: string;
  /**
   * BT-147 Item price discount.
   *
   * The total discount subtracted from the Item gross price to calculate the Item net price.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-CL-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   */
  amount: Amount;
  /**
   * BT-148 Item gross price.
   *
   * The unit price, exclusive of VAT, before subtracting Item price discount, can not be negative
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-28, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: Amount;
}

// ---- Builder input ----

/**
 * An identifier with an optional identification scheme (`schemeID`).
 *
 * Builder input for {@link Identifier}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 */
export interface IdentifierInput {
  /**
   * The identifier.
   */
  value: string;
  /**
   * Attribute `schemeID`.
   *
   * @codelist UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @codelist eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @codelist ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   */
  schemeId?: string;
}

/**
 * An embedded document: base64 content with its MIME type and file name.
 *
 * Builder input for {@link BinaryObject}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 */
export interface BinaryObjectInput {
  /**
   * The content, base64-encoded.
   */
  value: string;
  /**
   * Attribute `mimeCode`.
   *
   * @codelist MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   */
  mimeCode: MimeCode;
  /**
   * Attribute `filename`.
   */
  filename: string;
}

/**
 * A payment means code with an optional free-text description (`name`).
 *
 * Builder input for {@link PaymentMeansCode}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 */
export interface PaymentMeansCodeInput {
  /**
   * The code.
   */
  value: string;
  /**
   * Attribute `name`.
   */
  name?: string;
}

/**
 * An amount: a decimal with the currency it is expressed in (`currencyID`).
 *
 * Builder input for {@link Amount}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 */
export interface AmountInput {
  /**
   * The amount, as a decimal string such as `100.00`.
   */
  value: string | number;
  /**
   * Attribute `currencyID`.
   *
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   */
  currencyId?: string;
}

/**
 * A quantity: a decimal with its unit of measure (`unitCode`).
 *
 * Builder input for {@link Quantity}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 */
export interface QuantityInput {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value: string | number;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode: string;
}

/**
 * A classification code with the list (and optionally the list version) it comes from.
 *
 * Builder input for {@link ClassificationCode}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 */
export interface ClassificationCodeInput {
  /**
   * The code.
   */
  value: string;
  /**
   * Attribute `listID`.
   *
   * @codelist UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   */
  listId: string;
  /**
   * Attribute `listVersionID`.
   */
  listVersionId?: string;
}

/**
 * A quantity whose unit of measure (`unitCode`) is optional, such as the base quantity of a price.
 *
 * Builder input for {@link BaseQuantity}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 */
export interface BaseQuantityInput {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value: string | number;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode?: string;
}

/**
 * BG-14 DELIVERY OR INVOICE PERIOD.
 *
 * A group of business terms providing information on the invoice period. Also called delivery
 * period. If the group is used, the invoiceing period start date and/or end date must be used.
 *
 * Builder input for {@link InvoicePeriod}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules BR-IC-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/
 */
export interface InvoicePeriodInput {
  /**
   * BT-73 Invoicing period start date.
   *
   * The date when the Invoice period starts. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules BR-CO-19, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-74 Invoicing period end date.
   *
   * The date when the Invoice period ends. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001, BR-29, BR-CO-19
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
  /**
   * BT-8 Value added tax point date code.
   *
   * The code of the date when the VAT becomes accountable for the Seller and for the Buyer.
   *
   * @cardinality 0..1
   * @codelist UNCL2005 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
   * @rules BR-CO-03, BR-CL-06, PEPPOL-EN16931-CL006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-DescriptionCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-DescriptionCode/
   */
  descriptionCode?: VatDateCode;
}

/**
 * ORDER AND SALES ORDER REFERENCE.
 *
 * Builder input for {@link OrderReference}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/
 */
export interface OrderReferenceInput {
  /**
   * BT-13 Purchase order reference.
   *
   * An identifier of a referenced purchase order, issued by the Buyer. An invoice must have buyer
   * reference (BT-10) or purchase order reference. In cases where sales order reference is
   * provided, but there's no purchase order reference, then use value "NA" as this element is
   * mandatory in UBL.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-ID/
   */
  id: string;
  /**
   * BT-14 Sales order reference.
   *
   * An identifier of a referenced sales order, issued by the Seller. In cases where sales order
   * reference is provided, but there's no purchase order reference, then set
   * cac:OrderReference/cbc:ID to value "NA" as this element is mandatory in UBL.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-SalesOrderID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-SalesOrderID/
   */
  salesOrderId?: string;
}

/**
 * BG-3 PRECEDING INVOICE REFERENCE.
 *
 * A group of business terms providing information on one or more preceding Invoices.
 *
 * Builder input for {@link BillingReference}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules DE-R-026
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/
 */
export interface BillingReferenceInput {
  /**
   * INVOICE DOCUMENT REFERENCE.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
   */
  invoiceDocumentReference: InvoiceDocumentReferenceInput;
}

/**
 * INVOICE DOCUMENT REFERENCE.
 *
 * Builder input for {@link InvoiceDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
 */
export interface InvoiceDocumentReferenceInput {
  /**
   * BT-25 Preceding Invoice number.
   *
   * The identification of an Invoice that was previously sent by the Seller.
   *
   * @cardinality 1..1
   * @rules BR-55
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   */
  id: string;
  /**
   * BT-26 Preceding Invoice issue date.
   *
   * The date when the Preceding Invoice was issued.Shall be provided in case the Preceding Invoice
   * identifier is not unique. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   */
  issueDate?: string;
}

/**
 * DESPATCH ADVICE REFERENCE.
 *
 * Builder input for {@link DespatchDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/
 */
export interface DespatchDocumentReferenceInput {
  /**
   * BT-16 Despatch advice reference.
   *
   * An identifier of a referenced despatch advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * RECEIPT ADVICE REFERENCE.
 *
 * Builder input for {@link ReceiptDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/
 */
export interface ReceiptDocumentReferenceInput {
  /**
   * BT-15 Receiving advice reference.
   *
   * An identifier of a referenced receiving advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * TENDER OR LOT REFERENCE.
 *
 * Builder input for {@link OriginatorDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/
 */
export interface OriginatorDocumentReferenceInput {
  /**
   * BT-17 Tender or lot reference.
   *
   * The identification of the call for tender or lot the invoice relates to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * CONTRACT REFERENCE.
 *
 * Builder input for {@link ContractDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/
 */
export interface ContractDocumentReferenceInput {
  /**
   * BT-12 Contract reference.
   *
   * The identification of a contract.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/cbc-ID/
   */
  id: string;
}

/**
 * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
 *
 * A group of business terms providing information about additional supporting documents
 * substantiating the claims made in the Invoice. The additional supporting documents can be used
 * for both referencing a document number which is expected to be known by the receiver, an external
 * document (referenced by a URL) or as an embedded document, Base64 encoded (such as a time
 * report).
 *
 * Builder input for {@link AdditionalDocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R080, DE-R-022
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/
 */
export interface AdditionalDocumentReferenceInput {
  /**
   * BT-18, BT-122 Invoiced object identifier, Supporting document reference; BT-18, BT-122 Invoiced
   * object identifier, Supporting document reference or project reference.
   *
   * An identifier for an object on which the invoice is based, given by the Seller, or the
   * identifier for the supporting document.
   *
   * Attribute `schemeID` (Scheme identifier): The identification scheme identifier of the Invoiced
   * object identifier.
   *
   * @cardinality 1..1
   * @rules BR-52
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @rules schemeID: BR-CL-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-ID/
   */
  id: string | IdentifierInput;
  /**
   * BT-18 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 0..1
   * @default 130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode?: string;
  /**
   * BT-123 Supporting document description.
   *
   * A description of the supporting document, such as: timesheet, usage report etc.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   */
  documentDescription?: string;
  /**
   * ATTACHMENT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
   */
  attachment?: AttachmentInput;
}

/**
 * ATTACHMENT.
 *
 * Builder input for {@link Attachment}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
 */
export interface AttachmentInput {
  /**
   * BT-125 Attached document.
   *
   * An attached document embedded as binary object (Base64) or sent together with the invoice.
   *
   * Attribute `mimeCode` (Attached document Mime code): The mime code of the attached document.
   *
   * Attribute `filename` (Attached document Filename): The file name of the attached document
   *
   * @cardinality 0..1
   * @codelist mimeCode: MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   * @rules mimeCode: PEPPOL-EN16931-CL001, UBL-DT-06, BR-CL-24
   * @rules filename: UBL-DT-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   */
  embeddedDocumentBinaryObject?: BinaryObjectInput;
  /**
   * EXTERNAL REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   */
  externalReference?: ExternalReferenceInput;
}

/**
 * EXTERNAL REFERENCE.
 *
 * Builder input for {@link ExternalReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 */
export interface ExternalReferenceInput {
  /**
   * BT-124 External document location.
   *
   * The URL (Uniform Resource Locator) that identifies where the external document is located. A
   * means of locating the resource, including its primary access mechanism, e.g. http:// or ftp://.
   *
   * @cardinality 1..1
   * @rules DE-R-T02, PEPPOL-EN16931-R230, PEPPOL-EN16931-R161
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   */
  uri: string;
}

/**
 * BG-4 SELLER.
 *
 * A group of business terms providing information about the Seller.
 *
 * Builder input for {@link AccountingSupplierParty}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/
 */
export interface AccountingSupplierPartyInput {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
   */
  party: SupplierPartyInput;
}

/**
 * PARTY.
 *
 * Builder input for {@link SupplierParty}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
 */
export interface SupplierPartyInput {
  /**
   * BT-34 Seller electronic address.
   *
   * Identifies the Seller's electronic address to which the application level response to the
   * invoice may be delivered.
   *
   * Attribute `schemeID` (Seller electronic address identification scheme identifier): The
   * identification scheme identifier of the Seller electronic address
   *
   * @cardinality 1..1
   * @rules BR-62, BR-CL-25, PEPPOL-EN16931-R020, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R160, PEPPOL-EN16931-R229
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   */
  endpointId: IdentifierInput;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentificationInput[];
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   */
  partyName?: PartyNameInput;
  /**
   * BG-5 SELLER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the address of the Seller. Sufficient
   * components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   */
  postalAddress: AddressInput;
  /**
   * PARTY VAT/TAX IDENTIFIERS.
   *
   * @cardinality 0..2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: PartyTaxSchemeInput[];
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity: SupplierPartyLegalEntityInput;
  /**
   * BG-6 SELLER CONTACT.
   *
   * A group of business terms providing contact information about the Seller.
   *
   * @cardinality 0..1
   * @rules DE-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   */
  contact?: ContactInput;
}

/**
 * PARTY IDENTIFICATION.
 *
 * Builder input for {@link PartyIdentification}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
 */
export interface PartyIdentificationInput {
  /**
   * BT-29, BT-90 Seller identifier or bank assigned creditor identifier; BT-46 Buyer identifier;
   * BT-60, BT-90 Payee identifier or bank assigned creditor identifier.
   *
   * This element is used for both the identification of the Seller, or the unique banking reference
   * identifier of Seller (assigned by the Seller bank.). For seller identification use ICD code
   * list, for SEPA bank assigned creditor reference, use SEPA. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller or bank assigned creditor identifier identification scheme
   * identifier; Buyer identifier identification scheme identifier; Payee or bank assigned creditor
   * identifier identification scheme identifier): The identification scheme identifier of the
   * Seller identifier. For bank assigned creditor identifier (BT-90), value MUST be "SEPA"
   *
   * @cardinality 1..1
   * @rules BR-CO-26, DE-R-030, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist schemeID: SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   * @rules schemeID: BR-CL-10, DK-R-013
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   */
  id: string | IdentifierInput;
}

/**
 * PARTY NAME.
 *
 * Builder input for {@link PartyName}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256, PEPPOL-EN16931-R193, PEPPOL-EN16931-R261, PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 */
export interface PartyNameInput {
  /**
   * BT-28 Seller trading name; BT-45 Buyer trading name; BT-59 Payee name; BT-62 Seller tax
   * representative name; BT-70 Deliver to party name.
   *
   * A name by which the Seller is known, other than Seller name (also known as Business name).
   *
   * @cardinality 1..1
   * @rules BR-17, BR-18
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   */
  name: string;
}

/**
 * BG-5 SELLER POSTAL ADDRESS; BG-8 BUYER POSTAL ADDRESS; BG-12 SELLER TAX REPRESENTATIVE POSTAL
 * ADDRESS; BG-15 DELIVER TO ADDRESS.
 *
 * A group of business terms providing information about the address of the Seller. Sufficient
 * components of the address are to be filled to comply with legal requirements.
 *
 * Builder input for {@link Address}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 *
 * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225, BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215, BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
 */
export interface AddressInput {
  /**
   * BT-35 Seller address line 1; BT-50 Buyer address line 1; BT-64 Tax representative address line
   * 1; BT-75 Deliver to address line 1.
   *
   * The main address line in an address.
   *
   * @cardinality 0..1
   * @rules IT-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   */
  streetName?: string;
  /**
   * BT-36 Seller address line 2; BT-51 Buyer address line 2; BT-65 Tax representative address line
   * 2; BT-76 Deliver to address line 2.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   */
  additionalStreetName?: string;
  /**
   * BT-37 Seller city; BT-52 Buyer city; BT-66 Tax representative city; BT-77 Deliver to city.
   *
   * The common name of the city, town or village, where the Seller address is located.
   *
   * @cardinality 0..1
   * @rules IT-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   */
  cityName?: string;
  /**
   * BT-38 Seller post code; BT-53 Buyer post code; BT-67 Tax representative post code; BT-78
   * Deliver to post code.
   *
   * The identifier for an addressable group of properties according to the relevant postal service.
   *
   * @cardinality 0..1
   * @rules IT-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   */
  postalZone?: string;
  /**
   * BT-39 Seller country subdivision; BT-54 Buyer country subdivision; BT-68 Tax representative
   * country subdivision; BT-79 Deliver to country subdivision.
   *
   * The subdivision of a country.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   */
  countrySubentity?: string;
  /**
   * ADDRESS LINE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   */
  addressLine?: AddressLineInput;
  /**
   * COUNTRY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   */
  country: CountryInput;
}

/**
 * ADDRESS LINE.
 *
 * Builder input for {@link AddressLine}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 */
export interface AddressLineInput {
  /**
   * BT-162 Seller address line 3; BT-163 Buyer address line 3; BT-164 Tax representative address
   * line 3; BT-165 Deliver to address line 3.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R157, PEPPOL-EN16931-R226, PEPPOL-EN16931-R147, PEPPOL-EN16931-R216, PEPPOL-EN16931-R198, PEPPOL-EN16931-R266, PEPPOL-EN16931-R180, PEPPOL-EN16931-R236
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   */
  line: string;
}

/**
 * COUNTRY.
 *
 * Builder input for {@link Country}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 *
 * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 */
export interface CountryInput {
  /**
   * BT-40 Seller country code; BT-55 Buyer country code; BT-69 Tax representative country code;
   * BT-80 Deliver to country code.
   *
   * A code that identifies the country.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-09, BR-CL-14, PEPPOL-EN16931-R159, PEPPOL-EN16931-R228, BR-11, PEPPOL-EN16931-R149, PEPPOL-EN16931-R218, BR-20, PEPPOL-EN16931-R200, PEPPOL-EN16931-R268, BR-57, BR-IC-12, PEPPOL-EN16931-R182, PEPPOL-EN16931-R238
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   */
  identificationCode: string;
}

/**
 * PARTY VAT/TAX IDENTIFIERS; PARTY VAT IDENTIFIER.
 *
 * Builder input for {@link PartyTaxScheme}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 */
export interface PartyTaxSchemeInput {
  /**
   * BT-31, BT-32 Seller VAT identifier, Seller tax registration identifier; BT-48 Buyer VAT
   * identifier; BT-63 Seller tax representative VAT identifier.
   *
   * The Seller's VAT identifier (also known as Seller VAT identification number) or the local
   * identification (defined by the Seller’s address) of the Seller for tax purposes or a reference
   * that enables the Seller to state his registered tax status. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * @cardinality 1..1
   * @rules BR-CO-09, BR-CO-26, BR-S-02, BR-S-03, BR-S-04, BR-Z-02, BR-Z-03, BR-Z-04, BR-E-02, BR-E-03, BR-E-04, BR-AE-02, BR-AE-03, BR-AE-04, BR-IC-02, BR-IC-03, BR-IC-04, BR-G-02, BR-G-03, BR-G-04, BR-O-02, BR-O-03, BR-O-04, IT-R-001, NO-R-001, NO-R-002, SE-R-001, SE-R-002, SE-R-005, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-R155, PEPPOL-EN16931-R224, PEPPOL-EN16931-R145, PEPPOL-EN16931-R214, BR-56, PEPPOL-EN16931-R196, PEPPOL-EN16931-R264
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   */
  companyId: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   */
  taxScheme?: TaxSchemeInput;
}

/**
 * TAX SCHEME.
 *
 * Builder input for {@link TaxScheme}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232, PEPPOL-EN16931-R201, PEPPOL-EN16931-R269, PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 */
export interface TaxSchemeInput {
  /**
   * `cbc:ID`.
   *
   * Mandatory element. For Seller VAT identifier (BT-31), use value “VAT”, for the seller tax
   * registration identifier (BT-32), use != "VAT"
   *
   * @cardinality 1..1
   * @default VAT
   * @rules PEPPOL-EN16931-R154, PEPPOL-EN16931-R223, PEPPOL-EN16931-R144, PEPPOL-EN16931-R213, PEPPOL-EN16931-R195, PEPPOL-EN16931-R263, PEPPOL-EN16931-R164, PEPPOL-EN16931-R233, PEPPOL-EN16931-R202, PEPPOL-EN16931-R270, PEPPOL-EN16931-R172, PEPPOL-EN16931-R244
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   */
  id?: string;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Builder input for {@link SupplierPartyLegalEntity}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 */
export interface SupplierPartyLegalEntityInput {
  /**
   * BT-27 Seller name.
   *
   * The full formal name by which the Seller is registered in the national registry of legal
   * entities or as a Taxable person or otherwise trades as a person or persons.
   *
   * @cardinality 1..1
   * @rules BR-06, PEPPOL-EN16931-R153, PEPPOL-EN16931-R222
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName: string;
  /**
   * BT-30 Seller legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Seller as a legal entity or
   * person. In order for the buyer to automatically identify a supplier, the Seller identifier
   * (BT-29), the Seller legal registration identifier (BT-30) and/or the Seller VAT identifier
   * (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Seller legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-CO-26, BR-CL-11, DK-R-002, DK-R-014, SE-R-003, SE-R-004, SE-R-013
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: string | IdentifierInput;
  /**
   * BT-33 Seller additional legal information.
   *
   * Additional legal information relevant for the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   */
  companyLegalForm?: string;
}

/**
 * BG-6 SELLER CONTACT; BG-9 BUYER CONTACT.
 *
 * A group of business terms providing contact information about the Seller.
 *
 * Builder input for {@link Contact}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 *
 * @rules DE-R-002
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 */
export interface ContactInput {
  /**
   * BT-41 Seller contact point; BT-56 Buyer contact point.
   *
   * A contact point for a legal entity or person.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   */
  name?: string;
  /**
   * BT-42 Seller contact telephone number; BT-57 Buyer contact telephone number.
   *
   * A phone number for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-027
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   */
  telephone?: string;
  /**
   * BT-43 Seller contact email address; BT-58 Buyer contact email address.
   *
   * An e-mail address for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-028
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   */
  electronicMail?: string;
}

/**
 * BG-7 BUYER.
 *
 * A group of business terms providing information about the Buyer.
 *
 * Builder input for {@link AccountingCustomerParty}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/
 */
export interface AccountingCustomerPartyInput {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
   */
  party: CustomerPartyInput;
}

/**
 * PARTY.
 *
 * Builder input for {@link CustomerParty}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
 */
export interface CustomerPartyInput {
  /**
   * BT-49 Buyer electronic address.
   *
   * Identifies the Buyer's electronic address to which the invoice is delivered.
   *
   * Attribute `schemeID` (Buyer electronic address identification scheme identifier): The
   * identification scheme identifier of the Buyer electronic address.
   *
   * @cardinality 1..1
   * @rules BR-63, BR-CL-25, PEPPOL-EN16931-R010, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R150, PEPPOL-EN16931-R219
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   */
  endpointId: IdentifierInput;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentificationInput;
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   */
  partyName?: PartyNameInput;
  /**
   * BG-8 BUYER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the Buyer.
   * Sufficient components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   */
  postalAddress: AddressInput;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: PartyTaxSchemeInput;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity: CustomerPartyLegalEntityInput;
  /**
   * BG-9 BUYER CONTACT.
   *
   * A group of business terms providing contact information relevant for the Buyer.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   */
  contact?: ContactInput;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Builder input for {@link CustomerPartyLegalEntity}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 */
export interface CustomerPartyLegalEntityInput {
  /**
   * BT-44 Buyer name.
   *
   * The full name of the Buyer.
   *
   * @cardinality 1..1
   * @rules BR-07, PEPPOL-EN16931-R143, PEPPOL-EN16931-R212
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName: string;
  /**
   * BT-47 Buyer legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Buyer as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Buyer legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Buyer legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-AE-02, BR-AE-03, BR-AE-04, BR-CL-11, DK-R-014
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: string | IdentifierInput;
}

/**
 * BG-10 PAYEE.
 *
 * A group of business terms providing information about the Payee, i.e. the role that receives the
 * payment. Shall be used when the Payee is different from the Seller.
 *
 * Builder input for {@link PayeeParty}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/
 */
export interface PayeePartyInput {
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
   */
  partyIdentification?: PartyIdentificationInput;
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
   */
  partyName: PartyNameInput;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
   */
  partyLegalEntity?: PayeePartyLegalEntityInput;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Builder input for {@link PayeePartyLegalEntity}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
 */
export interface PayeePartyLegalEntityInput {
  /**
   * BT-61 Payee legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Payee as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Payee legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Payee legal registration identifier.
   *
   * @cardinality 1..1
   * @rules BR-CL-11, PEPPOL-EN16931-R187, PEPPOL-EN16931-R255
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @rules schemeID: BR-CL-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId: string | IdentifierInput;
}

/**
 * BG-11 SELLER TAX REPRESENTATIVE PARTY.
 *
 * A group of business terms providing information about the Seller's tax representative.
 *
 * Builder input for {@link TaxRepresentativeParty}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/
 */
export interface TaxRepresentativePartyInput {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R193, PEPPOL-EN16931-R261
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
   */
  partyName: PartyNameInput;
  /**
   * BG-12 SELLER TAX REPRESENTATIVE POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the tax
   * representative party. Sufficient components of the address are to be filled to comply with
   * legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
   */
  postalAddress: AddressInput;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   */
  partyTaxScheme: PartyTaxSchemeInput;
}

/**
 * BG-13 DELIVERY INFORMATION.
 *
 * A group of business terms providing information about where and when the goods and services
 * invoiced are delivered.
 *
 * Builder input for {@link Delivery}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/
 */
export interface DeliveryInput {
  /**
   * BT-72 Actual delivery date.
   *
   * The date on which the supply of goods or services was made or completed. Format = "YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-IC-11, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cbc-ActualDeliveryDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cbc-ActualDeliveryDate/
   */
  actualDeliveryDate?: string;
  /**
   * `cac:DeliveryLocation`.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
   */
  deliveryLocation?: DeliveryLocationInput;
  /**
   * DELIVER PARTY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
   */
  deliveryParty?: DeliveryPartyInput;
}

/**
 * `cac:DeliveryLocation`.
 *
 * Builder input for {@link DeliveryLocation}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
 */
export interface DeliveryLocationInput {
  /**
   * BT-71 Deliver to location identifier.
   *
   * An identifier for the location at which the goods and services are delivered.
   *
   * Attribute `schemeID` (Deliver to location identifier identification scheme identifier): The
   * identification scheme identifier of the Deliver to location identifier.
   *
   * @cardinality 0..1
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   */
  id?: string | IdentifierInput;
  /**
   * BG-15 DELIVER TO ADDRESS.
   *
   * A group of business terms providing information about the address to which goods and services
   * invoiced were or are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
   */
  address?: AddressInput;
}

/**
 * DELIVER PARTY.
 *
 * Builder input for {@link DeliveryParty}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
 */
export interface DeliveryPartyInput {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   */
  partyName: PartyNameInput;
}

/**
 * BG-18 PAYMENT CARD INFORMATION.
 *
 * A group of business terms providing information about card used for payment contemporaneous with
 * invoice issuance.
 *
 * Builder input for {@link CardAccount}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/
 */
export interface CardAccountInput {
  /**
   * BT-87 Payment card primary account number.
   *
   * The Primary Account Number (PAN) of the card used for payment.In accordance with card payments
   * security standards, an invoice should never include a full card primary account number.
   *
   * @cardinality 1..1
   * @rules BR-51
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   */
  primaryAccountNumberId: string;
  /**
   * `cbc:NetworkID`.
   *
   * Syntax required element not related to a business term.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   */
  networkId: string;
  /**
   * BT-88 Payment card holder name.
   *
   * The name of the payment card holder.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   */
  holderName?: string;
}

/**
 * BG-17 CREDIT TRANSFER.
 *
 * A group of business terms to specify credit transfer payments.
 *
 * Builder input for {@link PayeeFinancialAccount}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/
 */
export interface PayeeFinancialAccountInput {
  /**
   * BT-84 Payment account identifier.
   *
   * A unique identifier of the financial payment account, at a payment service provider, to which
   * payment should be made. Such as IBAN or BBAN.
   *
   * @cardinality 1..1
   * @rules BR-50, BR-61, PEPPOL-EN16931-R190, PEPPOL-EN16931-R258
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   */
  id: string;
  /**
   * BT-85 Payment account name.
   *
   * The name of the payment account, at a payment service provider, to which payment should be
   * made.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   */
  name?: string;
  /**
   * FINANCIAL INSTITUTION BRANCH.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   */
  financialInstitutionBranch?: FinancialInstitutionBranchInput;
}

/**
 * FINANCIAL INSTITUTION BRANCH.
 *
 * Builder input for {@link FinancialInstitutionBranch}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 */
export interface FinancialInstitutionBranchInput {
  /**
   * BT-86 Payment service provider identifier.
   *
   * An identifier for the payment service provider where a payment account is located. Such as a
   * BIC or a national clearing code where required. No identification scheme Identifier to be used.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R189, PEPPOL-EN16931-R257
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   */
  id: string;
}

/**
 * BG-19 DIRECT DEBIT.
 *
 * A group of business terms to specify a direct debit.
 *
 * Builder input for {@link PaymentMandate}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/
 */
export interface PaymentMandateInput {
  /**
   * BT-89 Mandate reference identifier.
   *
   * Unique identifier assigned by the Payee for referencing the direct debit mandate. Used in order
   * to pre-notify the Buyer of a SEPA direct debit.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R061, DE-R-030
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   */
  id?: string;
  /**
   * PAYER FINANCIAL ACCOUNT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   */
  payerFinancialAccount?: PayerFinancialAccountInput;
}

/**
 * PAYER FINANCIAL ACCOUNT.
 *
 * Builder input for {@link PayerFinancialAccount}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 */
export interface PayerFinancialAccountInput {
  /**
   * BT-91 Debited account identifier.
   *
   * The account to be debited by the direct debit.
   *
   * @cardinality 1..1
   * @rules DE-R-031, PEPPOL-EN16931-R191, PEPPOL-EN16931-R259
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   */
  id: string;
}

/**
 * PAYMENT TERMS.
 *
 * Builder input for {@link PaymentTerms}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/
 */
export interface PaymentTermsInput {
  /**
   * BT-20 Payment terms.
   *
   * A textual description of the payment terms that apply to the amount due for payment (Including
   * description of possible penalties). In case the Amount due for payment (BT-115) is positive,
   * either the Payment due date (BT-9) or the Payment terms (BT-20) shall be present.
   *
   * @cardinality 1..1
   * @rules DE-R-018, PEPPOL-EN16931-R260, PEPPOL-EN16931-R192
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/cbc-Note/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/cbc-Note/
   */
  note: string;
}

/**
 * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
 *
 * A group of business terms providing information about allowances applicable to the Invoice as a
 * whole. A group of business terms providing information about charges and taxes other than VAT,
 * applicable to the Invoice as a whole.
 *
 * Builder input for {@link AllowanceCharge}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string. The amounts the builder computes are optional as well; each one
 * says how it is computed when omitted.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/
 */
export interface AllowanceChargeInput {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator: string;
  /**
   * BT-98, BT-105 Document level allowance or charge reason code.
   *
   * The reason for the document level allowance or charge, expressed as a code. For allowances a
   * subset of codelist UNCL5189 is to be used, and for charges codelist UNCL7161 applies. The
   * Document level allowance reason code and the Document level allowance reason shall indicate the
   * same allowance reason
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-97, BT-104 Document level allowance or charge reason.
   *
   * The reason for the document level allowance or charge, expressed as text. The Document level
   * allowance reason code and the Document level allowance reason shall indicate the same allowance
   * reason
   *
   * @cardinality 0..1
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-94, BT-101 Document level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the document level allowance base amount,
   * to calculate the document level allowance or charge amount. To state 20%, use value 20.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string | number;
  /**
   * BT-92, BT-99 Document level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Optional in the builder input: when omitted, `createInvoice` and `createCreditNote` compute it
   * as the base amount times the percentage / 100, rounded to two decimals (BT-93 × BT-94 / 100 for
   * an allowance, BT-100 × BT-101 / 100 for a charge), and throw a `TypeError` when neither the
   * amount nor both `baseAmount` and `multiplierFactorNumeric` are given.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-31, BR-36, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-01, BR-DEC-05, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-Amount/
   */
  amount?: string | number | AmountInput;
  /**
   * BT-93, BT-100 Document level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the document level allowance or charge
   * percentage, to calculate the document level allowance or charge amount. Must be rounded to
   * maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-02, BR-DEC-06, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: string | number | AmountInput;
  /**
   * TAX CATEGORY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
   */
  taxCategory: AllowanceChargeTaxCategoryInput;
}

/**
 * TAX CATEGORY.
 *
 * Builder input for {@link AllowanceChargeTaxCategory}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
 */
export interface AllowanceChargeTaxCategoryInput {
  /**
   * BT-95, BT-102 Document level allowance or charge VAT category code.
   *
   * A coded identification of what VAT category applies to the document level allowance or charge.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-32, BR-37, BR-O-13, BR-O-14, BR-CL-17, DE-R-016, PEPPOL-EN16931-R165, PEPPOL-EN16931-R234
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-96, BT-103 Document level allowance or charge VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the document level allowance or charge.
   *
   * @cardinality 0..1
   * @rules BR-S-06, BR-S-07, BR-Z-06, BR-Z-07, BR-E-06, BR-E-07, BR-AE-06, BR-AE-07, BR-IC-06, BR-IC-07, BR-G-06, BR-G-07, BR-O-06, BR-O-07, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   */
  percent?: string | number;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme?: TaxSchemeInput;
}

/**
 * TAX TOTAL.
 *
 * When tax currency code is provided, two instances of the tax total must be present, but only one
 * with tax subtotal.
 *
 * Builder input for {@link TaxTotal}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string. The amounts the builder computes are optional as well; each one
 * says how it is computed when omitted.
 *
 * @rules PEPPOL-EN16931-R054
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/
 */
export interface TaxTotalInput {
  /**
   * BT-110, BT-111 Invoice total VAT amount, Invoice total VAT amount in accounting currency.
   *
   * The total VAT amount for the Invoice or the VAT total amount expressed in the accounting
   * currency accepted or required in the country of the Seller. Must be rounded to maximum 2
   * decimals
   *
   * Optional in the builder input: when omitted from the first tax total, the builder computes the
   * VAT total (BT-110) as the sum of the VAT category tax amounts (BR-CO-14). A later tax total,
   * such as the one stating the VAT total in the tax currency (BT-111), is never computed:
   * `createInvoice` and `createCreditNote` throw a `TypeError` when it omits the tax amount.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5 or BT-6.
   *
   * @cardinality 1..1
   * @rules BR-53, BR-CO-14, BR-DEC-13, BR-DEC-15, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cbc-TaxAmount/
   */
  taxAmount?: string | number | AmountInput;
  /**
   * BG-23 VAT BREAKDOWN.
   *
   * A group of business terms providing information about VAT breakdown by different categories,
   * rates and exemption reasons
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
   */
  taxSubtotal?: TaxSubtotalInput[];
}

/**
 * BG-23 VAT BREAKDOWN.
 *
 * A group of business terms providing information about VAT breakdown by different categories,
 * rates and exemption reasons
 *
 * Builder input for {@link TaxSubtotal}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string. The amounts the builder computes are optional as well; each one
 * says how it is computed when omitted.
 *
 * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
 */
export interface TaxSubtotalInput {
  /**
   * BT-116 VAT category taxable amount.
   *
   * Sum of all taxable amounts subject to a specific VAT category code and VAT category rate (if
   * the VAT category rate is applicable). Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted from a VAT breakdown line of the first tax total,
   * the builder computes it (BT-116) as the line net amounts plus the document level charges minus
   * the document level allowances of that VAT category and rate. A later tax total is never
   * computed: `createInvoice` and `createCreditNote` throw a `TypeError` when one of its VAT
   * breakdown lines omits it.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-45, BR-S-08, BR-Z-08, BR-E-08, BR-AE-08, BR-IC-08, BR-G-08, BR-O-08, BR-DEC-19, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R204, PEPPOL-EN16931-R272
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   */
  taxableAmount?: string | number | AmountInput;
  /**
   * BT-117 VAT category tax amount.
   *
   * The total VAT amount for a given VAT category. Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted from a VAT breakdown line of the first tax total,
   * the builder computes it as the taxable amount times the VAT rate (BT-116 × BT-119 / 100),
   * rounded to two decimals; zero for a category without a rate. A later tax total is never
   * computed: `createInvoice` and `createCreditNote` throw a `TypeError` when one of its VAT
   * breakdown lines omits it.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-46, BR-CO-17, BR-S-09, BR-Z-09, BR-E-09, BR-AE-09, BR-IC-09, BR-G-09, BR-O-09, BR-DEC-20, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   */
  taxAmount?: string | number | AmountInput;
  /**
   * VAT CATEGORY.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   */
  taxCategory: TaxSubtotalTaxCategoryInput;
}

/**
 * VAT CATEGORY.
 *
 * Builder input for {@link TaxSubtotalTaxCategory}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 */
export interface TaxSubtotalTaxCategoryInput {
  /**
   * BT-118 VAT category code.
   *
   * Coded identification of a VAT category.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-47, BR-S-01, BR-Z-01, BR-E-01, BR-AE-01, BR-IC-01, BR-G-01, BR-O-10, BR-CL-17, PEPPOL-EN16931-R203, PEPPOL-EN16931-R271
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-119 VAT category rate.
   *
   * The VAT rate, represented as percentage that applies for the relevant VAT category.
   *
   * @cardinality 0..1
   * @rules BR-48, SE-R-006, DE-R-014
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   */
  percent?: string | number;
  /**
   * BT-121 VAT exemption reason code.
   *
   * A coded statement of the reason for why the amount is exempted from VAT.
   *
   * @cardinality 0..1
   * @codelist vatex https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
   * @rules BR-CL-22, BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10, PEPPOL-EN16931-P0104, PEPPOL-EN16931-P0105, PEPPOL-EN16931-P0106, PEPPOL-EN16931-P0107, PEPPOL-EN16931-P0108, PEPPOL-EN16931-P0109, PEPPOL-EN16931-P0110, PEPPOL-EN16931-P0111
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   */
  taxExemptionReasonCode?: string;
  /**
   * BT-120 VAT exemption reason text.
   *
   * A textual statement of the reason why the amount is exempted from VAT or why no VAT is being
   * charged.
   *
   * @cardinality 0..1
   * @rules BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   */
  taxExemptionReason?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R201, PEPPOL-EN16931-R269
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme?: TaxSchemeInput;
}

/**
 * BG-22 DOCUMENT TOTALS.
 *
 * A group of business terms providing the monetary totals for the Invoice.
 *
 * Builder input for {@link LegalMonetaryTotal}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string. The amounts the builder computes are optional as well;
 * each one says how it is computed when omitted.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/
 */
export interface LegalMonetaryTotalInput {
  /**
   * BT-106 Sum of Invoice line net amount.
   *
   * Sum of all Invoice line net amounts in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted, the builder computes it as the sum of the line net
   * amounts (BT-131, BR-CO-10).
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-12, BR-CO-10, BR-DEC-09, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R184, PEPPOL-EN16931-R252
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   */
  lineExtensionAmount?: string | number | AmountInput;
  /**
   * BT-109 Invoice total amount without VAT.
   *
   * The total amount of the Invoice without VAT. Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted, the builder computes it as BT-106 - BT-107 +
   * BT-108 (BR-CO-13).
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-13, BR-CO-13, BR-DEC-12, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R185, PEPPOL-EN16931-R253
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   */
  taxExclusiveAmount?: string | number | AmountInput;
  /**
   * BT-112 Invoice total amount with VAT.
   *
   * The total amount of the Invoice with VAT. Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted, the builder computes it as BT-109 + BT-110
   * (BR-CO-15).
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-14, BR-CO-15, BR-DEC-14, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R186, PEPPOL-EN16931-R254
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   */
  taxInclusiveAmount?: string | number | AmountInput;
  /**
   * BT-107 Sum of allowances on document level.
   *
   * Sum of all allowances on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-11, BR-DEC-10, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   */
  allowanceTotalAmount?: string | number | AmountInput;
  /**
   * BT-108 Sum of charges on document level.
   *
   * Sum of all charges on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-12, BR-DEC-11, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   */
  chargeTotalAmount?: string | number | AmountInput;
  /**
   * BT-113 Paid amount.
   *
   * The sum of amounts which have been paid in advance. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-DEC-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   */
  prepaidAmount?: string | number | AmountInput;
  /**
   * BT-114 Rounding amount.
   *
   * The amount to be added to the invoice total to round the amount to be paid. Must be rounded to
   * maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-DEC-17, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   */
  payableRoundingAmount?: string | number | AmountInput;
  /**
   * BT-115 Amount due for payment.
   *
   * The outstanding amount that is requested to be paid. Must be rounded to maximum 2 decimals.
   *
   * Optional in the builder input: when omitted, the builder computes it as BT-112 - BT-113 +
   * BT-114 (BR-CO-16).
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-15, BR-CO-16, BR-DEC-18, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableAmount/
   */
  payableAmount?: string | number | AmountInput;
}

/**
 * BG-26 INVOICE LINE PERIOD.
 *
 * A group of business terms providing information about the period relevant for the Invoice line.
 *
 * Builder input for {@link LinePeriod}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/
 */
export interface LinePeriodInput {
  /**
   * BT-134 Invoice line period start date.
   *
   * The date when the Invoice period for this Invoice line starts. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-CO-20, PEPPOL-EN16931-R110, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-135 Invoice line period end date.
   *
   * The date when the Invoice period for this Invoice line ends. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-30, BR-CO-20, PEPPOL-EN16931-R111, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
}

/**
 * ORDER LINE REFERENCE.
 *
 * Builder input for {@link OrderLineReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/
 */
export interface OrderLineReferenceInput {
  /**
   * BT-132 Referenced purchase order line reference.
   *
   * An identifier for a referenced line within a purchase order, issued by the Buyer.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/cbc-LineID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/cbc-LineID/
   */
  lineId: string;
}

/**
 * LINE OBJECT IDENTIFIER.
 *
 * Builder input for {@link DocumentReference}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/
 */
export interface DocumentReferenceInput {
  /**
   * BT-128 Invoice line object identifier.
   *
   * An identifier for an object on which the invoice line is based, given by the Seller.
   *
   * Attribute `schemeID` (Invoice line object identifier identification scheme identifier): The
   * identification scheme identifier of the Invoice line object identifier.
   *
   * @cardinality 1..1
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-ID/
   */
  id: string | IdentifierInput;
  /**
   * BT-128 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 1..1
   * @default 130
   * @rules PEPPOL-EN16931-R240, PEPPOL-EN16931-R167
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode?: string;
}

/**
 * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
 *
 * A group of business terms providing information about allowances or charges applicable to the
 * individual Invoice line.
 *
 * Builder input for {@link LineAllowanceCharge}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string. The amounts the builder computes are optional as well;
 * each one says how it is computed when omitted.
 *
 * @rules BR-CO-23, BR-CO-24
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/
 */
export interface LineAllowanceChargeInput {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator: string;
  /**
   * BT-140, BT-145 Line level allowance or charge reason code.
   *
   * The reason for the line level allowance or charge, expressed as a code.
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-139, BT-144 Line level allowance or charge reason.
   *
   * The reason for the line level allowance or charge, expressed as text.
   *
   * @cardinality 0..1
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-138, BT-143 Line level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the line level allowance base amount, to
   * calculate the line level allowance or charge amount.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string | number;
  /**
   * BT-136, BT-141 Line level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Optional in the builder input: when omitted, `createInvoice` and `createCreditNote` compute it
   * as the base amount times the percentage / 100, rounded to two decimals (BT-137 × BT-138 / 100
   * for an allowance, BT-142 × BT-143 / 100 for a charge), and throw a `TypeError` when neither the
   * amount nor both `baseAmount` and `multiplierFactorNumeric` are given.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-41, BR-43, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-24, BR-DEC-27, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-Amount/
   */
  amount?: string | number | AmountInput;
  /**
   * BT-137, BT-142 Line level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the line level allowance or charge
   * percentage, to calculate the line level allowance or charge amount. Must be rounded to maximum
   * 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-25, BR-DEC-28, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: string | number | AmountInput;
}

/**
 * BG-31 ITEM INFORMATION.
 *
 * A group of business terms providing information about the goods and services invoiced.
 *
 * Builder input for {@link Item}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 *
 * @rules PEPPOL-EN16931-R168
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/
 */
export interface ItemInput {
  /**
   * BT-154 Item description.
   *
   * A description for an item.The item description allows for describing the item and its features
   * in more detail than the Item name.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Description/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Description/
   */
  description?: string;
  /**
   * BT-153 Item name.
   *
   * A name for an item.
   *
   * @cardinality 1..1
   * @rules BR-25, PEPPOL-EN16931-R176, PEPPOL-EN16931-R248
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Name/
   */
  name: string;
  /**
   * BUYERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
   */
  buyersItemIdentification?: BuyersItemIdentificationInput;
  /**
   * SELLERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
   */
  sellersItemIdentification?: SellersItemIdentificationInput;
  /**
   * STANDARD ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
   */
  standardItemIdentification?: StandardItemIdentificationInput;
  /**
   * ORIGIN COUNTRY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
   */
  originCountry?: OriginCountryInput;
  /**
   * COMMODITY CLASSIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
   */
  commodityClassification?: CommodityClassificationInput[];
  /**
   * BG-30 LINE VAT INFORMATION.
   *
   * A group of business terms providing information about the VAT applicable for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
   */
  classifiedTaxCategory: ClassifiedTaxCategoryInput;
  /**
   * BG-32 ITEM ATTRIBUTES.
   *
   * A group of business terms providing information about properties of the goods and services
   * invoiced.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
   */
  additionalItemProperty?: AdditionalItemPropertyInput[];
}

/**
 * BUYERS ITEM IDENTIFICATION.
 *
 * Builder input for {@link BuyersItemIdentification}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
 */
export interface BuyersItemIdentificationInput {
  /**
   * BT-156 Item Buyer's identifier.
   *
   * An identifier, assigned by the Buyer, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   */
  id: string;
}

/**
 * SELLERS ITEM IDENTIFICATION.
 *
 * Builder input for {@link SellersItemIdentification}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
 */
export interface SellersItemIdentificationInput {
  /**
   * BT-155 Item Seller's identifier.
   *
   * An identifier, assigned by the Seller, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   */
  id: string;
}

/**
 * STANDARD ITEM IDENTIFICATION.
 *
 * Builder input for {@link StandardItemIdentification}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
 */
export interface StandardItemIdentificationInput {
  /**
   * BT-157 Item standard identifier.
   *
   * An item identifier based on a registered scheme.
   *
   * Attribute `schemeID` (Item standard identifier identification scheme identifier): The
   * identification scheme identifier of the Item standard identifier
   *
   * @cardinality 1..1
   * @rules BR-64, BR-CL-21
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   */
  id: IdentifierInput;
}

/**
 * ORIGIN COUNTRY.
 *
 * Builder input for {@link OriginCountry}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
 */
export interface OriginCountryInput {
  /**
   * BT-159 Item country of origin.
   *
   * The code identifying the country from which the item originates.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-CL-15, PEPPOL-EN16931-R175, PEPPOL-EN16931-R247
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   */
  identificationCode: string;
}

/**
 * COMMODITY CLASSIFICATION.
 *
 * Builder input for {@link CommodityClassification}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
 */
export interface CommodityClassificationInput {
  /**
   * BT-158 Item classification identifier.
   *
   * A code for classifying the item by its type or nature.
   *
   * Attribute `listID` (Item classification identifier identification scheme identifier): The
   * identification scheme identifier of the Item classification identifier
   *
   * Attribute `listVersionID` (Item classification identifier version identification scheme
   * identifier): The identification scheme version identifier of the Item classification identifier
   *
   * @cardinality 1..1
   * @rules BR-65, PEPPOL-EN16931-R174, PEPPOL-EN16931-R246
   * @codelist listID: UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   * @rules listID: BR-CL-13
   * @rules listVersionID: DK-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   */
  itemClassificationCode: ClassificationCodeInput;
}

/**
 * BG-30 LINE VAT INFORMATION.
 *
 * A group of business terms providing information about the VAT applicable for the goods and
 * services invoiced on the Invoice line.
 *
 * Builder input for {@link ClassifiedTaxCategory}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
 */
export interface ClassifiedTaxCategoryInput {
  /**
   * BT-151 Invoiced item VAT category code.
   *
   * The VAT category code for the invoiced item.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-CO-04, BR-O-12, BR-CL-18, PEPPOL-EN16931-R173, PEPPOL-EN16931-R245
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   */
  id: TaxCategoryCode;
  /**
   * BT-152 Invoiced item VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the invoiced item.
   *
   * @cardinality 0..1
   * @rules BR-S-05, BR-Z-05, BR-E-05, BR-AE-05, BR-IC-05, BR-G-05, BR-O-05, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   */
  percent?: string | number;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   */
  taxScheme?: TaxSchemeInput;
}

/**
 * BG-32 ITEM ATTRIBUTES.
 *
 * A group of business terms providing information about properties of the goods and services
 * invoiced.
 *
 * Builder input for {@link AdditionalItemProperty}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
 */
export interface AdditionalItemPropertyInput {
  /**
   * BT-160 Item attribute name.
   *
   * The name of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   */
  name: string;
  /**
   * BT-161 Item attribute value.
   *
   * The value of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54, PEPPOL-EN16931-R169, PEPPOL-EN16931-R241
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   */
  value: string;
}

/**
 * BG-29 PRICE DETAILS.
 *
 * A group of business terms providing information about the price applied for the goods and
 * services invoiced on the Invoice line.
 *
 * Builder input for {@link Price}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string.
 *
 * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/
 */
export interface PriceInput {
  /**
   * BT-146 Item net price.
   *
   * The price of an item, exclusive of VAT, after subtracting item price discount. The Item net
   * price has to be equal with the Item gross price less the Item price discount, if they are both
   * provided. Item price can not be negative.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-26, BR-27, BR-CL-03, PEPPOL-EN16931-R046
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-PriceAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-PriceAmount/
   */
  priceAmount: string | number | AmountInput;
  /**
   * BT-149 Item price base quantity.
   *
   * The number of item units to which the price applies.
   *
   * Attribute `unitCode` (Item price base quantity unit of measure code): The unit of measure that
   * applies to the Item price base quantity, must be the same as the unit code of the
   * Invoiced/credited quantity. Codes for unit of packaging from UNECE Recommendation No. 21 can be
   * used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation 20,
   * Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21 shall
   * be used. To avoid duplication with existing code values in UNECE Recommendation No. 20, each
   * code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R121, BR-CL-23
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: PEPPOL-EN16931-R130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-BaseQuantity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-BaseQuantity/
   */
  baseQuantity?: string | number | BaseQuantityInput;
  /**
   * ALLOWANCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
   */
  allowanceCharge?: PriceAllowanceChargeInput;
}

/**
 * ALLOWANCE.
 *
 * Builder input for {@link PriceAllowanceCharge}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
 */
export interface PriceAllowanceChargeInput {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Mandatory element. Value must be “false”
   *
   * @cardinality 1..1
   * @fixed false
   * @rules PEPPOL-EN16931-R044
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator?: string;
  /**
   * BT-147 Item price discount.
   *
   * The total discount subtracted from the Item gross price to calculate the Item net price.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-CL-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   */
  amount: string | number | AmountInput;
  /**
   * BT-148 Item gross price.
   *
   * The unit price, exclusive of VAT, before subtracting Item price discount, can not be negative
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-28, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: string | number | AmountInput;
}

// ---- Unchecked model (parser output) ----

/**
 * An identifier with an optional identification scheme (`schemeID`).
 *
 * Parser output for {@link Identifier}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 */
export interface UncheckedIdentifier {
  /**
   * The identifier.
   */
  value?: string;
  /**
   * Attribute `schemeID`.
   *
   * @codelist UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @codelist eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @codelist ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   */
  schemeId?: string;
}

/**
 * An embedded document: base64 content with its MIME type and file name.
 *
 * Parser output for {@link BinaryObject}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 */
export interface UncheckedBinaryObject {
  /**
   * The content, base64-encoded.
   */
  value?: string;
  /**
   * Attribute `mimeCode`.
   *
   * @codelist MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   */
  mimeCode?: string;
  /**
   * Attribute `filename`.
   */
  filename?: string;
}

/**
 * A payment means code with an optional free-text description (`name`).
 *
 * Parser output for {@link PaymentMeansCode}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 */
export interface UncheckedPaymentMeansCode {
  /**
   * The code.
   */
  value?: string;
  /**
   * Attribute `name`.
   */
  name?: string;
}

/**
 * An amount: a decimal with the currency it is expressed in (`currencyID`).
 *
 * Parser output for {@link Amount}: every property is optional and codes are plain strings, because
 * nothing has been validated yet.
 */
export interface UncheckedAmount {
  /**
   * The amount, as a decimal string such as `100.00`.
   */
  value?: string;
  /**
   * Attribute `currencyID`.
   *
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   */
  currencyId?: string;
}

/**
 * A quantity: a decimal with its unit of measure (`unitCode`).
 *
 * Parser output for {@link Quantity}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 */
export interface UncheckedQuantity {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value?: string;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode?: string;
}

/**
 * A classification code with the list (and optionally the list version) it comes from.
 *
 * Parser output for {@link ClassificationCode}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 */
export interface UncheckedClassificationCode {
  /**
   * The code.
   */
  value?: string;
  /**
   * Attribute `listID`.
   *
   * @codelist UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   */
  listId?: string;
  /**
   * Attribute `listVersionID`.
   */
  listVersionId?: string;
}

/**
 * A quantity whose unit of measure (`unitCode`) is optional, such as the base quantity of a price.
 *
 * Parser output for {@link BaseQuantity}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 */
export interface UncheckedBaseQuantity {
  /**
   * The quantity, as a decimal string such as `1` or `2.5`.
   */
  value?: string;
  /**
   * Attribute `unitCode`.
   *
   * @codelist UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   */
  unitCode?: string;
}

/**
 * BG-14 DELIVERY OR INVOICE PERIOD.
 *
 * A group of business terms providing information on the invoice period. Also called delivery
 * period. If the group is used, the invoiceing period start date and/or end date must be used.
 *
 * Parser output for {@link InvoicePeriod}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules BR-IC-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/
 */
export interface UncheckedInvoicePeriod {
  /**
   * BT-73 Invoicing period start date.
   *
   * The date when the Invoice period starts. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules BR-CO-19, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-74 Invoicing period end date.
   *
   * The date when the Invoice period ends. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001, BR-29, BR-CO-19
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
  /**
   * BT-8 Value added tax point date code.
   *
   * The code of the date when the VAT becomes accountable for the Seller and for the Buyer.
   *
   * @cardinality 0..1
   * @codelist UNCL2005 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/
   * @rules BR-CO-03, BR-CL-06, PEPPOL-EN16931-CL006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/cbc-DescriptionCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-InvoicePeriod/cbc-DescriptionCode/
   */
  descriptionCode?: string;
}

/**
 * ORDER AND SALES ORDER REFERENCE.
 *
 * Parser output for {@link OrderReference}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/
 */
export interface UncheckedOrderReference {
  /**
   * BT-13 Purchase order reference.
   *
   * An identifier of a referenced purchase order, issued by the Buyer. An invoice must have buyer
   * reference (BT-10) or purchase order reference. In cases where sales order reference is
   * provided, but there's no purchase order reference, then use value "NA" as this element is
   * mandatory in UBL.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-ID/
   */
  id?: string;
  /**
   * BT-14 Sales order reference.
   *
   * An identifier of a referenced sales order, issued by the Seller. In cases where sales order
   * reference is provided, but there's no purchase order reference, then set
   * cac:OrderReference/cbc:ID to value "NA" as this element is mandatory in UBL.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/cbc-SalesOrderID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OrderReference/cbc-SalesOrderID/
   */
  salesOrderId?: string;
}

/**
 * BG-3 PRECEDING INVOICE REFERENCE.
 *
 * A group of business terms providing information on one or more preceding Invoices.
 *
 * Parser output for {@link BillingReference}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules DE-R-026
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/
 */
export interface UncheckedBillingReference {
  /**
   * INVOICE DOCUMENT REFERENCE.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
   */
  invoiceDocumentReference?: UncheckedInvoiceDocumentReference;
}

/**
 * INVOICE DOCUMENT REFERENCE.
 *
 * Parser output for {@link InvoiceDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R235, PEPPOL-EN16931-R166
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/
 */
export interface UncheckedInvoiceDocumentReference {
  /**
   * BT-25 Preceding Invoice number.
   *
   * The identification of an Invoice that was previously sent by the Seller.
   *
   * @cardinality 1..1
   * @rules BR-55
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-ID/
   */
  id?: string;
  /**
   * BT-26 Preceding Invoice issue date.
   *
   * The date when the Preceding Invoice was issued.Shall be provided in case the Preceding Invoice
   * identifier is not unique. Format = "YYYY-MM-DD".
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-BillingReference/cac-InvoiceDocumentReference/cbc-IssueDate/
   */
  issueDate?: string;
}

/**
 * DESPATCH ADVICE REFERENCE.
 *
 * Parser output for {@link DespatchDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/
 */
export interface UncheckedDespatchDocumentReference {
  /**
   * BT-16 Despatch advice reference.
   *
   * An identifier of a referenced despatch advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-DespatchDocumentReference/cbc-ID/
   */
  id?: string;
}

/**
 * RECEIPT ADVICE REFERENCE.
 *
 * Parser output for {@link ReceiptDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/
 */
export interface UncheckedReceiptDocumentReference {
  /**
   * BT-15 Receiving advice reference.
   *
   * An identifier of a referenced receiving advice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ReceiptDocumentReference/cbc-ID/
   */
  id?: string;
}

/**
 * TENDER OR LOT REFERENCE.
 *
 * Parser output for {@link OriginatorDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/
 */
export interface UncheckedOriginatorDocumentReference {
  /**
   * BT-17 Tender or lot reference.
   *
   * The identification of the call for tender or lot the invoice relates to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-OriginatorDocumentReference/cbc-ID/
   */
  id?: string;
}

/**
 * CONTRACT REFERENCE.
 *
 * Parser output for {@link ContractDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/
 */
export interface UncheckedContractDocumentReference {
  /**
   * BT-12 Contract reference.
   *
   * The identification of a contract.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-ContractDocumentReference/cbc-ID/
   */
  id?: string;
}

/**
 * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
 *
 * A group of business terms providing information about additional supporting documents
 * substantiating the claims made in the Invoice. The additional supporting documents can be used
 * for both referencing a document number which is expected to be known by the receiver, an external
 * document (referenced by a URL) or as an embedded document, Base64 encoded (such as a time
 * report).
 *
 * Parser output for {@link AdditionalDocumentReference}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R080, DE-R-022
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/
 */
export interface UncheckedAdditionalDocumentReference {
  /**
   * BT-18, BT-122 Invoiced object identifier, Supporting document reference; BT-18, BT-122 Invoiced
   * object identifier, Supporting document reference or project reference.
   *
   * An identifier for an object on which the invoice is based, given by the Seller, or the
   * identifier for the supporting document.
   *
   * Attribute `schemeID` (Scheme identifier): The identification scheme identifier of the Invoiced
   * object identifier.
   *
   * @cardinality 1..1
   * @rules BR-52
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @rules schemeID: BR-CL-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-ID/
   */
  id?: UncheckedIdentifier;
  /**
   * BT-18 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 0..1
   * @default 130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode?: string;
  /**
   * BT-123 Supporting document description.
   *
   * A description of the supporting document, such as: timesheet, usage report etc.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cbc-DocumentDescription/
   */
  documentDescription?: string;
  /**
   * ATTACHMENT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
   */
  attachment?: UncheckedAttachment;
}

/**
 * ATTACHMENT.
 *
 * Parser output for {@link Attachment}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/
 */
export interface UncheckedAttachment {
  /**
   * BT-125 Attached document.
   *
   * An attached document embedded as binary object (Base64) or sent together with the invoice.
   *
   * Attribute `mimeCode` (Attached document Mime code): The mime code of the attached document.
   *
   * Attribute `filename` (Attached document Filename): The file name of the attached document
   *
   * @cardinality 0..1
   * @codelist mimeCode: MimeCode https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/
   * @rules mimeCode: PEPPOL-EN16931-CL001, UBL-DT-06, BR-CL-24
   * @rules filename: UBL-DT-07
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cbc-EmbeddedDocumentBinaryObject/
   */
  embeddedDocumentBinaryObject?: UncheckedBinaryObject;
  /**
   * EXTERNAL REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
   */
  externalReference?: UncheckedExternalReference;
}

/**
 * EXTERNAL REFERENCE.
 *
 * Parser output for {@link ExternalReference}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/
 */
export interface UncheckedExternalReference {
  /**
   * BT-124 External document location.
   *
   * The URL (Uniform Resource Locator) that identifies where the external document is located. A
   * means of locating the resource, including its primary access mechanism, e.g. http:// or ftp://.
   *
   * @cardinality 1..1
   * @rules DE-R-T02, PEPPOL-EN16931-R230, PEPPOL-EN16931-R161
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AdditionalDocumentReference/cac-Attachment/cac-ExternalReference/cbc-URI/
   */
  uri?: string;
}

/**
 * BG-4 SELLER.
 *
 * A group of business terms providing information about the Seller.
 *
 * Parser output for {@link AccountingSupplierParty}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/
 */
export interface UncheckedAccountingSupplierParty {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
   */
  party?: UncheckedSupplierParty;
}

/**
 * PARTY.
 *
 * Parser output for {@link SupplierParty}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R151, PEPPOL-EN16931-R220
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/
 */
export interface UncheckedSupplierParty {
  /**
   * BT-34 Seller electronic address.
   *
   * Identifies the Seller's electronic address to which the application level response to the
   * invoice may be delivered.
   *
   * Attribute `schemeID` (Seller electronic address identification scheme identifier): The
   * identification scheme identifier of the Seller electronic address
   *
   * @cardinality 1..1
   * @rules BR-62, BR-CL-25, PEPPOL-EN16931-R020, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R160, PEPPOL-EN16931-R229
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/
   */
  endpointId?: UncheckedIdentifier;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: UncheckedPartyIdentification[];
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
   */
  partyName?: UncheckedPartyName;
  /**
   * BG-5 SELLER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the address of the Seller. Sufficient
   * components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
   */
  postalAddress?: UncheckedAddress;
  /**
   * PARTY VAT/TAX IDENTIFIERS.
   *
   * @cardinality 0..2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: UncheckedPartyTaxScheme[];
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity?: UncheckedSupplierPartyLegalEntity;
  /**
   * BG-6 SELLER CONTACT.
   *
   * A group of business terms providing contact information about the Seller.
   *
   * @cardinality 0..1
   * @rules DE-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
   */
  contact?: UncheckedContact;
}

/**
 * PARTY IDENTIFICATION.
 *
 * Parser output for {@link PartyIdentification}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
 */
export interface UncheckedPartyIdentification {
  /**
   * BT-29, BT-90 Seller identifier or bank assigned creditor identifier; BT-46 Buyer identifier;
   * BT-60, BT-90 Payee identifier or bank assigned creditor identifier.
   *
   * This element is used for both the identification of the Seller, or the unique banking reference
   * identifier of Seller (assigned by the Seller bank.). For seller identification use ICD code
   * list, for SEPA bank assigned creditor reference, use SEPA. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller or bank assigned creditor identifier identification scheme
   * identifier; Buyer identifier identification scheme identifier; Payee or bank assigned creditor
   * identifier identification scheme identifier): The identification scheme identifier of the
   * Seller identifier. For bank assigned creditor identifier (BT-90), value MUST be "SEPA"
   *
   * @cardinality 1..1
   * @rules BR-CO-26, DE-R-030, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @codelist schemeID: SEPA https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/
   * @rules schemeID: BR-CL-10, DK-R-013
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/cbc-ID/
   */
  id?: UncheckedIdentifier;
}

/**
 * PARTY NAME.
 *
 * Parser output for {@link PartyName}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256, PEPPOL-EN16931-R193, PEPPOL-EN16931-R261, PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
 */
export interface UncheckedPartyName {
  /**
   * BT-28 Seller trading name; BT-45 Buyer trading name; BT-59 Payee name; BT-62 Seller tax
   * representative name; BT-70 Deliver to party name.
   *
   * A name by which the Seller is known, other than Seller name (also known as Business name).
   *
   * @cardinality 1..1
   * @rules BR-17, BR-18
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/cbc-Name/
   */
  name?: string;
}

/**
 * BG-5 SELLER POSTAL ADDRESS; BG-8 BUYER POSTAL ADDRESS; BG-12 SELLER TAX REPRESENTATIVE POSTAL
 * ADDRESS; BG-15 DELIVER TO ADDRESS.
 *
 * A group of business terms providing information about the address of the Seller. Sufficient
 * components of the address are to be filled to comply with legal requirements.
 *
 * Parser output for {@link Address}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules BR-08, PEPPOL-EN16931-R156, PEPPOL-EN16931-R225, BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215, BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
 */
export interface UncheckedAddress {
  /**
   * BT-35 Seller address line 1; BT-50 Buyer address line 1; BT-64 Tax representative address line
   * 1; BT-75 Deliver to address line 1.
   *
   * The main address line in an address.
   *
   * @cardinality 0..1
   * @rules IT-R-002
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-StreetName/
   */
  streetName?: string;
  /**
   * BT-36 Seller address line 2; BT-51 Buyer address line 2; BT-65 Tax representative address line
   * 2; BT-76 Deliver to address line 2.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-AdditionalStreetName/
   */
  additionalStreetName?: string;
  /**
   * BT-37 Seller city; BT-52 Buyer city; BT-66 Tax representative city; BT-77 Deliver to city.
   *
   * The common name of the city, town or village, where the Seller address is located.
   *
   * @cardinality 0..1
   * @rules IT-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CityName/
   */
  cityName?: string;
  /**
   * BT-38 Seller post code; BT-53 Buyer post code; BT-67 Tax representative post code; BT-78
   * Deliver to post code.
   *
   * The identifier for an addressable group of properties according to the relevant postal service.
   *
   * @cardinality 0..1
   * @rules IT-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-PostalZone/
   */
  postalZone?: string;
  /**
   * BT-39 Seller country subdivision; BT-54 Buyer country subdivision; BT-68 Tax representative
   * country subdivision; BT-79 Deliver to country subdivision.
   *
   * The subdivision of a country.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cbc-CountrySubentity/
   */
  countrySubentity?: string;
  /**
   * ADDRESS LINE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
   */
  addressLine?: UncheckedAddressLine;
  /**
   * COUNTRY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
   */
  country?: UncheckedCountry;
}

/**
 * ADDRESS LINE.
 *
 * Parser output for {@link AddressLine}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/
 */
export interface UncheckedAddressLine {
  /**
   * BT-162 Seller address line 3; BT-163 Buyer address line 3; BT-164 Tax representative address
   * line 3; BT-165 Deliver to address line 3.
   *
   * An additional address line in an address that can be used to give further details supplementing
   * the main line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R157, PEPPOL-EN16931-R226, PEPPOL-EN16931-R147, PEPPOL-EN16931-R216, PEPPOL-EN16931-R198, PEPPOL-EN16931-R266, PEPPOL-EN16931-R180, PEPPOL-EN16931-R236
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-AddressLine/cbc-Line/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-AddressLine/cbc-Line/
   */
  line?: string;
}

/**
 * COUNTRY.
 *
 * Parser output for {@link Country}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R158, PEPPOL-EN16931-R227, PEPPOL-EN16931-R148, PEPPOL-EN16931-R217, PEPPOL-EN16931-R199, PEPPOL-EN16931-R267, PEPPOL-EN16931-R181, PEPPOL-EN16931-R237
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/
 */
export interface UncheckedCountry {
  /**
   * BT-40 Seller country code; BT-55 Buyer country code; BT-69 Tax representative country code;
   * BT-80 Deliver to country code.
   *
   * A code that identifies the country.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-09, BR-CL-14, PEPPOL-EN16931-R159, PEPPOL-EN16931-R228, BR-11, PEPPOL-EN16931-R149, PEPPOL-EN16931-R218, BR-20, PEPPOL-EN16931-R200, PEPPOL-EN16931-R268, BR-57, BR-IC-12, PEPPOL-EN16931-R182, PEPPOL-EN16931-R238
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/cac-Country/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/cac-Country/cbc-IdentificationCode/
   */
  identificationCode?: string;
}

/**
 * PARTY VAT/TAX IDENTIFIERS; PARTY VAT IDENTIFIER.
 *
 * Parser output for {@link PartyTaxScheme}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
 */
export interface UncheckedPartyTaxScheme {
  /**
   * BT-31, BT-32 Seller VAT identifier, Seller tax registration identifier; BT-48 Buyer VAT
   * identifier; BT-63 Seller tax representative VAT identifier.
   *
   * The Seller's VAT identifier (also known as Seller VAT identification number) or the local
   * identification (defined by the Seller’s address) of the Seller for tax purposes or a reference
   * that enables the Seller to state his registered tax status. In order for the buyer to
   * automatically identify a supplier, the Seller identifier (BT-29), the Seller legal registration
   * identifier (BT-30) and/or the Seller VAT identifier (BT-31) shall be present
   *
   * @cardinality 1..1
   * @rules BR-CO-09, BR-CO-26, BR-S-02, BR-S-03, BR-S-04, BR-Z-02, BR-Z-03, BR-Z-04, BR-E-02, BR-E-03, BR-E-04, BR-AE-02, BR-AE-03, BR-AE-04, BR-IC-02, BR-IC-03, BR-IC-04, BR-G-02, BR-G-03, BR-G-04, BR-O-02, BR-O-03, BR-O-04, IT-R-001, NO-R-001, NO-R-002, SE-R-001, SE-R-002, SE-R-005, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-R155, PEPPOL-EN16931-R224, PEPPOL-EN16931-R145, PEPPOL-EN16931-R214, BR-56, PEPPOL-EN16931-R196, PEPPOL-EN16931-R264
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cbc-CompanyID/
   */
  companyId?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
   */
  taxScheme?: UncheckedTaxScheme;
}

/**
 * TAX SCHEME.
 *
 * Parser output for {@link TaxScheme}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232, PEPPOL-EN16931-R201, PEPPOL-EN16931-R269, PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
 */
export interface UncheckedTaxScheme {
  /**
   * `cbc:ID`.
   *
   * Mandatory element. For Seller VAT identifier (BT-31), use value “VAT”, for the seller tax
   * registration identifier (BT-32), use != "VAT"
   *
   * @cardinality 1..1
   * @default VAT
   * @rules PEPPOL-EN16931-R154, PEPPOL-EN16931-R223, PEPPOL-EN16931-R144, PEPPOL-EN16931-R213, PEPPOL-EN16931-R195, PEPPOL-EN16931-R263, PEPPOL-EN16931-R164, PEPPOL-EN16931-R233, PEPPOL-EN16931-R202, PEPPOL-EN16931-R270, PEPPOL-EN16931-R172, PEPPOL-EN16931-R244
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/cbc-ID/
   */
  id?: string;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Parser output for {@link SupplierPartyLegalEntity}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R152, PEPPOL-EN16931-R221
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/
 */
export interface UncheckedSupplierPartyLegalEntity {
  /**
   * BT-27 Seller name.
   *
   * The full formal name by which the Seller is registered in the national registry of legal
   * entities or as a Taxable person or otherwise trades as a person or persons.
   *
   * @cardinality 1..1
   * @rules BR-06, PEPPOL-EN16931-R153, PEPPOL-EN16931-R222
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName?: string;
  /**
   * BT-30 Seller legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Seller as a legal entity or
   * person. In order for the buyer to automatically identify a supplier, the Seller identifier
   * (BT-29), the Seller legal registration identifier (BT-30) and/or the Seller VAT identifier
   * (BT-31) shall be present
   *
   * Attribute `schemeID` (Seller legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Seller legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-CO-26, BR-CL-11, DK-R-002, DK-R-014, SE-R-003, SE-R-004, SE-R-013
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: UncheckedIdentifier;
  /**
   * BT-33 Seller additional legal information.
   *
   * Additional legal information relevant for the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyLegalForm/
   */
  companyLegalForm?: string;
}

/**
 * BG-6 SELLER CONTACT; BG-9 BUYER CONTACT.
 *
 * A group of business terms providing contact information about the Seller.
 *
 * Parser output for {@link Contact}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules DE-R-002
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
 */
export interface UncheckedContact {
  /**
   * BT-41 Seller contact point; BT-56 Buyer contact point.
   *
   * A contact point for a legal entity or person.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Name/
   */
  name?: string;
  /**
   * BT-42 Seller contact telephone number; BT-57 Buyer contact telephone number.
   *
   * A phone number for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-027
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-Telephone/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-Telephone/
   */
  telephone?: string;
  /**
   * BT-43 Seller contact email address; BT-58 Buyer contact email address.
   *
   * An e-mail address for the contact point.
   *
   * @cardinality 0..1
   * @rules DE-R-028
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingSupplierParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/cbc-ElectronicMail/
   */
  electronicMail?: string;
}

/**
 * BG-7 BUYER.
 *
 * A group of business terms providing information about the Buyer.
 *
 * Parser output for {@link AccountingCustomerParty}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/
 */
export interface UncheckedAccountingCustomerParty {
  /**
   * PARTY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
   */
  party?: UncheckedCustomerParty;
}

/**
 * PARTY.
 *
 * Parser output for {@link CustomerParty}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R141, PEPPOL-EN16931-R210
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/
 */
export interface UncheckedCustomerParty {
  /**
   * BT-49 Buyer electronic address.
   *
   * Identifies the Buyer's electronic address to which the invoice is delivered.
   *
   * Attribute `schemeID` (Buyer electronic address identification scheme identifier): The
   * identification scheme identifier of the Buyer electronic address.
   *
   * @cardinality 1..1
   * @rules BR-63, BR-CL-25, PEPPOL-EN16931-R010, PEPPOL-COMMON-R040, PEPPOL-COMMON-R041, PEPPOL-COMMON-R042, PEPPOL-COMMON-R043, PEPPOL-COMMON-R044, PEPPOL-COMMON-R045, PEPPOL-COMMON-R046, PEPPOL-COMMON-R047, PEPPOL-COMMON-R049, PEPPOL-COMMON-R050, PEPPOL-COMMON-R052, PEPPOL-COMMON-R053, PEPPOL-COMMON-R054, PEPPOL-COMMON-R055, PEPPOL-COMMON-R056-1, PEPPOL-COMMON-R056-2, PEPPOL-COMMON-R057, PEPPOL-COMMON-R058, PEPPOL-COMMON-R059, PEPPOL-EN16931-CL008, PEPPOL-EN16931-R150, PEPPOL-EN16931-R219
   * @codelist schemeID: eas https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cbc-EndpointID/
   */
  endpointId?: UncheckedIdentifier;
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyIdentification/
   */
  partyIdentification?: UncheckedPartyIdentification;
  /**
   * PARTY NAME.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyName/
   */
  partyName?: UncheckedPartyName;
  /**
   * BG-8 BUYER POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the Buyer.
   * Sufficient components of the address are to be filled to comply with legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-10, PEPPOL-EN16931-R146, PEPPOL-EN16931-R215
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PostalAddress/
   */
  postalAddress?: UncheckedAddress;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyTaxScheme/
   */
  partyTaxScheme?: UncheckedPartyTaxScheme;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
   */
  partyLegalEntity?: UncheckedCustomerPartyLegalEntity;
  /**
   * BG-9 BUYER CONTACT.
   *
   * A group of business terms providing contact information relevant for the Buyer.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-Contact/
   */
  contact?: UncheckedContact;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Parser output for {@link CustomerPartyLegalEntity}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R142, PEPPOL-EN16931-R211
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/
 */
export interface UncheckedCustomerPartyLegalEntity {
  /**
   * BT-44 Buyer name.
   *
   * The full name of the Buyer.
   *
   * @cardinality 1..1
   * @rules BR-07, PEPPOL-EN16931-R143, PEPPOL-EN16931-R212
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-RegistrationName/
   */
  registrationName?: string;
  /**
   * BT-47 Buyer legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Buyer as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Buyer legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Buyer legal registration identifier.
   *
   * @cardinality 0..1
   * @rules BR-AE-02, BR-AE-03, BR-AE-04, BR-CL-11, DK-R-014
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AccountingCustomerParty/cac-Party/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: UncheckedIdentifier;
}

/**
 * BG-10 PAYEE.
 *
 * A group of business terms providing information about the Payee, i.e. the role that receives the
 * payment. Shall be used when the Payee is different from the Seller.
 *
 * Parser output for {@link PayeeParty}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/
 */
export interface UncheckedPayeeParty {
  /**
   * PARTY IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyIdentification/
   */
  partyIdentification?: UncheckedPartyIdentification;
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R188, PEPPOL-EN16931-R256
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyName/
   */
  partyName?: UncheckedPartyName;
  /**
   * PARTY LEGAL ENTITY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
   */
  partyLegalEntity?: UncheckedPayeePartyLegalEntity;
}

/**
 * PARTY LEGAL ENTITY.
 *
 * Parser output for {@link PayeePartyLegalEntity}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/
 */
export interface UncheckedPayeePartyLegalEntity {
  /**
   * BT-61 Payee legal registration identifier.
   *
   * An identifier issued by an official registrar that identifies the Payee as a legal entity or
   * person.
   *
   * Attribute `schemeID` (Payee legal registration identifier identification scheme identifier):
   * The identification scheme identifier of the Payee legal registration identifier.
   *
   * @cardinality 1..1
   * @rules BR-CL-11, PEPPOL-EN16931-R187, PEPPOL-EN16931-R255
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @rules schemeID: BR-CL-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PayeeParty/cac-PartyLegalEntity/cbc-CompanyID/
   */
  companyId?: UncheckedIdentifier;
}

/**
 * BG-11 SELLER TAX REPRESENTATIVE PARTY.
 *
 * A group of business terms providing information about the Seller's tax representative.
 *
 * Parser output for {@link TaxRepresentativeParty}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/
 */
export interface UncheckedTaxRepresentativeParty {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R193, PEPPOL-EN16931-R261
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyName/
   */
  partyName?: UncheckedPartyName;
  /**
   * BG-12 SELLER TAX REPRESENTATIVE POSTAL ADDRESS.
   *
   * A group of business terms providing information about the postal address for the tax
   * representative party. Sufficient components of the address are to be filled to comply with
   * legal requirements.
   *
   * @cardinality 1..1
   * @rules BR-19, PEPPOL-EN16931-R197, PEPPOL-EN16931-R265
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PostalAddress/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PostalAddress/
   */
  postalAddress?: UncheckedAddress;
  /**
   * PARTY VAT IDENTIFIER.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R194, PEPPOL-EN16931-R262
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxRepresentativeParty/cac-PartyTaxScheme/
   */
  partyTaxScheme?: UncheckedPartyTaxScheme;
}

/**
 * BG-13 DELIVERY INFORMATION.
 *
 * A group of business terms providing information about where and when the goods and services
 * invoiced are delivered.
 *
 * Parser output for {@link Delivery}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/
 */
export interface UncheckedDelivery {
  /**
   * BT-72 Actual delivery date.
   *
   * The date on which the supply of goods or services was made or completed. Format = "YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-IC-11, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cbc-ActualDeliveryDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cbc-ActualDeliveryDate/
   */
  actualDeliveryDate?: string;
  /**
   * `cac:DeliveryLocation`.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
   */
  deliveryLocation?: UncheckedDeliveryLocation;
  /**
   * DELIVER PARTY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
   */
  deliveryParty?: UncheckedDeliveryParty;
}

/**
 * `cac:DeliveryLocation`.
 *
 * Parser output for {@link DeliveryLocation}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/
 */
export interface UncheckedDeliveryLocation {
  /**
   * BT-71 Deliver to location identifier.
   *
   * An identifier for the location at which the goods and services are delivered.
   *
   * Attribute `schemeID` (Deliver to location identifier identification scheme identifier): The
   * identification scheme identifier of the Deliver to location identifier.
   *
   * @cardinality 0..1
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cbc-ID/
   */
  id?: UncheckedIdentifier;
  /**
   * BG-15 DELIVER TO ADDRESS.
   *
   * A group of business terms providing information about the address to which goods and services
   * invoiced were or are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryLocation/cac-Address/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryLocation/cac-Address/
   */
  address?: UncheckedAddress;
}

/**
 * DELIVER PARTY.
 *
 * Parser output for {@link DeliveryParty}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/
 */
export interface UncheckedDeliveryParty {
  /**
   * PARTY NAME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R183, PEPPOL-EN16931-R239
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-Delivery/cac-DeliveryParty/cac-PartyName/
   */
  partyName?: UncheckedPartyName;
}

/**
 * BG-18 PAYMENT CARD INFORMATION.
 *
 * A group of business terms providing information about card used for payment contemporaneous with
 * invoice issuance.
 *
 * Parser output for {@link CardAccount}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/
 */
export interface UncheckedCardAccount {
  /**
   * BT-87 Payment card primary account number.
   *
   * The Primary Account Number (PAN) of the card used for payment.In accordance with card payments
   * security standards, an invoice should never include a full card primary account number.
   *
   * @cardinality 1..1
   * @rules BR-51
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-PrimaryAccountNumberID/
   */
  primaryAccountNumberId?: string;
  /**
   * `cbc:NetworkID`.
   *
   * Syntax required element not related to a business term.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-NetworkID/
   */
  networkId?: string;
  /**
   * BT-88 Payment card holder name.
   *
   * The name of the payment card holder.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-CardAccount/cbc-HolderName/
   */
  holderName?: string;
}

/**
 * BG-17 CREDIT TRANSFER.
 *
 * A group of business terms to specify credit transfer payments.
 *
 * Parser output for {@link PayeeFinancialAccount}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/
 */
export interface UncheckedPayeeFinancialAccount {
  /**
   * BT-84 Payment account identifier.
   *
   * A unique identifier of the financial payment account, at a payment service provider, to which
   * payment should be made. Such as IBAN or BBAN.
   *
   * @cardinality 1..1
   * @rules BR-50, BR-61, PEPPOL-EN16931-R190, PEPPOL-EN16931-R258
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-ID/
   */
  id?: string;
  /**
   * BT-85 Payment account name.
   *
   * The name of the payment account, at a payment service provider, to which payment should be
   * made.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cbc-Name/
   */
  name?: string;
  /**
   * FINANCIAL INSTITUTION BRANCH.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
   */
  financialInstitutionBranch?: UncheckedFinancialInstitutionBranch;
}

/**
 * FINANCIAL INSTITUTION BRANCH.
 *
 * Parser output for {@link FinancialInstitutionBranch}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/
 */
export interface UncheckedFinancialInstitutionBranch {
  /**
   * BT-86 Payment service provider identifier.
   *
   * An identifier for the payment service provider where a payment account is located. Such as a
   * BIC or a national clearing code where required. No identification scheme Identifier to be used.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R189, PEPPOL-EN16931-R257
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PayeeFinancialAccount/cac-FinancialInstitutionBranch/cbc-ID/
   */
  id?: string;
}

/**
 * BG-19 DIRECT DEBIT.
 *
 * A group of business terms to specify a direct debit.
 *
 * Parser output for {@link PaymentMandate}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/
 */
export interface UncheckedPaymentMandate {
  /**
   * BT-89 Mandate reference identifier.
   *
   * Unique identifier assigned by the Payee for referencing the direct debit mandate. Used in order
   * to pre-notify the Buyer of a SEPA direct debit.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R061, DE-R-030
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cbc-ID/
   */
  id?: string;
  /**
   * PAYER FINANCIAL ACCOUNT.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
   */
  payerFinancialAccount?: UncheckedPayerFinancialAccount;
}

/**
 * PAYER FINANCIAL ACCOUNT.
 *
 * Parser output for {@link PayerFinancialAccount}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/
 */
export interface UncheckedPayerFinancialAccount {
  /**
   * BT-91 Debited account identifier.
   *
   * The account to be debited by the direct debit.
   *
   * @cardinality 1..1
   * @rules DE-R-031, PEPPOL-EN16931-R191, PEPPOL-EN16931-R259
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cac-PaymentMandate/cac-PayerFinancialAccount/cbc-ID/
   */
  id?: string;
}

/**
 * PAYMENT TERMS.
 *
 * Parser output for {@link PaymentTerms}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/
 */
export interface UncheckedPaymentTerms {
  /**
   * BT-20 Payment terms.
   *
   * A textual description of the payment terms that apply to the amount due for payment (Including
   * description of possible penalties). In case the Amount due for payment (BT-115) is positive,
   * either the Payment due date (BT-9) or the Payment terms (BT-20) shall be present.
   *
   * @cardinality 1..1
   * @rules DE-R-018, PEPPOL-EN16931-R260, PEPPOL-EN16931-R192
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/cbc-Note/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentTerms/cbc-Note/
   */
  note?: string;
}

/**
 * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
 *
 * A group of business terms providing information about allowances applicable to the Invoice as a
 * whole. A group of business terms providing information about charges and taxes other than VAT,
 * applicable to the Invoice as a whole.
 *
 * Parser output for {@link AllowanceCharge}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/
 */
export interface UncheckedAllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator?: string;
  /**
   * BT-98, BT-105 Document level allowance or charge reason code.
   *
   * The reason for the document level allowance or charge, expressed as a code. For allowances a
   * subset of codelist UNCL5189 is to be used, and for charges codelist UNCL7161 applies. The
   * Document level allowance reason code and the Document level allowance reason shall indicate the
   * same allowance reason
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-97, BT-104 Document level allowance or charge reason.
   *
   * The reason for the document level allowance or charge, expressed as text. The Document level
   * allowance reason code and the Document level allowance reason shall indicate the same allowance
   * reason
   *
   * @cardinality 0..1
   * @rules BR-33, BR-38, BR-CO-05, BR-CO-06, BR-CO-21, BR-CO-22, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-94, BT-101 Document level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the document level allowance base amount,
   * to calculate the document level allowance or charge amount. To state 20%, use value 20.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string;
  /**
   * BT-92, BT-99 Document level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-31, BR-36, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-01, BR-DEC-05, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-Amount/
   */
  amount?: UncheckedAmount;
  /**
   * BT-93, BT-100 Document level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the document level allowance or charge
   * percentage, to calculate the document level allowance or charge amount. Must be rounded to
   * maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-02, BR-DEC-06, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: UncheckedAmount;
  /**
   * TAX CATEGORY.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
   */
  taxCategory?: UncheckedAllowanceChargeTaxCategory;
}

/**
 * TAX CATEGORY.
 *
 * Parser output for {@link AllowanceChargeTaxCategory}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R162, PEPPOL-EN16931-R231
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/
 */
export interface UncheckedAllowanceChargeTaxCategory {
  /**
   * BT-95, BT-102 Document level allowance or charge VAT category code.
   *
   * A coded identification of what VAT category applies to the document level allowance or charge.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-32, BR-37, BR-O-13, BR-O-14, BR-CL-17, DE-R-016, PEPPOL-EN16931-R165, PEPPOL-EN16931-R234
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-ID/
   */
  id?: string;
  /**
   * BT-96, BT-103 Document level allowance or charge VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the document level allowance or charge.
   *
   * @cardinality 0..1
   * @rules BR-S-06, BR-S-07, BR-Z-06, BR-Z-07, BR-E-06, BR-E-07, BR-AE-06, BR-AE-07, BR-IC-06, BR-IC-07, BR-G-06, BR-G-07, BR-O-06, BR-O-07, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R163, PEPPOL-EN16931-R232
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-AllowanceCharge/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme?: UncheckedTaxScheme;
}

/**
 * TAX TOTAL.
 *
 * When tax currency code is provided, two instances of the tax total must be present, but only one
 * with tax subtotal.
 *
 * Parser output for {@link TaxTotal}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R054
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/
 */
export interface UncheckedTaxTotal {
  /**
   * BT-110, BT-111 Invoice total VAT amount, Invoice total VAT amount in accounting currency.
   *
   * The total VAT amount for the Invoice or the VAT total amount expressed in the accounting
   * currency accepted or required in the country of the Seller. Must be rounded to maximum 2
   * decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5 or BT-6.
   *
   * @cardinality 1..1
   * @rules BR-53, BR-CO-14, BR-DEC-13, BR-DEC-15, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cbc-TaxAmount/
   */
  taxAmount?: UncheckedAmount;
  /**
   * BG-23 VAT BREAKDOWN.
   *
   * A group of business terms providing information about VAT breakdown by different categories,
   * rates and exemption reasons
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
   */
  taxSubtotal?: UncheckedTaxSubtotal[];
}

/**
 * BG-23 VAT BREAKDOWN.
 *
 * A group of business terms providing information about VAT breakdown by different categories,
 * rates and exemption reasons
 *
 * Parser output for {@link TaxSubtotal}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R053, BR-CO-18, BR-O-11
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/
 */
export interface UncheckedTaxSubtotal {
  /**
   * BT-116 VAT category taxable amount.
   *
   * Sum of all taxable amounts subject to a specific VAT category code and VAT category rate (if
   * the VAT category rate is applicable). Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-45, BR-S-08, BR-Z-08, BR-E-08, BR-AE-08, BR-IC-08, BR-G-08, BR-O-08, BR-DEC-19, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R204, PEPPOL-EN16931-R272
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxableAmount/
   */
  taxableAmount?: UncheckedAmount;
  /**
   * BT-117 VAT category tax amount.
   *
   * The total VAT amount for a given VAT category. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-46, BR-CO-17, BR-S-09, BR-Z-09, BR-E-09, BR-AE-09, BR-IC-09, BR-G-09, BR-O-09, BR-DEC-20, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cbc-TaxAmount/
   */
  taxAmount?: UncheckedAmount;
  /**
   * VAT CATEGORY.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
   */
  taxCategory?: UncheckedTaxSubtotalTaxCategory;
}

/**
 * VAT CATEGORY.
 *
 * Parser output for {@link TaxSubtotalTaxCategory}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/
 */
export interface UncheckedTaxSubtotalTaxCategory {
  /**
   * BT-118 VAT category code.
   *
   * Coded identification of a VAT category.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-47, BR-S-01, BR-Z-01, BR-E-01, BR-AE-01, BR-IC-01, BR-G-01, BR-O-10, BR-CL-17, PEPPOL-EN16931-R203, PEPPOL-EN16931-R271
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-ID/
   */
  id?: string;
  /**
   * BT-119 VAT category rate.
   *
   * The VAT rate, represented as percentage that applies for the relevant VAT category.
   *
   * @cardinality 0..1
   * @rules BR-48, SE-R-006, DE-R-014
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * BT-121 VAT exemption reason code.
   *
   * A coded statement of the reason for why the amount is exempted from VAT.
   *
   * @cardinality 0..1
   * @codelist vatex https://docs.peppol.eu/poacc/billing/3.0/codelist/vatex/
   * @rules BR-CL-22, BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10, PEPPOL-EN16931-P0104, PEPPOL-EN16931-P0105, PEPPOL-EN16931-P0106, PEPPOL-EN16931-P0107, PEPPOL-EN16931-P0108, PEPPOL-EN16931-P0109, PEPPOL-EN16931-P0110, PEPPOL-EN16931-P0111
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReasonCode/
   */
  taxExemptionReasonCode?: string;
  /**
   * BT-120 VAT exemption reason text.
   *
   * A textual statement of the reason why the amount is exempted from VAT or why no VAT is being
   * charged.
   *
   * @cardinality 0..1
   * @rules BR-S-10, BR-Z-10, BR-E-10, BR-AE-10, BR-IC-10, BR-G-10, BR-O-10
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cbc-TaxExemptionReason/
   */
  taxExemptionReason?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R201, PEPPOL-EN16931-R269
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-TaxTotal/cac-TaxSubtotal/cac-TaxCategory/cac-TaxScheme/
   */
  taxScheme?: UncheckedTaxScheme;
}

/**
 * BG-22 DOCUMENT TOTALS.
 *
 * A group of business terms providing the monetary totals for the Invoice.
 *
 * Parser output for {@link LegalMonetaryTotal}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/
 */
export interface UncheckedLegalMonetaryTotal {
  /**
   * BT-106 Sum of Invoice line net amount.
   *
   * Sum of all Invoice line net amounts in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-12, BR-CO-10, BR-DEC-09, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R184, PEPPOL-EN16931-R252
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-LineExtensionAmount/
   */
  lineExtensionAmount?: UncheckedAmount;
  /**
   * BT-109 Invoice total amount without VAT.
   *
   * The total amount of the Invoice without VAT. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-13, BR-CO-13, BR-DEC-12, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R185, PEPPOL-EN16931-R253
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxExclusiveAmount/
   */
  taxExclusiveAmount?: UncheckedAmount;
  /**
   * BT-112 Invoice total amount with VAT.
   *
   * The total amount of the Invoice with VAT. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-14, BR-CO-15, BR-DEC-14, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R186, PEPPOL-EN16931-R254
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-TaxInclusiveAmount/
   */
  taxInclusiveAmount?: UncheckedAmount;
  /**
   * BT-107 Sum of allowances on document level.
   *
   * Sum of all allowances on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-11, BR-DEC-10, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-AllowanceTotalAmount/
   */
  allowanceTotalAmount?: UncheckedAmount;
  /**
   * BT-108 Sum of charges on document level.
   *
   * Sum of all charges on document level in the Invoice. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-CO-12, BR-DEC-11, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-ChargeTotalAmount/
   */
  chargeTotalAmount?: UncheckedAmount;
  /**
   * BT-113 Paid amount.
   *
   * The sum of amounts which have been paid in advance. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-DEC-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PrepaidAmount/
   */
  prepaidAmount?: UncheckedAmount;
  /**
   * BT-114 Rounding amount.
   *
   * The amount to be added to the invoice total to round the amount to be paid. Must be rounded to
   * maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-DEC-17, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableRoundingAmount/
   */
  payableRoundingAmount?: UncheckedAmount;
  /**
   * BT-115 Amount due for payment.
   *
   * The outstanding amount that is requested to be paid. Must be rounded to maximum 2 decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-15, BR-CO-16, BR-DEC-18, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-LegalMonetaryTotal/cbc-PayableAmount/
   */
  payableAmount?: UncheckedAmount;
}

/**
 * BG-26 INVOICE LINE PERIOD.
 *
 * A group of business terms providing information about the period relevant for the Invoice line.
 *
 * Parser output for {@link LinePeriod}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/
 */
export interface UncheckedLinePeriod {
  /**
   * BT-134 Invoice line period start date.
   *
   * The date when the Invoice period for this Invoice line starts. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-CO-20, PEPPOL-EN16931-R110, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-StartDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-StartDate/
   */
  startDate?: string;
  /**
   * BT-135 Invoice line period end date.
   *
   * The date when the Invoice period for this Invoice line ends. Format ="YYYY-MM-DD"
   *
   * @cardinality 0..1
   * @rules BR-30, BR-CO-20, PEPPOL-EN16931-R111, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/cbc-EndDate/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-InvoicePeriod/cbc-EndDate/
   */
  endDate?: string;
}

/**
 * ORDER LINE REFERENCE.
 *
 * Parser output for {@link OrderLineReference}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/
 */
export interface UncheckedOrderLineReference {
  /**
   * BT-132 Referenced purchase order line reference.
   *
   * An identifier for a referenced line within a purchase order, issued by the Buyer.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/cbc-LineID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-OrderLineReference/cbc-LineID/
   */
  lineId?: string;
}

/**
 * LINE OBJECT IDENTIFIER.
 *
 * Parser output for {@link DocumentReference}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/
 */
export interface UncheckedDocumentReference {
  /**
   * BT-128 Invoice line object identifier.
   *
   * An identifier for an object on which the invoice line is based, given by the Seller.
   *
   * Attribute `schemeID` (Invoice line object identifier identification scheme identifier): The
   * identification scheme identifier of the Invoice line object identifier.
   *
   * @cardinality 1..1
   * @codelist schemeID: UNCL1153 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1153/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-ID/
   */
  id?: UncheckedIdentifier;
  /**
   * BT-128 Document type code.
   *
   * Code "130" MUST be used to indicate an invoice object reference. Not used for other additional
   * documents
   *
   * @cardinality 1..1
   * @default 130
   * @rules PEPPOL-EN16931-R240, PEPPOL-EN16931-R167
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/cbc-DocumentTypeCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-DocumentReference/cbc-DocumentTypeCode/
   */
  documentTypeCode?: string;
}

/**
 * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
 *
 * A group of business terms providing information about allowances or charges applicable to the
 * individual Invoice line.
 *
 * Parser output for {@link LineAllowanceCharge}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules BR-CO-23, BR-CO-24
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/
 */
export interface UncheckedLineAllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Use “true” when informing about Charges and “false” when informing about Allowances
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R043
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator?: string;
  /**
   * BT-140, BT-145 Line level allowance or charge reason code.
   *
   * The reason for the line level allowance or charge, expressed as a code.
   *
   * @cardinality 0..1
   * @codelist UNCL5189 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5189/
   * @codelist UNCL7161 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7161/
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, PEPPOL-EN16931-CL003, PEPPOL-EN16931-CL002, DK-R-004, BR-CL-19, BR-CL-20
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReasonCode/
   */
  allowanceChargeReasonCode?: string;
  /**
   * BT-139, BT-144 Line level allowance or charge reason.
   *
   * The reason for the line level allowance or charge, expressed as text.
   *
   * @cardinality 0..1
   * @rules BR-42, BR-44, BR-CO-07, BR-CO-08, DK-R-004
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-AllowanceChargeReason/
   */
  allowanceChargeReason?: string;
  /**
   * BT-138, BT-143 Line level allowance or charge percentage.
   *
   * The percentage that may be used, in conjunction with the line level allowance base amount, to
   * calculate the line level allowance or charge amount.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R042
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-MultiplierFactorNumeric/
   */
  multiplierFactorNumeric?: string;
  /**
   * BT-136, BT-141 Line level allowance or charge amount.
   *
   * The amount of an allowance or a charge, without VAT. Must be rounded to maximum 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-41, BR-43, BR-CL-03, PEPPOL-EN16931-R040, BR-DEC-24, BR-DEC-27, UBL-DT-01
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-Amount/
   */
  amount?: UncheckedAmount;
  /**
   * BT-137, BT-142 Line level allowance or charge base amount.
   *
   * The base amount that may be used, in conjunction with the line level allowance or charge
   * percentage, to calculate the line level allowance or charge amount. Must be rounded to maximum
   * 2 decimals
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R041, BR-DEC-25, BR-DEC-28, UBL-DT-01, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: UncheckedAmount;
}

/**
 * BG-31 ITEM INFORMATION.
 *
 * A group of business terms providing information about the goods and services invoiced.
 *
 * Parser output for {@link Item}: every property is optional and codes are plain strings, because
 * nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R168
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/
 */
export interface UncheckedItem {
  /**
   * BT-154 Item description.
   *
   * A description for an item.The item description allows for describing the item and its features
   * in more detail than the Item name.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Description/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Description/
   */
  description?: string;
  /**
   * BT-153 Item name.
   *
   * A name for an item.
   *
   * @cardinality 1..1
   * @rules BR-25, PEPPOL-EN16931-R176, PEPPOL-EN16931-R248
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cbc-Name/
   */
  name?: string;
  /**
   * BUYERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
   */
  buyersItemIdentification?: UncheckedBuyersItemIdentification;
  /**
   * SELLERS ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
   */
  sellersItemIdentification?: UncheckedSellersItemIdentification;
  /**
   * STANDARD ITEM IDENTIFICATION.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
   */
  standardItemIdentification?: UncheckedStandardItemIdentification;
  /**
   * ORIGIN COUNTRY.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
   */
  originCountry?: UncheckedOriginCountry;
  /**
   * COMMODITY CLASSIFICATION.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
   */
  commodityClassification?: UncheckedCommodityClassification[];
  /**
   * BG-30 LINE VAT INFORMATION.
   *
   * A group of business terms providing information about the VAT applicable for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
   */
  classifiedTaxCategory?: UncheckedClassifiedTaxCategory;
  /**
   * BG-32 ITEM ATTRIBUTES.
   *
   * A group of business terms providing information about properties of the goods and services
   * invoiced.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
   */
  additionalItemProperty?: UncheckedAdditionalItemProperty[];
}

/**
 * BUYERS ITEM IDENTIFICATION.
 *
 * Parser output for {@link BuyersItemIdentification}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/
 */
export interface UncheckedBuyersItemIdentification {
  /**
   * BT-156 Item Buyer's identifier.
   *
   * An identifier, assigned by the Buyer, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-BuyersItemIdentification/cbc-ID/
   */
  id?: string;
}

/**
 * SELLERS ITEM IDENTIFICATION.
 *
 * Parser output for {@link SellersItemIdentification}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/
 */
export interface UncheckedSellersItemIdentification {
  /**
   * BT-155 Item Seller's identifier.
   *
   * An identifier, assigned by the Seller, for the item.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-SellersItemIdentification/cbc-ID/
   */
  id?: string;
}

/**
 * STANDARD ITEM IDENTIFICATION.
 *
 * Parser output for {@link StandardItemIdentification}: every property is optional and codes are
 * plain strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/
 */
export interface UncheckedStandardItemIdentification {
  /**
   * BT-157 Item standard identifier.
   *
   * An item identifier based on a registered scheme.
   *
   * Attribute `schemeID` (Item standard identifier identification scheme identifier): The
   * identification scheme identifier of the Item standard identifier
   *
   * @cardinality 1..1
   * @rules BR-64, BR-CL-21
   * @codelist schemeID: ICD https://docs.peppol.eu/poacc/billing/3.0/codelist/ICD/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-StandardItemIdentification/cbc-ID/
   */
  id?: UncheckedIdentifier;
}

/**
 * ORIGIN COUNTRY.
 *
 * Parser output for {@link OriginCountry}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/
 */
export interface UncheckedOriginCountry {
  /**
   * BT-159 Item country of origin.
   *
   * The code identifying the country from which the item originates.
   *
   * @cardinality 1..1
   * @codelist ISO3166 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO3166/
   * @rules BR-CL-15, PEPPOL-EN16931-R175, PEPPOL-EN16931-R247
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-OriginCountry/cbc-IdentificationCode/
   */
  identificationCode?: string;
}

/**
 * COMMODITY CLASSIFICATION.
 *
 * Parser output for {@link CommodityClassification}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/
 */
export interface UncheckedCommodityClassification {
  /**
   * BT-158 Item classification identifier.
   *
   * A code for classifying the item by its type or nature.
   *
   * Attribute `listID` (Item classification identifier identification scheme identifier): The
   * identification scheme identifier of the Item classification identifier
   *
   * Attribute `listVersionID` (Item classification identifier version identification scheme
   * identifier): The identification scheme version identifier of the Item classification identifier
   *
   * @cardinality 1..1
   * @rules BR-65, PEPPOL-EN16931-R174, PEPPOL-EN16931-R246
   * @codelist listID: UNCL7143 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL7143/
   * @rules listID: BR-CL-13
   * @rules listVersionID: DK-R-003
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-CommodityClassification/cbc-ItemClassificationCode/
   */
  itemClassificationCode?: UncheckedClassificationCode;
}

/**
 * BG-30 LINE VAT INFORMATION.
 *
 * A group of business terms providing information about the VAT applicable for the goods and
 * services invoiced on the Invoice line.
 *
 * Parser output for {@link ClassifiedTaxCategory}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R170, PEPPOL-EN16931-R242
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/
 */
export interface UncheckedClassifiedTaxCategory {
  /**
   * BT-151 Invoiced item VAT category code.
   *
   * The VAT category code for the invoiced item.
   *
   * @cardinality 1..1
   * @codelist UNCL5305 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/
   * @rules BR-CO-04, BR-O-12, BR-CL-18, PEPPOL-EN16931-R173, PEPPOL-EN16931-R245
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-ID/
   */
  id?: string;
  /**
   * BT-152 Invoiced item VAT rate.
   *
   * The VAT rate, represented as percentage that applies to the invoiced item.
   *
   * @cardinality 0..1
   * @rules BR-S-05, BR-Z-05, BR-E-05, BR-AE-05, BR-IC-05, BR-G-05, BR-O-05, SE-R-006
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cbc-Percent/
   */
  percent?: string;
  /**
   * TAX SCHEME.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R171, PEPPOL-EN16931-R243
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-ClassifiedTaxCategory/cac-TaxScheme/
   */
  taxScheme?: UncheckedTaxScheme;
}

/**
 * BG-32 ITEM ATTRIBUTES.
 *
 * A group of business terms providing information about properties of the goods and services
 * invoiced.
 *
 * Parser output for {@link AdditionalItemProperty}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/
 */
export interface UncheckedAdditionalItemProperty {
  /**
   * BT-160 Item attribute name.
   *
   * The name of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Name/
   */
  name?: string;
  /**
   * BT-161 Item attribute value.
   *
   * The value of the attribute or property of the item.
   *
   * @cardinality 1..1
   * @rules BR-54, PEPPOL-EN16931-R169, PEPPOL-EN16931-R241
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Item/cac-AdditionalItemProperty/cbc-Value/
   */
  value?: string;
}

/**
 * BG-29 PRICE DETAILS.
 *
 * A group of business terms providing information about the price applied for the goods and
 * services invoiced on the Invoice line.
 *
 * Parser output for {@link Price}: every property is optional and codes are plain strings, because
 * nothing has been validated yet.
 *
 * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/
 */
export interface UncheckedPrice {
  /**
   * BT-146 Item net price.
   *
   * The price of an item, exclusive of VAT, after subtracting item price discount. The Item net
   * price has to be equal with the Item gross price less the Item price discount, if they are both
   * provided. Item price can not be negative.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-26, BR-27, BR-CL-03, PEPPOL-EN16931-R046
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-PriceAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-PriceAmount/
   */
  priceAmount?: UncheckedAmount;
  /**
   * BT-149 Item price base quantity.
   *
   * The number of item units to which the price applies.
   *
   * Attribute `unitCode` (Item price base quantity unit of measure code): The unit of measure that
   * applies to the Item price base quantity, must be the same as the unit code of the
   * Invoiced/credited quantity. Codes for unit of packaging from UNECE Recommendation No. 21 can be
   * used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation 20,
   * Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21 shall
   * be used. To avoid duplication with existing code values in UNECE Recommendation No. 20, each
   * code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R121, BR-CL-23
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: PEPPOL-EN16931-R130
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cbc-BaseQuantity/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cbc-BaseQuantity/
   */
  baseQuantity?: UncheckedBaseQuantity;
  /**
   * ALLOWANCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
   */
  allowanceCharge?: UncheckedPriceAllowanceCharge;
}

/**
 * ALLOWANCE.
 *
 * Parser output for {@link PriceAllowanceCharge}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/
 */
export interface UncheckedPriceAllowanceCharge {
  /**
   * `cbc:ChargeIndicator`.
   *
   * Mandatory element. Value must be “false”
   *
   * @cardinality 1..1
   * @fixed false
   * @rules PEPPOL-EN16931-R044
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-ChargeIndicator/
   */
  chargeIndicator?: string;
  /**
   * BT-147 Item price discount.
   *
   * The total discount subtracted from the Item gross price to calculate the Item net price.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051, BR-CL-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-Amount/
   */
  amount?: UncheckedAmount;
  /**
   * BT-148 Item gross price.
   *
   * The unit price, exclusive of VAT, before subtracting Item price discount, can not be negative
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 0..1
   * @rules BR-28, BR-CL-03
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-CreditNoteLine/cac-Price/cac-AllowanceCharge/cbc-BaseAmount/
   */
  baseAmount?: UncheckedAmount;
}
