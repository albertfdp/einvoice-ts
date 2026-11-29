// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-model.ts — do not edit.
// The invoice document and the interfaces only it uses.
// Licence: business terms and descriptions of EN 16931-1 (© CEN) as reproduced in Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

import type { InvoiceTypeCode } from '../codelists/invoice-type';
import type {
  AccountingCustomerParty,
  AccountingCustomerPartyInput,
  AccountingSupplierParty,
  AccountingSupplierPartyInput,
  AdditionalDocumentReference,
  AdditionalDocumentReferenceInput,
  AllowanceCharge,
  AllowanceChargeInput,
  Amount,
  AmountInput,
  BillingReference,
  BillingReferenceInput,
  CardAccount,
  CardAccountInput,
  ContractDocumentReference,
  ContractDocumentReferenceInput,
  Delivery,
  DeliveryInput,
  DespatchDocumentReference,
  DespatchDocumentReferenceInput,
  DocumentReference,
  DocumentReferenceInput,
  InvoicePeriod,
  InvoicePeriodInput,
  Item,
  ItemInput,
  LegalMonetaryTotal,
  LegalMonetaryTotalInput,
  LineAllowanceCharge,
  LineAllowanceChargeInput,
  LinePeriod,
  LinePeriodInput,
  OrderLineReference,
  OrderLineReferenceInput,
  OrderReference,
  OrderReferenceInput,
  OriginatorDocumentReference,
  OriginatorDocumentReferenceInput,
  PayeeFinancialAccount,
  PayeeFinancialAccountInput,
  PayeeParty,
  PayeePartyInput,
  PaymentMandate,
  PaymentMandateInput,
  PaymentMeansCode,
  PaymentMeansCodeInput,
  PaymentTerms,
  PaymentTermsInput,
  Price,
  PriceInput,
  Quantity,
  QuantityInput,
  ReceiptDocumentReference,
  ReceiptDocumentReferenceInput,
  TaxRepresentativeParty,
  TaxRepresentativePartyInput,
  TaxTotal,
  TaxTotalInput,
  UncheckedAccountingCustomerParty,
  UncheckedAccountingSupplierParty,
  UncheckedAdditionalDocumentReference,
  UncheckedAllowanceCharge,
  UncheckedAmount,
  UncheckedBillingReference,
  UncheckedCardAccount,
  UncheckedContractDocumentReference,
  UncheckedDelivery,
  UncheckedDespatchDocumentReference,
  UncheckedDocumentReference,
  UncheckedInvoicePeriod,
  UncheckedItem,
  UncheckedLegalMonetaryTotal,
  UncheckedLineAllowanceCharge,
  UncheckedLinePeriod,
  UncheckedOrderLineReference,
  UncheckedOrderReference,
  UncheckedOriginatorDocumentReference,
  UncheckedPayeeFinancialAccount,
  UncheckedPayeeParty,
  UncheckedPaymentMandate,
  UncheckedPaymentMeansCode,
  UncheckedPaymentTerms,
  UncheckedPrice,
  UncheckedQuantity,
  UncheckedReceiptDocumentReference,
  UncheckedTaxRepresentativeParty,
  UncheckedTaxTotal,
} from './common.types.generated';

// ---- Canonical model (validated documents) ----

/**
 * PEPPOL BIS Invoice 3.0 (`ubl:Invoice`).
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/
 */
