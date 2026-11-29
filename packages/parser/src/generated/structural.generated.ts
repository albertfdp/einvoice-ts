// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-structural.ts — do not edit.
// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.16).
// Licence: rule text from CEN-EN16931-UBL.sch (CEN/TC 434, EUPL-1.2) and PEPPOL-EN16931-UBL.sch (OpenPeppol AISBL); see NOTICE.

import type { Severity } from '@einvoice-ts/core';

/**
 * A condition a structural table cannot express on its own.
 *
 * - `ubl-version`: the element is allowed when its value is `2.1`.
 * - `payment-due-date`: the element is allowed in a credit note, forbidden in an invoice.
 * - `document-type-code-130`: forbidden only when the document reference is an invoiced
 *   object identifier (`cbc:DocumentTypeCode` is `130`).
 * - `document-type-code-not-130`: forbidden unless it is.
 */
export type UblCrSpecial =
  | 'document-type-code-130'
  | 'document-type-code-not-130'
  | 'payment-due-date'
  | 'ubl-version';

/** An element the EN 16931 UBL subset does not allow. */
export interface UblCrRule {
  /** When true the path matches at any depth, otherwise from the document element. */
  readonly anywhere?: boolean;
  /** Rule id, e.g. `UBL-CR-012`. */
  readonly id: string;
  /** Qualified element names, outermost first. */
  readonly segments: readonly string[];
  /** A condition that narrows when the rule fires. */
  readonly special?: UblCrSpecial;
}

/** An attribute the EN 16931 UBL subset does not allow on a given element. */
export interface UblCrAttributeRule extends UblCrRule {
  /** Local name of the forbidden attribute. */
  readonly attribute: string;
}

/**
 * A predicate of a counted path that a cap table cannot express on its own.
 *
 * - `tax-scheme-vat`: the element counts only when its parent has a `cac:TaxScheme` whose
 *   upper-cased `cbc:ID` is `VAT`.
 * - `tax-scheme-not-vat`: the element counts only when its parent has a `cac:TaxScheme` whose
 *   upper-cased `cbc:ID` is not `VAT`; a tax scheme without one counts, as the empty string.
 * - `scheme-id-not-sepa`: the element counts only when its upper-cased `@schemeID` is not
 *   `SEPA`; an element without one counts, as the empty string.
 */
export type UblSrSpecial = 'scheme-id-not-sepa' | 'tax-scheme-not-vat' | 'tax-scheme-vat';

/**
 * A cap on how often an element may appear inside each element its context selects, and, for a
 * `count(path) = n` assert, how often it must.
 */
export interface UblSrRule {
  /**
   * When true the context is matched at any depth: `contextSegments` is a *suffix* of the
   * path of the element the cap applies to, not a path from the document element. Every
   * relative Schematron rule context works this way - `UBL-SR-32` caps
   * `cac:TaxCategory/cbc:TaxExemptionReason` inside every `cac:TaxSubtotal`, wherever it sits.
   */
  readonly anywhere?: boolean;
  /** Local name of the attribute being counted, when the rule counts attributes. */
  readonly attribute?: string;
  /** `cbc:ChargeIndicator` the context element must carry, when the rule is about one. */
  readonly chargeIndicator?: boolean;
  /** Qualified element names of the counted path, relative to the context. */
  readonly childSegments: readonly string[];
  /**
   * Qualified element names selecting the context element, outermost first. Empty means the
   * document element; otherwise see `anywhere`.
   */
  readonly contextSegments: readonly string[];
  /** Rule id, e.g. `UBL-SR-08`. */
  readonly id: string;
  /** How many occurrences are allowed. */
  readonly max: number;
  /** How many occurrences are required; absent when none are. */
  readonly min?: number;
  /** A predicate the counted path puts on the counted element or on its parent. */
  readonly special?: UblSrSpecial;
}

/** An attribute the EN 16931 UBL subset does not allow anywhere. */
export interface UblDtAttributeRule {
  /** Qualified names of the elements that may still carry it. */
  readonly allowedOn?: readonly string[];
  /** Rule id, e.g. `UBL-DT-18`. */
  readonly id: string;
}

/** What a rule of the tables below says when it fires. */
export interface UblRuleInfo {
  /** The message, verbatim from the Schematron, without its `[id]` prefix. */
  readonly message: string;
  /** The severity the specification flags the rule with. */
  readonly severity: Severity;
}

/**
 * The 783 element paths the EN 16931 UBL subset forbids, one row per
 * document type: an assert written against `(cac:InvoiceLine|cac:CreditNoteLine)` becomes a row
 * for each. The parser reports the rule of the longest path it matched.
 *
 * @example
 * ```ts
 * UBL_CR_TABLE.find((rule) => rule.segments.join('/') === 'cbc:UUID')?.id; // 'UBL-CR-005'
 * ```
 */