export interface Invoice {
  /** Discriminant of the document union: always `Invoice`. */
  kind: 'Invoice';
  /**
   * BT-24 Specification identifier.
   *
   * An identification of the specification containing the total set of rules regarding semantic
   * content, cardinalities and business rules to which the data contained in the instance document
   * conforms.
   *
   * @cardinality 1..1
   * @default urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0
   * @rules PEPPOL-EN16931-R004, BR-01, PEPPOL-EN16931-R273
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/
   */
  customizationId: string;
  /**
   * BT-23 Business process type.
   *
   * Identifies the business process context in which the transaction appears, to enable the Buyer
   * to process the Invoice in an appropriate way.
   *
   * @cardinality 1..1
   * @default urn:fdc:peppol.eu:2017:poacc:billing:01:1.0
   * @rules PEPPOL-EN16931-R001, PEPPOL-EN16931-R007, PEPPOL-EN16931-R276
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ProfileID/
   */
  profileId: string;
  /**
   * BT-1 Invoice number.
   *
   * A unique identification of the Invoice. The sequential number required in Article 226(2) of the
   * directive 2006/112/EC [2], to uniquely identify the Invoice within the business context,
   * time-frame, operating systems and records of the Seller. No identification scheme is to be
   * used.
   *
   * @cardinality 1..1
   * @rules BR-02
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ID/
   */
  id: string;
  /**
   * BT-2 Invoice issue date.
   *
   * The date when the Invoice was issued. Format "YYYY-MM-DD"
   *
   * @cardinality 1..1
   * @rules BR-03, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-IssueDate/
   */
  issueDate: string;
  /**
   * BT-9 Payment due date.
   *
   * The date when the payment is due.Format "YYYY-MM-DD". In case the Amount due for payment
   * (BT-115) is positive, either the Payment due date (BT-9) or the Payment terms (BT-20) shall be
   * present.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DueDate/
   */
  dueDate?: string;
  /**
   * BT-3 Invoice type code.
   *
   * A code specifying the functional type of the Invoice.
   *
   * @cardinality 1..1
   * @codelist UNCL1001-inv https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
   * @rules BR-04, BR-CL-01, PEPPOL-EN16931-P0100, DE-R-017, PEPPOL-EN16931-R275
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-InvoiceTypeCode/
   */
  invoiceTypeCode: InvoiceTypeCode;
  /**
   * BT-22 Invoice note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice as a
   * whole.Such as the reason for any correction or assignment note in case the invoice has been
   * factored. The element is not repeatable, except when both the Buyer and Seller are German, in
   * which case the element can be repeated to meet specific legal requirements.
   *
   * @cardinality 0..n (UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it)
   * @rules PEPPOL-EN16931-R002, BR-CL-08
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-Note/
   */
  note?: string[];
  /**
   * BT-7 Value added tax point date.
   *
   * The date when the VAT becomes accountable for the Seller and for the Buyer in so far as that
   * date can be determined and differs from the date of issue of the invoice, according to the VAT
   * directive.This element is required if the Value added tax point date is different from the
   * Invoice issue date.
   *
   * @cardinality 0..1
   * @rules BR-CO-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxPointDate/
   */
  taxPointDate?: string;
  /**
   * BT-5 Invoice currency code.
   *
   * The currency in which all Invoice amounts are given, except for the Total VAT amount in
   * accounting currency. Only one currency shall be used in the Invoice, except for the VAT
   * accounting currency code (BT-6) and the invoice total VAT amount in accounting currency
   * (BT-111).
   *
   * @cardinality 1..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-05, BR-CL-04, PEPPOL-EN16931-R274
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DocumentCurrencyCode/
   */
  documentCurrencyCode: string;
  /**
   * BT-6 VAT accounting currency code.
   *
   * The currency used for VAT accounting and reporting purposes as accepted or required in the
   * country of the Seller. Shall be used in combination with the Invoice total VAT amount in
   * accounting currency (BT-111), when the VAT accounting currency code differs from the Invoice
   * currency code.
   *
   * @cardinality 0..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-CL-05, PEPPOL-EN16931-R005, PEPPOL-EN16931-R055
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxCurrencyCode/
   */
  taxCurrencyCode?: string;
  /**
   * BT-19 Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BT-10 Buyer reference.
   *
   * An identifier assigned by the Buyer used for internal routing purposes. An invoice must have
   * buyer reference or purchase order reference (BT-13).
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R003, DE-R-015
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-BuyerReference/
   */
  buyerReference?: string;
  /**
   * BG-14 DELIVERY OR INVOICE PERIOD.
   *
   * A group of business terms providing information on the invoice period. Also called delivery
   * period. If the group is used, the invoiceing period start date and/or end date must be used.
   *
   * @cardinality 0..1
   * @rules BR-IC-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
   */
  invoicePeriod?: InvoicePeriod;
  /**
   * ORDER AND SALES ORDER REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
   */
  orderReference?: OrderReference;
  /**
   * BG-3 PRECEDING INVOICE REFERENCE.
   *
   * A group of business terms providing information on one or more preceding Invoices.
   *
   * @cardinality 0..n
   * @rules DE-R-026
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
   */
  billingReference?: BillingReference[];
  /**
   * DESPATCH ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
   */
  despatchDocumentReference?: DespatchDocumentReference;
  /**
   * RECEIPT ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
   */
  receiptDocumentReference?: ReceiptDocumentReference;
  /**
   * TENDER OR LOT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
   */
  originatorDocumentReference?: OriginatorDocumentReference;
  /**
   * CONTRACT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
   */
  contractDocumentReference?: ContractDocumentReference;
  /**
   * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
   *
   * A group of business terms providing information about additional supporting documents
   * substantiating the claims made in the Invoice. The additional supporting documents can be used
   * for both referencing a document number which is expected to be known by the receiver, an
   * external document (referenced by a URL) or as an embedded document, Base64 encoded (such as a
   * time report).
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R080, DE-R-022
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
   */
  additionalDocumentReference?: AdditionalDocumentReference[];
  /**
   * PROJECT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
   */
  projectReference?: ProjectReference;
  /**
   * BG-4 SELLER.
   *
   * A group of business terms providing information about the Seller.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
   */
  accountingSupplierParty: AccountingSupplierParty;
  /**
   * BG-7 BUYER.
   *
   * A group of business terms providing information about the Buyer.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
   */
  accountingCustomerParty: AccountingCustomerParty;
  /**
   * BG-10 PAYEE.
   *
   * A group of business terms providing information about the Payee, i.e. the role that receives
   * the payment. Shall be used when the Payee is different from the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
   */
  payeeParty?: PayeeParty;
  /**
   * BG-11 SELLER TAX REPRESENTATIVE PARTY.
   *
   * A group of business terms providing information about the Seller's tax representative.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
   */
  taxRepresentativeParty?: TaxRepresentativeParty;
  /**
   * BG-13 DELIVERY INFORMATION.
   *
   * A group of business terms providing information about where and when the goods and services
   * invoiced are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
   */
  delivery?: Delivery;
  /**
   * BG-16 PAYMENT INSTRUCTIONS.
   *
   * A group of business terms providing information about the payment.
   *
   * @cardinality 0..n
   * @rules DE-R-001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
   */
  paymentMeans?: InvoicePaymentMeans[];
  /**
   * PAYMENT TERMS.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
   */
  paymentTerms?: PaymentTerms;
  /**
   * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
   *
   * A group of business terms providing information about allowances applicable to the Invoice as a
   * whole. A group of business terms providing information about charges and taxes other than VAT,
   * applicable to the Invoice as a whole.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
   */
  allowanceCharge?: AllowanceCharge[];
  /**
   * TAX TOTAL.
   *
   * When tax currency code is provided, two instances of the tax total must be present, but only
   * one with tax subtotal.
   *
   * @cardinality 1..2
   * @rules PEPPOL-EN16931-R054
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
   */
  taxTotal: TaxTotal[];
  /**
   * BG-22 DOCUMENT TOTALS.
   *
   * A group of business terms providing the monetary totals for the Invoice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
   */
  legalMonetaryTotal: LegalMonetaryTotal;
  /**
   * BG-25 INVOICE LINE.
   *
   * A group of business terms providing information on individual Invoice lines.
   *
   * @cardinality 1..n
   * @rules BR-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
   */
  invoiceLine: InvoiceLine[];
}

/**
 * PROJECT REFERENCE.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
 */
export interface ProjectReference {
  /**
   * BT-11 Project reference.
   *
   * The identification of the project the invoice refers to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/cbc-ID/
   */
  id: string;
}

/**
 * BG-16 PAYMENT INSTRUCTIONS.
 *
 * A group of business terms providing information about the payment.
 *
 * @rules DE-R-001
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
 */
export interface InvoicePaymentMeans {
  /**
   * BT-81 Payment means type code.
   *
   * The means, expressed as code, for how a payment is expected to be or has been settled.
   *
   * Attribute `name` (BT-82 Payment means text): The means, expressed as text, for how a payment is
   * expected to be or has been settled.
   *
   * @cardinality 1..1
   * @codelist UNCL4461 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
   * @rules BR-49, BR-CL-16, DE-R-020
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentMeansCode/
   */
  paymentMeansCode: PaymentMeansCode;
  /**
   * BT-83 Remittance information.
   *
   * A textual value used to establish a link between the payment and the Invoice, issued by the
   * Seller. Used for creditor's critical reconciliation information. This information element helps
   * the Seller to assign an incoming payment to the relevant payment process.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentID/
   */
  paymentId?: string;
  /**
   * BG-18 PAYMENT CARD INFORMATION.
   *
   * A group of business terms providing information about card used for payment contemporaneous
   * with invoice issuance.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
   */
  cardAccount?: CardAccount;
  /**
   * BG-17 CREDIT TRANSFER.
   *
   * A group of business terms to specify credit transfer payments.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
   */
  payeeFinancialAccount?: PayeeFinancialAccount;
  /**
   * BG-19 DIRECT DEBIT.
   *
   * A group of business terms to specify a direct debit.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
   */
  paymentMandate?: PaymentMandate;
}

/**
 * BG-25 INVOICE LINE.
 *
 * A group of business terms providing information on individual Invoice lines.
 *
 * @rules BR-16
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
 */
export interface InvoiceLine {
  /**
   * BT-126 Invoice line identifier.
   *
   * A unique identifier for the individual line within the Invoice.
   *
   * @cardinality 1..1
   * @rules BR-21
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-ID/
   */
  id: string;
  /**
   * BT-127 Invoice line note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-Note/
   */
  note?: string;
  /**
   * BT-129 Invoiced quantity.
   *
   * The quantity of items (goods or services) that is charged in the Invoice line.
   *
   * Attribute `unitCode` (BT-130 Invoiced quantity unit of measure): The unit of measure that
   * applies to the invoiced quantity. Codes for unit of packaging from UNECE Recommendation No. 21
   * can be used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation
   * 20, Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21
   * shall be used. To avoid duplication with existing code values in UNECE Recommendation No. 20,
   * each code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 1..1
   * @rules BR-22, BR-CL-23, PEPPOL-EN16931-R250
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: BR-23
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-InvoicedQuantity/
   */
  invoicedQuantity: Quantity;
  /**
   * BT-131 Invoice line net amount.
   *
   * The total amount of the Invoice line. The amount is “net” without VAT, i.e. inclusive of line
   * level allowances and charges as well as other relevant taxes. Must be rounded to maximum 2
   * decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-24, PEPPOL-EN16931-R120, BR-DEC-23, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R251
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-LineExtensionAmount/
   */
  lineExtensionAmount: Amount;
  /**
   * BT-133 Invoice line Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BG-26 INVOICE LINE PERIOD.
   *
   * A group of business terms providing information about the period relevant for the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
   */
  invoicePeriod?: LinePeriod;
  /**
   * ORDER LINE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
   */
  orderLineReference?: OrderLineReference;
  /**
   * LINE OBJECT IDENTIFIER.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
   */
  documentReference?: DocumentReference;
  /**
   * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
   *
   * A group of business terms providing information about allowances or charges applicable to the
   * individual Invoice line.
   *
   * @cardinality 0..n
   * @rules BR-CO-23, BR-CO-24
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
   */
  allowanceCharge?: LineAllowanceCharge[];
  /**
   * BG-31 ITEM INFORMATION.
   *
   * A group of business terms providing information about the goods and services invoiced.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R168
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
   */
  item: Item;
  /**
   * BG-29 PRICE DETAILS.
   *
   * A group of business terms providing information about the price applied for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
   */
  price: Price;
}

// ---- Builder input ----

/**
 * PEPPOL BIS Invoice 3.0 (`ubl:Invoice`).
 *
 * Builder input for {@link Invoice}: decimals may be numbers; `currencyId` and defaultable elements
 * (those with a default or fixed value) are optional; leaves whose attributes are all optional
 * accept a plain string. The amounts the builder computes are optional as well; each one says how
 * it is computed when omitted.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/
 */