export const UBL_CR_TABLE: readonly UblCrRule[] = [
  { id: 'UBL-CR-001', segments: ['ext:UBLExtensions'] },
  { id: 'UBL-CR-002', segments: ['cbc:UBLVersionID'], special: 'ubl-version' },
  { id: 'UBL-CR-003', segments: ['cbc:ProfileExecutionID'] },
  { id: 'UBL-CR-004', segments: ['cbc:CopyIndicator'] },
  { id: 'UBL-CR-005', segments: ['cbc:UUID'] },
  { id: 'UBL-CR-006', segments: ['cbc:IssueTime'] },
  { id: 'UBL-CR-007', segments: ['cbc:PricingCurrencyCode'] },
  { id: 'UBL-CR-008', segments: ['cbc:PaymentCurrencyCode'] },
  { id: 'UBL-CR-009', segments: ['cbc:PaymentAlternativeCurrencyCode'] },
  { id: 'UBL-CR-010', segments: ['cbc:AccountingCostCode'] },
  { id: 'UBL-CR-011', segments: ['cbc:LineCountNumeric'] },
  { id: 'UBL-CR-012', segments: ['cac:InvoicePeriod', 'cbc:StartTime'] },
  { id: 'UBL-CR-013', segments: ['cac:InvoicePeriod', 'cbc:EndTime'] },
  { id: 'UBL-CR-014', segments: ['cac:InvoicePeriod', 'cbc:DurationMeasure'] },
  { id: 'UBL-CR-015', segments: ['cac:InvoicePeriod', 'cbc:Description'] },
  { id: 'UBL-CR-016', segments: ['cac:OrderReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-017', segments: ['cac:OrderReference', 'cbc:UUID'] },
  { id: 'UBL-CR-018', segments: ['cac:OrderReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-019', segments: ['cac:OrderReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-020', segments: ['cac:OrderReference', 'cbc:CustomerReference'] },
  { id: 'UBL-CR-021', segments: ['cac:OrderReference', 'cbc:OrderTypeCode'] },
  { id: 'UBL-CR-022', segments: ['cac:OrderReference', 'cac:DocumentReference'] },
  {
    id: 'UBL-CR-023',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:CopyIndicator'],
  },
  {
    id: 'UBL-CR-024',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:UUID'],
  },
  {
    id: 'UBL-CR-025',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:IssueTime'],
  },
  {
    id: 'UBL-CR-026',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:DocumentTypeCode'],
  },
  {
    id: 'UBL-CR-027',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:DocumentType'],
  },
  {
    id: 'UBL-CR-028',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:XPath'],
  },
  {
    id: 'UBL-CR-029',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:LanguageID'],
  },
  {
    id: 'UBL-CR-030',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:LocaleCode'],
  },
  {
    id: 'UBL-CR-031',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:VersionID'],
  },
  {
    id: 'UBL-CR-032',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:DocumentStatusCode'],
  },
  {
    id: 'UBL-CR-033',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cbc:DocumentDescription'],
  },
  {
    id: 'UBL-CR-034',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cac:Attachment'],
  },
  {
    id: 'UBL-CR-035',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cac:ValidityPeriod'],
  },
  {
    id: 'UBL-CR-036',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-037',
    segments: ['cac:BillingReference', 'cac:InvoiceDocumentReference', 'cac:ResultOfVerification'],
  },
  {
    id: 'UBL-CR-038',
    segments: ['cac:BillingReference', 'cac:SelfBilledInvoiceDocumentReference'],
  },
  { id: 'UBL-CR-039', segments: ['cac:BillingReference', 'cac:CreditNoteDocumentReference'] },
  {
    id: 'UBL-CR-040',
    segments: ['cac:BillingReference', 'cac:SelfBilledCreditNoteDocumentReference'],
  },
  { id: 'UBL-CR-041', segments: ['cac:BillingReference', 'cac:DebitNoteDocumentReference'] },
  { id: 'UBL-CR-042', segments: ['cac:BillingReference', 'cac:ReminderDocumentReference'] },
  { id: 'UBL-CR-043', segments: ['cac:BillingReference', 'cac:AdditionalDocumentReference'] },
  { id: 'UBL-CR-044', segments: ['cac:BillingReference', 'cac:BillingReferenceLine'] },
  { id: 'UBL-CR-045', segments: ['cac:DespatchDocumentReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-046', segments: ['cac:DespatchDocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-047', segments: ['cac:DespatchDocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-048', segments: ['cac:DespatchDocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-049', segments: ['cac:DespatchDocumentReference', 'cbc:DocumentTypeCode'] },
  { id: 'UBL-CR-050', segments: ['cac:DespatchDocumentReference', 'cbc:DocumentType'] },
  { id: 'UBL-CR-051', segments: ['cac:DespatchDocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-052', segments: ['cac:DespatchDocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-053', segments: ['cac:DespatchDocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-054', segments: ['cac:DespatchDocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-055', segments: ['cac:DespatchDocumentReference', 'cbc:DocumentStatusCode'] },
  { id: 'UBL-CR-056', segments: ['cac:DespatchDocumentReference', 'cbc:DocumentDescription'] },
  { id: 'UBL-CR-057', segments: ['cac:DespatchDocumentReference', 'cac:Attachment'] },
  { id: 'UBL-CR-058', segments: ['cac:DespatchDocumentReference', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-059', segments: ['cac:DespatchDocumentReference', 'cac:IssuerParty'] },
  { id: 'UBL-CR-060', segments: ['cac:DespatchDocumentReference', 'cac:ResultOfVerification'] },
  { id: 'UBL-CR-061', segments: ['cac:ReceiptDocumentReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-062', segments: ['cac:ReceiptDocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-063', segments: ['cac:ReceiptDocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-064', segments: ['cac:ReceiptDocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-065', segments: ['cac:ReceiptDocumentReference', 'cbc:DocumentTypeCode'] },
  { id: 'UBL-CR-066', segments: ['cac:ReceiptDocumentReference', 'cbc:DocumentType'] },
  { id: 'UBL-CR-067', segments: ['cac:ReceiptDocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-068', segments: ['cac:ReceiptDocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-069', segments: ['cac:ReceiptDocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-070', segments: ['cac:ReceiptDocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-071', segments: ['cac:ReceiptDocumentReference', 'cbc:DocumentStatusCode'] },
  { id: 'UBL-CR-072', segments: ['cac:ReceiptDocumentReference', 'cbc:DocumentDescription'] },
  { id: 'UBL-CR-073', segments: ['cac:ReceiptDocumentReference', 'cac:Attachment'] },
  { id: 'UBL-CR-074', segments: ['cac:ReceiptDocumentReference', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-075', segments: ['cac:ReceiptDocumentReference', 'cac:IssuerParty'] },
  { id: 'UBL-CR-076', segments: ['cac:ReceiptDocumentReference', 'cac:ResultOfVerification'] },
  { id: 'UBL-CR-077', segments: ['cac:StatementDocumentReference'] },
  { id: 'UBL-CR-078', segments: ['cac:OriginatorDocumentReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-079', segments: ['cac:OriginatorDocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-080', segments: ['cac:OriginatorDocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-081', segments: ['cac:OriginatorDocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-082', segments: ['cac:OriginatorDocumentReference', 'cbc:DocumentTypeCode'] },
  { id: 'UBL-CR-083', segments: ['cac:OriginatorDocumentReference', 'cbc:DocumentType'] },
  { id: 'UBL-CR-084', segments: ['cac:OriginatorDocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-085', segments: ['cac:OriginatorDocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-086', segments: ['cac:OriginatorDocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-087', segments: ['cac:OriginatorDocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-088', segments: ['cac:OriginatorDocumentReference', 'cbc:DocumentStatusCode'] },
  { id: 'UBL-CR-089', segments: ['cac:OriginatorDocumentReference', 'cbc:DocumentDescription'] },
  { id: 'UBL-CR-090', segments: ['cac:OriginatorDocumentReference', 'cac:Attachment'] },
  { id: 'UBL-CR-091', segments: ['cac:OriginatorDocumentReference', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-092', segments: ['cac:OriginatorDocumentReference', 'cac:IssuerParty'] },
  { id: 'UBL-CR-093', segments: ['cac:OriginatorDocumentReference', 'cac:ResultOfVerification'] },
  { id: 'UBL-CR-094', segments: ['cac:ContractDocumentReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-095', segments: ['cac:ContractDocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-096', segments: ['cac:ContractDocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-097', segments: ['cac:ContractDocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-098', segments: ['cac:ContractDocumentReference', 'cbc:DocumentTypeCode'] },
  { id: 'UBL-CR-099', segments: ['cac:ContractDocumentReference', 'cbc:DocumentType'] },
  { id: 'UBL-CR-100', segments: ['cac:ContractDocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-101', segments: ['cac:ContractDocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-102', segments: ['cac:ContractDocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-103', segments: ['cac:ContractDocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-104', segments: ['cac:ContractDocumentReference', 'cbc:DocumentStatusCode'] },
  { id: 'UBL-CR-105', segments: ['cac:ContractDocumentReference', 'cbc:DocumentDescription'] },
  { id: 'UBL-CR-106', segments: ['cac:ContractDocumentReference', 'cac:Attachment'] },
  { id: 'UBL-CR-107', segments: ['cac:ContractDocumentReference', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-108', segments: ['cac:ContractDocumentReference', 'cac:IssuerParty'] },
  { id: 'UBL-CR-109', segments: ['cac:ContractDocumentReference', 'cac:ResultOfVerification'] },
  { id: 'UBL-CR-110', segments: ['cac:AdditionalDocumentReference', 'cbc:CopyIndicator'] },
  { id: 'UBL-CR-111', segments: ['cac:AdditionalDocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-112', segments: ['cac:AdditionalDocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-113', segments: ['cac:AdditionalDocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-114', segments: ['cac:AdditionalDocumentReference', 'cbc:DocumentType'] },
  { id: 'UBL-CR-115', segments: ['cac:AdditionalDocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-116', segments: ['cac:AdditionalDocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-117', segments: ['cac:AdditionalDocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-118', segments: ['cac:AdditionalDocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-119', segments: ['cac:AdditionalDocumentReference', 'cbc:DocumentStatusCode'] },
  {
    id: 'UBL-CR-121',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:DocumentHash',
    ],
  },
  {
    id: 'UBL-CR-122',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:HashAlgorithmMethod',
    ],
  },
  {
    id: 'UBL-CR-123',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:ExpiryDate',
    ],
  },
  {
    id: 'UBL-CR-124',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:ExpiryTime',
    ],
  },
  {
    id: 'UBL-CR-125',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:MimeCode',
    ],
  },
  {
    id: 'UBL-CR-126',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:FormatCode',
    ],
  },
  {
    id: 'UBL-CR-127',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:EncodingCode',
    ],
  },
  {
    id: 'UBL-CR-128',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:CharacterSetCode',
    ],
  },
  {
    id: 'UBL-CR-129',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:FileName',
    ],
  },
  {
    id: 'UBL-CR-130',
    segments: [
      'cac:AdditionalDocumentReference',
      'cac:Attachment',
      'cac:ExternalReference',
      'cbc:Description',
    ],
  },
  { id: 'UBL-CR-131', segments: ['cac:AdditionalDocumentReference', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-132', segments: ['cac:AdditionalDocumentReference', 'cac:IssuerParty'] },
  { id: 'UBL-CR-133', segments: ['cac:AdditionalDocumentReference', 'cac:ResultOfVerification'] },
  { id: 'UBL-CR-134', segments: ['cac:ProjectReference', 'cbc:UUID'] },
  { id: 'UBL-CR-135', segments: ['cac:ProjectReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-136', segments: ['cac:ProjectReference', 'cac:WorkPhaseReference'] },
  { id: 'UBL-CR-137', segments: ['cac:Signature'] },
  { id: 'UBL-CR-138', segments: ['cac:AccountingSupplierParty', 'cbc:CustomerAssignedAccountID'] },
  { id: 'UBL-CR-139', segments: ['cac:AccountingSupplierParty', 'cbc:AdditionalAccountID'] },
  { id: 'UBL-CR-140', segments: ['cac:AccountingSupplierParty', 'cbc:DataSendingCapability'] },
  {
    id: 'UBL-CR-141',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cbc:MarkCareIndicator'],
  },
  {
    id: 'UBL-CR-142',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cbc:MarkAttentionIndicator'],
  },
  { id: 'UBL-CR-143', segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cbc:WebsiteURI'] },
  {
    id: 'UBL-CR-144',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cbc:LogoReferenceID'],
  },
  {
    id: 'UBL-CR-145',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cbc:IndustryClassificationCode'],
  },
  { id: 'UBL-CR-146', segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Language'] },
  {
    id: 'UBL-CR-147',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-148',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:AddressTypeCode',
    ],
  },
  {
    id: 'UBL-CR-149',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:AddressFormatCode',
    ],
  },
  {
    id: 'UBL-CR-150',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Postbox'],
  },
  {
    id: 'UBL-CR-151',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Floor'],
  },
  {
    id: 'UBL-CR-152',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Room'],
  },
  {
    id: 'UBL-CR-153',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:BlockName'],
  },
  {
    id: 'UBL-CR-154',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:BuildingName'],
  },
  {
    id: 'UBL-CR-155',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:BuildingNumber',
    ],
  },
  {
    id: 'UBL-CR-156',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:InhouseMail'],
  },
  {
    id: 'UBL-CR-157',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Department'],
  },
  {
    id: 'UBL-CR-158',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:MarkAttention',
    ],
  },
  {
    id: 'UBL-CR-159',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:MarkCare'],
  },
  {
    id: 'UBL-CR-160',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:PlotIdentification',
    ],
  },
  {
    id: 'UBL-CR-161',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:CitySubdivisionName',
    ],
  },
  {
    id: 'UBL-CR-162',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:CountrySubentityCode',
    ],
  },
  {
    id: 'UBL-CR-163',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Region'],
  },
  {
    id: 'UBL-CR-164',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PostalAddress', 'cbc:District'],
  },
  {
    id: 'UBL-CR-165',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:TimezoneOffset',
    ],
  },
  {
    id: 'UBL-CR-166',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cac:Country',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-167',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PostalAddress',
      'cac:LocationCoordinate',
    ],
  },
  {
    id: 'UBL-CR-168',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PhysicalLocation'],
  },
  {
    id: 'UBL-CR-169',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:RegistrationName',
    ],
  },
  {
    id: 'UBL-CR-170',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:TaxLevelCode',
    ],
  },
  {
    id: 'UBL-CR-171',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:ExemptionReasonCode',
    ],
  },
  {
    id: 'UBL-CR-172',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:ExemptionReason',
    ],
  },
  {
    id: 'UBL-CR-173',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:RegistrationAddress',
    ],
  },
  {
    id: 'UBL-CR-174',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-175',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-176',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-177',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  {
    id: 'UBL-CR-178',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationDate',
    ],
  },
  {
    id: 'UBL-CR-179',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationExpirationDate',
    ],
  },
  {
    id: 'UBL-CR-180',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLegalFormCode',
    ],
  },
  {
    id: 'UBL-CR-181',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:SoleProprietorshipIndicator',
    ],
  },
  {
    id: 'UBL-CR-182',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLiquidationStatusCode',
    ],
  },
  {
    id: 'UBL-CR-183',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CorporateStockAmount',
    ],
  },
  {
    id: 'UBL-CR-184',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:FullyPaidSharesIndicator',
    ],
  },
  {
    id: 'UBL-CR-185',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:RegistrationAddress',
    ],
  },
  {
    id: 'UBL-CR-186',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:CorporateRegistrationScheme',
    ],
  },
  {
    id: 'UBL-CR-187',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:HeadOfficeParty',
    ],
  },
  {
    id: 'UBL-CR-188',
    segments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:ShareholderParty',
    ],
  },
  {
    id: 'UBL-CR-189',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Contact', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-190',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Contact', 'cbc:Telefax'],
  },
  {
    id: 'UBL-CR-191',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Contact', 'cbc:Note'],
  },
  {
    id: 'UBL-CR-192',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Contact', 'cac:OtherCommunication'],
  },
  { id: 'UBL-CR-193', segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:Person'] },
  { id: 'UBL-CR-194', segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:AgentParty'] },
  {
    id: 'UBL-CR-195',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:ServiceProviderParty'],
  },
  {
    id: 'UBL-CR-196',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PowerOfAttorney'],
  },
  {
    id: 'UBL-CR-197',
    segments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:FinancialAccount'],
  },
  { id: 'UBL-CR-198', segments: ['cac:AccountingSupplierParty', 'cac:DespatchContact'] },
  { id: 'UBL-CR-199', segments: ['cac:AccountingSupplierParty', 'cac:AccountingContact'] },
  { id: 'UBL-CR-200', segments: ['cac:AccountingSupplierParty', 'cac:SellerContact'] },
  { id: 'UBL-CR-201', segments: ['cac:AccountingCustomerParty', 'cbc:CustomerAssignedAccountID'] },
  { id: 'UBL-CR-202', segments: ['cac:AccountingCustomerParty', 'cbc:SupplierAssignedAccountID'] },
  { id: 'UBL-CR-203', segments: ['cac:AccountingCustomerParty', 'cbc:AdditionalAccountID'] },
  {
    id: 'UBL-CR-204',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cbc:MarkCareIndicator'],
  },
  {
    id: 'UBL-CR-205',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cbc:MarkAttentionIndicator'],
  },
  { id: 'UBL-CR-206', segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cbc:WebsiteURI'] },
  {
    id: 'UBL-CR-207',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cbc:LogoReferenceID'],
  },
  {
    id: 'UBL-CR-208',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cbc:IndustryClassificationCode'],
  },
  { id: 'UBL-CR-209', segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Language'] },
  {
    id: 'UBL-CR-210',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-211',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:AddressTypeCode',
    ],
  },
  {
    id: 'UBL-CR-212',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:AddressFormatCode',
    ],
  },
  {
    id: 'UBL-CR-213',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Postbox'],
  },
  {
    id: 'UBL-CR-214',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Floor'],
  },
  {
    id: 'UBL-CR-215',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Room'],
  },
  {
    id: 'UBL-CR-216',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:BlockName'],
  },
  {
    id: 'UBL-CR-217',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:BuildingName'],
  },
  {
    id: 'UBL-CR-218',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:BuildingNumber',
    ],
  },
  {
    id: 'UBL-CR-219',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:InhouseMail'],
  },
  {
    id: 'UBL-CR-220',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Department'],
  },
  {
    id: 'UBL-CR-221',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:MarkAttention',
    ],
  },
  {
    id: 'UBL-CR-222',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:MarkCare'],
  },
  {
    id: 'UBL-CR-223',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:PlotIdentification',
    ],
  },
  {
    id: 'UBL-CR-224',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:CitySubdivisionName',
    ],
  },
  {
    id: 'UBL-CR-225',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:CountrySubentityCode',
    ],
  },
  {
    id: 'UBL-CR-226',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:Region'],
  },
  {
    id: 'UBL-CR-227',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PostalAddress', 'cbc:District'],
  },
  {
    id: 'UBL-CR-228',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cbc:TimezoneOffset',
    ],
  },
  {
    id: 'UBL-CR-229',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cac:Country',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-230',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PostalAddress',
      'cac:LocationCoordinate',
    ],
  },
  {
    id: 'UBL-CR-231',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PhysicalLocation'],
  },
  {
    id: 'UBL-CR-232',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:RegistrationName',
    ],
  },
  {
    id: 'UBL-CR-233',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:TaxLevelCode',
    ],
  },
  {
    id: 'UBL-CR-234',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:ExemptionReasonCode',
    ],
  },
  {
    id: 'UBL-CR-235',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:ExemptionReason',
    ],
  },
  {
    id: 'UBL-CR-236',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:RegistrationAddress',
    ],
  },
  {
    id: 'UBL-CR-237',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-238',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-239',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-240',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  {
    id: 'UBL-CR-241',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationDate',
    ],
  },
  {
    id: 'UBL-CR-242',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationExpirationDate',
    ],
  },
  {
    id: 'UBL-CR-243',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLegalFormCode',
    ],
  },
  {
    id: 'UBL-CR-244',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLegalForm',
    ],
  },
  {
    id: 'UBL-CR-245',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:SoleProprietorshipIndicator',
    ],
  },
  {
    id: 'UBL-CR-246',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLiquidationStatusCode',
    ],
  },
  {
    id: 'UBL-CR-247',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CorporateStockAmount',
    ],
  },
  {
    id: 'UBL-CR-248',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:FullyPaidSharesIndicator',
    ],
  },
  {
    id: 'UBL-CR-249',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:RegistrationAddress',
    ],
  },
  {
    id: 'UBL-CR-250',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:CorporateRegistrationScheme',
    ],
  },
  {
    id: 'UBL-CR-251',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:HeadOfficeParty',
    ],
  },
  {
    id: 'UBL-CR-252',
    segments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cac:ShareholderParty',
    ],
  },
  {
    id: 'UBL-CR-253',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Contact', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-254',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Contact', 'cbc:Telefax'],
  },
  {
    id: 'UBL-CR-255',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Contact', 'cbc:Note'],
  },
  {
    id: 'UBL-CR-256',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Contact', 'cac:OtherCommunication'],
  },
  { id: 'UBL-CR-257', segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:Person'] },
  { id: 'UBL-CR-258', segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:AgentParty'] },
  {
    id: 'UBL-CR-259',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:ServiceProviderParty'],
  },
  {
    id: 'UBL-CR-260',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PowerOfAttorney'],
  },
  {
    id: 'UBL-CR-261',
    segments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:FinancialAccount'],
  },
  { id: 'UBL-CR-262', segments: ['cac:AccountingCustomerParty', 'cac:DeliveryContact'] },
  { id: 'UBL-CR-263', segments: ['cac:AccountingCustomerParty', 'cac:AccountingContact'] },
  { id: 'UBL-CR-264', segments: ['cac:AccountingCustomerParty', 'cac:BuyerContact'] },
  { id: 'UBL-CR-265', segments: ['cac:PayeeParty', 'cbc:MarkCareIndicator'] },
  { id: 'UBL-CR-266', segments: ['cac:PayeeParty', 'cbc:MarkAttentionIndicator'] },
  { id: 'UBL-CR-267', segments: ['cac:PayeeParty', 'cbc:WebsiteURI'] },
  { id: 'UBL-CR-268', segments: ['cac:PayeeParty', 'cbc:LogoReferenceID'] },
  { id: 'UBL-CR-269', segments: ['cac:PayeeParty', 'cbc:EndpointID'] },
  { id: 'UBL-CR-270', segments: ['cac:PayeeParty', 'cbc:IndustryClassificationCode'] },
  { id: 'UBL-CR-271', segments: ['cac:PayeeParty', 'cac:Language'] },
  { id: 'UBL-CR-272', segments: ['cac:PayeeParty', 'cac:PostalAddress'] },
  { id: 'UBL-CR-273', segments: ['cac:PayeeParty', 'cac:PhysicalLocation'] },
  { id: 'UBL-CR-274', segments: ['cac:PayeeParty', 'cac:PartyTaxScheme'] },
  {
    id: 'UBL-CR-275',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:RegistrationName'],
  },
  {
    id: 'UBL-CR-276',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:RegistrationDate'],
  },
  {
    id: 'UBL-CR-277',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:RegistrationExpirationDate'],
  },
  {
    id: 'UBL-CR-278',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:CompanyLegalFormCode'],
  },
  {
    id: 'UBL-CR-279',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:CompanyLegalForm'],
  },
  {
    id: 'UBL-CR-280',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:SoleProprietorshipIndicator'],
  },
  {
    id: 'UBL-CR-281',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:CompanyLiquidationStatusCode'],
  },
  {
    id: 'UBL-CR-282',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:CorporateStockAmount'],
  },
  {
    id: 'UBL-CR-283',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cbc:FullyPaidSharesIndicator'],
  },
  {
    id: 'UBL-CR-284',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cac:RegistrationAddress'],
  },
  {
    id: 'UBL-CR-285',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cac:CorporateRegistrationScheme'],
  },
  { id: 'UBL-CR-286', segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cac:HeadOfficeParty'] },
  {
    id: 'UBL-CR-287',
    segments: ['cac:PayeeParty', 'cac:PartyLegalEntity', 'cac:ShareholderParty'],
  },
  { id: 'UBL-CR-288', segments: ['cac:PayeeParty', 'cac:Contact'] },
  { id: 'UBL-CR-289', segments: ['cac:PayeeParty', 'cac:Person'] },
  { id: 'UBL-CR-290', segments: ['cac:PayeeParty', 'cac:AgentParty'] },
  { id: 'UBL-CR-291', segments: ['cac:PayeeParty', 'cac:ServiceProviderParty'] },
  { id: 'UBL-CR-292', segments: ['cac:PayeeParty', 'cac:PowerOfAttorney'] },
  { id: 'UBL-CR-293', segments: ['cac:PayeeParty', 'cac:FinancialAccount'] },
  { id: 'UBL-CR-294', segments: ['cac:BuyerCustomerParty'] },
  { id: 'UBL-CR-295', segments: ['cac:SellerSupplierParty'] },
  { id: 'UBL-CR-296', segments: ['cac:TaxRepresentativeParty', 'cbc:MarkCareIndicator'] },
  { id: 'UBL-CR-297', segments: ['cac:TaxRepresentativeParty', 'cbc:MarkAttentionIndicator'] },
  { id: 'UBL-CR-298', segments: ['cac:TaxRepresentativeParty', 'cbc:WebsiteURI'] },
  { id: 'UBL-CR-299', segments: ['cac:TaxRepresentativeParty', 'cbc:LogoReferenceID'] },
  { id: 'UBL-CR-300', segments: ['cac:TaxRepresentativeParty', 'cbc:EndpointID'] },
  { id: 'UBL-CR-301', segments: ['cac:TaxRepresentativeParty', 'cbc:IndustryClassificationCode'] },
  { id: 'UBL-CR-302', segments: ['cac:TaxRepresentativeParty', 'cac:PartyIdentification'] },
  { id: 'UBL-CR-303', segments: ['cac:TaxRepresentativeParty', 'cac:Language'] },
  { id: 'UBL-CR-304', segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:ID'] },
  {
    id: 'UBL-CR-305',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:AddressTypeCode'],
  },
  {
    id: 'UBL-CR-306',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:AddressFormatCode'],
  },
  {
    id: 'UBL-CR-307',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:Postbox'],
  },
  { id: 'UBL-CR-308', segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:Floor'] },
  { id: 'UBL-CR-309', segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:Room'] },
  {
    id: 'UBL-CR-310',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:BlockName'],
  },
  {
    id: 'UBL-CR-311',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:BuildingName'],
  },
  {
    id: 'UBL-CR-312',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:BuildingNumber'],
  },
  {
    id: 'UBL-CR-313',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:InhouseMail'],
  },
  {
    id: 'UBL-CR-314',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:Department'],
  },
  {
    id: 'UBL-CR-315',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:MarkAttention'],
  },
  {
    id: 'UBL-CR-316',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:MarkCare'],
  },
  {
    id: 'UBL-CR-317',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:PlotIdentification'],
  },
  {
    id: 'UBL-CR-318',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:CitySubdivisionName'],
  },
  {
    id: 'UBL-CR-319',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:CountrySubentityCode'],
  },
  { id: 'UBL-CR-320', segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:Region'] },
  {
    id: 'UBL-CR-321',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:District'],
  },
  {
    id: 'UBL-CR-322',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cbc:TimezoneOffset'],
  },
  {
    id: 'UBL-CR-323',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cac:Country', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-324',
    segments: ['cac:TaxRepresentativeParty', 'cac:PostalAddress', 'cac:LocationCoordinate'],
  },
  { id: 'UBL-CR-325', segments: ['cac:TaxRepresentativeParty', 'cac:PhysicalLocation'] },
  {
    id: 'UBL-CR-326',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cbc:RegistrationName'],
  },
  {
    id: 'UBL-CR-327',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cbc:TaxLevelCode'],
  },
  {
    id: 'UBL-CR-328',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cbc:ExemptionReasonCode'],
  },
  {
    id: 'UBL-CR-329',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cbc:ExemptionReason'],
  },
  {
    id: 'UBL-CR-330',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cac:RegistrationAddress'],
  },
  {
    id: 'UBL-CR-331',
    segments: ['cac:TaxRepresentativeParty', 'cac:PartyTaxScheme', 'cac:TaxScheme', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-332',
    segments: [
      'cac:TaxRepresentativeParty',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-333',
    segments: [
      'cac:TaxRepresentativeParty',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-334',
    segments: [
      'cac:TaxRepresentativeParty',
      'cac:PartyTaxScheme',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  { id: 'UBL-CR-335', segments: ['cac:TaxRepresentativeParty', 'cac:PartyLegalEntity'] },
  { id: 'UBL-CR-336', segments: ['cac:TaxRepresentativeParty', 'cac:Contact'] },
  { id: 'UBL-CR-337', segments: ['cac:TaxRepresentativeParty', 'cac:Person'] },
  { id: 'UBL-CR-338', segments: ['cac:TaxRepresentativeParty', 'cac:AgentParty'] },
  { id: 'UBL-CR-339', segments: ['cac:TaxRepresentativeParty', 'cac:ServiceProviderParty'] },
  { id: 'UBL-CR-340', segments: ['cac:TaxRepresentativeParty', 'cac:PowerOfAttorney'] },
  { id: 'UBL-CR-341', segments: ['cac:TaxRepresentativeParty', 'cac:FinancialAccount'] },
  { id: 'UBL-CR-342', segments: ['cac:Delivery', 'cbc:ID'] },
  { id: 'UBL-CR-343', segments: ['cac:Delivery', 'cbc:Quantity'] },
  { id: 'UBL-CR-344', segments: ['cac:Delivery', 'cbc:MinimumQuantity'] },
  { id: 'UBL-CR-345', segments: ['cac:Delivery', 'cbc:MaximumQuantity'] },
  { id: 'UBL-CR-346', segments: ['cac:Delivery', 'cbc:ActualDeliveryTime'] },
  { id: 'UBL-CR-347', segments: ['cac:Delivery', 'cbc:LatestDeliveryDate'] },
  { id: 'UBL-CR-348', segments: ['cac:Delivery', 'cbc:LatestDeliveryTime'] },
  { id: 'UBL-CR-349', segments: ['cac:Delivery', 'cbc:ReleaseID'] },
  { id: 'UBL-CR-350', segments: ['cac:Delivery', 'cbc:TrackingID'] },
  { id: 'UBL-CR-351', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:Description'] },
  { id: 'UBL-CR-352', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:Conditions'] },
  { id: 'UBL-CR-353', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:CountrySubentity'] },
  {
    id: 'UBL-CR-354',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:CountrySubentityCode'],
  },
  { id: 'UBL-CR-355', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:LocationTypeCode'] },
  { id: 'UBL-CR-356', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:InformationURI'] },
  { id: 'UBL-CR-357', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cbc:Name'] },
  { id: 'UBL-CR-358', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-359', segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:ID'] },
  {
    id: 'UBL-CR-360',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:AddressTypeCode'],
  },
  {
    id: 'UBL-CR-361',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:AddressFormatCode'],
  },
  {
    id: 'UBL-CR-362',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:Postbox'],
  },
  {
    id: 'UBL-CR-363',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:Floor'],
  },
  {
    id: 'UBL-CR-364',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:Room'],
  },
  {
    id: 'UBL-CR-365',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:BlockName'],
  },
  {
    id: 'UBL-CR-366',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:BuildingName'],
  },
  {
    id: 'UBL-CR-367',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:BuildingNumber'],
  },
  {
    id: 'UBL-CR-368',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:InhouseMail'],
  },
  {
    id: 'UBL-CR-369',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:Department'],
  },
  {
    id: 'UBL-CR-370',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:MarkAttention'],
  },
  {
    id: 'UBL-CR-371',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:MarkCare'],
  },
  {
    id: 'UBL-CR-372',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:PlotIdentification'],
  },
  {
    id: 'UBL-CR-373',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:CitySubdivisionName'],
  },
  {
    id: 'UBL-CR-374',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:CountrySubentityCode'],
  },
  {
    id: 'UBL-CR-375',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:Region'],
  },
  {
    id: 'UBL-CR-376',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:District'],
  },
  {
    id: 'UBL-CR-377',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cbc:TimezoneOffset'],
  },
  {
    id: 'UBL-CR-378',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cac:Country', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-379',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:Address', 'cac:LocationCoordinate'],
  },
  {
    id: 'UBL-CR-380',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:SubsidiaryLocation'],
  },
  {
    id: 'UBL-CR-381',
    segments: ['cac:Delivery', 'cac:DeliveryLocation', 'cac:LocationCoordinate'],
  },
  { id: 'UBL-CR-382', segments: ['cac:Delivery', 'cac:AlternativeDeliveryLocation'] },
  { id: 'UBL-CR-383', segments: ['cac:Delivery', 'cac:RequestedDeliveryPeriod'] },
  { id: 'UBL-CR-384', segments: ['cac:Delivery', 'cac:EstimatedDeliveryPeriod'] },
  { id: 'UBL-CR-385', segments: ['cac:Delivery', 'cac:CarrierParty'] },
  { id: 'UBL-CR-386', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:MarkCareIndicator'] },
  {
    id: 'UBL-CR-387',
    segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:MarkAttentionIndicator'],
  },
  { id: 'UBL-CR-388', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:WebsiteURI'] },
  { id: 'UBL-CR-389', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:LogoReferenceID'] },
  { id: 'UBL-CR-390', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:EndpointID'] },
  {
    id: 'UBL-CR-391',
    segments: ['cac:Delivery', 'cac:DeliveryParty', 'cbc:IndustryClassificationCode'],
  },
  { id: 'UBL-CR-392', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PartyIdentification'] },
  { id: 'UBL-CR-393', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:Language'] },
  { id: 'UBL-CR-394', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PostalAddress'] },
  { id: 'UBL-CR-395', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PhysicalLocation'] },
  { id: 'UBL-CR-396', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PartyTaxScheme'] },
  { id: 'UBL-CR-397', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PartyLegalEntity'] },
  { id: 'UBL-CR-398', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:Contact'] },
  { id: 'UBL-CR-399', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:Person'] },
  { id: 'UBL-CR-400', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:AgentParty'] },
  { id: 'UBL-CR-401', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:ServiceProviderParty'] },
  { id: 'UBL-CR-402', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:PowerOfAttorney'] },
  { id: 'UBL-CR-403', segments: ['cac:Delivery', 'cac:DeliveryParty', 'cac:FinancialAccount'] },
  { id: 'UBL-CR-404', segments: ['cac:Delivery', 'cac:NotifyParty'] },
  { id: 'UBL-CR-405', segments: ['cac:Delivery', 'cac:Despatch'] },
  { id: 'UBL-CR-406', segments: ['cac:Delivery', 'cac:DeliveryTerms'] },
  { id: 'UBL-CR-407', segments: ['cac:Delivery', 'cac:MinimumDeliveryUnit'] },
  { id: 'UBL-CR-408', segments: ['cac:Delivery', 'cac:MaximumDeliveryUnit'] },
  { id: 'UBL-CR-409', segments: ['cac:Delivery', 'cac:Shipment'] },
  { id: 'UBL-CR-410', segments: ['cac:DeliveryTerms'] },
  { id: 'UBL-CR-411', segments: ['cac:PaymentMeans', 'cbc:ID'] },
  {
    id: 'UBL-CR-412',
    segments: ['cac:PaymentMeans', 'cbc:PaymentDueDate'],
    special: 'payment-due-date',
  },
  { id: 'UBL-CR-413', segments: ['cac:PaymentMeans', 'cbc:PaymentChannelCode'] },
  { id: 'UBL-CR-414', segments: ['cac:PaymentMeans', 'cbc:InstructionID'] },
  { id: 'UBL-CR-415', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:CardTypeCode'] },
  { id: 'UBL-CR-416', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:ValidityStartDate'] },
  { id: 'UBL-CR-417', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:ExpiryDate'] },
  { id: 'UBL-CR-418', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:IssuerID'] },
  { id: 'UBL-CR-419', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:IssueNumberID'] },
  { id: 'UBL-CR-420', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:CV2ID'] },
  { id: 'UBL-CR-421', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:CardChipCode'] },
  { id: 'UBL-CR-422', segments: ['cac:PaymentMeans', 'cac:CardAccount', 'cbc:ChipApplicationID'] },
  {
    id: 'UBL-CR-424',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:AliasName'],
  },
  {
    id: 'UBL-CR-425',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:AccountTypeCode'],
  },
  {
    id: 'UBL-CR-426',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:AccountFormatCode'],
  },
  {
    id: 'UBL-CR-427',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:CurrencyCode'],
  },
  {
    id: 'UBL-CR-428',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:PaymentNote'],
  },
  {
    id: 'UBL-CR-429',
    segments: [
      'cac:PaymentMeans',
      'cac:PayeeFinancialAccount',
      'cac:FinancialInstitutionBranch',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-430',
    segments: [
      'cac:PaymentMeans',
      'cac:PayeeFinancialAccount',
      'cac:FinancialInstitutionBranch',
      'cac:FinancialInstitution',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-431',
    segments: [
      'cac:PaymentMeans',
      'cac:PayeeFinancialAccount',
      'cac:FinancialInstitutionBranch',
      'cac:FinancialInstitution',
      'cac:Address',
    ],
  },
  {
    id: 'UBL-CR-432',
    segments: [
      'cac:PaymentMeans',
      'cac:PayeeFinancialAccount',
      'cac:FinancialInstitutionBranch',
      'cac:Address',
    ],
  },
  { id: 'UBL-CR-433', segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cac:Country'] },
  { id: 'UBL-CR-434', segments: ['cac:PaymentMeans', 'cac:CreditAccount'] },
  { id: 'UBL-CR-435', segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cbc:MandateTypeCode'] },
  {
    id: 'UBL-CR-436',
    segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cbc:MaximumPaymentInstructionsNumeric'],
  },
  {
    id: 'UBL-CR-437',
    segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cbc:MaximumPaidAmount'],
  },
  { id: 'UBL-CR-438', segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cbc:SignatureID'] },
  { id: 'UBL-CR-439', segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cac:PayerParty'] },
  {
    id: 'UBL-CR-440',
    segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cac:PayerFinancialAccount', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-441',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cbc:AliasName',
    ],
  },
  {
    id: 'UBL-CR-442',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cbc:AccountTypeCode',
    ],
  },
  {
    id: 'UBL-CR-443',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cbc:AccountFormatCode',
    ],
  },
  {
    id: 'UBL-CR-444',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-445',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cbc:PaymentNote',
    ],
  },
  {
    id: 'UBL-CR-446',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cac:FinancialInstitutionBranch',
    ],
  },
  {
    id: 'UBL-CR-447',
    segments: [
      'cac:PaymentMeans',
      'cac:PaymentMandate',
      'cac:PayerFinancialAccount',
      'cac:Country',
    ],
  },
  { id: 'UBL-CR-448', segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cac:ValidityPeriod'] },
  {
    id: 'UBL-CR-449',
    segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cac:PaymentReversalPeriod'],
  },
  { id: 'UBL-CR-450', segments: ['cac:PaymentMeans', 'cac:PaymentMandate', 'cac:Clause'] },
  { id: 'UBL-CR-451', segments: ['cac:PaymentMeans', 'cac:TradeFinancing'] },
  { id: 'UBL-CR-452', segments: ['cac:PaymentTerms', 'cbc:ID'] },
  { id: 'UBL-CR-453', segments: ['cac:PaymentTerms', 'cbc:PaymentMeansID'] },
  { id: 'UBL-CR-454', segments: ['cac:PaymentTerms', 'cbc:PrepaidPaymentReferenceID'] },
  { id: 'UBL-CR-455', segments: ['cac:PaymentTerms', 'cbc:ReferenceEventCode'] },
  { id: 'UBL-CR-456', segments: ['cac:PaymentTerms', 'cbc:SettlementDiscountPercent'] },
  { id: 'UBL-CR-457', segments: ['cac:PaymentTerms', 'cbc:PenaltySurchargePercent'] },
  { id: 'UBL-CR-458', segments: ['cac:PaymentTerms', 'cbc:PaymentPercent'] },
  { id: 'UBL-CR-459', segments: ['cac:PaymentTerms', 'cbc:Amount'] },
  { id: 'UBL-CR-460', segments: ['cac:PaymentTerms', 'cbc:SettlementDiscountAmount'] },
  { id: 'UBL-CR-461', segments: ['cac:PaymentTerms', 'cbc:PenaltyAmount'] },
  { id: 'UBL-CR-462', segments: ['cac:PaymentTerms', 'cbc:PaymentTermsDetailsURI'] },
  { id: 'UBL-CR-463', segments: ['cac:PaymentTerms', 'cbc:PaymentDueDate'] },
  { id: 'UBL-CR-464', segments: ['cac:PaymentTerms', 'cbc:InstallmentDueDate'] },
  { id: 'UBL-CR-465', segments: ['cac:PaymentTerms', 'cbc:InvoicingPartyReference'] },
  { id: 'UBL-CR-466', segments: ['cac:PaymentTerms', 'cac:SettlementPeriod'] },
  { id: 'UBL-CR-467', segments: ['cac:PaymentTerms', 'cac:PenaltyPeriod'] },
  { id: 'UBL-CR-468', segments: ['cac:PaymentTerms', 'cac:ExchangeRate'] },
  { id: 'UBL-CR-469', segments: ['cac:PaymentTerms', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-470', segments: ['cac:PrepaidPayment'] },
  { id: 'UBL-CR-471', segments: ['cac:AllowanceCharge', 'cbc:ID'] },
  { id: 'UBL-CR-472', segments: ['cac:AllowanceCharge', 'cbc:PrepaidIndicator'] },
  { id: 'UBL-CR-473', segments: ['cac:AllowanceCharge', 'cbc:SequenceNumeric'] },
  { id: 'UBL-CR-474', segments: ['cac:AllowanceCharge', 'cbc:AccountingCostCode'] },
  { id: 'UBL-CR-475', segments: ['cac:AllowanceCharge', 'cbc:AccountingCost'] },
  { id: 'UBL-CR-476', segments: ['cac:AllowanceCharge', 'cbc:PerUnitAmount'] },
  { id: 'UBL-CR-477', segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:Name'] },
  { id: 'UBL-CR-478', segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:BaseUnitMeasure'] },
  { id: 'UBL-CR-479', segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:PerUnitAmount'] },
  {
    id: 'UBL-CR-480',
    segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:TaxExemptionReasonCode'],
  },
  {
    id: 'UBL-CR-481',
    segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:TaxExemptionReason'],
  },
  { id: 'UBL-CR-482', segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:TierRange'] },
  { id: 'UBL-CR-483', segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cbc:TierRatePercent'] },
  {
    id: 'UBL-CR-484',
    segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cac:TaxScheme', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-485',
    segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cac:TaxScheme', 'cbc:TaxTypeCode'],
  },
  {
    id: 'UBL-CR-486',
    segments: ['cac:AllowanceCharge', 'cac:TaxCategory', 'cac:TaxScheme', 'cbc:CurrencyCode'],
  },
  {
    id: 'UBL-CR-487',
    segments: [
      'cac:AllowanceCharge',
      'cac:TaxCategory',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  { id: 'UBL-CR-488', segments: ['cac:AllowanceCharge', 'cac:TaxTotal'] },
  { id: 'UBL-CR-489', segments: ['cac:AllowanceCharge', 'cac:PaymentMeans'] },
  { id: 'UBL-CR-490', segments: ['cac:TaxExchangeRate'] },
  { id: 'UBL-CR-491', segments: ['cac:PricingExchangeRate'] },
  { id: 'UBL-CR-492', segments: ['cac:PaymentExchangeRate'] },
  { id: 'UBL-CR-493', segments: ['cac:PaymentAlternativeExchangeRate'] },
  { id: 'UBL-CR-494', segments: ['cac:TaxTotal', 'cbc:RoundingAmount'] },
  { id: 'UBL-CR-495', segments: ['cac:TaxTotal', 'cbc:TaxEvidenceIndicator'] },
  { id: 'UBL-CR-496', segments: ['cac:TaxTotal', 'cbc:TaxIncludedIndicator'] },
  {
    id: 'UBL-CR-497',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:CalculationSequenceNumeric'],
  },
  {
    id: 'UBL-CR-498',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:TransactionCurrencyTaxAmount'],
  },
  { id: 'UBL-CR-499', segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:Percent'] },
  { id: 'UBL-CR-500', segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:BaseUnitMeasure'] },
  { id: 'UBL-CR-501', segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:PerUnitAmount'] },
  { id: 'UBL-CR-502', segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:TierRange'] },
  { id: 'UBL-CR-503', segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cbc:TierRatePercent'] },
  {
    id: 'UBL-CR-504',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-505',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:BaseUnitMeasure'],
  },
  {
    id: 'UBL-CR-506',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:PerUnitAmount'],
  },
  {
    id: 'UBL-CR-507',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:TierRange'],
  },
  {
    id: 'UBL-CR-508',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cbc:TierRatePercent'],
  },
  {
    id: 'UBL-CR-509',
    segments: ['cac:TaxTotal', 'cac:TaxSubtotal', 'cac:TaxCategory', 'cac:TaxScheme', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-510',
    segments: [
      'cac:TaxTotal',
      'cac:TaxSubtotal',
      'cac:TaxCategory',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-511',
    segments: [
      'cac:TaxTotal',
      'cac:TaxSubtotal',
      'cac:TaxCategory',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-512',
    segments: [
      'cac:TaxTotal',
      'cac:TaxSubtotal',
      'cac:TaxCategory',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  { id: 'UBL-CR-513', segments: ['cac:WithholdingTaxTotal'] },
  { id: 'UBL-CR-514', segments: ['cac:LegalMonetaryTotal', 'cbc:PayableAlternativeAmount'] },
  { id: 'UBL-CR-515', segments: ['cac:InvoiceLine', 'cbc:UUID'] },
  { id: 'UBL-CR-515', segments: ['cac:CreditNoteLine', 'cbc:UUID'] },
  { id: 'UBL-CR-516', segments: ['cac:InvoiceLine', 'cbc:TaxPointDate'] },
  { id: 'UBL-CR-516', segments: ['cac:CreditNoteLine', 'cbc:TaxPointDate'] },
  { id: 'UBL-CR-517', segments: ['cac:InvoiceLine', 'cbc:AccountingCostCode'] },
  { id: 'UBL-CR-517', segments: ['cac:CreditNoteLine', 'cbc:AccountingCostCode'] },
  { id: 'UBL-CR-518', segments: ['cac:InvoiceLine', 'cbc:PaymentPurposeCode'] },
  { id: 'UBL-CR-518', segments: ['cac:CreditNoteLine', 'cbc:PaymentPurposeCode'] },
  { id: 'UBL-CR-519', segments: ['cac:InvoiceLine', 'cbc:FreeOfChargeIndicator'] },
  { id: 'UBL-CR-519', segments: ['cac:CreditNoteLine', 'cbc:FreeOfChargeIndicator'] },
  { id: 'UBL-CR-520', segments: ['cac:InvoiceLine', 'cac:InvoicePeriod', 'cbc:StartTime'] },
  { id: 'UBL-CR-520', segments: ['cac:CreditNoteLine', 'cac:InvoicePeriod', 'cbc:StartTime'] },
  { id: 'UBL-CR-521', segments: ['cac:InvoiceLine', 'cac:InvoicePeriod', 'cbc:EndTime'] },
  { id: 'UBL-CR-521', segments: ['cac:CreditNoteLine', 'cac:InvoicePeriod', 'cbc:EndTime'] },
  { id: 'UBL-CR-522', segments: ['cac:InvoiceLine', 'cac:InvoicePeriod', 'cbc:DurationMeasure'] },
  {
    id: 'UBL-CR-522',
    segments: ['cac:CreditNoteLine', 'cac:InvoicePeriod', 'cbc:DurationMeasure'],
  },
  { id: 'UBL-CR-523', segments: ['cac:InvoiceLine', 'cac:InvoicePeriod', 'cbc:DescriptionCode'] },
  {
    id: 'UBL-CR-523',
    segments: ['cac:CreditNoteLine', 'cac:InvoicePeriod', 'cbc:DescriptionCode'],
  },
  { id: 'UBL-CR-524', segments: ['cac:InvoiceLine', 'cac:InvoicePeriod', 'cbc:Description'] },
  { id: 'UBL-CR-524', segments: ['cac:CreditNoteLine', 'cac:InvoicePeriod', 'cbc:Description'] },
  {
    id: 'UBL-CR-525',
    segments: ['cac:InvoiceLine', 'cac:OrderLineReference', 'cbc:SalesOrderLineID'],
  },
  {
    id: 'UBL-CR-525',
    segments: ['cac:CreditNoteLine', 'cac:OrderLineReference', 'cbc:SalesOrderLineID'],
  },
  { id: 'UBL-CR-526', segments: ['cac:InvoiceLine', 'cac:OrderLineReference', 'cbc:UUID'] },
  { id: 'UBL-CR-526', segments: ['cac:CreditNoteLine', 'cac:OrderLineReference', 'cbc:UUID'] },
  {
    id: 'UBL-CR-527',
    segments: ['cac:InvoiceLine', 'cac:OrderLineReference', 'cbc:LineStatusCode'],
  },
  {
    id: 'UBL-CR-527',
    segments: ['cac:CreditNoteLine', 'cac:OrderLineReference', 'cbc:LineStatusCode'],
  },
  {
    id: 'UBL-CR-528',
    segments: ['cac:InvoiceLine', 'cac:OrderLineReference', 'cac:OrderReference'],
  },
  {
    id: 'UBL-CR-528',
    segments: ['cac:CreditNoteLine', 'cac:OrderLineReference', 'cac:OrderReference'],
  },
  { id: 'UBL-CR-529', segments: ['cac:InvoiceLine', 'cac:DespatchLineReference'] },
  { id: 'UBL-CR-529', segments: ['cac:CreditNoteLine', 'cac:DespatchLineReference'] },
  { id: 'UBL-CR-530', segments: ['cac:InvoiceLine', 'cac:ReceiptLineReference'] },
  { id: 'UBL-CR-530', segments: ['cac:CreditNoteLine', 'cac:ReceiptLineReference'] },
  { id: 'UBL-CR-531', segments: ['cac:InvoiceLine', 'cac:BillingReference'] },
  { id: 'UBL-CR-531', segments: ['cac:CreditNoteLine', 'cac:BillingReference'] },
  { id: 'UBL-CR-532', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:CopyIndicator'] },
  {
    id: 'UBL-CR-532',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:CopyIndicator'],
  },
  { id: 'UBL-CR-533', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-533', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:UUID'] },
  { id: 'UBL-CR-534', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-534', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:IssueDate'] },
  { id: 'UBL-CR-535', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-535', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:IssueTime'] },
  { id: 'UBL-CR-537', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:DocumentType'] },
  {
    id: 'UBL-CR-537',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:DocumentType'],
  },
  { id: 'UBL-CR-538', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-538', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:XPath'] },
  { id: 'UBL-CR-539', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-539', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:LanguageID'] },
  { id: 'UBL-CR-540', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-540', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:LocaleCode'] },
  { id: 'UBL-CR-541', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:VersionID'] },
  { id: 'UBL-CR-541', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:VersionID'] },
  {
    id: 'UBL-CR-542',
    segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:DocumentStatusCode'],
  },
  {
    id: 'UBL-CR-542',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:DocumentStatusCode'],
  },
  {
    id: 'UBL-CR-543',
    segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cbc:DocumentDescription'],
  },
  {
    id: 'UBL-CR-543',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cbc:DocumentDescription'],
  },
  { id: 'UBL-CR-544', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cac:Attachment'] },
  { id: 'UBL-CR-544', segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cac:Attachment'] },
  {
    id: 'UBL-CR-545',
    segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cac:ValidityPeriod'],
  },
  {
    id: 'UBL-CR-545',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cac:ValidityPeriod'],
  },
  { id: 'UBL-CR-546', segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cac:IssuerParty'] },
  {
    id: 'UBL-CR-546',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-547',
    segments: ['cac:InvoiceLine', 'cac:DocumentReference', 'cac:ResultOfVerification'],
  },
  {
    id: 'UBL-CR-547',
    segments: ['cac:CreditNoteLine', 'cac:DocumentReference', 'cac:ResultOfVerification'],
  },
  { id: 'UBL-CR-548', segments: ['cac:InvoiceLine', 'cac:PricingReference'] },
  { id: 'UBL-CR-548', segments: ['cac:CreditNoteLine', 'cac:PricingReference'] },
  { id: 'UBL-CR-549', segments: ['cac:InvoiceLine', 'cac:OriginatorParty'] },
  { id: 'UBL-CR-549', segments: ['cac:CreditNoteLine', 'cac:OriginatorParty'] },
  { id: 'UBL-CR-550', segments: ['cac:InvoiceLine', 'cac:Delivery'] },
  { id: 'UBL-CR-550', segments: ['cac:CreditNoteLine', 'cac:Delivery'] },
  { id: 'UBL-CR-551', segments: ['cac:InvoiceLine', 'cac:PaymentTerms'] },
  { id: 'UBL-CR-551', segments: ['cac:CreditNoteLine', 'cac:PaymentTerms'] },
  { id: 'UBL-CR-552', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:ID'] },
  { id: 'UBL-CR-552', segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:ID'] },
  {
    id: 'UBL-CR-553',
    segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:PrepaidIndicator'],
  },
  {
    id: 'UBL-CR-553',
    segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:PrepaidIndicator'],
  },
  { id: 'UBL-CR-554', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:SequenceNumeric'] },
  {
    id: 'UBL-CR-554',
    segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:SequenceNumeric'],
  },
  {
    id: 'UBL-CR-555',
    segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:AccountingCostCode'],
  },
  {
    id: 'UBL-CR-555',
    segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:AccountingCostCode'],
  },
  { id: 'UBL-CR-556', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:AccountingCost'] },
  {
    id: 'UBL-CR-556',
    segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:AccountingCost'],
  },
  { id: 'UBL-CR-557', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cbc:PerUnitAmount'] },
  {
    id: 'UBL-CR-557',
    segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cbc:PerUnitAmount'],
  },
  { id: 'UBL-CR-558', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cac:TaxCategory'] },
  { id: 'UBL-CR-558', segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cac:TaxCategory'] },
  { id: 'UBL-CR-559', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cac:TaxTotal'] },
  { id: 'UBL-CR-559', segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cac:TaxTotal'] },
  { id: 'UBL-CR-560', segments: ['cac:InvoiceLine', 'cac:AllowanceCharge', 'cac:PaymentMeans'] },
  { id: 'UBL-CR-560', segments: ['cac:CreditNoteLine', 'cac:AllowanceCharge', 'cac:PaymentMeans'] },
  { id: 'UBL-CR-561', segments: ['cac:InvoiceLine', 'cac:TaxTotal'] },
  { id: 'UBL-CR-561', segments: ['cac:CreditNoteLine', 'cac:TaxTotal'] },
  { id: 'UBL-CR-562', segments: ['cac:InvoiceLine', 'cac:WithholdingTaxTotal'] },
  { id: 'UBL-CR-562', segments: ['cac:CreditNoteLine', 'cac:WithholdingTaxTotal'] },
  { id: 'UBL-CR-563', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:PackQuantity'] },
  { id: 'UBL-CR-563', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:PackQuantity'] },
  { id: 'UBL-CR-564', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:PackSizeNumeric'] },
  { id: 'UBL-CR-564', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:PackSizeNumeric'] },
  { id: 'UBL-CR-565', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:CatalogueIndicator'] },
  { id: 'UBL-CR-565', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:CatalogueIndicator'] },
  { id: 'UBL-CR-566', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:HazardousRiskIndicator'] },
  { id: 'UBL-CR-566', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:HazardousRiskIndicator'] },
  { id: 'UBL-CR-567', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:AdditionalInformation'] },
  { id: 'UBL-CR-567', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:AdditionalInformation'] },
  { id: 'UBL-CR-568', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:Keyword'] },
  { id: 'UBL-CR-568', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:Keyword'] },
  { id: 'UBL-CR-569', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:BrandName'] },
  { id: 'UBL-CR-569', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:BrandName'] },
  { id: 'UBL-CR-570', segments: ['cac:InvoiceLine', 'cac:Item', 'cbc:ModelName'] },
  { id: 'UBL-CR-570', segments: ['cac:CreditNoteLine', 'cac:Item', 'cbc:ModelName'] },
  {
    id: 'UBL-CR-571',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:BuyersItemIdentification', 'cbc:ExtendedID'],
  },
  {
    id: 'UBL-CR-571',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:BuyersItemIdentification', 'cbc:ExtendedID'],
  },
  {
    id: 'UBL-CR-572',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-572',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-573',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-573',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-574',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-574',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:BuyersItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-575',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:BuyersItemIdentification', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-575',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:BuyersItemIdentification', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-576',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:SellersItemIdentification', 'cbc:ExtendedID'],
  },
  {
    id: 'UBL-CR-576',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:SellersItemIdentification', 'cbc:ExtendedID'],
  },
  {
    id: 'UBL-CR-577',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-577',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-578',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-578',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-579',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-579',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-580',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:SellersItemIdentification', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-580',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:SellersItemIdentification',
      'cac:IssuerParty',
    ],
  },
  {
    id: 'UBL-CR-581',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ManufacturersItemIdentification'],
  },
  {
    id: 'UBL-CR-581',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ManufacturersItemIdentification'],
  },
  {
    id: 'UBL-CR-582',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:StandardItemIdentification', 'cbc:ExtendedID'],
  },
  {
    id: 'UBL-CR-582',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cbc:ExtendedID',
    ],
  },
  {
    id: 'UBL-CR-583',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-583',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cbc:BarcodeSymbologyID',
    ],
  },
  {
    id: 'UBL-CR-584',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-584',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cac:PhysicalAttribute',
    ],
  },
  {
    id: 'UBL-CR-585',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-585',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cac:MeasurementDimension',
    ],
  },
  {
    id: 'UBL-CR-586',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:StandardItemIdentification', 'cac:IssuerParty'],
  },
  {
    id: 'UBL-CR-586',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:StandardItemIdentification',
      'cac:IssuerParty',
    ],
  },
  {
    id: 'UBL-CR-587',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:CatalogueItemIdentification'],
  },
  {
    id: 'UBL-CR-587',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:CatalogueItemIdentification'],
  },
  {
    id: 'UBL-CR-588',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemIdentification'],
  },
  {
    id: 'UBL-CR-588',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemIdentification'],
  },
  { id: 'UBL-CR-589', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:CatalogueDocumentReference'] },
  {
    id: 'UBL-CR-589',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:CatalogueDocumentReference'],
  },
  {
    id: 'UBL-CR-590',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ItemSpecificationDocumentReference'],
  },
  {
    id: 'UBL-CR-590',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ItemSpecificationDocumentReference'],
  },
  { id: 'UBL-CR-591', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:OriginCountry', 'cbc:Name'] },
  {
    id: 'UBL-CR-591',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:OriginCountry', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-592',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:CommodityClassification', 'cbc:NatureCode'],
  },
  {
    id: 'UBL-CR-592',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:CommodityClassification', 'cbc:NatureCode'],
  },
  {
    id: 'UBL-CR-593',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:CommodityClassification', 'cbc:CargoTypeCode'],
  },
  {
    id: 'UBL-CR-593',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:CommodityClassification',
      'cbc:CargoTypeCode',
    ],
  },
  {
    id: 'UBL-CR-594',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:CommodityClassification', 'cbc:CommodityCode'],
  },
  {
    id: 'UBL-CR-594',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:CommodityClassification',
      'cbc:CommodityCode',
    ],
  },
  { id: 'UBL-CR-595', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:TransactionConditions'] },
  { id: 'UBL-CR-595', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:TransactionConditions'] },
  { id: 'UBL-CR-596', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:HazardousItem'] },
  { id: 'UBL-CR-596', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:HazardousItem'] },
  {
    id: 'UBL-CR-597',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-597',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:Name'],
  },
  {
    id: 'UBL-CR-598',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:BaseUnitMeasure'],
  },
  {
    id: 'UBL-CR-598',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:BaseUnitMeasure',
    ],
  },
  {
    id: 'UBL-CR-599',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:PerUnitAmount'],
  },
  {
    id: 'UBL-CR-599',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:PerUnitAmount'],
  },
  {
    id: 'UBL-CR-600',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:TaxExemptionReasonCode',
    ],
  },
  {
    id: 'UBL-CR-600',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:TaxExemptionReasonCode',
    ],
  },
  {
    id: 'UBL-CR-601',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:TaxExemptionReason',
    ],
  },
  {
    id: 'UBL-CR-601',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:TaxExemptionReason',
    ],
  },
  {
    id: 'UBL-CR-602',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:TierRange'],
  },
  {
    id: 'UBL-CR-602',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:TierRange'],
  },
  {
    id: 'UBL-CR-603',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ClassifiedTaxCategory', 'cbc:TierRatePercent'],
  },
  {
    id: 'UBL-CR-603',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cbc:TierRatePercent',
    ],
  },
  {
    id: 'UBL-CR-604',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-604',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:Name',
    ],
  },
  {
    id: 'UBL-CR-605',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-605',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:TaxTypeCode',
    ],
  },
  {
    id: 'UBL-CR-606',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-606',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cbc:CurrencyCode',
    ],
  },
  {
    id: 'UBL-CR-607',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  {
    id: 'UBL-CR-607',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:ClassifiedTaxCategory',
      'cac:TaxScheme',
      'cac:JurisdictionRegionAddress',
    ],
  },
  {
    id: 'UBL-CR-608',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-608',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-609',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:NameCode'],
  },
  {
    id: 'UBL-CR-609',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:NameCode'],
  },
  {
    id: 'UBL-CR-610',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:TestMethod'],
  },
  {
    id: 'UBL-CR-610',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:TestMethod'],
  },
  {
    id: 'UBL-CR-611',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ValueQuantity'],
  },
  {
    id: 'UBL-CR-611',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ValueQuantity'],
  },
  {
    id: 'UBL-CR-612',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ValueQualifier'],
  },
  {
    id: 'UBL-CR-612',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cbc:ValueQualifier',
    ],
  },
  {
    id: 'UBL-CR-613',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ImportanceCode'],
  },
  {
    id: 'UBL-CR-613',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cbc:ImportanceCode',
    ],
  },
  {
    id: 'UBL-CR-614',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ListValue'],
  },
  {
    id: 'UBL-CR-614',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cbc:ListValue'],
  },
  {
    id: 'UBL-CR-615',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cac:UsabilityPeriod'],
  },
  {
    id: 'UBL-CR-615',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:UsabilityPeriod',
    ],
  },
  {
    id: 'UBL-CR-616',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:ItemPropertyGroup',
    ],
  },
  {
    id: 'UBL-CR-616',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:ItemPropertyGroup',
    ],
  },
  {
    id: 'UBL-CR-617',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:AdditionalItemProperty', 'cac:RangeDimension'],
  },
  {
    id: 'UBL-CR-617',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:RangeDimension',
    ],
  },
  {
    id: 'UBL-CR-618',
    segments: [
      'cac:InvoiceLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:ItemPropertyRange',
    ],
  },
  {
    id: 'UBL-CR-618',
    segments: [
      'cac:CreditNoteLine',
      'cac:Item',
      'cac:AdditionalItemProperty',
      'cac:ItemPropertyRange',
    ],
  },
  { id: 'UBL-CR-619', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ManufacturerParty'] },
  { id: 'UBL-CR-619', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ManufacturerParty'] },
  {
    id: 'UBL-CR-620',
    segments: ['cac:InvoiceLine', 'cac:Item', 'cac:InformationContentProviderParty'],
  },
  {
    id: 'UBL-CR-620',
    segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:InformationContentProviderParty'],
  },
  { id: 'UBL-CR-621', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:OriginAddress'] },
  { id: 'UBL-CR-621', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:OriginAddress'] },
  { id: 'UBL-CR-622', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:ItemInstance'] },
  { id: 'UBL-CR-622', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:ItemInstance'] },
  { id: 'UBL-CR-623', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:Certificate'] },
  { id: 'UBL-CR-623', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:Certificate'] },
  { id: 'UBL-CR-624', segments: ['cac:InvoiceLine', 'cac:Item', 'cac:Dimension'] },
  { id: 'UBL-CR-624', segments: ['cac:CreditNoteLine', 'cac:Item', 'cac:Dimension'] },
  { id: 'UBL-CR-625', segments: ['cac:InvoiceLine', 'cac:Price', 'cbc:PriceChangeReason'] },
  { id: 'UBL-CR-625', segments: ['cac:CreditNoteLine', 'cac:Price', 'cbc:PriceChangeReason'] },
  { id: 'UBL-CR-626', segments: ['cac:InvoiceLine', 'cac:Price', 'cbc:PriceTypeCode'] },
  { id: 'UBL-CR-626', segments: ['cac:CreditNoteLine', 'cac:Price', 'cbc:PriceTypeCode'] },
  { id: 'UBL-CR-627', segments: ['cac:InvoiceLine', 'cac:Price', 'cbc:PriceType'] },
  { id: 'UBL-CR-627', segments: ['cac:CreditNoteLine', 'cac:Price', 'cbc:PriceType'] },
  { id: 'UBL-CR-628', segments: ['cac:InvoiceLine', 'cac:Price', 'cbc:OrderableUnitFactorRate'] },
  {
    id: 'UBL-CR-628',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cbc:OrderableUnitFactorRate'],
  },
  { id: 'UBL-CR-629', segments: ['cac:InvoiceLine', 'cac:Price', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-629', segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:ValidityPeriod'] },
  { id: 'UBL-CR-630', segments: ['cac:InvoiceLine', 'cac:Price', 'cac:PriceList'] },
  { id: 'UBL-CR-630', segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:PriceList'] },
  { id: 'UBL-CR-632', segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:ID'] },
  {
    id: 'UBL-CR-632',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:ID'],
  },
  {
    id: 'UBL-CR-633',
    segments: [
      'cac:InvoiceLine',
      'cac:Price',
      'cac:AllowanceCharge',
      'cbc:AllowanceChargeReasonCode',
    ],
  },
  {
    id: 'UBL-CR-633',
    segments: [
      'cac:CreditNoteLine',
      'cac:Price',
      'cac:AllowanceCharge',
      'cbc:AllowanceChargeReasonCode',
    ],
  },
  {
    id: 'UBL-CR-634',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AllowanceChargeReason'],
  },
  {
    id: 'UBL-CR-634',
    segments: [
      'cac:CreditNoteLine',
      'cac:Price',
      'cac:AllowanceCharge',
      'cbc:AllowanceChargeReason',
    ],
  },
  {
    id: 'UBL-CR-635',
    segments: [
      'cac:InvoiceLine',
      'cac:Price',
      'cac:AllowanceCharge',
      'cbc:MultiplierFactorNumeric',
    ],
  },
  {
    id: 'UBL-CR-635',
    segments: [
      'cac:CreditNoteLine',
      'cac:Price',
      'cac:AllowanceCharge',
      'cbc:MultiplierFactorNumeric',
    ],
  },
  {
    id: 'UBL-CR-636',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:PrepaidIndicator'],
  },
  {
    id: 'UBL-CR-636',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:PrepaidIndicator'],
  },
  {
    id: 'UBL-CR-637',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:SequenceNumeric'],
  },
  {
    id: 'UBL-CR-637',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:SequenceNumeric'],
  },
  {
    id: 'UBL-CR-638',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AccountingCostCode'],
  },
  {
    id: 'UBL-CR-638',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AccountingCostCode'],
  },
  {
    id: 'UBL-CR-639',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AccountingCost'],
  },
  {
    id: 'UBL-CR-639',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:AccountingCost'],
  },
  {
    id: 'UBL-CR-640',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:PerUnitAmount'],
  },
  {
    id: 'UBL-CR-640',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cbc:PerUnitAmount'],
  },
  {
    id: 'UBL-CR-641',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:TaxCategory'],
  },
  {
    id: 'UBL-CR-641',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:TaxCategory'],
  },
  {
    id: 'UBL-CR-642',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:TaxTotal'],
  },
  {
    id: 'UBL-CR-642',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:TaxTotal'],
  },
  {
    id: 'UBL-CR-643',
    segments: ['cac:InvoiceLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:PaymentMeans'],
  },
  {
    id: 'UBL-CR-643',
    segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:AllowanceCharge', 'cac:PaymentMeans'],
  },
  { id: 'UBL-CR-644', segments: ['cac:InvoiceLine', 'cac:Price', 'cac:PricingExchangeRate'] },
  { id: 'UBL-CR-644', segments: ['cac:CreditNoteLine', 'cac:Price', 'cac:PricingExchangeRate'] },
  { id: 'UBL-CR-645', segments: ['cac:InvoiceLine', 'cac:DeliveryTerms'] },
  { id: 'UBL-CR-645', segments: ['cac:CreditNoteLine', 'cac:DeliveryTerms'] },
  { id: 'UBL-CR-646', segments: ['cac:InvoiceLine', 'cac:SubInvoiceLine'] },
  { id: 'UBL-CR-646', segments: ['cac:CreditNoteLine', 'cac:SubInvoiceLine'] },
  { id: 'UBL-CR-647', segments: ['cac:InvoiceLine', 'cac:ItemPriceExtension'] },
  { id: 'UBL-CR-647', segments: ['cac:CreditNoteLine', 'cac:ItemPriceExtension'] },
  { anywhere: true, id: 'UBL-CR-664', segments: ['cac:FinancialInstitution'] },
  {
    anywhere: true,
    id: 'UBL-CR-666',
    segments: ['cac:AdditionalDocumentReference', 'cac:Attachment'],
    special: 'document-type-code-130',
  },
  {
    anywhere: true,
    id: 'UBL-CR-669',
    segments: ['cac:Price', 'cac:AllowanceCharge', 'cbc:AllowanceChargeReasonCode'],
  },
  {
    anywhere: true,
    id: 'UBL-CR-670',
    segments: ['cac:Price', 'cac:AllowanceCharge', 'cbc:AllowanceChargeReason'],
  },
  {
    anywhere: true,
    id: 'UBL-CR-671',
    segments: ['cac:Price', 'cac:AllowanceCharge', 'cbc:MultiplierFactorNumeric'],
  },
  {
    anywhere: true,
    id: 'UBL-CR-673',
    segments: ['cac:AdditionalDocumentReference', 'cbc:DocumentDescription'],
    special: 'document-type-code-130',
  },
  { anywhere: true, id: 'UBL-CR-680', segments: ['cac:PaymentMeans', 'cac:PayerFinancialAccount'] },
  { id: 'UBL-CR-681', segments: ['cac:PaymentMeans', 'cbc:InstructionNote'] },
  { id: 'UBL-CR-682', segments: ['cac:Delivery', 'cac:DeliveryAddress'] },
];

/**
 * The 26 attributes the EN 16931 UBL subset forbids on a specific
 * element (`UBL-CR-648` to `UBL-CR-679`), as opposed to the ones it forbids everywhere.
 *
 * @example
 * ```ts
 * UBL_CR_ATTRIBUTE_TABLE[0]?.attribute; // 'schemeID'
 * ```
 */
export const UBL_CR_ATTRIBUTE_TABLE: readonly UblCrAttributeRule[] = [
  { attribute: 'schemeID', id: 'UBL-CR-648', segments: ['cbc:CustomizationID'] },
  { attribute: 'schemeID', id: 'UBL-CR-649', segments: ['cbc:ProfileID'] },
  { attribute: 'schemeID', id: 'UBL-CR-650', segments: ['cbc:ID'] },
  { attribute: 'schemeID', id: 'UBL-CR-651', segments: ['cbc:SalesOrderID'] },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-652',
    segments: ['cac:PartyTaxScheme', 'cbc:CompanyID'],
  },
  { attribute: 'schemeID', id: 'UBL-CR-653', segments: ['cac:PaymentMeans', 'cbc:PaymentID'] },
  {
    attribute: 'schemeID',
    id: 'UBL-CR-654',
    segments: ['cac:PaymentMeans', 'cac:PayeeFinancialAccount', 'cbc:ID'],
  },
  {
    attribute: 'schemeID',
    id: 'UBL-CR-655',
    segments: [
      'cac:PaymentMeans',
      'cac:PayeeFinancialAccount',
      'cac:FinancialInstitutionBranch',
      'cbc:ID',
    ],
  },
  { attribute: 'listID', id: 'UBL-CR-656', segments: ['cbc:InvoiceTypeCode'] },
  { attribute: 'listID', id: 'UBL-CR-657', segments: ['cbc:DocumentCurrencyCode'] },
  { attribute: 'listID', id: 'UBL-CR-658', segments: ['cbc:TaxCurrencyCode'] },
  {
    attribute: 'listID',
    id: 'UBL-CR-659',
    segments: ['cac:AdditionalDocumentReference', 'cbc:DocumentTypeCode'],
  },
  {
    attribute: 'listID',
    anywhere: true,
    id: 'UBL-CR-660',
    segments: ['cac:Country', 'cbc:IdentificationCode'],
  },
  { attribute: 'listID', id: 'UBL-CR-661', segments: ['cac:PaymentMeans', 'cbc:PaymentMeansCode'] },
  {
    attribute: 'listID',
    anywhere: true,
    id: 'UBL-CR-662',
    segments: ['cbc:AllowanceChargeReasonCode'],
  },
  { attribute: 'unitCodeListID', anywhere: true, id: 'UBL-CR-663', segments: [] },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-665',
    segments: ['cac:AdditionalDocumentReference', 'cbc:ID'],
    special: 'document-type-code-not-130',
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-667',
    segments: ['cac:BuyersItemIdentification', 'cbc:ID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-668',
    segments: ['cac:SellersItemIdentification', 'cbc:ID'],
  },
  { attribute: 'listID', id: 'UBL-CR-672', segments: ['cbc:CreditNoteTypeCode'] },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-674',
    segments: ['cbc:PrimaryAccountNumberID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-675',
    segments: ['cac:CardAccount', 'cbc:NetworkID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-676',
    segments: ['cac:PaymentMandate', 'cbc:ID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-677',
    segments: ['cac:PaymentMandate', 'cac:PayerFinancialAccount', 'cbc:ID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-678',
    segments: ['cac:TaxCategory', 'cbc:ID'],
  },
  {
    attribute: 'schemeID',
    anywhere: true,
    id: 'UBL-CR-679',
    segments: ['cac:ClassifiedTaxCategory', 'cbc:ID'],
  },
];

/**
 * The 55 cardinality caps of the EN 16931 UBL subset, one row per
 * context alternative. The parser counts each one per element the context selects, and reports
 * it once for that element.
 *
 * @example
 * ```ts
 * UBL_SR_TABLE.find((rule) => rule.id === 'UBL-SR-08')?.max; // 1
 * ```
 */
export const UBL_SR_TABLE: readonly UblSrRule[] = [
  {
    childSegments: ['cac:ContractDocumentReference', 'cbc:ID'],
    contextSegments: [],
    id: 'UBL-SR-01',
    max: 1,
  },
  {
    childSegments: ['cac:ReceiptDocumentReference', 'cbc:ID'],
    contextSegments: [],
    id: 'UBL-SR-02',
    max: 1,
  },
  {
    childSegments: ['cac:DespatchDocumentReference', 'cbc:ID'],
    contextSegments: [],
    id: 'UBL-SR-03',
    max: 1,
  },
  { childSegments: ['cac:PaymentTerms', 'cbc:Note'], contextSegments: [], id: 'UBL-SR-05', max: 1 },
  {
    anywhere: true,
    childSegments: ['cac:InvoiceDocumentReference'],
    contextSegments: ['cac:BillingReference'],
    id: 'UBL-SR-06',
    max: 1,
  },
  { childSegments: ['cac:InvoicePeriod'], contextSegments: [], id: 'UBL-SR-08', max: 1 },
  {
    childSegments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationName',
    ],
    contextSegments: [],
    id: 'UBL-SR-09',
    max: 1,
  },
  {
    childSegments: ['cac:AccountingSupplierParty', 'cac:Party', 'cac:PartyName', 'cbc:Name'],
    contextSegments: [],
    id: 'UBL-SR-10',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyID',
    ],
    contextSegments: [],
    id: 'UBL-SR-11',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:CompanyID',
    ],
    contextSegments: [],
    id: 'UBL-SR-12',
    max: 1,
    special: 'tax-scheme-vat',
  },
  {
    childSegments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:CompanyID',
    ],
    contextSegments: [],
    id: 'UBL-SR-13',
    max: 1,
    special: 'tax-scheme-not-vat',
  },
  {
    childSegments: [
      'cac:AccountingSupplierParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyLegalForm',
    ],
    contextSegments: [],
    id: 'UBL-SR-14',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:RegistrationName',
    ],
    contextSegments: [],
    id: 'UBL-SR-15',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyIdentification',
      'cbc:ID',
    ],
    contextSegments: [],
    id: 'UBL-SR-16',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyLegalEntity',
      'cbc:CompanyID',
    ],
    contextSegments: [],
    id: 'UBL-SR-17',
    max: 1,
  },
  {
    childSegments: [
      'cac:AccountingCustomerParty',
      'cac:Party',
      'cac:PartyTaxScheme',
      'cbc:CompanyID',
    ],
    contextSegments: [],
    id: 'UBL-SR-18',
    max: 1,
    special: 'tax-scheme-vat',
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyName', 'cbc:Name'],
    contextSegments: ['cac:PayeeParty'],
    id: 'UBL-SR-19',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyIdentification', 'cbc:ID'],
    contextSegments: ['cac:PayeeParty'],
    id: 'UBL-SR-20',
    max: 1,
    special: 'scheme-id-not-sepa',
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyLegalEntity', 'cbc:CompanyID'],
    contextSegments: ['cac:PayeeParty'],
    id: 'UBL-SR-21',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyName', 'cbc:Name'],
    contextSegments: ['cac:TaxRepresentativeParty'],
    id: 'UBL-SR-22',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyTaxScheme', 'cbc:CompanyID'],
    contextSegments: ['cac:TaxRepresentativeParty'],
    id: 'UBL-SR-23',
    max: 1,
  },
  { childSegments: ['cac:Delivery'], contextSegments: [], id: 'UBL-SR-24', max: 1 },
  {
    anywhere: true,
    childSegments: ['cac:DeliveryParty', 'cac:PartyName', 'cbc:Name'],
    contextSegments: ['cac:Delivery'],
    id: 'UBL-SR-25',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cbc:PaymentID'],
    contextSegments: ['cac:PaymentMeans'],
    id: 'UBL-SR-26',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cbc:PaymentMeansCode'],
    contextSegments: ['cac:PaymentMeans'],
    id: 'UBL-SR-27',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:PaymentMandate', 'cbc:ID'],
    contextSegments: ['cac:PaymentMeans'],
    id: 'UBL-SR-28',
    max: 1,
  },
  {
    anywhere: true,
    chargeIndicator: false,
    childSegments: ['cbc:AllowanceChargeReason'],
    contextSegments: ['cac:AllowanceCharge'],
    id: 'UBL-SR-30',
    max: 1,
  },
  {
    anywhere: true,
    chargeIndicator: true,
    childSegments: ['cbc:AllowanceChargeReason'],
    contextSegments: ['cac:AllowanceCharge'],
    id: 'UBL-SR-31',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:TaxCategory', 'cbc:TaxExemptionReason'],
    contextSegments: ['cac:TaxSubtotal'],
    id: 'UBL-SR-32',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cbc:DocumentDescription'],
    contextSegments: ['cac:AdditionalDocumentReference'],
    id: 'UBL-SR-33',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cbc:Note'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-34',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cbc:Note'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-34',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:OrderLineReference', 'cbc:LineID'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-35',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:OrderLineReference', 'cbc:LineID'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-35',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:InvoicePeriod'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-36',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:InvoicePeriod'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-36',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Price', 'cac:AllowanceCharge', 'cbc:Amount'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-37',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Price', 'cac:AllowanceCharge', 'cbc:Amount'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-37',
    max: 1,
  },
  {
    childSegments: ['cac:ProjectReference', 'cbc:ID'],
    contextSegments: [],
    id: 'UBL-SR-39',
    max: 1,
  },
  {
    childSegments: ['cac:AccountingCustomerParty', 'cac:Party', 'cac:PartyName', 'cbc:Name'],
    contextSegments: [],
    id: 'UBL-SR-40',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:PartyTaxScheme'],
    contextSegments: ['cac:AccountingSupplierParty', 'cac:Party'],
    id: 'UBL-SR-42',
    max: 2,
  },
  {
    childSegments: ['cac:PaymentMeans', 'cbc:PaymentDueDate'],
    contextSegments: [],
    id: 'UBL-SR-45',
    max: 1,
  },
  {
    attribute: 'name',
    childSegments: ['cac:PaymentMeans', 'cbc:PaymentMeansCode'],
    contextSegments: [],
    id: 'UBL-SR-46',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Item', 'cac:ClassifiedTaxCategory'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-48',
    max: 1,
    min: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Item', 'cac:ClassifiedTaxCategory'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-48',
    max: 1,
    min: 1,
  },
  {
    childSegments: ['cac:InvoicePeriod', 'cbc:DescriptionCode'],
    contextSegments: [],
    id: 'UBL-SR-49',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Item', 'cbc:Description'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-50',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:Item', 'cbc:Description'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-50',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:AddressLine'],
    contextSegments: ['cac:PostalAddress'],
    id: 'UBL-SR-51',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:AddressLine'],
    contextSegments: ['cac:Address'],
    id: 'UBL-SR-51',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:DocumentReference'],
    contextSegments: ['cac:InvoiceLine'],
    id: 'UBL-SR-52',
    max: 1,
  },
  {
    anywhere: true,
    childSegments: ['cac:DocumentReference'],
    contextSegments: ['cac:CreditNoteLine'],
    id: 'UBL-SR-52',
    max: 1,
  },
  {
    childSegments: ['cac:PaymentMeans', 'cac:CardAccount'],
    contextSegments: [],
    id: 'UBL-SR-54',
    max: 1,
  },
  {
    childSegments: ['cac:PaymentMeans', 'cac:PaymentMandate'],
    contextSegments: [],
    id: 'UBL-SR-55',
    max: 1,
  },
  {
    childSegments: ['cac:OriginatorDocumentReference', 'cbc:ID'],
    contextSegments: [],
    id: 'UBL-SR-56',
    max: 1,
  },
];

/**
 * The attributes the EN 16931 UBL subset forbids everywhere (`UBL-DT-08` to `UBL-DT-28`), keyed
 * by attribute name. `@name` is the exception that proves the rule: it is allowed on
 * `cbc:PaymentMeansCode`, where Peppol uses it for the payment means name.
 *
 * @example
 * ```ts
 * UBL_DT_ATTRIBUTE_TABLE['name']; // { allowedOn: ['cbc:PaymentMeansCode'], id: 'UBL-DT-18' }
 * ```
 */
export const UBL_DT_ATTRIBUTE_TABLE: Readonly<Record<string, UblDtAttributeRule>> = {
  characterSetCode: { id: 'UBL-DT-25' },
  currencyCodeListVersionID: { id: 'UBL-DT-24' },
  encodingCode: { id: 'UBL-DT-26' },
  format: { id: 'UBL-DT-12' },
  languageID: { id: 'UBL-DT-19' },
  languageLocaleID: { id: 'UBL-DT-22' },
  listAgencyID: { id: 'UBL-DT-28' },
  listAgencyName: { id: 'UBL-DT-16' },
  listName: { id: 'UBL-DT-17' },
  listSchemeURI: { id: 'UBL-DT-21' },
  listURI: { id: 'UBL-DT-20' },
  name: { allowedOn: ['cbc:PaymentMeansCode'], id: 'UBL-DT-18' },
  schemeAgencyID: { id: 'UBL-DT-27' },
  schemeAgencyName: { id: 'UBL-DT-09' },
  schemeDataURI: { id: 'UBL-DT-10' },
  schemeName: { id: 'UBL-DT-08' },
  schemeURI: { id: 'UBL-DT-11' },
  unitCodeListAgencyIdentifier: { id: 'UBL-DT-14' },
  unitCodeListAgencyName: { id: 'UBL-DT-15' },
  unitCodeListIdentifier: { id: 'UBL-DT-13' },
  uri: { id: 'UBL-DT-23' },
};

/**
 * What each of the 747 rules of the tables above says when it fires: the
 * Schematron message and the severity it is flagged with, so a structural diagnostic is worded
 * by the specification without the parser depending on the validator. `UBL-DT-01` is worded
 * too: the parser reports it on the amounts inside an element it dropped.
 *
 * @example
 * ```ts
 * UBL_RULE_TABLE['UBL-SR-08']?.severity; // 'fatal'
 * ```
 */
export const UBL_RULE_TABLE: Readonly<Record<string, UblRuleInfo>> = {
  'UBL-CR-001': { message: 'A UBL invoice should not include extensions', severity: 'warning' },
  'UBL-CR-002': {
    message: 'A UBL invoice should not include the UBLVersionID or it should be 2.1',
    severity: 'warning',
  },
  'UBL-CR-003': {
    message: 'A UBL invoice should not include the ProfileExecutionID',
    severity: 'warning',
  },
  'UBL-CR-004': {
    message: 'A UBL invoice should not include the CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-005': { message: 'A UBL invoice should not include the UUID', severity: 'warning' },
  'UBL-CR-006': { message: 'A UBL invoice should not include the IssueTime', severity: 'warning' },
  'UBL-CR-007': {
    message: 'A UBL invoice should not include the PricingCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-008': {
    message: 'A UBL invoice should not include the PaymentCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-009': {
    message: 'A UBL invoice should not include the PaymentAlternativeCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-010': {
    message: 'A UBL invoice should not include the AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-011': {
    message: 'A UBL invoice should not include the LineCountNumeric',
    severity: 'warning',
  },
  'UBL-CR-012': {
    message: 'A UBL invoice should not include the InvoicePeriod StartTime',
    severity: 'warning',
  },
  'UBL-CR-013': {
    message: 'A UBL invoice should not include the InvoicePeriod EndTime',
    severity: 'warning',
  },
  'UBL-CR-014': {
    message: 'A UBL invoice should not include the InvoicePeriod DurationMeasure',
    severity: 'warning',
  },
  'UBL-CR-015': {
    message: 'A UBL invoice should not include the InvoicePeriod Description',
    severity: 'warning',
  },
  'UBL-CR-016': {
    message: 'A UBL invoice should not include the OrderReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-017': {
    message: 'A UBL invoice should not include the OrderReference UUID',
    severity: 'warning',
  },
  'UBL-CR-018': {
    message: 'A UBL invoice should not include the OrderReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-019': {
    message: 'A UBL invoice should not include the OrderReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-020': {
    message: 'A UBL invoice should not include the OrderReference CustomerReference',
    severity: 'warning',
  },
  'UBL-CR-021': {
    message: 'A UBL invoice should not include the OrderReference OrderTypeCode',
    severity: 'warning',
  },
  'UBL-CR-022': {
    message: 'A UBL invoice should not include the OrderReference DocumentReference',
    severity: 'warning',
  },
  'UBL-CR-023': {
    message: 'A UBL invoice should not include the BillingReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-024': {
    message: 'A UBL invoice should not include the BillingReference UUID',
    severity: 'warning',
  },
  'UBL-CR-025': {
    message: 'A UBL invoice should not include the BillingReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-026': {
    message: 'A UBL invoice should not include the BillingReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-027': {
    message: 'A UBL invoice should not include the BillingReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-028': {
    message: 'A UBL invoice should not include the BillingReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-029': {
    message: 'A UBL invoice should not include the BillingReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-030': {
    message: 'A UBL invoice should not include the BillingReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-031': {
    message: 'A UBL invoice should not include the BillingReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-032': {
    message: 'A UBL invoice should not include the BillingReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-033': {
    message: 'A UBL invoice should not include the BillingReference DocumenDescription',
    severity: 'warning',
  },
  'UBL-CR-034': {
    message: 'A UBL invoice should not include the BillingReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-035': {
    message: 'A UBL invoice should not include the BillingReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-036': {
    message: 'A UBL invoice should not include the BillingReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-037': {
    message: 'A UBL invoice should not include the BillingReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-038': {
    message:
      'A UBL invoice should not include the BillingReference SelfBilledInvoiceDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-039': {
    message: 'A UBL invoice should not include the BillingReference CreditNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-040': {
    message:
      'A UBL invoice should not include the BillingReference SelfBilledCreditNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-041': {
    message: 'A UBL invoice should not include the BillingReference DebitNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-042': {
    message: 'A UBL invoice should not include the BillingReference ReminderDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-043': {
    message: 'A UBL invoice should not include the BillingReference AdditionalDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-044': {
    message: 'A UBL invoice should not include the BillingReference BillingReferenceLine',
    severity: 'warning',
  },
  'UBL-CR-045': {
    message: 'A UBL invoice should not include the DespatchDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-046': {
    message: 'A UBL invoice should not include the DespatchDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-047': {
    message: 'A UBL invoice should not include the DespatchDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-048': {
    message: 'A UBL invoice should not include the DespatchDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-049': {
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-050': {
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-051': {
    message: 'A UBL invoice should not include the DespatchDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-052': {
    message: 'A UBL invoice should not include the DespatchDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-053': {
    message: 'A UBL invoice should not include the DespatchDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-054': {
    message: 'A UBL invoice should not include the DespatchDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-055': {
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-056': {
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-057': {
    message: 'A UBL invoice should not include the DespatchDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-058': {
    message: 'A UBL invoice should not include the DespatchDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-059': {
    message: 'A UBL invoice should not include the DespatchDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-060': {
    message: 'A UBL invoice should not include the DespatchDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-061': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-062': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-063': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-064': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-065': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-066': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-067': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-068': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-069': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-070': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-071': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-072': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-073': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-074': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-075': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-076': {
    message: 'A UBL invoice should not include the ReceiptDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-077': {
    message: 'A UBL invoice should not include the StatementDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-078': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-079': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-080': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-081': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-082': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-083': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-084': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-085': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-086': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-087': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-088': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-089': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-090': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-091': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-092': {
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-093': {
    message:
      'A UBL invoice should not include the OriginatorDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-094': {
    message: 'A UBL invoice should not include the ContractDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-095': {
    message: 'A UBL invoice should not include the ContractDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-096': {
    message: 'A UBL invoice should not include the ContractDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-097': {
    message: 'A UBL invoice should not include the ContractDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-098': {
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-099': {
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-100': {
    message: 'A UBL invoice should not include the ContractDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-101': {
    message: 'A UBL invoice should not include the ContractDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-102': {
    message: 'A UBL invoice should not include the ContractDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-103': {
    message: 'A UBL invoice should not include the ContractDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-104': {
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-105': {
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-106': {
    message: 'A UBL invoice should not include the ContractDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-107': {
    message: 'A UBL invoice should not include the ContractDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-108': {
    message: 'A UBL invoice should not include the ContractDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-109': {
    message: 'A UBL invoice should not include the ContractDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-110': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-111': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-112': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-113': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-114': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-115': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-116': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-117': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-118': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-119': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-121': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External DocumentHash',
    severity: 'warning',
  },
  'UBL-CR-122': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External HashAlgorithmMethod',
    severity: 'warning',
  },
  'UBL-CR-123': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External ExpiryDate',
    severity: 'warning',
  },
  'UBL-CR-124': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External ExpiryTime',
    severity: 'warning',
  },
  'UBL-CR-125': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External MimeCode',
    severity: 'warning',
  },
  'UBL-CR-126': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External FormatCode',
    severity: 'warning',
  },
  'UBL-CR-127': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External EncodingCode',
    severity: 'warning',
  },
  'UBL-CR-128': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External CharacterSetCode',
    severity: 'warning',
  },
  'UBL-CR-129': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External FileName',
    severity: 'warning',
  },
  'UBL-CR-130': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External Descriprion',
    severity: 'warning',
  },
  'UBL-CR-131': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-132': {
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-133': {
    message:
      'A UBL invoice should not include the AdditionalDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-134': {
    message: 'A UBL invoice should not include the ProjectReference UUID',
    severity: 'warning',
  },
  'UBL-CR-135': {
    message: 'A UBL invoice should not include the ProjectReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-136': {
    message: 'A UBL invoice should not include the ProjectReference WorkPhaseReference',
    severity: 'warning',
  },
  'UBL-CR-137': { message: 'A UBL invoice should not include the Signature', severity: 'warning' },
  'UBL-CR-138': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty CustomerAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-139': {
    message: 'A UBL invoice should not include the AccountingSupplierParty AdditionalAccountID',
    severity: 'warning',
  },
  'UBL-CR-140': {
    message: 'A UBL invoice should not include the AccountingSupplierParty DataSendingCapability',
    severity: 'warning',
  },
  'UBL-CR-141': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-142': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-143': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-144': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-145': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-146': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Language',
    severity: 'warning',
  },
  'UBL-CR-147': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-148': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-149': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-150': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-151': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-152': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-153': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-154': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-155': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-156': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-157': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-158': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-159': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-160': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-161': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-162': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-163': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-164': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-165': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-166': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-167': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-168': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-169': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-170': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-171': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-172': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-173': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-174': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-175': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-176': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-177': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-178': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-179': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-180': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-181': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-182': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-183': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-184': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-185': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-186': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-187': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-188': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-189': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact ID',
    severity: 'warning',
  },
  'UBL-CR-190': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact Telefax',
    severity: 'warning',
  },
  'UBL-CR-191': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact Note',
    severity: 'warning',
  },
  'UBL-CR-192': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party Contact OtherCommunication',
    severity: 'warning',
  },
  'UBL-CR-193': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Person',
    severity: 'warning',
  },
  'UBL-CR-194': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party AgentParty',
    severity: 'warning',
  },
  'UBL-CR-195': {
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-196': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-197': {
    message: 'A UBL invoice should not include the AccountingSupplierParty Party FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-198': {
    message: 'A UBL invoice should not include the AccountingSupplierParty DespatchContact',
    severity: 'warning',
  },
  'UBL-CR-199': {
    message: 'A UBL invoice should not include the AccountingSupplierParty AccountingContact',
    severity: 'warning',
  },
  'UBL-CR-200': {
    message: 'A UBL invoice should not include the AccountingSupplierParty SellerContact',
    severity: 'warning',
  },
  'UBL-CR-201': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty CustomerAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-202': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty SupplierAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-203': {
    message: 'A UBL invoice should not include the AccountingCustomerParty AdditionalAccountID',
    severity: 'warning',
  },
  'UBL-CR-204': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-205': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-206': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-207': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-208': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-209': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Language',
    severity: 'warning',
  },
  'UBL-CR-210': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-211': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-212': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-213': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-214': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-215': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-216': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-217': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-218': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-219': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-220': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-221': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-222': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-223': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-224': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-225': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-226': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-227': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-228': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-229': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-230': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-231': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-232': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-233': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-234': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-235': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-236': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-237': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-238': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-239': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-240': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-241': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-242': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-243': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-244': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLegalForm',
    severity: 'warning',
  },
  'UBL-CR-245': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-246': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-247': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-248': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-249': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-250': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-251': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-252': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-253': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact ID',
    severity: 'warning',
  },
  'UBL-CR-254': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact Telefax',
    severity: 'warning',
  },
  'UBL-CR-255': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact Note',
    severity: 'warning',
  },
  'UBL-CR-256': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party Contact OtherCommunication',
    severity: 'warning',
  },
  'UBL-CR-257': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Person',
    severity: 'warning',
  },
  'UBL-CR-258': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party AgentParty',
    severity: 'warning',
  },
  'UBL-CR-259': {
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-260': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-261': {
    message: 'A UBL invoice should not include the AccountingCustomerParty Party FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-262': {
    message: 'A UBL invoice should not include the AccountingCustomerParty DeliveryContact',
    severity: 'warning',
  },
  'UBL-CR-263': {
    message: 'A UBL invoice should not include the AccountingCustomerParty AccountingContact',
    severity: 'warning',
  },
  'UBL-CR-264': {
    message: 'A UBL invoice should not include the AccountingCustomerParty BuyerContact',
    severity: 'warning',
  },
  'UBL-CR-265': {
    message: 'A UBL invoice should not include the PayeeParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-266': {
    message: 'A UBL invoice should not include the PayeeParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-267': {
    message: 'A UBL invoice should not include the PayeeParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-268': {
    message: 'A UBL invoice should not include the PayeeParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-269': {
    message: 'A UBL invoice should not include the PayeeParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-270': {
    message: 'A UBL invoice should not include the PayeeParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-271': {
    message: 'A UBL invoice should not include the PayeeParty Language',
    severity: 'warning',
  },
  'UBL-CR-272': {
    message: 'A UBL invoice should not include the PayeeParty PostalAddress',
    severity: 'warning',
  },
  'UBL-CR-273': {
    message: 'A UBL invoice should not include the PayeeParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-274': {
    message: 'A UBL invoice should not include the PayeeParty PartyTaxScheme',
    severity: 'warning',
  },
  'UBL-CR-275': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-276': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-277': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-278': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-279': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLegalForm',
    severity: 'warning',
  },
  'UBL-CR-280': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-281': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-282': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-283': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-284': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-285': {
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-286': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-287': {
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-288': {
    message: 'A UBL invoice should not include the PayeeParty Contact',
    severity: 'warning',
  },
  'UBL-CR-289': {
    message: 'A UBL invoice should not include the PayeeParty Person',
    severity: 'warning',
  },
  'UBL-CR-290': {
    message: 'A UBL invoice should not include the PayeeParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-291': {
    message: 'A UBL invoice should not include the PayeeParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-292': {
    message: 'A UBL invoice should not include the PayeeParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-293': {
    message: 'A UBL invoice should not include the PayeeParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-294': {
    message: 'A UBL invoice should not include the BuyerCustomerParty',
    severity: 'warning',
  },
  'UBL-CR-295': {
    message: 'A UBL invoice should not include the SellerSupplierParty',
    severity: 'warning',
  },
  'UBL-CR-296': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-297': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-298': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-299': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-300': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-301': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-302': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PartyIdentification',
    severity: 'warning',
  },
  'UBL-CR-303': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty Language',
    severity: 'warning',
  },
  'UBL-CR-304': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-305': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-306': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-307': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-308': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-309': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-310': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-311': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-312': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-313': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-314': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-315': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-316': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-317': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-318': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-319': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-320': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-321': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-322': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-323': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-324': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-325': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-326': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-327': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-328': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-329': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-330': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-331': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-332': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-333': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-334': {
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-335': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PartyLegalEntity',
    severity: 'warning',
  },
  'UBL-CR-336': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty Contact',
    severity: 'warning',
  },
  'UBL-CR-337': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty Person',
    severity: 'warning',
  },
  'UBL-CR-338': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-339': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-340': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-341': {
    message: 'A UBL invoice should not include the TaxRepresentativeParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-342': {
    message: 'A UBL invoice should not include the Delivery ID',
    severity: 'warning',
  },
  'UBL-CR-343': {
    message: 'A UBL invoice should not include the Delivery Quantity',
    severity: 'warning',
  },
  'UBL-CR-344': {
    message: 'A UBL invoice should not include the Delivery MinimumQuantity',
    severity: 'warning',
  },
  'UBL-CR-345': {
    message: 'A UBL invoice should not include the Delivery MaximumQuantity',
    severity: 'warning',
  },
  'UBL-CR-346': {
    message: 'A UBL invoice should not include the Delivery ActualDeliveryTime',
    severity: 'warning',
  },
  'UBL-CR-347': {
    message: 'A UBL invoice should not include the Delivery LatestDeliveryDate',
    severity: 'warning',
  },
  'UBL-CR-348': {
    message: 'A UBL invoice should not include the Delivery LatestDeliveryTime',
    severity: 'warning',
  },
  'UBL-CR-349': {
    message: 'A UBL invoice should not include the Delivery ReleaseID',
    severity: 'warning',
  },
  'UBL-CR-350': {
    message: 'A UBL invoice should not include the Delivery TrackingID',
    severity: 'warning',
  },
  'UBL-CR-351': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Description',
    severity: 'warning',
  },
  'UBL-CR-352': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Conditions',
    severity: 'warning',
  },
  'UBL-CR-353': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation CountrySubentity',
    severity: 'warning',
  },
  'UBL-CR-354': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-355': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation LocationTypeCode',
    severity: 'warning',
  },
  'UBL-CR-356': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation InformationURI',
    severity: 'warning',
  },
  'UBL-CR-357': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Name',
    severity: 'warning',
  },
  'UBL-CR-358': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-359': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address ID',
    severity: 'warning',
  },
  'UBL-CR-360': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-361': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-362': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Postbox',
    severity: 'warning',
  },
  'UBL-CR-363': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Floor',
    severity: 'warning',
  },
  'UBL-CR-364': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Room',
    severity: 'warning',
  },
  'UBL-CR-365': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address BlockName',
    severity: 'warning',
  },
  'UBL-CR-366': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address BuildingName',
    severity: 'warning',
  },
  'UBL-CR-367': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-368': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-369': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Department',
    severity: 'warning',
  },
  'UBL-CR-370': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-371': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address MarkCare',
    severity: 'warning',
  },
  'UBL-CR-372': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-373': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-374': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-375': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Region',
    severity: 'warning',
  },
  'UBL-CR-376': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address District',
    severity: 'warning',
  },
  'UBL-CR-377': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-378': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Country Name',
    severity: 'warning',
  },
  'UBL-CR-379': {
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-380': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation SubsidiaryLocation',
    severity: 'warning',
  },
  'UBL-CR-381': {
    message: 'A UBL invoice should not include the Delivery DeliveryLocation LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-382': {
    message: 'A UBL invoice should not include the Delivery AlternativeDeliveryLocation',
    severity: 'warning',
  },
  'UBL-CR-383': {
    message: 'A UBL invoice should not include the Delivery RequestedDeliveryPeriod',
    severity: 'warning',
  },
  'UBL-CR-384': {
    message: 'A UBL invoice should not include the Delivery EstimatedDeliveryPeriod',
    severity: 'warning',
  },
  'UBL-CR-385': {
    message: 'A UBL invoice should not include the Delivery CarrierParty',
    severity: 'warning',
  },
  'UBL-CR-386': {
    message: 'A UBL invoice should not include the DeliveryParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-387': {
    message: 'A UBL invoice should not include the DeliveryParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-388': {
    message: 'A UBL invoice should not include the DeliveryParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-389': {
    message: 'A UBL invoice should not include the DeliveryParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-390': {
    message: 'A UBL invoice should not include the DeliveryParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-391': {
    message: 'A UBL invoice should not include the DeliveryParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-392': {
    message: 'A UBL invoice should not include the DeliveryParty PartyIdentification',
    severity: 'warning',
  },
  'UBL-CR-393': {
    message: 'A UBL invoice should not include the DeliveryParty Language',
    severity: 'warning',
  },
  'UBL-CR-394': {
    message: 'A UBL invoice should not include the DeliveryParty PostalAddress',
    severity: 'warning',
  },
  'UBL-CR-395': {
    message: 'A UBL invoice should not include the DeliveryParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-396': {
    message: 'A UBL invoice should not include the DeliveryParty PartyTaxScheme',
    severity: 'warning',
  },
  'UBL-CR-397': {
    message: 'A UBL invoice should not include the DeliveryParty PartyLegalEntity',
    severity: 'warning',
  },
  'UBL-CR-398': {
    message: 'A UBL invoice should not include the DeliveryParty Contact',
    severity: 'warning',
  },
  'UBL-CR-399': {
    message: 'A UBL invoice should not include the DeliveryParty Person',
    severity: 'warning',
  },
  'UBL-CR-400': {
    message: 'A UBL invoice should not include the DeliveryParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-401': {
    message: 'A UBL invoice should not include the DeliveryParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-402': {
    message: 'A UBL invoice should not include the DeliveryParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-403': {
    message: 'A UBL invoice should not include the DeliveryParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-404': {
    message: 'A UBL invoice should not include the Delivery NotifyParty',
    severity: 'warning',
  },
  'UBL-CR-405': {
    message: 'A UBL invoice should not include the Delivery Despatch',
    severity: 'warning',
  },
  'UBL-CR-406': {
    message: 'A UBL invoice should not include the Delivery DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-407': {
    message: 'A UBL invoice should not include the Delivery MinimumDeliveryUnit',
    severity: 'warning',
  },
  'UBL-CR-408': {
    message: 'A UBL invoice should not include the Delivery MaximumDeliveryUnit',
    severity: 'warning',
  },
  'UBL-CR-409': {
    message: 'A UBL invoice should not include the Delivery Shipment',
    severity: 'warning',
  },
  'UBL-CR-410': {
    message: 'A UBL invoice should not include the DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-411': {
    message: 'A UBL invoice should not include the PaymentMeans ID',
    severity: 'warning',
  },
  'UBL-CR-412': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentDueDate',
    severity: 'warning',
  },
  'UBL-CR-413': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentChannelCode',
    severity: 'warning',
  },
  'UBL-CR-414': {
    message: 'A UBL invoice should not include the PaymentMeans InstructionID',
    severity: 'warning',
  },
  'UBL-CR-415': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CardTypeCode',
    severity: 'warning',
  },
  'UBL-CR-416': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ValidityStartDate',
    severity: 'warning',
  },
  'UBL-CR-417': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ExpiryDate',
    severity: 'warning',
  },
  'UBL-CR-418': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount IssuerID',
    severity: 'warning',
  },
  'UBL-CR-419': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount IssueNumberID',
    severity: 'warning',
  },
  'UBL-CR-420': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CV2ID',
    severity: 'warning',
  },
  'UBL-CR-421': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CardChipCode',
    severity: 'warning',
  },
  'UBL-CR-422': {
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ChipApplicationID',
    severity: 'warning',
  },
  'UBL-CR-424': {
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AliasName',
    severity: 'warning',
  },
  'UBL-CR-425': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AccountTypeCode',
    severity: 'warning',
  },
  'UBL-CR-426': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AccountFormatCode',
    severity: 'warning',
  },
  'UBL-CR-427': {
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-428': {
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount PaymentNote',
    severity: 'warning',
  },
  'UBL-CR-429': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch Name',
    severity: 'warning',
  },
  'UBL-CR-430': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch FinancialInstitution Name',
    severity: 'warning',
  },
  'UBL-CR-431': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch FinancialInstitution Address',
    severity: 'warning',
  },
  'UBL-CR-432': {
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch Address',
    severity: 'warning',
  },
  'UBL-CR-433': {
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount Country',
    severity: 'warning',
  },
  'UBL-CR-434': {
    message: 'A UBL invoice should not include the PaymentMeans CreditAccount',
    severity: 'warning',
  },
  'UBL-CR-435': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate MandateTypeCode',
    severity: 'warning',
  },
  'UBL-CR-436': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate MaximumPaymentInstructionsNumeric',
    severity: 'warning',
  },
  'UBL-CR-437': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate MaximumPaidAmount',
    severity: 'warning',
  },
  'UBL-CR-438': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate SignatureID',
    severity: 'warning',
  },
  'UBL-CR-439': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate PayerParty',
    severity: 'warning',
  },
  'UBL-CR-440': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount Name',
    severity: 'warning',
  },
  'UBL-CR-441': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AliasName',
    severity: 'warning',
  },
  'UBL-CR-442': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AccountTypeCode',
    severity: 'warning',
  },
  'UBL-CR-443': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AccountFormatCode',
    severity: 'warning',
  },
  'UBL-CR-444': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-445': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount PaymentNote',
    severity: 'warning',
  },
  'UBL-CR-446': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount FinancialInstitutionBranch',
    severity: 'warning',
  },
  'UBL-CR-447': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount Country',
    severity: 'warning',
  },
  'UBL-CR-448': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-449': {
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PaymentReversalPeriod',
    severity: 'warning',
  },
  'UBL-CR-450': {
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate Clause',
    severity: 'warning',
  },
  'UBL-CR-451': {
    message: 'A UBL invoice should not include the PaymentMeans TradeFinancing',
    severity: 'warning',
  },
  'UBL-CR-452': {
    message: 'A UBL invoice should not include the PaymentTerms ID',
    severity: 'warning',
  },
  'UBL-CR-453': {
    message: 'A UBL invoice should not include the PaymentTerms PaymentMeansID',
    severity: 'warning',
  },
  'UBL-CR-454': {
    message: 'A UBL invoice should not include the PaymentTerms PrepaidPaymentReferenceID',
    severity: 'warning',
  },
  'UBL-CR-455': {
    message: 'A UBL invoice should not include the PaymentTerms ReferenceEventCode',
    severity: 'warning',
  },
  'UBL-CR-456': {
    message: 'A UBL invoice should not include the PaymentTerms SettlementDiscountPercent',
    severity: 'warning',
  },
  'UBL-CR-457': {
    message: 'A UBL invoice should not include the PaymentTerms PenaltySurchargePercent',
    severity: 'warning',
  },
  'UBL-CR-458': {
    message: 'A UBL invoice should not include the PaymentTerms PaymentPercent',
    severity: 'warning',
  },
  'UBL-CR-459': {
    message: 'A UBL invoice should not include the PaymentTerms Amount',
    severity: 'warning',
  },
  'UBL-CR-460': {
    message: 'A UBL invoice should not include the PaymentTerms SettlementDiscountAmount',
    severity: 'warning',
  },
  'UBL-CR-461': {
    message: 'A UBL invoice should not include the PaymentTerms PenaltyAmount',
    severity: 'warning',
  },
  'UBL-CR-462': {
    message: 'A UBL invoice should not include the PaymentTerms PaymentTermsDetailsURI',
    severity: 'warning',
  },
  'UBL-CR-463': {
    message: 'A UBL invoice should not include the PaymentTerms PaymentDueDate',
    severity: 'warning',
  },
  'UBL-CR-464': {
    message: 'A UBL invoice should not include the PaymentTerms InstallmentDueDate',
    severity: 'warning',
  },
  'UBL-CR-465': {
    message: 'A UBL invoice should not include the PaymentTerms InvoicingPartyReference',
    severity: 'warning',
  },
  'UBL-CR-466': {
    message: 'A UBL invoice should not include the PaymentTerms SettlementPeriod',
    severity: 'warning',
  },
  'UBL-CR-467': {
    message: 'A UBL invoice should not include the PaymentTerms PenaltyPeriod',
    severity: 'warning',
  },
  'UBL-CR-468': {
    message: 'A UBL invoice should not include the PaymentTerms ExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-469': {
    message: 'A UBL invoice should not include the PaymentTerms ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-470': {
    message: 'A UBL invoice should not include the PrepaidPayment',
    severity: 'warning',
  },
  'UBL-CR-471': {
    message: 'A UBL invoice should not include the AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-472': {
    message: 'A UBL invoice should not include the AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-473': {
    message: 'A UBL invoice should not include the AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-474': {
    message: 'A UBL invoice should not include the AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-475': {
    message: 'A UBL invoice should not include the AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-476': {
    message: 'A UBL invoice should not include the AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-477': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-478': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-479': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-480': {
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-481': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TaxExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-482': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-483': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-484': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-485': {
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-486': {
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-487': {
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-488': {
    message: 'A UBL invoice should not include the AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-489': {
    message: 'A UBL invoice should not include the AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-490': {
    message: 'A UBL invoice should not include the TaxExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-491': {
    message: 'A UBL invoice should not include the PricingExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-492': {
    message: 'A UBL invoice should not include the PaymentExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-493': {
    message: 'A UBL invoice should not include the PaymentAlternativeExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-494': {
    message: 'A UBL invoice should not include the TaxTotal RoundingAmount',
    severity: 'warning',
  },
  'UBL-CR-495': {
    message: 'A UBL invoice should not include the TaxTotal TaxEvidenceIndicator',
    severity: 'warning',
  },
  'UBL-CR-496': {
    message: 'A UBL invoice should not include the TaxTotal TaxIncludedIndicator',
    severity: 'warning',
  },
  'UBL-CR-497': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal CalulationSequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-498': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TransactionCurrencyTaxAmount',
    severity: 'warning',
  },
  'UBL-CR-499': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal Percent',
    severity: 'warning',
  },
  'UBL-CR-500': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-501': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-502': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TierRange',
    severity: 'warning',
  },
  'UBL-CR-503': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-504': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-505': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-506': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-507': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-508': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-509': {
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-510': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-511': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-512': {
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-513': {
    message: 'A UBL invoice should not include the WithholdingTaxTotal',
    severity: 'warning',
  },
  'UBL-CR-514': {
    message: 'A UBL invoice should not include the LegalMonetaryTotal PayableAlternativeAmount',
    severity: 'warning',
  },
  'UBL-CR-515': {
    message: 'A UBL invoice should not include the InvoiceLine UUID',
    severity: 'warning',
  },
  'UBL-CR-516': {
    message: 'A UBL invoice should not include the InvoiceLine TaxPointDate',
    severity: 'warning',
  },
  'UBL-CR-517': {
    message: 'A UBL invoice should not include the InvoiceLine AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-518': {
    message: 'A UBL invoice should not include the InvoiceLine PaymentPurposeCode',
    severity: 'warning',
  },
  'UBL-CR-519': {
    message: 'A UBL invoice should not include the InvoiceLine FreeOfChargeIndicator',
    severity: 'warning',
  },
  'UBL-CR-520': {
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod StartTime',
    severity: 'warning',
  },
  'UBL-CR-521': {
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod EndTime',
    severity: 'warning',
  },
  'UBL-CR-522': {
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod DurationMeasure',
    severity: 'warning',
  },
  'UBL-CR-523': {
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod DescriptionCode',
    severity: 'warning',
  },
  'UBL-CR-524': {
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod Description',
    severity: 'warning',
  },
  'UBL-CR-525': {
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference SalesOrderLineID',
    severity: 'warning',
  },
  'UBL-CR-526': {
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference UUID',
    severity: 'warning',
  },
  'UBL-CR-527': {
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference LineStatusCode',
    severity: 'warning',
  },
  'UBL-CR-528': {
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference OrderReference',
    severity: 'warning',
  },
  'UBL-CR-529': {
    message: 'A UBL invoice should not include the InvoiceLine DespatchLineReference',
    severity: 'warning',
  },
  'UBL-CR-530': {
    message: 'A UBL invoice should not include the InvoiceLine ReceiptLineReference',
    severity: 'warning',
  },
  'UBL-CR-531': {
    message: 'A UBL invoice should not include the InvoiceLine BillingReference',
    severity: 'warning',
  },
  'UBL-CR-532': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-533': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-534': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-535': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-537': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-538': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-539': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-540': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-541': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-542': {
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-543': {
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-544': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-545': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-546': {
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-547': {
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-548': {
    message: 'A UBL invoice should not include the InvoiceLine PricingReference',
    severity: 'warning',
  },
  'UBL-CR-549': {
    message: 'A UBL invoice should not include the InvoiceLine OriginatorParty',
    severity: 'warning',
  },
  'UBL-CR-550': {
    message: 'A UBL invoice should not include the InvoiceLine Delivery',
    severity: 'warning',
  },
  'UBL-CR-551': {
    message: 'A UBL invoice should not include the InvoiceLine PaymentTerms',
    severity: 'warning',
  },
  'UBL-CR-552': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-553': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-554': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-555': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-556': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-557': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-558': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge TaxCategory',
    severity: 'warning',
  },
  'UBL-CR-559': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-560': {
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-561': {
    message: 'A UBL invoice should not include the InvoiceLine TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-562': {
    message: 'A UBL invoice should not include the InvoiceLine WithholdingTaxTotal',
    severity: 'warning',
  },
  'UBL-CR-563': {
    message: 'A UBL invoice should not include the InvoiceLine Item PackQuantity',
    severity: 'warning',
  },
  'UBL-CR-564': {
    message: 'A UBL invoice should not include the InvoiceLine Item PackSizeNumeric',
    severity: 'warning',
  },
  'UBL-CR-565': {
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueIndicator',
    severity: 'warning',
  },
  'UBL-CR-566': {
    message: 'A UBL invoice should not include the InvoiceLine Item HazardousRiskIndicator',
    severity: 'warning',
  },
  'UBL-CR-567': {
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalInformation',
    severity: 'warning',
  },
  'UBL-CR-568': {
    message: 'A UBL invoice should not include the InvoiceLine Item Keyword',
    severity: 'warning',
  },
  'UBL-CR-569': {
    message: 'A UBL invoice should not include the InvoiceLine Item BrandName',
    severity: 'warning',
  },
  'UBL-CR-570': {
    message: 'A UBL invoice should not include the InvoiceLine Item ModelName',
    severity: 'warning',
  },
  'UBL-CR-571': {
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-572': {
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-573': {
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-574': {
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-575': {
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-576': {
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-577': {
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-578': {
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-579': {
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-580': {
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-581': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ManufacturersItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-582': {
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-583': {
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-584': {
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-585': {
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-586': {
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-587': {
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-588': {
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-589': {
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-590': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ItemSpecificationDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-591': {
    message: 'A UBL invoice should not include the InvoiceLine Item OriginCountry Name',
    severity: 'warning',
  },
  'UBL-CR-592': {
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification NatureCode',
    severity: 'warning',
  },
  'UBL-CR-593': {
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification CargoTypeCode',
    severity: 'warning',
  },
  'UBL-CR-594': {
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification CommodityCode',
    severity: 'warning',
  },
  'UBL-CR-595': {
    message: 'A UBL invoice should not include the InvoiceLine Item TransactionConditions',
    severity: 'warning',
  },
  'UBL-CR-596': {
    message: 'A UBL invoice should not include the InvoiceLine Item HazardousItem',
    severity: 'warning',
  },
  'UBL-CR-597': {
    message: 'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-598': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-599': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-600': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-601': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-602': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-603': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-604': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-605': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-606': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-607': {
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-608': {
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ID',
    severity: 'warning',
  },
  'UBL-CR-609': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty NameCode',
    severity: 'warning',
  },
  'UBL-CR-610': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty TestMethod',
    severity: 'warning',
  },
  'UBL-CR-611': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ValueQuantity',
    severity: 'warning',
  },
  'UBL-CR-612': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ValueQualifier',
    severity: 'warning',
  },
  'UBL-CR-613': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ImportanceCode',
    severity: 'warning',
  },
  'UBL-CR-614': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ListValue',
    severity: 'warning',
  },
  'UBL-CR-615': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty UsabilityPeriod',
    severity: 'warning',
  },
  'UBL-CR-616': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ItemPropertyGroup',
    severity: 'warning',
  },
  'UBL-CR-617': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty RangeDimension',
    severity: 'warning',
  },
  'UBL-CR-618': {
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ItemPropertyRange',
    severity: 'warning',
  },
  'UBL-CR-619': {
    message: 'A UBL invoice should not include the InvoiceLine Item ManufacturerParty',
    severity: 'warning',
  },
  'UBL-CR-620': {
    message:
      'A UBL invoice should not include the InvoiceLine Item InformationContentProviderParty',
    severity: 'warning',
  },
  'UBL-CR-621': {
    message: 'A UBL invoice should not include the InvoiceLine Item OriginAddress',
    severity: 'warning',
  },
  'UBL-CR-622': {
    message: 'A UBL invoice should not include the InvoiceLine Item ItemInstance',
    severity: 'warning',
  },
  'UBL-CR-623': {
    message: 'A UBL invoice should not include the InvoiceLine Item Certificate',
    severity: 'warning',
  },
  'UBL-CR-624': {
    message: 'A UBL invoice should not include the InvoiceLine Item Dimension',
    severity: 'warning',
  },
  'UBL-CR-625': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceChangeReason',
    severity: 'warning',
  },
  'UBL-CR-626': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceTypeCode',
    severity: 'warning',
  },
  'UBL-CR-627': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceType',
    severity: 'warning',
  },
  'UBL-CR-628': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price OrderableUnitFactorRate',
    severity: 'warning',
  },
  'UBL-CR-629': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-630': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceList',
    severity: 'warning',
  },
  'UBL-CR-632': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-633': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AllowanceChargeReasonCode',
    severity: 'warning',
  },
  'UBL-CR-634': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AllowanceChargeReason',
    severity: 'warning',
  },
  'UBL-CR-635': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge MultiplierFactorNumeric',
    severity: 'warning',
  },
  'UBL-CR-636': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-637': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-638': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-639': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-640': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-641': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge TaxCategory',
    severity: 'warning',
  },
  'UBL-CR-642': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-643': {
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-644': {
    message: 'A UBL invoice should not include the InvoiceLine Item Price PricingExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-645': {
    message: 'A UBL invoice should not include the InvoiceLine DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-646': {
    message: 'A UBL invoice should not include the InvoiceLine SubInvoiceLine',
    severity: 'warning',
  },
  'UBL-CR-647': {
    message: 'A UBL invoice should not include the InvoiceLine ItemPriceExtension',
    severity: 'warning',
  },
  'UBL-CR-648': {
    message: 'A UBL invoice should not include the CustomizationID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-649': {
    message: 'A UBL invoice should not include the ProfileID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-650': {
    message: 'A UBL invoice shall not include the Invoice ID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-651': {
    message: 'A UBL invoice should not include the SalesOrderID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-652': {
    message: 'A UBL invoice should not include the PartyTaxScheme CompanyID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-653': {
    message: 'A UBL invoice should not include the PaymentID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-654': {
    message: 'A UBL invoice should not include the PayeeFinancialAccount scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-655': {
    message: 'A UBL invoice shall not include the FinancialInstitutionBranch ID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-656': {
    message: 'A UBL invoice should not include the InvoiceTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-657': {
    message: 'A UBL invoice should not include the DocumentCurrencyCode listID',
    severity: 'warning',
  },
  'UBL-CR-658': {
    message: 'A UBL invoice should not include the TaxCurrencyCode listID',
    severity: 'warning',
  },
  'UBL-CR-659': {
    message:
      'A UBL invoice shall not include the AdditionalDocumentReference DocumentTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-660': {
    message: 'A UBL invoice should not include the Country Identification code listID',
    severity: 'warning',
  },
  'UBL-CR-661': {
    message: 'A UBL invoice should not include the PaymentMeansCode listID',
    severity: 'warning',
  },
  'UBL-CR-662': {
    message: 'A UBL invoice should not include the AllowanceChargeReasonCode listID',
    severity: 'warning',
  },
  'UBL-CR-663': {
    message: 'A UBL invoice should not include the unitCodeListID',
    severity: 'warning',
  },
  'UBL-CR-664': {
    message: 'A UBL invoice should not include the FinancialInstitutionBranch FinancialInstitution',
    severity: 'warning',
  },
  'UBL-CR-665': {
    message:
      "A UBL invoice should not include the AdditionalDocumentReference ID schemeID unless the DocumentTypeCode equals '130'",
    severity: 'warning',
  },
  'UBL-CR-666': {
    message:
      'A UBL invoice shall not include an AdditionalDocumentReference simultaneously referring an Invoice Object Identifier and an Attachment',
    severity: 'fatal',
  },
  'UBL-CR-667': {
    message: 'A UBL invoice should not include a Buyer Item Identification schemeID',
    severity: 'warning',
  },
  'UBL-CR-668': {
    message: 'A UBL invoice should not include a Sellers Item Identification schemeID',
    severity: 'warning',
  },
  'UBL-CR-669': {
    message: 'A UBL invoice should not include a Price Allowance Reason Code',
    severity: 'warning',
  },
  'UBL-CR-670': {
    message: 'A UBL invoice should not include a Price Allowance Reason',
    severity: 'warning',
  },
  'UBL-CR-671': {
    message: 'A UBL invoice should not include a Price Allowance Multiplier Factor',
    severity: 'warning',
  },
  'UBL-CR-672': {
    message: 'A UBL credit note should not include the CreditNoteTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-673': {
    message:
      'A UBL invoice shall not include an AdditionalDocumentReference simultaneously referring an Invoice Object Identifier and an Document Description',
    severity: 'fatal',
  },
  'UBL-CR-674': {
    message: 'A UBL invoice should not include the PrimaryAccountNumber schemeID',
    severity: 'warning',
  },
  'UBL-CR-675': {
    message: 'A UBL invoice should not include the NetworkID schemeID',
    severity: 'warning',
  },
  'UBL-CR-676': {
    message: 'A UBL invoice should not include the PaymentMandate/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-677': {
    message: 'A UBL invoice should not include the PayerFinancialAccount/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-678': {
    message: 'A UBL invoice should not include the TaxCategory/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-679': {
    message: 'A UBL invoice should not include the ClassifiedTaxCategory/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-680': {
    message: 'A UBL invoice should not include the PaymentMeans/PayerFinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-681': {
    message: 'A UBL invoice should not include the PaymentMeans InstructionNote',
    severity: 'warning',
  },
  'UBL-CR-682': {
    message: 'A UBL invoice should not include the Delivery DeliveryAddress',
    severity: 'warning',
  },
  'UBL-DT-01': { message: 'Amounts shall be decimal up to two fraction digits', severity: 'fatal' },
  'UBL-DT-08': { message: 'Scheme name attribute should not be present', severity: 'warning' },
  'UBL-DT-09': {
    message: 'Scheme agency name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-10': { message: 'Scheme data uri attribute should not be present', severity: 'warning' },
  'UBL-DT-11': { message: 'Scheme uri attribute should not be present', severity: 'warning' },
  'UBL-DT-12': { message: 'Format attribute should not be present', severity: 'warning' },
  'UBL-DT-13': {
    message: 'Unit code list identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-14': {
    message: 'Unit code list agency identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-15': {
    message: 'Unit code list agency name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-16': { message: 'List agency name attribute should not be present', severity: 'warning' },
  'UBL-DT-17': { message: 'List name attribute should not be present', severity: 'warning' },
  'UBL-DT-18': { message: 'Name attribute should not be present', severity: 'warning' },
  'UBL-DT-19': {
    message: 'Language identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-20': { message: 'List uri attribute should not be present', severity: 'warning' },
  'UBL-DT-21': { message: 'List scheme uri attribute should not be present', severity: 'warning' },
  'UBL-DT-22': {
    message: 'Language local identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-23': { message: 'Uri attribute should not be present', severity: 'warning' },
  'UBL-DT-24': {
    message: 'Currency code list version id should not be present',
    severity: 'warning',
  },
  'UBL-DT-25': { message: 'CharacterSetCode attribute should not be present', severity: 'warning' },
  'UBL-DT-26': { message: 'EncodingCode attribute should not be present', severity: 'warning' },
  'UBL-DT-27': { message: 'Scheme Agency ID attribute should not be present', severity: 'warning' },
  'UBL-DT-28': { message: 'List Agency ID attribute should not be present', severity: 'warning' },
  'UBL-SR-01': { message: 'Contract identifier shall occur maximum once.', severity: 'fatal' },
  'UBL-SR-02': { message: 'Receive advice identifier shall occur maximum once', severity: 'fatal' },
  'UBL-SR-03': {
    message: 'Despatch advice identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-05': { message: 'Payment terms shall occur maximum once', severity: 'fatal' },
  'UBL-SR-06': {
    message: 'Preceding invoice reference shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-08': { message: 'Invoice period shall occur maximum once', severity: 'fatal' },
  'UBL-SR-09': { message: 'Seller name shall occur maximum once', severity: 'fatal' },
  'UBL-SR-10': { message: 'Seller trader name shall occur maximum once', severity: 'fatal' },
  'UBL-SR-11': {
    message: 'Seller legal registration identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-12': { message: 'Seller VAT identifier shall occur maximum once', severity: 'fatal' },
  'UBL-SR-13': { message: 'Seller tax registration shall occur maximum once', severity: 'fatal' },
  'UBL-SR-14': {
    message: 'Seller additional legal information shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-15': { message: 'Buyer name shall occur maximum once', severity: 'fatal' },
  'UBL-SR-16': { message: 'Buyer identifier shall occur maximum once', severity: 'fatal' },
  'UBL-SR-17': {
    message: 'Buyer legal registration identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-18': { message: 'Buyer VAT identifier shall occur maximum once', severity: 'fatal' },
  'UBL-SR-19': {
    message: 'Payee name shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-20': {
    message: 'Payee identifier shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-21': {
    message:
      'Payee legal registration identifier shall occur maximum once, if the Payee is different from the Seller',
    severity: 'fatal',
  },
  'UBL-SR-22': {
    message:
      'Seller tax representative name shall occur maximum once, if the Seller has a tax representative',
    severity: 'fatal',
  },
  'UBL-SR-23': {
    message:
      'Seller tax representative VAT identifier shall occur maximum once, if the Seller has a tax representative',
    severity: 'fatal',
  },
  'UBL-SR-24': { message: 'Deliver to information shall occur maximum once', severity: 'fatal' },
  'UBL-SR-25': { message: 'Deliver to party name shall occur maximum once', severity: 'fatal' },
  'UBL-SR-26': { message: 'Payment reference shall occur maximum once', severity: 'fatal' },
  'UBL-SR-27': { message: 'Payment means text shall occur maximum once', severity: 'fatal' },
  'UBL-SR-28': {
    message: 'Mandate reference identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-30': {
    message: 'Document level allowance reason shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-31': {
    message: 'Document level charge reason shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-32': { message: 'VAT exemption reason text shall occur maximum once', severity: 'fatal' },
  'UBL-SR-33': {
    message: 'Supporting document description shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-34': { message: 'Invoice line note shall occur maximum once', severity: 'fatal' },
  'UBL-SR-35': {
    message: 'Referenced purchase order line identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-36': { message: 'Invoice line period shall occur maximum once', severity: 'fatal' },
  'UBL-SR-37': { message: 'Item price discount shall occur maximum once', severity: 'fatal' },
  'UBL-SR-39': { message: 'Project reference shall occur maximum once.', severity: 'fatal' },
  'UBL-SR-40': { message: 'Buyer trade name shall occur maximum once', severity: 'fatal' },
  'UBL-SR-42': {
    message: 'Party tax scheme shall occur maximum twice in accounting supplier party',
    severity: 'fatal',
  },
  'UBL-SR-45': { message: 'Due Date shall occur maximum once', severity: 'fatal' },
  'UBL-SR-46': { message: 'Payment means text shall occur maximum once', severity: 'fatal' },
  'UBL-SR-48': {
    message: 'Invoice lines shall have one and only one classified tax category.',
    severity: 'fatal',
  },
  'UBL-SR-49': { message: 'Value tax point date shall occur maximum once', severity: 'fatal' },
  'UBL-SR-50': { message: 'Item description shall occur maximum once', severity: 'fatal' },
  'UBL-SR-51': { message: 'An address can only have one third line.', severity: 'fatal' },
  'UBL-SR-52': { message: 'Document reference shall occur maximum once', severity: 'fatal' },
  'UBL-SR-54': {
    message: 'An Invoice shall contain maximum one Payment Card account (BG-18).',
    severity: 'fatal',
  },
  'UBL-SR-55': {
    message: 'An Invoice shall contain maximum one Payment Mandate (BG-19).',
    severity: 'fatal',
  },
  'UBL-SR-56': {
    message:
      'An Invoice shall contain maximum one Originator document reference identifier (BT-17).',
    severity: 'fatal',
  },
};

/**
 * The `UBL-SR` rules the parser cannot decide on its own - they compare values, filter with a
 * predicate, count distinct values or require an element - and that the validator implements
 * against the model. `UBL-SR-19`, `20` and `21` are split: the table above counts them, the
 * validator checks that the payee is not the seller. `UBL-SR-12` and `13` are in both: the table
 * above decides a parsed document, the validator one built in code.
 */
export const UBL_SR_BESPOKE_IDS: readonly string[] = [
  'UBL-SR-04',
  'UBL-SR-07',
  'UBL-SR-12',
  'UBL-SR-13',
  'UBL-SR-19',
  'UBL-SR-20',
  'UBL-SR-21',
  'UBL-SR-29',
  'UBL-SR-43',
  'UBL-SR-44',
  'UBL-SR-47',
  'UBL-SR-53',
];

/**
 * The `UBL-DT` rules that are about a value rather than about an attribute being present, and
 * that the validator implements against the model.
 */
export const UBL_DT_BESPOKE_IDS: readonly string[] = ['UBL-DT-01', 'UBL-DT-06', 'UBL-DT-07'];