export interface InvoiceInput {
  /**
   * BT-24 Specification identifier.
   *
   * An identification of the specification containing the total set of rules regarding semantic
   * content, cardinalities and business rules to which the data contained in the instance document
   * conforms.
   *
   * @cardinality 1..1
   * @default urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0
   * @rules PEPPOL-EN16931-R004, BR-01, PEPPOL-EN16931-R273
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/
   */
  customizationId?: string;
  /**
   * BT-23 Business process type.
   *
   * Identifies the business process context in which the transaction appears, to enable the Buyer
   * to process the Invoice in an appropriate way.
   *
   * @cardinality 1..1
   * @default urn:fdc:peppol.eu:2017:poacc:billing:01:1.0
   * @rules PEPPOL-EN16931-R001, PEPPOL-EN16931-R007, PEPPOL-EN16931-R276
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ProfileID/
   */
  profileId?: string;
  /**
   * BT-1 Invoice number.
   *
   * A unique identification of the Invoice. The sequential number required in Article 226(2) of the
   * directive 2006/112/EC [2], to uniquely identify the Invoice within the business context,
   * time-frame, operating systems and records of the Seller. No identification scheme is to be
   * used.
   *
   * @cardinality 1..1
   * @rules BR-02
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ID/
   */
  id: string;
  /**
   * BT-2 Invoice issue date.
   *
   * The date when the Invoice was issued. Format "YYYY-MM-DD"
   *
   * @cardinality 1..1
   * @rules BR-03, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-IssueDate/
   */
  issueDate: string;
  /**
   * BT-9 Payment due date.
   *
   * The date when the payment is due.Format "YYYY-MM-DD". In case the Amount due for payment
   * (BT-115) is positive, either the Payment due date (BT-9) or the Payment terms (BT-20) shall be
   * present.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DueDate/
   */
  dueDate?: string;
  /**
   * BT-3 Invoice type code.
   *
   * A code specifying the functional type of the Invoice.
   *
   * @cardinality 1..1
   * @codelist UNCL1001-inv https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
   * @rules BR-04, BR-CL-01, PEPPOL-EN16931-P0100, DE-R-017, PEPPOL-EN16931-R275
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-InvoiceTypeCode/
   */
  invoiceTypeCode: InvoiceTypeCode;
  /**
   * BT-22 Invoice note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice as a
   * whole.Such as the reason for any correction or assignment note in case the invoice has been
   * factored. The element is not repeatable, except when both the Buyer and Seller are German, in
   * which case the element can be repeated to meet specific legal requirements.
   *
   * @cardinality 0..n (UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it)
   * @rules PEPPOL-EN16931-R002, BR-CL-08
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-Note/
   */
  note?: string[];
  /**
   * BT-7 Value added tax point date.
   *
   * The date when the VAT becomes accountable for the Seller and for the Buyer in so far as that
   * date can be determined and differs from the date of issue of the invoice, according to the VAT
   * directive.This element is required if the Value added tax point date is different from the
   * Invoice issue date.
   *
   * @cardinality 0..1
   * @rules BR-CO-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxPointDate/
   */
  taxPointDate?: string;
  /**
   * BT-5 Invoice currency code.
   *
   * The currency in which all Invoice amounts are given, except for the Total VAT amount in
   * accounting currency. Only one currency shall be used in the Invoice, except for the VAT
   * accounting currency code (BT-6) and the invoice total VAT amount in accounting currency
   * (BT-111).
   *
   * @cardinality 1..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-05, BR-CL-04, PEPPOL-EN16931-R274
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DocumentCurrencyCode/
   */
  documentCurrencyCode: string;
  /**
   * BT-6 VAT accounting currency code.
   *
   * The currency used for VAT accounting and reporting purposes as accepted or required in the
   * country of the Seller. Shall be used in combination with the Invoice total VAT amount in
   * accounting currency (BT-111), when the VAT accounting currency code differs from the Invoice
   * currency code.
   *
   * @cardinality 0..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-CL-05, PEPPOL-EN16931-R005, PEPPOL-EN16931-R055
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxCurrencyCode/
   */
  taxCurrencyCode?: string;
  /**
   * BT-19 Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BT-10 Buyer reference.
   *
   * An identifier assigned by the Buyer used for internal routing purposes. An invoice must have
   * buyer reference or purchase order reference (BT-13).
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R003, DE-R-015
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-BuyerReference/
   */
  buyerReference?: string;
  /**
   * BG-14 DELIVERY OR INVOICE PERIOD.
   *
   * A group of business terms providing information on the invoice period. Also called delivery
   * period. If the group is used, the invoiceing period start date and/or end date must be used.
   *
   * @cardinality 0..1
   * @rules BR-IC-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
   */
  invoicePeriod?: InvoicePeriodInput;
  /**
   * ORDER AND SALES ORDER REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
   */
  orderReference?: OrderReferenceInput;
  /**
   * BG-3 PRECEDING INVOICE REFERENCE.
   *
   * A group of business terms providing information on one or more preceding Invoices.
   *
   * @cardinality 0..n
   * @rules DE-R-026
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
   */
  billingReference?: BillingReferenceInput[];
  /**
   * DESPATCH ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
   */
  despatchDocumentReference?: DespatchDocumentReferenceInput;
  /**
   * RECEIPT ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
   */
  receiptDocumentReference?: ReceiptDocumentReferenceInput;
  /**
   * TENDER OR LOT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
   */
  originatorDocumentReference?: OriginatorDocumentReferenceInput;
  /**
   * CONTRACT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
   */
  contractDocumentReference?: ContractDocumentReferenceInput;
  /**
   * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
   *
   * A group of business terms providing information about additional supporting documents
   * substantiating the claims made in the Invoice. The additional supporting documents can be used
   * for both referencing a document number which is expected to be known by the receiver, an
   * external document (referenced by a URL) or as an embedded document, Base64 encoded (such as a
   * time report).
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R080, DE-R-022
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
   */
  additionalDocumentReference?: AdditionalDocumentReferenceInput[];
  /**
   * PROJECT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
   */
  projectReference?: ProjectReferenceInput;
  /**
   * BG-4 SELLER.
   *
   * A group of business terms providing information about the Seller.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
   */
  accountingSupplierParty: AccountingSupplierPartyInput;
  /**
   * BG-7 BUYER.
   *
   * A group of business terms providing information about the Buyer.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
   */
  accountingCustomerParty: AccountingCustomerPartyInput;
  /**
   * BG-10 PAYEE.
   *
   * A group of business terms providing information about the Payee, i.e. the role that receives
   * the payment. Shall be used when the Payee is different from the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
   */
  payeeParty?: PayeePartyInput;
  /**
   * BG-11 SELLER TAX REPRESENTATIVE PARTY.
   *
   * A group of business terms providing information about the Seller's tax representative.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
   */
  taxRepresentativeParty?: TaxRepresentativePartyInput;
  /**
   * BG-13 DELIVERY INFORMATION.
   *
   * A group of business terms providing information about where and when the goods and services
   * invoiced are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
   */
  delivery?: DeliveryInput;
  /**
   * BG-16 PAYMENT INSTRUCTIONS.
   *
   * A group of business terms providing information about the payment.
   *
   * @cardinality 0..n
   * @rules DE-R-001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
   */
  paymentMeans?: InvoicePaymentMeansInput[];
  /**
   * PAYMENT TERMS.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
   */
  paymentTerms?: PaymentTermsInput;
  /**
   * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
   *
   * A group of business terms providing information about allowances applicable to the Invoice as a
   * whole. A group of business terms providing information about charges and taxes other than VAT,
   * applicable to the Invoice as a whole.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
   */
  allowanceCharge?: AllowanceChargeInput[];
  /**
   * TAX TOTAL.
   *
   * When tax currency code is provided, two instances of the tax total must be present, but only
   * one with tax subtotal.
   *
   * Optional in the builder input: when omitted or empty, the builder adds the VAT total (BT-110)
   * with a VAT breakdown line (BG-23) for every VAT category and rate the lines and the document
   * level allowances and charges use. A later tax total, such as the one stating the VAT total in
   * the tax currency (BT-111), is never computed: `createInvoice` and `createCreditNote` throw a
   * `TypeError` when it omits its tax amount or one of its VAT breakdown lines omits its taxable or
   * tax amount.
   *
   * @cardinality 1..2
   * @rules PEPPOL-EN16931-R054
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
   */
  taxTotal?: TaxTotalInput[];
  /**
   * BG-22 DOCUMENT TOTALS.
   *
   * A group of business terms providing the monetary totals for the Invoice.
   *
   * Optional in the builder input: when omitted, the builder computes the document totals from the
   * lines, the document level allowances and charges and the VAT total (BR-CO-10 to BR-CO-16),
   * stating BT-107 only when there are document level allowances, BT-108 only when there are
   * document level charges.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
   */
  legalMonetaryTotal?: LegalMonetaryTotalInput;
  /**
   * BG-25 INVOICE LINE.
   *
   * A group of business terms providing information on individual Invoice lines.
   *
   * @cardinality 1..n
   * @rules BR-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
   */
  invoiceLine: InvoiceLineInput[];
}

/**
 * PROJECT REFERENCE.
 *
 * Builder input for {@link ProjectReference}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
 */
export interface ProjectReferenceInput {
  /**
   * BT-11 Project reference.
   *
   * The identification of the project the invoice refers to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/cbc-ID/
   */
  id: string;
}

/**
 * BG-16 PAYMENT INSTRUCTIONS.
 *
 * A group of business terms providing information about the payment.
 *
 * Builder input for {@link InvoicePaymentMeans}: decimals may be numbers; `currencyId` and
 * defaultable elements (those with a default or fixed value) are optional; leaves whose attributes
 * are all optional accept a plain string.
 *
 * @rules DE-R-001
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
 */
export interface InvoicePaymentMeansInput {
  /**
   * BT-81 Payment means type code.
   *
   * The means, expressed as code, for how a payment is expected to be or has been settled.
   *
   * Attribute `name` (BT-82 Payment means text): The means, expressed as text, for how a payment is
   * expected to be or has been settled.
   *
   * @cardinality 1..1
   * @codelist UNCL4461 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
   * @rules BR-49, BR-CL-16, DE-R-020
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentMeansCode/
   */
  paymentMeansCode: string | PaymentMeansCodeInput;
  /**
   * BT-83 Remittance information.
   *
   * A textual value used to establish a link between the payment and the Invoice, issued by the
   * Seller. Used for creditor's critical reconciliation information. This information element helps
   * the Seller to assign an incoming payment to the relevant payment process.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentID/
   */
  paymentId?: string;
  /**
   * BG-18 PAYMENT CARD INFORMATION.
   *
   * A group of business terms providing information about card used for payment contemporaneous
   * with invoice issuance.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
   */
  cardAccount?: CardAccountInput;
  /**
   * BG-17 CREDIT TRANSFER.
   *
   * A group of business terms to specify credit transfer payments.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
   */
  payeeFinancialAccount?: PayeeFinancialAccountInput;
  /**
   * BG-19 DIRECT DEBIT.
   *
   * A group of business terms to specify a direct debit.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
   */
  paymentMandate?: PaymentMandateInput;
}

/**
 * BG-25 INVOICE LINE.
 *
 * A group of business terms providing information on individual Invoice lines.
 *
 * Builder input for {@link InvoiceLine}: decimals may be numbers; `currencyId` and defaultable
 * elements (those with a default or fixed value) are optional; leaves whose attributes are all
 * optional accept a plain string. The amounts the builder computes are optional as well; each one
 * says how it is computed when omitted.
 *
 * @rules BR-16
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
 */
export interface InvoiceLineInput {
  /**
   * BT-126 Invoice line identifier.
   *
   * A unique identifier for the individual line within the Invoice.
   *
   * @cardinality 1..1
   * @rules BR-21
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-ID/
   */
  id: string;
  /**
   * BT-127 Invoice line note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-Note/
   */
  note?: string;
  /**
   * BT-129 Invoiced quantity.
   *
   * The quantity of items (goods or services) that is charged in the Invoice line.
   *
   * Attribute `unitCode` (BT-130 Invoiced quantity unit of measure): The unit of measure that
   * applies to the invoiced quantity. Codes for unit of packaging from UNECE Recommendation No. 21
   * can be used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation
   * 20, Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21
   * shall be used. To avoid duplication with existing code values in UNECE Recommendation No. 20,
   * each code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 1..1
   * @rules BR-22, BR-CL-23, PEPPOL-EN16931-R250
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: BR-23
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-InvoicedQuantity/
   */
  invoicedQuantity: QuantityInput;
  /**
   * BT-131 Invoice line net amount.
   *
   * The total amount of the Invoice line. The amount is “net” without VAT, i.e. inclusive of line
   * level allowances and charges as well as other relevant taxes. Must be rounded to maximum 2
   * decimals.
   *
   * Optional in the builder input: when omitted, the builder computes it as the quantity times the
   * price per unit (BT-129 × BT-146 / BT-149), rounded to two decimals, plus the line charges and
   * minus the line allowances (BT-141, BT-136); a price base quantity of zero throws a
   * `RangeError`.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-24, PEPPOL-EN16931-R120, BR-DEC-23, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R251
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-LineExtensionAmount/
   */
  lineExtensionAmount?: string | number | AmountInput;
  /**
   * BT-133 Invoice line Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BG-26 INVOICE LINE PERIOD.
   *
   * A group of business terms providing information about the period relevant for the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
   */
  invoicePeriod?: LinePeriodInput;
  /**
   * ORDER LINE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
   */
  orderLineReference?: OrderLineReferenceInput;
  /**
   * LINE OBJECT IDENTIFIER.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
   */
  documentReference?: DocumentReferenceInput;
  /**
   * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
   *
   * A group of business terms providing information about allowances or charges applicable to the
   * individual Invoice line.
   *
   * @cardinality 0..n
   * @rules BR-CO-23, BR-CO-24
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
   */
  allowanceCharge?: LineAllowanceChargeInput[];
  /**
   * BG-31 ITEM INFORMATION.
   *
   * A group of business terms providing information about the goods and services invoiced.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R168
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
   */
  item: ItemInput;
  /**
   * BG-29 PRICE DETAILS.
   *
   * A group of business terms providing information about the price applied for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
   */
  price: PriceInput;
}

// ---- Unchecked model (parser output) ----

/**
 * PEPPOL BIS Invoice 3.0 (`ubl:Invoice`).
 *
 * Parser output for {@link Invoice}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/
 */
export interface UncheckedInvoice {
  /** Discriminant of the document union: always `Invoice`. */
  kind: 'Invoice';
  /**
   * BT-24 Specification identifier.
   *
   * An identification of the specification containing the total set of rules regarding semantic
   * content, cardinalities and business rules to which the data contained in the instance document
   * conforms.
   *
   * @cardinality 1..1
   * @default urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0
   * @rules PEPPOL-EN16931-R004, BR-01, PEPPOL-EN16931-R273
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/
   */
  customizationId?: string;
  /**
   * BT-23 Business process type.
   *
   * Identifies the business process context in which the transaction appears, to enable the Buyer
   * to process the Invoice in an appropriate way.
   *
   * @cardinality 1..1
   * @default urn:fdc:peppol.eu:2017:poacc:billing:01:1.0
   * @rules PEPPOL-EN16931-R001, PEPPOL-EN16931-R007, PEPPOL-EN16931-R276
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ProfileID/
   */
  profileId?: string;
  /**
   * BT-1 Invoice number.
   *
   * A unique identification of the Invoice. The sequential number required in Article 226(2) of the
   * directive 2006/112/EC [2], to uniquely identify the Invoice within the business context,
   * time-frame, operating systems and records of the Seller. No identification scheme is to be
   * used.
   *
   * @cardinality 1..1
   * @rules BR-02
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ID/
   */
  id?: string;
  /**
   * BT-2 Invoice issue date.
   *
   * The date when the Invoice was issued. Format "YYYY-MM-DD"
   *
   * @cardinality 1..1
   * @rules BR-03, PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-IssueDate/
   */
  issueDate?: string;
  /**
   * BT-9 Payment due date.
   *
   * The date when the payment is due.Format "YYYY-MM-DD". In case the Amount due for payment
   * (BT-115) is positive, either the Payment due date (BT-9) or the Payment terms (BT-20) shall be
   * present.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-F001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DueDate/
   */
  dueDate?: string;
  /**
   * BT-3 Invoice type code.
   *
   * A code specifying the functional type of the Invoice.
   *
   * @cardinality 1..1
   * @codelist UNCL1001-inv https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/
   * @rules BR-04, BR-CL-01, PEPPOL-EN16931-P0100, DE-R-017, PEPPOL-EN16931-R275
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-InvoiceTypeCode/
   */
  invoiceTypeCode?: string;
  /**
   * BT-22 Invoice note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice as a
   * whole.Such as the reason for any correction or assignment note in case the invoice has been
   * factored. The element is not repeatable, except when both the Buyer and Seller are German, in
   * which case the element can be repeated to meet specific legal requirements.
   *
   * @cardinality 0..n (UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it)
   * @rules PEPPOL-EN16931-R002, BR-CL-08
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-Note/
   */
  note?: string[];
  /**
   * BT-7 Value added tax point date.
   *
   * The date when the VAT becomes accountable for the Seller and for the Buyer in so far as that
   * date can be determined and differs from the date of issue of the invoice, according to the VAT
   * directive.This element is required if the Value added tax point date is different from the
   * Invoice issue date.
   *
   * @cardinality 0..1
   * @rules BR-CO-03
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxPointDate/
   */
  taxPointDate?: string;
  /**
   * BT-5 Invoice currency code.
   *
   * The currency in which all Invoice amounts are given, except for the Total VAT amount in
   * accounting currency. Only one currency shall be used in the Invoice, except for the VAT
   * accounting currency code (BT-6) and the invoice total VAT amount in accounting currency
   * (BT-111).
   *
   * @cardinality 1..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-05, BR-CL-04, PEPPOL-EN16931-R274
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DocumentCurrencyCode/
   */
  documentCurrencyCode?: string;
  /**
   * BT-6 VAT accounting currency code.
   *
   * The currency used for VAT accounting and reporting purposes as accepted or required in the
   * country of the Seller. Shall be used in combination with the Invoice total VAT amount in
   * accounting currency (BT-111), when the VAT accounting currency code differs from the Invoice
   * currency code.
   *
   * @cardinality 0..1
   * @codelist ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules BR-CL-05, PEPPOL-EN16931-R005, PEPPOL-EN16931-R055
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-TaxCurrencyCode/
   */
  taxCurrencyCode?: string;
  /**
   * BT-19 Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BT-10 Buyer reference.
   *
   * An identifier assigned by the Buyer used for internal routing purposes. An invoice must have
   * buyer reference or purchase order reference (BT-13).
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R003, DE-R-015
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-BuyerReference/
   */
  buyerReference?: string;
  /**
   * BG-14 DELIVERY OR INVOICE PERIOD.
   *
   * A group of business terms providing information on the invoice period. Also called delivery
   * period. If the group is used, the invoiceing period start date and/or end date must be used.
   *
   * @cardinality 0..1
   * @rules BR-IC-11
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/
   */
  invoicePeriod?: UncheckedInvoicePeriod;
  /**
   * ORDER AND SALES ORDER REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OrderReference/
   */
  orderReference?: UncheckedOrderReference;
  /**
   * BG-3 PRECEDING INVOICE REFERENCE.
   *
   * A group of business terms providing information on one or more preceding Invoices.
   *
   * @cardinality 0..n
   * @rules DE-R-026
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-BillingReference/
   */
  billingReference?: UncheckedBillingReference[];
  /**
   * DESPATCH ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-DespatchDocumentReference/
   */
  despatchDocumentReference?: UncheckedDespatchDocumentReference;
  /**
   * RECEIPT ADVICE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ReceiptDocumentReference/
   */
  receiptDocumentReference?: UncheckedReceiptDocumentReference;
  /**
   * TENDER OR LOT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-OriginatorDocumentReference/
   */
  originatorDocumentReference?: UncheckedOriginatorDocumentReference;
  /**
   * CONTRACT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ContractDocumentReference/
   */
  contractDocumentReference?: UncheckedContractDocumentReference;
  /**
   * BG-24 ADDITIONAL SUPPORTING DOCUMENTS.
   *
   * A group of business terms providing information about additional supporting documents
   * substantiating the claims made in the Invoice. The additional supporting documents can be used
   * for both referencing a document number which is expected to be known by the receiver, an
   * external document (referenced by a URL) or as an embedded document, Base64 encoded (such as a
   * time report).
   *
   * @cardinality 0..n
   * @rules PEPPOL-EN16931-R080, DE-R-022
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/
   */
  additionalDocumentReference?: UncheckedAdditionalDocumentReference[];
  /**
   * PROJECT REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
   */
  projectReference?: UncheckedProjectReference;
  /**
   * BG-4 SELLER.
   *
   * A group of business terms providing information about the Seller.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/
   */
  accountingSupplierParty?: UncheckedAccountingSupplierParty;
  /**
   * BG-7 BUYER.
   *
   * A group of business terms providing information about the Buyer.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R140, PEPPOL-EN16931-R209
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/
   */
  accountingCustomerParty?: UncheckedAccountingCustomerParty;
  /**
   * BG-10 PAYEE.
   *
   * A group of business terms providing information about the Payee, i.e. the role that receives
   * the payment. Shall be used when the Payee is different from the Seller.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PayeeParty/
   */
  payeeParty?: UncheckedPayeeParty;
  /**
   * BG-11 SELLER TAX REPRESENTATIVE PARTY.
   *
   * A group of business terms providing information about the Seller's tax representative.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxRepresentativeParty/
   */
  taxRepresentativeParty?: UncheckedTaxRepresentativeParty;
  /**
   * BG-13 DELIVERY INFORMATION.
   *
   * A group of business terms providing information about where and when the goods and services
   * invoiced are delivered.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/
   */
  delivery?: UncheckedDelivery;
  /**
   * BG-16 PAYMENT INSTRUCTIONS.
   *
   * A group of business terms providing information about the payment.
   *
   * @cardinality 0..n
   * @rules DE-R-001
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
   */
  paymentMeans?: UncheckedInvoicePaymentMeans[];
  /**
   * PAYMENT TERMS.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentTerms/
   */
  paymentTerms?: UncheckedPaymentTerms;
  /**
   * BG-20, BG-21 DOCUMENT LEVEL ALLOWANCES AND CHARGES.
   *
   * A group of business terms providing information about allowances applicable to the Invoice as a
   * whole. A group of business terms providing information about charges and taxes other than VAT,
   * applicable to the Invoice as a whole.
   *
   * @cardinality 0..n
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/
   */
  allowanceCharge?: UncheckedAllowanceCharge[];
  /**
   * TAX TOTAL.
   *
   * When tax currency code is provided, two instances of the tax total must be present, but only
   * one with tax subtotal.
   *
   * @cardinality 1..2
   * @rules PEPPOL-EN16931-R054
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/
   */
  taxTotal?: UncheckedTaxTotal[];
  /**
   * BG-22 DOCUMENT TOTALS.
   *
   * A group of business terms providing the monetary totals for the Invoice.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/
   */
  legalMonetaryTotal?: UncheckedLegalMonetaryTotal;
  /**
   * BG-25 INVOICE LINE.
   *
   * A group of business terms providing information on individual Invoice lines.
   *
   * @cardinality 1..n
   * @rules BR-16
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
   */
  invoiceLine?: UncheckedInvoiceLine[];
}

/**
 * PROJECT REFERENCE.
 *
 * Parser output for {@link ProjectReference}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/
 */
export interface UncheckedProjectReference {
  /**
   * BT-11 Project reference.
   *
   * The identification of the project the invoice refers to.
   *
   * @cardinality 1..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-ProjectReference/cbc-ID/
   */
  id?: string;
}

/**
 * BG-16 PAYMENT INSTRUCTIONS.
 *
 * A group of business terms providing information about the payment.
 *
 * Parser output for {@link InvoicePaymentMeans}: every property is optional and codes are plain
 * strings, because nothing has been validated yet.
 *
 * @rules DE-R-001
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/
 */
export interface UncheckedInvoicePaymentMeans {
  /**
   * BT-81 Payment means type code.
   *
   * The means, expressed as code, for how a payment is expected to be or has been settled.
   *
   * Attribute `name` (BT-82 Payment means text): The means, expressed as text, for how a payment is
   * expected to be or has been settled.
   *
   * @cardinality 1..1
   * @codelist UNCL4461 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
   * @rules BR-49, BR-CL-16, DE-R-020
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentMeansCode/
   */
  paymentMeansCode?: UncheckedPaymentMeansCode;
  /**
   * BT-83 Remittance information.
   *
   * A textual value used to establish a link between the payment and the Invoice, issued by the
   * Seller. Used for creditor's critical reconciliation information. This information element helps
   * the Seller to assign an incoming payment to the relevant payment process.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cbc-PaymentID/
   */
  paymentId?: string;
  /**
   * BG-18 PAYMENT CARD INFORMATION.
   *
   * A group of business terms providing information about card used for payment contemporaneous
   * with invoice issuance.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-1, DE-R-025-2
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-CardAccount/
   */
  cardAccount?: UncheckedCardAccount;
  /**
   * BG-17 CREDIT TRANSFER.
   *
   * A group of business terms to specify credit transfer payments.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PayeeFinancialAccount/
   */
  payeeFinancialAccount?: UncheckedPayeeFinancialAccount;
  /**
   * BG-19 DIRECT DEBIT.
   *
   * A group of business terms to specify a direct debit.
   *
   * @cardinality 0..1
   * @rules DE-R-023-2, DE-R-024-2, DE-R-025-1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/cac-PaymentMandate/
   */
  paymentMandate?: UncheckedPaymentMandate;
}

/**
 * BG-25 INVOICE LINE.
 *
 * A group of business terms providing information on individual Invoice lines.
 *
 * Parser output for {@link InvoiceLine}: every property is optional and codes are plain strings,
 * because nothing has been validated yet.
 *
 * @rules BR-16
 * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/
 */
export interface UncheckedInvoiceLine {
  /**
   * BT-126 Invoice line identifier.
   *
   * A unique identifier for the individual line within the Invoice.
   *
   * @cardinality 1..1
   * @rules BR-21
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-ID/
   */
  id?: string;
  /**
   * BT-127 Invoice line note.
   *
   * A textual note that gives unstructured information that is relevant to the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-Note/
   */
  note?: string;
  /**
   * BT-129 Invoiced quantity.
   *
   * The quantity of items (goods or services) that is charged in the Invoice line.
   *
   * Attribute `unitCode` (BT-130 Invoiced quantity unit of measure): The unit of measure that
   * applies to the invoiced quantity. Codes for unit of packaging from UNECE Recommendation No. 21
   * can be used in accordance with the descriptions in the "Intro" section of UN/ECE Recommendation
   * 20, Revision 11 (2015): The 2 character alphanumeric code values in UNECE Recommendation 21
   * shall be used. To avoid duplication with existing code values in UNECE Recommendation No. 20,
   * each code value from UNECE Recommendation 21 shall be prefixed with an “X”, resulting in a 3
   * alphanumeric code when used as a unit of measure.
   *
   * @cardinality 1..1
   * @rules BR-22, BR-CL-23, PEPPOL-EN16931-R250
   * @codelist unitCode: UNECERec20 https://docs.peppol.eu/poacc/billing/3.0/codelist/UNECERec20/
   * @rules unitCode: BR-23
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-InvoicedQuantity/
   */
  invoicedQuantity?: UncheckedQuantity;
  /**
   * BT-131 Invoice line net amount.
   *
   * The total amount of the Invoice line. The amount is “net” without VAT, i.e. inclusive of line
   * level allowances and charges as well as other relevant taxes. Must be rounded to maximum 2
   * decimals.
   *
   * Attribute `currencyID`: Mandatory attribute. Use BT-5
   *
   * @cardinality 1..1
   * @rules BR-24, PEPPOL-EN16931-R120, BR-DEC-23, UBL-DT-01, BR-CL-03, PEPPOL-EN16931-R251
   * @codelist currencyID: ISO4217 https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/
   * @rules currencyID: PEPPOL-EN16931-CL007, PEPPOL-EN16931-R051
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-LineExtensionAmount/
   */
  lineExtensionAmount?: UncheckedAmount;
  /**
   * BT-133 Invoice line Buyer accounting reference.
   *
   * A textual value that specifies where to book the relevant data into the Buyer's financial
   * accounts.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-AccountingCost/
   */
  accountingCost?: string;
  /**
   * BG-26 INVOICE LINE PERIOD.
   *
   * A group of business terms providing information about the period relevant for the Invoice line.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-InvoicePeriod/
   */
  invoicePeriod?: UncheckedLinePeriod;
  /**
   * ORDER LINE REFERENCE.
   *
   * @cardinality 0..1
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-OrderLineReference/
   */
  orderLineReference?: UncheckedOrderLineReference;
  /**
   * LINE OBJECT IDENTIFIER.
   *
   * @cardinality 0..1
   * @rules PEPPOL-EN16931-R100, PEPPOL-EN16931-R101
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-DocumentReference/
   */
  documentReference?: UncheckedDocumentReference;
  /**
   * BG-27, BG-28 INVOICE LINE ALLOWANCES OR CHARGES.
   *
   * A group of business terms providing information about allowances or charges applicable to the
   * individual Invoice line.
   *
   * @cardinality 0..n
   * @rules BR-CO-23, BR-CO-24
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-AllowanceCharge/
   */
  allowanceCharge?: UncheckedLineAllowanceCharge[];
  /**
   * BG-31 ITEM INFORMATION.
   *
   * A group of business terms providing information about the goods and services invoiced.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R168
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Item/
   */
  item?: UncheckedItem;
  /**
   * BG-29 PRICE DETAILS.
   *
   * A group of business terms providing information about the price applied for the goods and
   * services invoiced on the Invoice line.
   *
   * @cardinality 1..1
   * @rules PEPPOL-EN16931-R177, PEPPOL-EN16931-R249
   * @see https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cac-Price/
   */
  price?: UncheckedPrice;
}
