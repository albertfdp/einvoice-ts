// AUTO-GENERATED from https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/@os-UBL-2.1 (2.1) by scripts/codegen/generate-ubl.ts — do not edit.
// The types of the UBL 2.1 view readUbl() returns: one interface per complex type an invoice or
// a credit note reaches, named as the schemas name it, and one per valued term. Every property
// is optional and every value is text, as written. Nothing is validated.

/** A UBL 2.1 `BinaryObject`: its value, as written, with the attributes UBL gives the term. */
export interface UblBinaryObject {
  /** The value, as written. */
  value: string;
  /** Attribute `format`. */
  format?: string;
  /** Attribute `mimeCode`. */
  mimeCode?: string;
  /** Attribute `encodingCode`. */
  encodingCode?: string;
  /** Attribute `characterSetCode`. */
  characterSetCode?: string;
  /** Attribute `uri`. */
  uri?: string;
  /** Attribute `filename`. */
  filename?: string;
}

/** A UBL 2.1 `Identifier`: its value, as written, with the attributes UBL gives the term. */
export interface UblIdentifier {
  /** The value, as written. */
  value: string;
  /** Attribute `schemeID`. */
  schemeId?: string;
  /** Attribute `schemeName`. */
  schemeName?: string;
  /** Attribute `schemeAgencyID`. */
  schemeAgencyId?: string;
  /** Attribute `schemeAgencyName`. */
  schemeAgencyName?: string;
  /** Attribute `schemeVersionID`. */
  schemeVersionId?: string;
  /** Attribute `schemeDataURI`. */
  schemeDataUri?: string;
  /** Attribute `schemeURI`. */
  schemeUri?: string;
}

/** A UBL 2.1 `Amount`: its value, as written, with the attributes UBL gives the term. */
export interface UblAmount {
  /** The value, as written. */
  value: string;
  /** Attribute `currencyID`. */
  currencyId?: string;
  /** Attribute `currencyCodeListVersionID`. */
  currencyCodeListVersionId?: string;
}

/** A UBL 2.1 `Quantity`: its value, as written, with the attributes UBL gives the term. */
export interface UblQuantity {
  /** The value, as written. */
  value: string;
  /** Attribute `unitCode`. */
  unitCode?: string;
  /** Attribute `unitCodeListID`. */
  unitCodeListId?: string;
  /** Attribute `unitCodeListAgencyID`. */
  unitCodeListAgencyId?: string;
  /** Attribute `unitCodeListAgencyName`. */
  unitCodeListAgencyName?: string;
}

/** A UBL 2.1 `Code`: its value, as written, with the attributes UBL gives the term. */
export interface UblCode {
  /** The value, as written. */
  value: string;
  /** Attribute `listID`. */
  listId?: string;
  /** Attribute `listAgencyID`. */
  listAgencyId?: string;
  /** Attribute `listAgencyName`. */
  listAgencyName?: string;
  /** Attribute `listName`. */
  listName?: string;
  /** Attribute `listVersionID`. */
  listVersionId?: string;
  /** Attribute `name`. */
  name?: string;
  /** Attribute `languageID`. */
  languageId?: string;
  /** Attribute `listURI`. */
  listUri?: string;
  /** Attribute `listSchemeURI`. */
  listSchemeUri?: string;
}

/** A UBL 2.1 `Measure`: its value, as written, with the attributes UBL gives the term. */
export interface UblMeasure {
  /** The value, as written. */
  value: string;
  /** Attribute `unitCode`. */
  unitCode?: string;
  /** Attribute `unitCodeListVersionID`. */
  unitCodeListVersionId?: string;
}

/** UBL 2.1 `AddressType`. */
export interface UblAddress {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:AddressTypeCode`, 0..1. */
  addressTypeCode?: UblCode;
  /** `cbc:AddressFormatCode`, 0..1. */
  addressFormatCode?: UblCode;
  /** `cbc:Postbox`, 0..1. */
  postbox?: string;
  /** `cbc:Floor`, 0..1. */
  floor?: string;
  /** `cbc:Room`, 0..1. */
  room?: string;
  /** `cbc:StreetName`, 0..1. */
  streetName?: string;
  /** `cbc:AdditionalStreetName`, 0..1. */
  additionalStreetName?: string;
  /** `cbc:BlockName`, 0..1. */
  blockName?: string;
  /** `cbc:BuildingName`, 0..1. */
  buildingName?: string;
  /** `cbc:BuildingNumber`, 0..1. */
  buildingNumber?: string;
  /** `cbc:InhouseMail`, 0..1. */
  inhouseMail?: string;
  /** `cbc:Department`, 0..1. */
  department?: string;
  /** `cbc:MarkAttention`, 0..1. */
  markAttention?: string;
  /** `cbc:MarkCare`, 0..1. */
  markCare?: string;
  /** `cbc:PlotIdentification`, 0..1. */
  plotIdentification?: string;
  /** `cbc:CitySubdivisionName`, 0..1. */
  citySubdivisionName?: string;
  /** `cbc:CityName`, 0..1. */
  cityName?: string;
  /** `cbc:PostalZone`, 0..1. */
  postalZone?: string;
  /** `cbc:CountrySubentity`, 0..1. */
  countrySubentity?: string;
  /** `cbc:CountrySubentityCode`, 0..1. */
  countrySubentityCode?: UblCode;
  /** `cbc:Region`, 0..1. */
  region?: string;
  /** `cbc:District`, 0..1. */
  district?: string;
  /** `cbc:TimezoneOffset`, 0..1. */
  timezoneOffset?: string;
  /** `cac:AddressLine`, 0..n. */
  addressLine?: UblAddressLine[];
  /** `cac:Country`, 0..1. */
  country?: UblCountry;
  /** `cac:LocationCoordinate`, 0..n. */
  locationCoordinate?: UblLocationCoordinate[];
}

/** UBL 2.1 `AddressLineType`. */
export interface UblAddressLine {
  /** `cbc:Line`, 1..1. */
  line?: string;
}

/** UBL 2.1 `AirTransportType`. */
export interface UblAirTransport {
  /** `cbc:AircraftID`, 1..1. */
  aircraftId?: UblIdentifier;
}

/** UBL 2.1 `AllowanceChargeType`. */
export interface UblAllowanceCharge {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:ChargeIndicator`, 1..1. */
  chargeIndicator?: string;
  /** `cbc:AllowanceChargeReasonCode`, 0..1. */
  allowanceChargeReasonCode?: UblCode;
  /** `cbc:AllowanceChargeReason`, 0..n. */
  allowanceChargeReason?: string[];
  /** `cbc:MultiplierFactorNumeric`, 0..1. */
  multiplierFactorNumeric?: string;
  /** `cbc:PrepaidIndicator`, 0..1. */
  prepaidIndicator?: string;
  /** `cbc:SequenceNumeric`, 0..1. */
  sequenceNumeric?: string;
  /** `cbc:Amount`, 1..1. */
  amount?: UblAmount;
  /** `cbc:BaseAmount`, 0..1. */
  baseAmount?: UblAmount;
  /** `cbc:AccountingCostCode`, 0..1. */
  accountingCostCode?: UblCode;
  /** `cbc:AccountingCost`, 0..1. */
  accountingCost?: string;
  /** `cbc:PerUnitAmount`, 0..1. */
  perUnitAmount?: UblAmount;
  /** `cac:TaxCategory`, 0..n. */
  taxCategory?: UblTaxCategory[];
  /** `cac:TaxTotal`, 0..1. */
  taxTotal?: UblTaxTotal;
  /** `cac:PaymentMeans`, 0..n. */
  paymentMeans?: UblPaymentMeans[];
}

/** UBL 2.1 `AttachmentType`. */
export interface UblAttachment {
  /** `cbc:EmbeddedDocumentBinaryObject`, 0..1. */
  embeddedDocumentBinaryObject?: UblBinaryObject;
  /** `cac:ExternalReference`, 0..1. */
  externalReference?: UblExternalReference;
}

/** UBL 2.1 `BillingReferenceType`. */
export interface UblBillingReference {
  /** `cac:InvoiceDocumentReference`, 0..1. */
  invoiceDocumentReference?: UblDocumentReference;
  /** `cac:SelfBilledInvoiceDocumentReference`, 0..1. */
  selfBilledInvoiceDocumentReference?: UblDocumentReference;
  /** `cac:CreditNoteDocumentReference`, 0..1. */
  creditNoteDocumentReference?: UblDocumentReference;
  /** `cac:SelfBilledCreditNoteDocumentReference`, 0..1. */
  selfBilledCreditNoteDocumentReference?: UblDocumentReference;
  /** `cac:DebitNoteDocumentReference`, 0..1. */
  debitNoteDocumentReference?: UblDocumentReference;
  /** `cac:ReminderDocumentReference`, 0..1. */
  reminderDocumentReference?: UblDocumentReference;
  /** `cac:AdditionalDocumentReference`, 0..1. */
  additionalDocumentReference?: UblDocumentReference;
  /** `cac:BillingReferenceLine`, 0..n. */
  billingReferenceLine?: UblBillingReferenceLine[];
}

/** UBL 2.1 `BillingReferenceLineType`. */
export interface UblBillingReferenceLine {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:Amount`, 0..1. */
  amount?: UblAmount;
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
}

/** UBL 2.1 `BranchType`. */
export interface UblBranch {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cac:FinancialInstitution`, 0..1. */
  financialInstitution?: UblFinancialInstitution;
  /** `cac:Address`, 0..1. */
  address?: UblAddress;
}

/** UBL 2.1 `CardAccountType`. */
export interface UblCardAccount {
  /** `cbc:PrimaryAccountNumberID`, 1..1. */
  primaryAccountNumberId?: UblIdentifier;
  /** `cbc:NetworkID`, 1..1. */
  networkId?: UblIdentifier;
  /** `cbc:CardTypeCode`, 0..1. */
  cardTypeCode?: UblCode;
  /** `cbc:ValidityStartDate`, 0..1. */
  validityStartDate?: string;
  /** `cbc:ExpiryDate`, 0..1. */
  expiryDate?: string;
  /** `cbc:IssuerID`, 0..1. */
  issuerId?: UblIdentifier;
  /** `cbc:IssueNumberID`, 0..1. */
  issueNumberId?: UblIdentifier;
  /** `cbc:CV2ID`, 0..1. */
  cv2Id?: UblIdentifier;
  /** `cbc:CardChipCode`, 0..1. */
  cardChipCode?: UblCode;
  /** `cbc:ChipApplicationID`, 0..1. */
  chipApplicationId?: UblIdentifier;
  /** `cbc:HolderName`, 0..1. */
  holderName?: string;
}

/** UBL 2.1 `CertificateType`. */
export interface UblCertificate {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:CertificateTypeCode`, 1..1. */
  certificateTypeCode?: UblCode;
  /** `cbc:CertificateType`, 1..1. */
  certificateType?: string;
  /** `cbc:Remarks`, 0..n. */
  remarks?: string[];
  /** `cac:IssuerParty`, 1..1. */
  issuerParty?: UblParty;
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:Signature`, 0..n. */
  signature?: UblSignature[];
}

/** UBL 2.1 `ClauseType`. */
export interface UblClause {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Content`, 0..n. */
  content?: string[];
}

/** UBL 2.1 `CommodityClassificationType`. */
export interface UblCommodityClassification {
  /** `cbc:NatureCode`, 0..1. */
  natureCode?: UblCode;
  /** `cbc:CargoTypeCode`, 0..1. */
  cargoTypeCode?: UblCode;
  /** `cbc:CommodityCode`, 0..1. */
  commodityCode?: UblCode;
  /** `cbc:ItemClassificationCode`, 0..1. */
  itemClassificationCode?: UblCode;
}

/** UBL 2.1 `CommunicationType`. */
export interface UblCommunication {
  /** `cbc:ChannelCode`, 0..1. */
  channelCode?: UblCode;
  /** `cbc:Channel`, 0..1. */
  channel?: string;
  /** `cbc:Value`, 0..1. */
  value?: string;
}

/** UBL 2.1 `ConditionType`. */
export interface UblCondition {
  /** `cbc:AttributeID`, 1..1. */
  attributeId?: UblIdentifier;
  /** `cbc:Measure`, 0..1. */
  measure?: UblMeasure;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:MinimumMeasure`, 0..1. */
  minimumMeasure?: UblMeasure;
  /** `cbc:MaximumMeasure`, 0..1. */
  maximumMeasure?: UblMeasure;
}

/** UBL 2.1 `ConsignmentType`. */
export interface UblConsignment {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:CarrierAssignedID`, 0..1. */
  carrierAssignedId?: UblIdentifier;
  /** `cbc:ConsigneeAssignedID`, 0..1. */
  consigneeAssignedId?: UblIdentifier;
  /** `cbc:ConsignorAssignedID`, 0..1. */
  consignorAssignedId?: UblIdentifier;
  /** `cbc:FreightForwarderAssignedID`, 0..1. */
  freightForwarderAssignedId?: UblIdentifier;
  /** `cbc:BrokerAssignedID`, 0..1. */
  brokerAssignedId?: UblIdentifier;
  /** `cbc:ContractedCarrierAssignedID`, 0..1. */
  contractedCarrierAssignedId?: UblIdentifier;
  /** `cbc:PerformingCarrierAssignedID`, 0..1. */
  performingCarrierAssignedId?: UblIdentifier;
  /** `cbc:SummaryDescription`, 0..n. */
  summaryDescription?: string[];
  /** `cbc:TotalInvoiceAmount`, 0..1. */
  totalInvoiceAmount?: UblAmount;
  /** `cbc:DeclaredCustomsValueAmount`, 0..1. */
  declaredCustomsValueAmount?: UblAmount;
  /** `cbc:TariffDescription`, 0..n. */
  tariffDescription?: string[];
  /** `cbc:TariffCode`, 0..1. */
  tariffCode?: UblCode;
  /** `cbc:InsurancePremiumAmount`, 0..1. */
  insurancePremiumAmount?: UblAmount;
  /** `cbc:GrossWeightMeasure`, 0..1. */
  grossWeightMeasure?: UblMeasure;
  /** `cbc:NetWeightMeasure`, 0..1. */
  netWeightMeasure?: UblMeasure;
  /** `cbc:NetNetWeightMeasure`, 0..1. */
  netNetWeightMeasure?: UblMeasure;
  /** `cbc:ChargeableWeightMeasure`, 0..1. */
  chargeableWeightMeasure?: UblMeasure;
  /** `cbc:GrossVolumeMeasure`, 0..1. */
  grossVolumeMeasure?: UblMeasure;
  /** `cbc:NetVolumeMeasure`, 0..1. */
  netVolumeMeasure?: UblMeasure;
  /** `cbc:LoadingLengthMeasure`, 0..1. */
  loadingLengthMeasure?: UblMeasure;
  /** `cbc:Remarks`, 0..n. */
  remarks?: string[];
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
  /** `cbc:AnimalFoodIndicator`, 0..1. */
  animalFoodIndicator?: string;
  /** `cbc:HumanFoodIndicator`, 0..1. */
  humanFoodIndicator?: string;
  /** `cbc:LivestockIndicator`, 0..1. */
  livestockIndicator?: string;
  /** `cbc:BulkCargoIndicator`, 0..1. */
  bulkCargoIndicator?: string;
  /** `cbc:ContainerizedIndicator`, 0..1. */
  containerizedIndicator?: string;
  /** `cbc:GeneralCargoIndicator`, 0..1. */
  generalCargoIndicator?: string;
  /** `cbc:SpecialSecurityIndicator`, 0..1. */
  specialSecurityIndicator?: string;
  /** `cbc:ThirdPartyPayerIndicator`, 0..1. */
  thirdPartyPayerIndicator?: string;
  /** `cbc:CarrierServiceInstructions`, 0..n. */
  carrierServiceInstructions?: string[];
  /** `cbc:CustomsClearanceServiceInstructions`, 0..n. */
  customsClearanceServiceInstructions?: string[];
  /** `cbc:ForwarderServiceInstructions`, 0..n. */
  forwarderServiceInstructions?: string[];
  /** `cbc:SpecialServiceInstructions`, 0..n. */
  specialServiceInstructions?: string[];
  /** `cbc:SequenceID`, 0..1. */
  sequenceId?: UblIdentifier;
  /** `cbc:ShippingPriorityLevelCode`, 0..1. */
  shippingPriorityLevelCode?: UblCode;
  /** `cbc:HandlingCode`, 0..1. */
  handlingCode?: UblCode;
  /** `cbc:HandlingInstructions`, 0..n. */
  handlingInstructions?: string[];
  /** `cbc:Information`, 0..n. */
  information?: string[];
  /** `cbc:TotalGoodsItemQuantity`, 0..1. */
  totalGoodsItemQuantity?: UblQuantity;
  /** `cbc:TotalTransportHandlingUnitQuantity`, 0..1. */
  totalTransportHandlingUnitQuantity?: UblQuantity;
  /** `cbc:InsuranceValueAmount`, 0..1. */
  insuranceValueAmount?: UblAmount;
  /** `cbc:DeclaredForCarriageValueAmount`, 0..1. */
  declaredForCarriageValueAmount?: UblAmount;
  /** `cbc:DeclaredStatisticsValueAmount`, 0..1. */
  declaredStatisticsValueAmount?: UblAmount;
  /** `cbc:FreeOnBoardValueAmount`, 0..1. */
  freeOnBoardValueAmount?: UblAmount;
  /** `cbc:SpecialInstructions`, 0..n. */
  specialInstructions?: string[];
  /** `cbc:SplitConsignmentIndicator`, 0..1. */
  splitConsignmentIndicator?: string;
  /** `cbc:DeliveryInstructions`, 0..n. */
  deliveryInstructions?: string[];
  /** `cbc:ConsignmentQuantity`, 0..1. */
  consignmentQuantity?: UblQuantity;
  /** `cbc:ConsolidatableIndicator`, 0..1. */
  consolidatableIndicator?: string;
  /** `cbc:HaulageInstructions`, 0..n. */
  haulageInstructions?: string[];
  /** `cbc:LoadingSequenceID`, 0..1. */
  loadingSequenceId?: UblIdentifier;
  /** `cbc:ChildConsignmentQuantity`, 0..1. */
  childConsignmentQuantity?: UblQuantity;
  /** `cbc:TotalPackagesQuantity`, 0..1. */
  totalPackagesQuantity?: UblQuantity;
  /** `cac:ConsolidatedShipment`, 0..n. */
  consolidatedShipment?: UblShipment[];
  /** `cac:CustomsDeclaration`, 0..n. */
  customsDeclaration?: UblCustomsDeclaration[];
  /** `cac:RequestedPickupTransportEvent`, 0..1. */
  requestedPickupTransportEvent?: UblTransportEvent;
  /** `cac:RequestedDeliveryTransportEvent`, 0..1. */
  requestedDeliveryTransportEvent?: UblTransportEvent;
  /** `cac:PlannedPickupTransportEvent`, 0..1. */
  plannedPickupTransportEvent?: UblTransportEvent;
  /** `cac:PlannedDeliveryTransportEvent`, 0..1. */
  plannedDeliveryTransportEvent?: UblTransportEvent;
  /** `cac:Status`, 0..n. */
  status?: UblStatus[];
  /** `cac:ChildConsignment`, 0..n. */
  childConsignment?: UblConsignment[];
  /** `cac:ConsigneeParty`, 0..1. */
  consigneeParty?: UblParty;
  /** `cac:ExporterParty`, 0..1. */
  exporterParty?: UblParty;
  /** `cac:ConsignorParty`, 0..1. */
  consignorParty?: UblParty;
  /** `cac:ImporterParty`, 0..1. */
  importerParty?: UblParty;
  /** `cac:CarrierParty`, 0..1. */
  carrierParty?: UblParty;
  /** `cac:FreightForwarderParty`, 0..1. */
  freightForwarderParty?: UblParty;
  /** `cac:NotifyParty`, 0..1. */
  notifyParty?: UblParty;
  /** `cac:OriginalDespatchParty`, 0..1. */
  originalDespatchParty?: UblParty;
  /** `cac:FinalDeliveryParty`, 0..1. */
  finalDeliveryParty?: UblParty;
  /** `cac:PerformingCarrierParty`, 0..1. */
  performingCarrierParty?: UblParty;
  /** `cac:SubstituteCarrierParty`, 0..1. */
  substituteCarrierParty?: UblParty;
  /** `cac:LogisticsOperatorParty`, 0..1. */
  logisticsOperatorParty?: UblParty;
  /** `cac:TransportAdvisorParty`, 0..1. */
  transportAdvisorParty?: UblParty;
  /** `cac:HazardousItemNotificationParty`, 0..1. */
  hazardousItemNotificationParty?: UblParty;
  /** `cac:InsuranceParty`, 0..1. */
  insuranceParty?: UblParty;
  /** `cac:MortgageHolderParty`, 0..1. */
  mortgageHolderParty?: UblParty;
  /** `cac:BillOfLadingHolderParty`, 0..1. */
  billOfLadingHolderParty?: UblParty;
  /** `cac:OriginalDepartureCountry`, 0..1. */
  originalDepartureCountry?: UblCountry;
  /** `cac:FinalDestinationCountry`, 0..1. */
  finalDestinationCountry?: UblCountry;
  /** `cac:TransitCountry`, 0..n. */
  transitCountry?: UblCountry[];
  /** `cac:TransportContract`, 0..1. */
  transportContract?: UblContract;
  /** `cac:TransportEvent`, 0..n. */
  transportEvent?: UblTransportEvent[];
  /** `cac:OriginalDespatchTransportationService`, 0..1. */
  originalDespatchTransportationService?: UblTransportationService;
  /** `cac:FinalDeliveryTransportationService`, 0..1. */
  finalDeliveryTransportationService?: UblTransportationService;
  /** `cac:DeliveryTerms`, 0..1. */
  deliveryTerms?: UblDeliveryTerms;
  /** `cac:PaymentTerms`, 0..1. */
  paymentTerms?: UblPaymentTerms;
  /** `cac:CollectPaymentTerms`, 0..1. */
  collectPaymentTerms?: UblPaymentTerms;
  /** `cac:DisbursementPaymentTerms`, 0..1. */
  disbursementPaymentTerms?: UblPaymentTerms;
  /** `cac:PrepaidPaymentTerms`, 0..1. */
  prepaidPaymentTerms?: UblPaymentTerms;
  /** `cac:FreightAllowanceCharge`, 0..n. */
  freightAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:ExtraAllowanceCharge`, 0..n. */
  extraAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:MainCarriageShipmentStage`, 0..n. */
  mainCarriageShipmentStage?: UblShipmentStage[];
  /** `cac:PreCarriageShipmentStage`, 0..n. */
  preCarriageShipmentStage?: UblShipmentStage[];
  /** `cac:OnCarriageShipmentStage`, 0..n. */
  onCarriageShipmentStage?: UblShipmentStage[];
  /** `cac:TransportHandlingUnit`, 0..n. */
  transportHandlingUnit?: UblTransportHandlingUnit[];
  /** `cac:FirstArrivalPortLocation`, 0..1. */
  firstArrivalPortLocation?: UblLocation;
  /** `cac:LastExitPortLocation`, 0..1. */
  lastExitPortLocation?: UblLocation;
}

/** UBL 2.1 `ContactType`. */
export interface UblContact {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:Telephone`, 0..1. */
  telephone?: string;
  /** `cbc:Telefax`, 0..1. */
  telefax?: string;
  /** `cbc:ElectronicMail`, 0..1. */
  electronicMail?: string;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cac:OtherCommunication`, 0..n. */
  otherCommunication?: UblCommunication[];
}

/** UBL 2.1 `ContractType`. */
export interface UblContract {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:IssueDate`, 0..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:NominationDate`, 0..1. */
  nominationDate?: string;
  /** `cbc:NominationTime`, 0..1. */
  nominationTime?: string;
  /** `cbc:ContractTypeCode`, 0..1. */
  contractTypeCode?: UblCode;
  /** `cbc:ContractType`, 0..1. */
  contractType?: string;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:VersionID`, 0..1. */
  versionId?: UblIdentifier;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cac:ValidityPeriod`, 0..1. */
  validityPeriod?: UblPeriod;
  /** `cac:ContractDocumentReference`, 0..n. */
  contractDocumentReference?: UblDocumentReference[];
  /** `cac:NominationPeriod`, 0..1. */
  nominationPeriod?: UblPeriod;
  /** `cac:ContractualDelivery`, 0..1. */
  contractualDelivery?: UblDelivery;
}

/** UBL 2.1 `CorporateRegistrationSchemeType`. */
export interface UblCorporateRegistrationScheme {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:CorporateRegistrationTypeCode`, 0..1. */
  corporateRegistrationTypeCode?: UblCode;
  /** `cac:JurisdictionRegionAddress`, 0..n. */
  jurisdictionRegionAddress?: UblAddress[];
}

/** UBL 2.1 `CountryType`. */
export interface UblCountry {
  /** `cbc:IdentificationCode`, 0..1. */
  identificationCode?: UblCode;
  /** `cbc:Name`, 0..1. */
  name?: string;
}

/** UBL 2.1 `CreditAccountType`. */
export interface UblCreditAccount {
  /** `cbc:AccountID`, 1..1. */
  accountId?: UblIdentifier;
}

/** `ubl:CreditNote`, as UBL 2.1 defines it, with `kind` to tell the two apart. */
export interface UblCreditNote {
  /** Discriminant of the view union: always `CreditNote`. */
  kind: 'CreditNote';
  /** `cbc:UBLVersionID`, 0..1. */
  ublVersionId?: UblIdentifier;
  /** `cbc:CustomizationID`, 0..1. */
  customizationId?: UblIdentifier;
  /** `cbc:ProfileID`, 0..1. */
  profileId?: UblIdentifier;
  /** `cbc:ProfileExecutionID`, 0..1. */
  profileExecutionId?: UblIdentifier;
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:CopyIndicator`, 0..1. */
  copyIndicator?: string;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:IssueDate`, 1..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:TaxPointDate`, 0..1. */
  taxPointDate?: string;
  /** `cbc:CreditNoteTypeCode`, 0..1. */
  creditNoteTypeCode?: UblCode;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:DocumentCurrencyCode`, 0..1. */
  documentCurrencyCode?: UblCode;
  /** `cbc:TaxCurrencyCode`, 0..1. */
  taxCurrencyCode?: UblCode;
  /** `cbc:PricingCurrencyCode`, 0..1. */
  pricingCurrencyCode?: UblCode;
  /** `cbc:PaymentCurrencyCode`, 0..1. */
  paymentCurrencyCode?: UblCode;
  /** `cbc:PaymentAlternativeCurrencyCode`, 0..1. */
  paymentAlternativeCurrencyCode?: UblCode;
  /** `cbc:AccountingCostCode`, 0..1. */
  accountingCostCode?: UblCode;
  /** `cbc:AccountingCost`, 0..1. */
  accountingCost?: string;
  /** `cbc:LineCountNumeric`, 0..1. */
  lineCountNumeric?: string;
  /** `cbc:BuyerReference`, 0..1. */
  buyerReference?: string;
  /** `cac:InvoicePeriod`, 0..n. */
  invoicePeriod?: UblPeriod[];
  /** `cac:DiscrepancyResponse`, 0..n. */
  discrepancyResponse?: UblResponse[];
  /** `cac:OrderReference`, 0..1. */
  orderReference?: UblOrderReference;
  /** `cac:BillingReference`, 0..n. */
  billingReference?: UblBillingReference[];
  /** `cac:DespatchDocumentReference`, 0..n. */
  despatchDocumentReference?: UblDocumentReference[];
  /** `cac:ReceiptDocumentReference`, 0..n. */
  receiptDocumentReference?: UblDocumentReference[];
  /** `cac:ContractDocumentReference`, 0..n. */
  contractDocumentReference?: UblDocumentReference[];
  /** `cac:AdditionalDocumentReference`, 0..n. */
  additionalDocumentReference?: UblDocumentReference[];
  /** `cac:StatementDocumentReference`, 0..n. */
  statementDocumentReference?: UblDocumentReference[];
  /** `cac:OriginatorDocumentReference`, 0..n. */
  originatorDocumentReference?: UblDocumentReference[];
  /** `cac:Signature`, 0..n. */
  signature?: UblSignature[];
  /** `cac:AccountingSupplierParty`, 1..1. */
  accountingSupplierParty?: UblSupplierParty;
  /** `cac:AccountingCustomerParty`, 1..1. */
  accountingCustomerParty?: UblCustomerParty;
  /** `cac:PayeeParty`, 0..1. */
  payeeParty?: UblParty;
  /** `cac:BuyerCustomerParty`, 0..1. */
  buyerCustomerParty?: UblCustomerParty;
  /** `cac:SellerSupplierParty`, 0..1. */
  sellerSupplierParty?: UblSupplierParty;
  /** `cac:TaxRepresentativeParty`, 0..1. */
  taxRepresentativeParty?: UblParty;
  /** `cac:Delivery`, 0..n. */
  delivery?: UblDelivery[];
  /** `cac:DeliveryTerms`, 0..n. */
  deliveryTerms?: UblDeliveryTerms[];
  /** `cac:PaymentMeans`, 0..n. */
  paymentMeans?: UblPaymentMeans[];
  /** `cac:PaymentTerms`, 0..n. */
  paymentTerms?: UblPaymentTerms[];
  /** `cac:TaxExchangeRate`, 0..1. */
  taxExchangeRate?: UblExchangeRate;
  /** `cac:PricingExchangeRate`, 0..1. */
  pricingExchangeRate?: UblExchangeRate;
  /** `cac:PaymentExchangeRate`, 0..1. */
  paymentExchangeRate?: UblExchangeRate;
  /** `cac:PaymentAlternativeExchangeRate`, 0..1. */
  paymentAlternativeExchangeRate?: UblExchangeRate;
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:TaxTotal`, 0..n. */
  taxTotal?: UblTaxTotal[];
  /** `cac:LegalMonetaryTotal`, 1..1. */
  legalMonetaryTotal?: UblMonetaryTotal;
  /** `cac:CreditNoteLine`, 1..n. */
  creditNoteLine?: UblCreditNoteLine[];
}

/** UBL 2.1 `CreditNoteLineType`. */
export interface UblCreditNoteLine {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:CreditedQuantity`, 0..1. */
  creditedQuantity?: UblQuantity;
  /** `cbc:LineExtensionAmount`, 0..1. */
  lineExtensionAmount?: UblAmount;
  /** `cbc:TaxPointDate`, 0..1. */
  taxPointDate?: string;
  /** `cbc:AccountingCostCode`, 0..1. */
  accountingCostCode?: UblCode;
  /** `cbc:AccountingCost`, 0..1. */
  accountingCost?: string;
  /** `cbc:PaymentPurposeCode`, 0..1. */
  paymentPurposeCode?: UblCode;
  /** `cbc:FreeOfChargeIndicator`, 0..1. */
  freeOfChargeIndicator?: string;
  /** `cac:InvoicePeriod`, 0..n. */
  invoicePeriod?: UblPeriod[];
  /** `cac:OrderLineReference`, 0..n. */
  orderLineReference?: UblOrderLineReference[];
  /** `cac:DiscrepancyResponse`, 0..n. */
  discrepancyResponse?: UblResponse[];
  /** `cac:DespatchLineReference`, 0..n. */
  despatchLineReference?: UblLineReference[];
  /** `cac:ReceiptLineReference`, 0..n. */
  receiptLineReference?: UblLineReference[];
  /** `cac:BillingReference`, 0..n. */
  billingReference?: UblBillingReference[];
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:PricingReference`, 0..1. */
  pricingReference?: UblPricingReference;
  /** `cac:OriginatorParty`, 0..1. */
  originatorParty?: UblParty;
  /** `cac:Delivery`, 0..n. */
  delivery?: UblDelivery[];
  /** `cac:PaymentTerms`, 0..n. */
  paymentTerms?: UblPaymentTerms[];
  /** `cac:TaxTotal`, 0..n. */
  taxTotal?: UblTaxTotal[];
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:Item`, 0..1. */
  item?: UblItem;
  /** `cac:Price`, 0..1. */
  price?: UblPrice;
  /** `cac:DeliveryTerms`, 0..n. */
  deliveryTerms?: UblDeliveryTerms[];
  /** `cac:SubCreditNoteLine`, 0..n. */
  subCreditNoteLine?: UblCreditNoteLine[];
  /** `cac:ItemPriceExtension`, 0..1. */
  itemPriceExtension?: UblPriceExtension;
}

/** UBL 2.1 `CustomerPartyType`. */
export interface UblCustomerParty {
  /** `cbc:CustomerAssignedAccountID`, 0..1. */
  customerAssignedAccountId?: UblIdentifier;
  /** `cbc:SupplierAssignedAccountID`, 0..1. */
  supplierAssignedAccountId?: UblIdentifier;
  /** `cbc:AdditionalAccountID`, 0..n. */
  additionalAccountId?: UblIdentifier[];
  /** `cac:Party`, 0..1. */
  party?: UblParty;
  /** `cac:DeliveryContact`, 0..1. */
  deliveryContact?: UblContact;
  /** `cac:AccountingContact`, 0..1. */
  accountingContact?: UblContact;
  /** `cac:BuyerContact`, 0..1. */
  buyerContact?: UblContact;
}

/** UBL 2.1 `CustomsDeclarationType`. */
export interface UblCustomsDeclaration {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cac:IssuerParty`, 0..1. */
  issuerParty?: UblParty;
}

/** UBL 2.1 `DeliveryType`. */
export interface UblDelivery {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Quantity`, 0..1. */
  quantity?: UblQuantity;
  /** `cbc:MinimumQuantity`, 0..1. */
  minimumQuantity?: UblQuantity;
  /** `cbc:MaximumQuantity`, 0..1. */
  maximumQuantity?: UblQuantity;
  /** `cbc:ActualDeliveryDate`, 0..1. */
  actualDeliveryDate?: string;
  /** `cbc:ActualDeliveryTime`, 0..1. */
  actualDeliveryTime?: string;
  /** `cbc:LatestDeliveryDate`, 0..1. */
  latestDeliveryDate?: string;
  /** `cbc:LatestDeliveryTime`, 0..1. */
  latestDeliveryTime?: string;
  /** `cbc:ReleaseID`, 0..1. */
  releaseId?: UblIdentifier;
  /** `cbc:TrackingID`, 0..1. */
  trackingId?: UblIdentifier;
  /** `cac:DeliveryAddress`, 0..1. */
  deliveryAddress?: UblAddress;
  /** `cac:DeliveryLocation`, 0..1. */
  deliveryLocation?: UblLocation;
  /** `cac:AlternativeDeliveryLocation`, 0..1. */
  alternativeDeliveryLocation?: UblLocation;
  /** `cac:RequestedDeliveryPeriod`, 0..1. */
  requestedDeliveryPeriod?: UblPeriod;
  /** `cac:PromisedDeliveryPeriod`, 0..1. */
  promisedDeliveryPeriod?: UblPeriod;
  /** `cac:EstimatedDeliveryPeriod`, 0..1. */
  estimatedDeliveryPeriod?: UblPeriod;
  /** `cac:CarrierParty`, 0..1. */
  carrierParty?: UblParty;
  /** `cac:DeliveryParty`, 0..1. */
  deliveryParty?: UblParty;
  /** `cac:NotifyParty`, 0..n. */
  notifyParty?: UblParty[];
  /** `cac:Despatch`, 0..1. */
  despatch?: UblDespatch;
  /** `cac:DeliveryTerms`, 0..n. */
  deliveryTerms?: UblDeliveryTerms[];
  /** `cac:MinimumDeliveryUnit`, 0..1. */
  minimumDeliveryUnit?: UblDeliveryUnit;
  /** `cac:MaximumDeliveryUnit`, 0..1. */
  maximumDeliveryUnit?: UblDeliveryUnit;
  /** `cac:Shipment`, 0..1. */
  shipment?: UblShipment;
}

/** UBL 2.1 `DeliveryTermsType`. */
export interface UblDeliveryTerms {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:SpecialTerms`, 0..n. */
  specialTerms?: string[];
  /** `cbc:LossRiskResponsibilityCode`, 0..1. */
  lossRiskResponsibilityCode?: UblCode;
  /** `cbc:LossRisk`, 0..n. */
  lossRisk?: string[];
  /** `cbc:Amount`, 0..1. */
  amount?: UblAmount;
  /** `cac:DeliveryLocation`, 0..1. */
  deliveryLocation?: UblLocation;
  /** `cac:AllowanceCharge`, 0..1. */
  allowanceCharge?: UblAllowanceCharge;
}

/** UBL 2.1 `DeliveryUnitType`. */
export interface UblDeliveryUnit {
  /** `cbc:BatchQuantity`, 1..1. */
  batchQuantity?: UblQuantity;
  /** `cbc:ConsumerUnitQuantity`, 0..1. */
  consumerUnitQuantity?: UblQuantity;
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
}

/** UBL 2.1 `DependentPriceReferenceType`. */
export interface UblDependentPriceReference {
  /** `cbc:Percent`, 0..1. */
  percent?: string;
  /** `cac:LocationAddress`, 0..1. */
  locationAddress?: UblAddress;
  /** `cac:DependentLineReference`, 0..1. */
  dependentLineReference?: UblLineReference;
}

/** UBL 2.1 `DespatchType`. */
export interface UblDespatch {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:RequestedDespatchDate`, 0..1. */
  requestedDespatchDate?: string;
  /** `cbc:RequestedDespatchTime`, 0..1. */
  requestedDespatchTime?: string;
  /** `cbc:EstimatedDespatchDate`, 0..1. */
  estimatedDespatchDate?: string;
  /** `cbc:EstimatedDespatchTime`, 0..1. */
  estimatedDespatchTime?: string;
  /** `cbc:ActualDespatchDate`, 0..1. */
  actualDespatchDate?: string;
  /** `cbc:ActualDespatchTime`, 0..1. */
  actualDespatchTime?: string;
  /** `cbc:GuaranteedDespatchDate`, 0..1. */
  guaranteedDespatchDate?: string;
  /** `cbc:GuaranteedDespatchTime`, 0..1. */
  guaranteedDespatchTime?: string;
  /** `cbc:ReleaseID`, 0..1. */
  releaseId?: UblIdentifier;
  /** `cbc:Instructions`, 0..n. */
  instructions?: string[];
  /** `cac:DespatchAddress`, 0..1. */
  despatchAddress?: UblAddress;
  /** `cac:DespatchLocation`, 0..1. */
  despatchLocation?: UblLocation;
  /** `cac:DespatchParty`, 0..1. */
  despatchParty?: UblParty;
  /** `cac:CarrierParty`, 0..1. */
  carrierParty?: UblParty;
  /** `cac:NotifyParty`, 0..n. */
  notifyParty?: UblParty[];
  /** `cac:Contact`, 0..1. */
  contact?: UblContact;
  /** `cac:EstimatedDespatchPeriod`, 0..1. */
  estimatedDespatchPeriod?: UblPeriod;
  /** `cac:RequestedDespatchPeriod`, 0..1. */
  requestedDespatchPeriod?: UblPeriod;
}

/** UBL 2.1 `DespatchLineType`. */
export interface UblDespatchLine {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:LineStatusCode`, 0..1. */
  lineStatusCode?: UblCode;
  /** `cbc:DeliveredQuantity`, 0..1. */
  deliveredQuantity?: UblQuantity;
  /** `cbc:BackorderQuantity`, 0..1. */
  backorderQuantity?: UblQuantity;
  /** `cbc:BackorderReason`, 0..n. */
  backorderReason?: string[];
  /** `cbc:OutstandingQuantity`, 0..1. */
  outstandingQuantity?: UblQuantity;
  /** `cbc:OutstandingReason`, 0..n. */
  outstandingReason?: string[];
  /** `cbc:OversupplyQuantity`, 0..1. */
  oversupplyQuantity?: UblQuantity;
  /** `cac:OrderLineReference`, 1..n. */
  orderLineReference?: UblOrderLineReference[];
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:Item`, 1..1. */
  item?: UblItem;
  /** `cac:Shipment`, 0..n. */
  shipment?: UblShipment[];
}

/** UBL 2.1 `DimensionType`. */
export interface UblDimension {
  /** `cbc:AttributeID`, 1..1. */
  attributeId?: UblIdentifier;
  /** `cbc:Measure`, 0..1. */
  measure?: UblMeasure;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:MinimumMeasure`, 0..1. */
  minimumMeasure?: UblMeasure;
  /** `cbc:MaximumMeasure`, 0..1. */
  maximumMeasure?: UblMeasure;
}

/** UBL 2.1 `DocumentReferenceType`. */
export interface UblDocumentReference {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:CopyIndicator`, 0..1. */
  copyIndicator?: string;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:IssueDate`, 0..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:DocumentTypeCode`, 0..1. */
  documentTypeCode?: UblCode;
  /** `cbc:DocumentType`, 0..1. */
  documentType?: string;
  /** `cbc:XPath`, 0..n. */
  xPath?: string[];
  /** `cbc:LanguageID`, 0..1. */
  languageId?: UblIdentifier;
  /** `cbc:LocaleCode`, 0..1. */
  localeCode?: UblCode;
  /** `cbc:VersionID`, 0..1. */
  versionId?: UblIdentifier;
  /** `cbc:DocumentStatusCode`, 0..1. */
  documentStatusCode?: UblCode;
  /** `cbc:DocumentDescription`, 0..n. */
  documentDescription?: string[];
  /** `cac:Attachment`, 0..1. */
  attachment?: UblAttachment;
  /** `cac:ValidityPeriod`, 0..1. */
  validityPeriod?: UblPeriod;
  /** `cac:IssuerParty`, 0..1. */
  issuerParty?: UblParty;
  /** `cac:ResultOfVerification`, 0..1. */
  resultOfVerification?: UblResultOfVerification;
}

/** UBL 2.1 `EmissionCalculationMethodType`. */
export interface UblEmissionCalculationMethod {
  /** `cbc:CalculationMethodCode`, 0..1. */
  calculationMethodCode?: UblCode;
  /** `cbc:FullnessIndicationCode`, 0..1. */
  fullnessIndicationCode?: UblCode;
  /** `cac:MeasurementFromLocation`, 0..1. */
  measurementFromLocation?: UblLocation;
  /** `cac:MeasurementToLocation`, 0..1. */
  measurementToLocation?: UblLocation;
}

/** UBL 2.1 `EnvironmentalEmissionType`. */
export interface UblEnvironmentalEmission {
  /** `cbc:EnvironmentalEmissionTypeCode`, 1..1. */
  environmentalEmissionTypeCode?: UblCode;
  /** `cbc:ValueMeasure`, 1..1. */
  valueMeasure?: UblMeasure;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cac:EmissionCalculationMethod`, 0..n. */
  emissionCalculationMethod?: UblEmissionCalculationMethod[];
}

/** UBL 2.1 `ExchangeRateType`. */
export interface UblExchangeRate {
  /** `cbc:SourceCurrencyCode`, 1..1. */
  sourceCurrencyCode?: UblCode;
  /** `cbc:SourceCurrencyBaseRate`, 0..1. */
  sourceCurrencyBaseRate?: string;
  /** `cbc:TargetCurrencyCode`, 1..1. */
  targetCurrencyCode?: UblCode;
  /** `cbc:TargetCurrencyBaseRate`, 0..1. */
  targetCurrencyBaseRate?: string;
  /** `cbc:ExchangeMarketID`, 0..1. */
  exchangeMarketId?: UblIdentifier;
  /** `cbc:CalculationRate`, 0..1. */
  calculationRate?: string;
  /** `cbc:MathematicOperatorCode`, 0..1. */
  mathematicOperatorCode?: UblCode;
  /** `cbc:Date`, 0..1. */
  date?: string;
  /** `cac:ForeignExchangeContract`, 0..1. */
  foreignExchangeContract?: UblContract;
}

/** UBL 2.1 `ExternalReferenceType`. */
export interface UblExternalReference {
  /** `cbc:URI`, 0..1. */
  uri?: UblIdentifier;
  /** `cbc:DocumentHash`, 0..1. */
  documentHash?: string;
  /** `cbc:HashAlgorithmMethod`, 0..1. */
  hashAlgorithmMethod?: string;
  /** `cbc:ExpiryDate`, 0..1. */
  expiryDate?: string;
  /** `cbc:ExpiryTime`, 0..1. */
  expiryTime?: string;
  /** `cbc:MimeCode`, 0..1. */
  mimeCode?: UblCode;
  /** `cbc:FormatCode`, 0..1. */
  formatCode?: UblCode;
  /** `cbc:EncodingCode`, 0..1. */
  encodingCode?: UblCode;
  /** `cbc:CharacterSetCode`, 0..1. */
  characterSetCode?: UblCode;
  /** `cbc:FileName`, 0..1. */
  fileName?: string;
  /** `cbc:Description`, 0..n. */
  description?: string[];
}

/** UBL 2.1 `FinancialAccountType`. */
export interface UblFinancialAccount {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:AliasName`, 0..1. */
  aliasName?: string;
  /** `cbc:AccountTypeCode`, 0..1. */
  accountTypeCode?: UblCode;
  /** `cbc:AccountFormatCode`, 0..1. */
  accountFormatCode?: UblCode;
  /** `cbc:CurrencyCode`, 0..1. */
  currencyCode?: UblCode;
  /** `cbc:PaymentNote`, 0..n. */
  paymentNote?: string[];
  /** `cac:FinancialInstitutionBranch`, 0..1. */
  financialInstitutionBranch?: UblBranch;
  /** `cac:Country`, 0..1. */
  country?: UblCountry;
}

/** UBL 2.1 `FinancialInstitutionType`. */
export interface UblFinancialInstitution {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cac:Address`, 0..1. */
  address?: UblAddress;
}

/** UBL 2.1 `GoodsItemType`. */
export interface UblGoodsItem {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:SequenceNumberID`, 0..1. */
  sequenceNumberId?: UblIdentifier;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
  /** `cbc:DeclaredCustomsValueAmount`, 0..1. */
  declaredCustomsValueAmount?: UblAmount;
  /** `cbc:DeclaredForCarriageValueAmount`, 0..1. */
  declaredForCarriageValueAmount?: UblAmount;
  /** `cbc:DeclaredStatisticsValueAmount`, 0..1. */
  declaredStatisticsValueAmount?: UblAmount;
  /** `cbc:FreeOnBoardValueAmount`, 0..1. */
  freeOnBoardValueAmount?: UblAmount;
  /** `cbc:InsuranceValueAmount`, 0..1. */
  insuranceValueAmount?: UblAmount;
  /** `cbc:ValueAmount`, 0..1. */
  valueAmount?: UblAmount;
  /** `cbc:GrossWeightMeasure`, 0..1. */
  grossWeightMeasure?: UblMeasure;
  /** `cbc:NetWeightMeasure`, 0..1. */
  netWeightMeasure?: UblMeasure;
  /** `cbc:NetNetWeightMeasure`, 0..1. */
  netNetWeightMeasure?: UblMeasure;
  /** `cbc:ChargeableWeightMeasure`, 0..1. */
  chargeableWeightMeasure?: UblMeasure;
  /** `cbc:GrossVolumeMeasure`, 0..1. */
  grossVolumeMeasure?: UblMeasure;
  /** `cbc:NetVolumeMeasure`, 0..1. */
  netVolumeMeasure?: UblMeasure;
  /** `cbc:Quantity`, 0..1. */
  quantity?: UblQuantity;
  /** `cbc:PreferenceCriterionCode`, 0..1. */
  preferenceCriterionCode?: UblCode;
  /** `cbc:RequiredCustomsID`, 0..1. */
  requiredCustomsId?: UblIdentifier;
  /** `cbc:CustomsStatusCode`, 0..1. */
  customsStatusCode?: UblCode;
  /** `cbc:CustomsTariffQuantity`, 0..1. */
  customsTariffQuantity?: UblQuantity;
  /** `cbc:CustomsImportClassifiedIndicator`, 0..1. */
  customsImportClassifiedIndicator?: string;
  /** `cbc:ChargeableQuantity`, 0..1. */
  chargeableQuantity?: UblQuantity;
  /** `cbc:ReturnableQuantity`, 0..1. */
  returnableQuantity?: UblQuantity;
  /** `cbc:TraceID`, 0..1. */
  traceId?: UblIdentifier;
  /** `cac:Item`, 0..n. */
  item?: UblItem[];
  /** `cac:GoodsItemContainer`, 0..n. */
  goodsItemContainer?: UblGoodsItemContainer[];
  /** `cac:FreightAllowanceCharge`, 0..n. */
  freightAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:InvoiceLine`, 0..n. */
  invoiceLine?: UblInvoiceLine[];
  /** `cac:Temperature`, 0..n. */
  temperature?: UblTemperature[];
  /** `cac:ContainedGoodsItem`, 0..n. */
  containedGoodsItem?: UblGoodsItem[];
  /** `cac:OriginAddress`, 0..1. */
  originAddress?: UblAddress;
  /** `cac:Delivery`, 0..1. */
  delivery?: UblDelivery;
  /** `cac:Pickup`, 0..1. */
  pickup?: UblPickup;
  /** `cac:Despatch`, 0..1. */
  despatch?: UblDespatch;
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
  /** `cac:ContainingPackage`, 0..n. */
  containingPackage?: UblPackage[];
  /** `cac:ShipmentDocumentReference`, 0..1. */
  shipmentDocumentReference?: UblDocumentReference;
  /** `cac:MinimumTemperature`, 0..1. */
  minimumTemperature?: UblTemperature;
  /** `cac:MaximumTemperature`, 0..1. */
  maximumTemperature?: UblTemperature;
}

/** UBL 2.1 `GoodsItemContainerType`. */
export interface UblGoodsItemContainer {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:Quantity`, 0..1. */
  quantity?: UblQuantity;
  /** `cac:TransportEquipment`, 0..n. */
  transportEquipment?: UblTransportEquipment[];
}

/** UBL 2.1 `HazardousGoodsTransitType`. */
export interface UblHazardousGoodsTransit {
  /** `cbc:TransportEmergencyCardCode`, 0..1. */
  transportEmergencyCardCode?: UblCode;
  /** `cbc:PackingCriteriaCode`, 0..1. */
  packingCriteriaCode?: UblCode;
  /** `cbc:HazardousRegulationCode`, 0..1. */
  hazardousRegulationCode?: UblCode;
  /** `cbc:InhalationToxicityZoneCode`, 0..1. */
  inhalationToxicityZoneCode?: UblCode;
  /** `cbc:TransportAuthorizationCode`, 0..1. */
  transportAuthorizationCode?: UblCode;
  /** `cac:MaximumTemperature`, 0..1. */
  maximumTemperature?: UblTemperature;
  /** `cac:MinimumTemperature`, 0..1. */
  minimumTemperature?: UblTemperature;
}

/** UBL 2.1 `HazardousItemType`. */
export interface UblHazardousItem {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:PlacardNotation`, 0..1. */
  placardNotation?: string;
  /** `cbc:PlacardEndorsement`, 0..1. */
  placardEndorsement?: string;
  /** `cbc:AdditionalInformation`, 0..n. */
  additionalInformation?: string[];
  /** `cbc:UNDGCode`, 0..1. */
  undgCode?: UblCode;
  /** `cbc:EmergencyProceduresCode`, 0..1. */
  emergencyProceduresCode?: UblCode;
  /** `cbc:MedicalFirstAidGuideCode`, 0..1. */
  medicalFirstAidGuideCode?: UblCode;
  /** `cbc:TechnicalName`, 0..1. */
  technicalName?: string;
  /** `cbc:CategoryName`, 0..1. */
  categoryName?: string;
  /** `cbc:HazardousCategoryCode`, 0..1. */
  hazardousCategoryCode?: UblCode;
  /** `cbc:UpperOrangeHazardPlacardID`, 0..1. */
  upperOrangeHazardPlacardId?: UblIdentifier;
  /** `cbc:LowerOrangeHazardPlacardID`, 0..1. */
  lowerOrangeHazardPlacardId?: UblIdentifier;
  /** `cbc:MarkingID`, 0..1. */
  markingId?: UblIdentifier;
  /** `cbc:HazardClassID`, 0..1. */
  hazardClassId?: UblIdentifier;
  /** `cbc:NetWeightMeasure`, 0..1. */
  netWeightMeasure?: UblMeasure;
  /** `cbc:NetVolumeMeasure`, 0..1. */
  netVolumeMeasure?: UblMeasure;
  /** `cbc:Quantity`, 0..1. */
  quantity?: UblQuantity;
  /** `cac:ContactParty`, 0..1. */
  contactParty?: UblParty;
  /** `cac:SecondaryHazard`, 0..n. */
  secondaryHazard?: UblSecondaryHazard[];
  /** `cac:HazardousGoodsTransit`, 0..n. */
  hazardousGoodsTransit?: UblHazardousGoodsTransit[];
  /** `cac:EmergencyTemperature`, 0..1. */
  emergencyTemperature?: UblTemperature;
  /** `cac:FlashpointTemperature`, 0..1. */
  flashpointTemperature?: UblTemperature;
  /** `cac:AdditionalTemperature`, 0..n. */
  additionalTemperature?: UblTemperature[];
}

/** `ubl:Invoice`, as UBL 2.1 defines it, with `kind` to tell the two apart. */
export interface UblInvoice {
  /** Discriminant of the view union: always `Invoice`. */
  kind: 'Invoice';
  /** `cbc:UBLVersionID`, 0..1. */
  ublVersionId?: UblIdentifier;
  /** `cbc:CustomizationID`, 0..1. */
  customizationId?: UblIdentifier;
  /** `cbc:ProfileID`, 0..1. */
  profileId?: UblIdentifier;
  /** `cbc:ProfileExecutionID`, 0..1. */
  profileExecutionId?: UblIdentifier;
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:CopyIndicator`, 0..1. */
  copyIndicator?: string;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:IssueDate`, 1..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:DueDate`, 0..1. */
  dueDate?: string;
  /** `cbc:InvoiceTypeCode`, 0..1. */
  invoiceTypeCode?: UblCode;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:TaxPointDate`, 0..1. */
  taxPointDate?: string;
  /** `cbc:DocumentCurrencyCode`, 0..1. */
  documentCurrencyCode?: UblCode;
  /** `cbc:TaxCurrencyCode`, 0..1. */
  taxCurrencyCode?: UblCode;
  /** `cbc:PricingCurrencyCode`, 0..1. */
  pricingCurrencyCode?: UblCode;
  /** `cbc:PaymentCurrencyCode`, 0..1. */
  paymentCurrencyCode?: UblCode;
  /** `cbc:PaymentAlternativeCurrencyCode`, 0..1. */
  paymentAlternativeCurrencyCode?: UblCode;
  /** `cbc:AccountingCostCode`, 0..1. */
  accountingCostCode?: UblCode;
  /** `cbc:AccountingCost`, 0..1. */
  accountingCost?: string;
  /** `cbc:LineCountNumeric`, 0..1. */
  lineCountNumeric?: string;
  /** `cbc:BuyerReference`, 0..1. */
  buyerReference?: string;
  /** `cac:InvoicePeriod`, 0..n. */
  invoicePeriod?: UblPeriod[];
  /** `cac:OrderReference`, 0..1. */
  orderReference?: UblOrderReference;
  /** `cac:BillingReference`, 0..n. */
  billingReference?: UblBillingReference[];
  /** `cac:DespatchDocumentReference`, 0..n. */
  despatchDocumentReference?: UblDocumentReference[];
  /** `cac:ReceiptDocumentReference`, 0..n. */
  receiptDocumentReference?: UblDocumentReference[];
  /** `cac:StatementDocumentReference`, 0..n. */
  statementDocumentReference?: UblDocumentReference[];
  /** `cac:OriginatorDocumentReference`, 0..n. */
  originatorDocumentReference?: UblDocumentReference[];
  /** `cac:ContractDocumentReference`, 0..n. */
  contractDocumentReference?: UblDocumentReference[];
  /** `cac:AdditionalDocumentReference`, 0..n. */
  additionalDocumentReference?: UblDocumentReference[];
  /** `cac:ProjectReference`, 0..n. */
  projectReference?: UblProjectReference[];
  /** `cac:Signature`, 0..n. */
  signature?: UblSignature[];
  /** `cac:AccountingSupplierParty`, 1..1. */
  accountingSupplierParty?: UblSupplierParty;
  /** `cac:AccountingCustomerParty`, 1..1. */
  accountingCustomerParty?: UblCustomerParty;
  /** `cac:PayeeParty`, 0..1. */
  payeeParty?: UblParty;
  /** `cac:BuyerCustomerParty`, 0..1. */
  buyerCustomerParty?: UblCustomerParty;
  /** `cac:SellerSupplierParty`, 0..1. */
  sellerSupplierParty?: UblSupplierParty;
  /** `cac:TaxRepresentativeParty`, 0..1. */
  taxRepresentativeParty?: UblParty;
  /** `cac:Delivery`, 0..n. */
  delivery?: UblDelivery[];
  /** `cac:DeliveryTerms`, 0..1. */
  deliveryTerms?: UblDeliveryTerms;
  /** `cac:PaymentMeans`, 0..n. */
  paymentMeans?: UblPaymentMeans[];
  /** `cac:PaymentTerms`, 0..n. */
  paymentTerms?: UblPaymentTerms[];
  /** `cac:PrepaidPayment`, 0..n. */
  prepaidPayment?: UblPayment[];
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:TaxExchangeRate`, 0..1. */
  taxExchangeRate?: UblExchangeRate;
  /** `cac:PricingExchangeRate`, 0..1. */
  pricingExchangeRate?: UblExchangeRate;
  /** `cac:PaymentExchangeRate`, 0..1. */
  paymentExchangeRate?: UblExchangeRate;
  /** `cac:PaymentAlternativeExchangeRate`, 0..1. */
  paymentAlternativeExchangeRate?: UblExchangeRate;
  /** `cac:TaxTotal`, 0..n. */
  taxTotal?: UblTaxTotal[];
  /** `cac:WithholdingTaxTotal`, 0..n. */
  withholdingTaxTotal?: UblTaxTotal[];
  /** `cac:LegalMonetaryTotal`, 1..1. */
  legalMonetaryTotal?: UblMonetaryTotal;
  /** `cac:InvoiceLine`, 1..n. */
  invoiceLine?: UblInvoiceLine[];
}

/** UBL 2.1 `InvoiceLineType`. */
export interface UblInvoiceLine {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:InvoicedQuantity`, 0..1. */
  invoicedQuantity?: UblQuantity;
  /** `cbc:LineExtensionAmount`, 1..1. */
  lineExtensionAmount?: UblAmount;
  /** `cbc:TaxPointDate`, 0..1. */
  taxPointDate?: string;
  /** `cbc:AccountingCostCode`, 0..1. */
  accountingCostCode?: UblCode;
  /** `cbc:AccountingCost`, 0..1. */
  accountingCost?: string;
  /** `cbc:PaymentPurposeCode`, 0..1. */
  paymentPurposeCode?: UblCode;
  /** `cbc:FreeOfChargeIndicator`, 0..1. */
  freeOfChargeIndicator?: string;
  /** `cac:InvoicePeriod`, 0..n. */
  invoicePeriod?: UblPeriod[];
  /** `cac:OrderLineReference`, 0..n. */
  orderLineReference?: UblOrderLineReference[];
  /** `cac:DespatchLineReference`, 0..n. */
  despatchLineReference?: UblLineReference[];
  /** `cac:ReceiptLineReference`, 0..n. */
  receiptLineReference?: UblLineReference[];
  /** `cac:BillingReference`, 0..n. */
  billingReference?: UblBillingReference[];
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:PricingReference`, 0..1. */
  pricingReference?: UblPricingReference;
  /** `cac:OriginatorParty`, 0..1. */
  originatorParty?: UblParty;
  /** `cac:Delivery`, 0..n. */
  delivery?: UblDelivery[];
  /** `cac:PaymentTerms`, 0..n. */
  paymentTerms?: UblPaymentTerms[];
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:TaxTotal`, 0..n. */
  taxTotal?: UblTaxTotal[];
  /** `cac:WithholdingTaxTotal`, 0..n. */
  withholdingTaxTotal?: UblTaxTotal[];
  /** `cac:Item`, 1..1. */
  item?: UblItem;
  /** `cac:Price`, 0..1. */
  price?: UblPrice;
  /** `cac:DeliveryTerms`, 0..1. */
  deliveryTerms?: UblDeliveryTerms;
  /** `cac:SubInvoiceLine`, 0..n. */
  subInvoiceLine?: UblInvoiceLine[];
  /** `cac:ItemPriceExtension`, 0..1. */
  itemPriceExtension?: UblPriceExtension;
}

/** UBL 2.1 `ItemType`. */
export interface UblItem {
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:PackQuantity`, 0..1. */
  packQuantity?: UblQuantity;
  /** `cbc:PackSizeNumeric`, 0..1. */
  packSizeNumeric?: string;
  /** `cbc:CatalogueIndicator`, 0..1. */
  catalogueIndicator?: string;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
  /** `cbc:AdditionalInformation`, 0..n. */
  additionalInformation?: string[];
  /** `cbc:Keyword`, 0..n. */
  keyword?: string[];
  /** `cbc:BrandName`, 0..n. */
  brandName?: string[];
  /** `cbc:ModelName`, 0..n. */
  modelName?: string[];
  /** `cac:BuyersItemIdentification`, 0..1. */
  buyersItemIdentification?: UblItemIdentification;
  /** `cac:SellersItemIdentification`, 0..1. */
  sellersItemIdentification?: UblItemIdentification;
  /** `cac:ManufacturersItemIdentification`, 0..n. */
  manufacturersItemIdentification?: UblItemIdentification[];
  /** `cac:StandardItemIdentification`, 0..1. */
  standardItemIdentification?: UblItemIdentification;
  /** `cac:CatalogueItemIdentification`, 0..1. */
  catalogueItemIdentification?: UblItemIdentification;
  /** `cac:AdditionalItemIdentification`, 0..n. */
  additionalItemIdentification?: UblItemIdentification[];
  /** `cac:CatalogueDocumentReference`, 0..1. */
  catalogueDocumentReference?: UblDocumentReference;
  /** `cac:ItemSpecificationDocumentReference`, 0..n. */
  itemSpecificationDocumentReference?: UblDocumentReference[];
  /** `cac:OriginCountry`, 0..1. */
  originCountry?: UblCountry;
  /** `cac:CommodityClassification`, 0..n. */
  commodityClassification?: UblCommodityClassification[];
  /** `cac:TransactionConditions`, 0..n. */
  transactionConditions?: UblTransactionConditions[];
  /** `cac:HazardousItem`, 0..n. */
  hazardousItem?: UblHazardousItem[];
  /** `cac:ClassifiedTaxCategory`, 0..n. */
  classifiedTaxCategory?: UblTaxCategory[];
  /** `cac:AdditionalItemProperty`, 0..n. */
  additionalItemProperty?: UblItemProperty[];
  /** `cac:ManufacturerParty`, 0..n. */
  manufacturerParty?: UblParty[];
  /** `cac:InformationContentProviderParty`, 0..1. */
  informationContentProviderParty?: UblParty;
  /** `cac:OriginAddress`, 0..n. */
  originAddress?: UblAddress[];
  /** `cac:ItemInstance`, 0..n. */
  itemInstance?: UblItemInstance[];
  /** `cac:Certificate`, 0..n. */
  certificate?: UblCertificate[];
  /** `cac:Dimension`, 0..n. */
  dimension?: UblDimension[];
}

/** UBL 2.1 `ItemIdentificationType`. */
export interface UblItemIdentification {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:ExtendedID`, 0..1. */
  extendedId?: UblIdentifier;
  /** `cbc:BarcodeSymbologyID`, 0..1. */
  barcodeSymbologyId?: UblIdentifier;
  /** `cac:PhysicalAttribute`, 0..n. */
  physicalAttribute?: UblPhysicalAttribute[];
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
  /** `cac:IssuerParty`, 0..1. */
  issuerParty?: UblParty;
}

/** UBL 2.1 `ItemInstanceType`. */
export interface UblItemInstance {
  /** `cbc:ProductTraceID`, 0..1. */
  productTraceId?: UblIdentifier;
  /** `cbc:ManufactureDate`, 0..1. */
  manufactureDate?: string;
  /** `cbc:ManufactureTime`, 0..1. */
  manufactureTime?: string;
  /** `cbc:BestBeforeDate`, 0..1. */
  bestBeforeDate?: string;
  /** `cbc:RegistrationID`, 0..1. */
  registrationId?: UblIdentifier;
  /** `cbc:SerialID`, 0..1. */
  serialId?: UblIdentifier;
  /** `cac:AdditionalItemProperty`, 0..n. */
  additionalItemProperty?: UblItemProperty[];
  /** `cac:LotIdentification`, 0..1. */
  lotIdentification?: UblLotIdentification;
}

/** UBL 2.1 `ItemLocationQuantityType`. */
export interface UblItemLocationQuantity {
  /** `cbc:LeadTimeMeasure`, 0..1. */
  leadTimeMeasure?: UblMeasure;
  /** `cbc:MinimumQuantity`, 0..1. */
  minimumQuantity?: UblQuantity;
  /** `cbc:MaximumQuantity`, 0..1. */
  maximumQuantity?: UblQuantity;
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
  /** `cbc:TradingRestrictions`, 0..n. */
  tradingRestrictions?: string[];
  /** `cac:ApplicableTerritoryAddress`, 0..n. */
  applicableTerritoryAddress?: UblAddress[];
  /** `cac:Price`, 0..1. */
  price?: UblPrice;
  /** `cac:DeliveryUnit`, 0..n. */
  deliveryUnit?: UblDeliveryUnit[];
  /** `cac:ApplicableTaxCategory`, 0..n. */
  applicableTaxCategory?: UblTaxCategory[];
  /** `cac:Package`, 0..1. */
  package?: UblPackage;
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:DependentPriceReference`, 0..1. */
  dependentPriceReference?: UblDependentPriceReference;
}

/** UBL 2.1 `ItemPropertyType`. */
export interface UblItemProperty {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 1..1. */
  name?: string;
  /** `cbc:NameCode`, 0..1. */
  nameCode?: UblCode;
  /** `cbc:TestMethod`, 0..1. */
  testMethod?: string;
  /** `cbc:Value`, 0..1. */
  value?: string;
  /** `cbc:ValueQuantity`, 0..1. */
  valueQuantity?: UblQuantity;
  /** `cbc:ValueQualifier`, 0..n. */
  valueQualifier?: string[];
  /** `cbc:ImportanceCode`, 0..1. */
  importanceCode?: UblCode;
  /** `cbc:ListValue`, 0..n. */
  listValue?: string[];
  /** `cac:UsabilityPeriod`, 0..1. */
  usabilityPeriod?: UblPeriod;
  /** `cac:ItemPropertyGroup`, 0..n. */
  itemPropertyGroup?: UblItemPropertyGroup[];
  /** `cac:RangeDimension`, 0..1. */
  rangeDimension?: UblDimension;
  /** `cac:ItemPropertyRange`, 0..1. */
  itemPropertyRange?: UblItemPropertyRange;
}

/** UBL 2.1 `ItemPropertyGroupType`. */
export interface UblItemPropertyGroup {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:ImportanceCode`, 0..1. */
  importanceCode?: UblCode;
}

/** UBL 2.1 `ItemPropertyRangeType`. */
export interface UblItemPropertyRange {
  /** `cbc:MinimumValue`, 0..1. */
  minimumValue?: string;
  /** `cbc:MaximumValue`, 0..1. */
  maximumValue?: string;
}

/** UBL 2.1 `LanguageType`. */
export interface UblLanguage {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:LocaleCode`, 0..1. */
  localeCode?: UblCode;
}

/** UBL 2.1 `LineReferenceType`. */
export interface UblLineReference {
  /** `cbc:LineID`, 1..1. */
  lineId?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:LineStatusCode`, 0..1. */
  lineStatusCode?: UblCode;
  /** `cac:DocumentReference`, 0..1. */
  documentReference?: UblDocumentReference;
}

/** UBL 2.1 `LocationType`. */
export interface UblLocation {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:Conditions`, 0..n. */
  conditions?: string[];
  /** `cbc:CountrySubentity`, 0..1. */
  countrySubentity?: string;
  /** `cbc:CountrySubentityCode`, 0..1. */
  countrySubentityCode?: UblCode;
  /** `cbc:LocationTypeCode`, 0..1. */
  locationTypeCode?: UblCode;
  /** `cbc:InformationURI`, 0..1. */
  informationUri?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cac:ValidityPeriod`, 0..n. */
  validityPeriod?: UblPeriod[];
  /** `cac:Address`, 0..1. */
  address?: UblAddress;
  /** `cac:SubsidiaryLocation`, 0..n. */
  subsidiaryLocation?: UblLocation[];
  /** `cac:LocationCoordinate`, 0..n. */
  locationCoordinate?: UblLocationCoordinate[];
}

/** UBL 2.1 `LocationCoordinateType`. */
export interface UblLocationCoordinate {
  /** `cbc:CoordinateSystemCode`, 0..1. */
  coordinateSystemCode?: UblCode;
  /** `cbc:LatitudeDegreesMeasure`, 0..1. */
  latitudeDegreesMeasure?: UblMeasure;
  /** `cbc:LatitudeMinutesMeasure`, 0..1. */
  latitudeMinutesMeasure?: UblMeasure;
  /** `cbc:LatitudeDirectionCode`, 0..1. */
  latitudeDirectionCode?: UblCode;
  /** `cbc:LongitudeDegreesMeasure`, 0..1. */
  longitudeDegreesMeasure?: UblMeasure;
  /** `cbc:LongitudeMinutesMeasure`, 0..1. */
  longitudeMinutesMeasure?: UblMeasure;
  /** `cbc:LongitudeDirectionCode`, 0..1. */
  longitudeDirectionCode?: UblCode;
  /** `cbc:AltitudeMeasure`, 0..1. */
  altitudeMeasure?: UblMeasure;
}

/** UBL 2.1 `LotIdentificationType`. */
export interface UblLotIdentification {
  /** `cbc:LotNumberID`, 0..1. */
  lotNumberId?: UblIdentifier;
  /** `cbc:ExpiryDate`, 0..1. */
  expiryDate?: string;
  /** `cac:AdditionalItemProperty`, 0..n. */
  additionalItemProperty?: UblItemProperty[];
}

/** UBL 2.1 `MaritimeTransportType`. */
export interface UblMaritimeTransport {
  /** `cbc:VesselID`, 0..1. */
  vesselId?: UblIdentifier;
  /** `cbc:VesselName`, 0..1. */
  vesselName?: string;
  /** `cbc:RadioCallSignID`, 0..1. */
  radioCallSignId?: UblIdentifier;
  /** `cbc:ShipsRequirements`, 0..n. */
  shipsRequirements?: string[];
  /** `cbc:GrossTonnageMeasure`, 0..1. */
  grossTonnageMeasure?: UblMeasure;
  /** `cbc:NetTonnageMeasure`, 0..1. */
  netTonnageMeasure?: UblMeasure;
  /** `cac:RegistryCertificateDocumentReference`, 0..1. */
  registryCertificateDocumentReference?: UblDocumentReference;
  /** `cac:RegistryPortLocation`, 0..1. */
  registryPortLocation?: UblLocation;
}

/** UBL 2.1 `MonetaryTotalType`. */
export interface UblMonetaryTotal {
  /** `cbc:LineExtensionAmount`, 0..1. */
  lineExtensionAmount?: UblAmount;
  /** `cbc:TaxExclusiveAmount`, 0..1. */
  taxExclusiveAmount?: UblAmount;
  /** `cbc:TaxInclusiveAmount`, 0..1. */
  taxInclusiveAmount?: UblAmount;
  /** `cbc:AllowanceTotalAmount`, 0..1. */
  allowanceTotalAmount?: UblAmount;
  /** `cbc:ChargeTotalAmount`, 0..1. */
  chargeTotalAmount?: UblAmount;
  /** `cbc:PrepaidAmount`, 0..1. */
  prepaidAmount?: UblAmount;
  /** `cbc:PayableRoundingAmount`, 0..1. */
  payableRoundingAmount?: UblAmount;
  /** `cbc:PayableAmount`, 1..1. */
  payableAmount?: UblAmount;
  /** `cbc:PayableAlternativeAmount`, 0..1. */
  payableAlternativeAmount?: UblAmount;
}

/** UBL 2.1 `OrderLineReferenceType`. */
export interface UblOrderLineReference {
  /** `cbc:LineID`, 1..1. */
  lineId?: UblIdentifier;
  /** `cbc:SalesOrderLineID`, 0..1. */
  salesOrderLineId?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:LineStatusCode`, 0..1. */
  lineStatusCode?: UblCode;
  /** `cac:OrderReference`, 0..1. */
  orderReference?: UblOrderReference;
}

/** UBL 2.1 `OrderReferenceType`. */
export interface UblOrderReference {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:SalesOrderID`, 0..1. */
  salesOrderId?: UblIdentifier;
  /** `cbc:CopyIndicator`, 0..1. */
  copyIndicator?: string;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:IssueDate`, 0..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:CustomerReference`, 0..1. */
  customerReference?: string;
  /** `cbc:OrderTypeCode`, 0..1. */
  orderTypeCode?: UblCode;
  /** `cac:DocumentReference`, 0..1. */
  documentReference?: UblDocumentReference;
}

/** UBL 2.1 `PackageType`. */
export interface UblPackage {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Quantity`, 0..1. */
  quantity?: UblQuantity;
  /** `cbc:ReturnableMaterialIndicator`, 0..1. */
  returnableMaterialIndicator?: string;
  /** `cbc:PackageLevelCode`, 0..1. */
  packageLevelCode?: UblCode;
  /** `cbc:PackagingTypeCode`, 0..1. */
  packagingTypeCode?: UblCode;
  /** `cbc:PackingMaterial`, 0..n. */
  packingMaterial?: string[];
  /** `cbc:TraceID`, 0..1. */
  traceId?: UblIdentifier;
  /** `cac:ContainedPackage`, 0..n. */
  containedPackage?: UblPackage[];
  /** `cac:ContainingTransportEquipment`, 0..1. */
  containingTransportEquipment?: UblTransportEquipment;
  /** `cac:GoodsItem`, 0..n. */
  goodsItem?: UblGoodsItem[];
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
  /** `cac:DeliveryUnit`, 0..n. */
  deliveryUnit?: UblDeliveryUnit[];
  /** `cac:Delivery`, 0..1. */
  delivery?: UblDelivery;
  /** `cac:Pickup`, 0..1. */
  pickup?: UblPickup;
  /** `cac:Despatch`, 0..1. */
  despatch?: UblDespatch;
}

/** UBL 2.1 `PartyType`. */
export interface UblParty {
  /** `cbc:MarkCareIndicator`, 0..1. */
  markCareIndicator?: string;
  /** `cbc:MarkAttentionIndicator`, 0..1. */
  markAttentionIndicator?: string;
  /** `cbc:WebsiteURI`, 0..1. */
  websiteUri?: UblIdentifier;
  /** `cbc:LogoReferenceID`, 0..1. */
  logoReferenceId?: UblIdentifier;
  /** `cbc:EndpointID`, 0..1. */
  endpointId?: UblIdentifier;
  /** `cbc:IndustryClassificationCode`, 0..1. */
  industryClassificationCode?: UblCode;
  /** `cac:PartyIdentification`, 0..n. */
  partyIdentification?: UblPartyIdentification[];
  /** `cac:PartyName`, 0..n. */
  partyName?: UblPartyName[];
  /** `cac:Language`, 0..1. */
  language?: UblLanguage;
  /** `cac:PostalAddress`, 0..1. */
  postalAddress?: UblAddress;
  /** `cac:PhysicalLocation`, 0..1. */
  physicalLocation?: UblLocation;
  /** `cac:PartyTaxScheme`, 0..n. */
  partyTaxScheme?: UblPartyTaxScheme[];
  /** `cac:PartyLegalEntity`, 0..n. */
  partyLegalEntity?: UblPartyLegalEntity[];
  /** `cac:Contact`, 0..1. */
  contact?: UblContact;
  /** `cac:Person`, 0..n. */
  person?: UblPerson[];
  /** `cac:AgentParty`, 0..1. */
  agentParty?: UblParty;
  /** `cac:ServiceProviderParty`, 0..n. */
  serviceProviderParty?: UblServiceProviderParty[];
  /** `cac:PowerOfAttorney`, 0..n. */
  powerOfAttorney?: UblPowerOfAttorney[];
  /** `cac:FinancialAccount`, 0..1. */
  financialAccount?: UblFinancialAccount;
}

/** UBL 2.1 `PartyIdentificationType`. */
export interface UblPartyIdentification {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
}

/** UBL 2.1 `PartyLegalEntityType`. */
export interface UblPartyLegalEntity {
  /** `cbc:RegistrationName`, 0..1. */
  registrationName?: string;
  /** `cbc:CompanyID`, 0..1. */
  companyId?: UblIdentifier;
  /** `cbc:RegistrationDate`, 0..1. */
  registrationDate?: string;
  /** `cbc:RegistrationExpirationDate`, 0..1. */
  registrationExpirationDate?: string;
  /** `cbc:CompanyLegalFormCode`, 0..1. */
  companyLegalFormCode?: UblCode;
  /** `cbc:CompanyLegalForm`, 0..1. */
  companyLegalForm?: string;
  /** `cbc:SoleProprietorshipIndicator`, 0..1. */
  soleProprietorshipIndicator?: string;
  /** `cbc:CompanyLiquidationStatusCode`, 0..1. */
  companyLiquidationStatusCode?: UblCode;
  /** `cbc:CorporateStockAmount`, 0..1. */
  corporateStockAmount?: UblAmount;
  /** `cbc:FullyPaidSharesIndicator`, 0..1. */
  fullyPaidSharesIndicator?: string;
  /** `cac:RegistrationAddress`, 0..1. */
  registrationAddress?: UblAddress;
  /** `cac:CorporateRegistrationScheme`, 0..1. */
  corporateRegistrationScheme?: UblCorporateRegistrationScheme;
  /** `cac:HeadOfficeParty`, 0..1. */
  headOfficeParty?: UblParty;
  /** `cac:ShareholderParty`, 0..n. */
  shareholderParty?: UblShareholderParty[];
}

/** UBL 2.1 `PartyNameType`. */
export interface UblPartyName {
  /** `cbc:Name`, 1..1. */
  name?: string;
}

/** UBL 2.1 `PartyTaxSchemeType`. */
export interface UblPartyTaxScheme {
  /** `cbc:RegistrationName`, 0..1. */
  registrationName?: string;
  /** `cbc:CompanyID`, 0..1. */
  companyId?: UblIdentifier;
  /** `cbc:TaxLevelCode`, 0..1. */
  taxLevelCode?: UblCode;
  /** `cbc:ExemptionReasonCode`, 0..1. */
  exemptionReasonCode?: UblCode;
  /** `cbc:ExemptionReason`, 0..n. */
  exemptionReason?: string[];
  /** `cac:RegistrationAddress`, 0..1. */
  registrationAddress?: UblAddress;
  /** `cac:TaxScheme`, 1..1. */
  taxScheme?: UblTaxScheme;
}

/** UBL 2.1 `PaymentType`. */
export interface UblPayment {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:PaidAmount`, 0..1. */
  paidAmount?: UblAmount;
  /** `cbc:ReceivedDate`, 0..1. */
  receivedDate?: string;
  /** `cbc:PaidDate`, 0..1. */
  paidDate?: string;
  /** `cbc:PaidTime`, 0..1. */
  paidTime?: string;
  /** `cbc:InstructionID`, 0..1. */
  instructionId?: UblIdentifier;
}

/** UBL 2.1 `PaymentMandateType`. */
export interface UblPaymentMandate {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:MandateTypeCode`, 0..1. */
  mandateTypeCode?: UblCode;
  /** `cbc:MaximumPaymentInstructionsNumeric`, 0..1. */
  maximumPaymentInstructionsNumeric?: string;
  /** `cbc:MaximumPaidAmount`, 0..1. */
  maximumPaidAmount?: UblAmount;
  /** `cbc:SignatureID`, 0..1. */
  signatureId?: UblIdentifier;
  /** `cac:PayerParty`, 0..1. */
  payerParty?: UblParty;
  /** `cac:PayerFinancialAccount`, 0..1. */
  payerFinancialAccount?: UblFinancialAccount;
  /** `cac:ValidityPeriod`, 0..1. */
  validityPeriod?: UblPeriod;
  /** `cac:PaymentReversalPeriod`, 0..1. */
  paymentReversalPeriod?: UblPeriod;
  /** `cac:Clause`, 0..n. */
  clause?: UblClause[];
}

/** UBL 2.1 `PaymentMeansType`. */
export interface UblPaymentMeans {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:PaymentMeansCode`, 1..1. */
  paymentMeansCode?: UblCode;
  /** `cbc:PaymentDueDate`, 0..1. */
  paymentDueDate?: string;
  /** `cbc:PaymentChannelCode`, 0..1. */
  paymentChannelCode?: UblCode;
  /** `cbc:InstructionID`, 0..1. */
  instructionId?: UblIdentifier;
  /** `cbc:InstructionNote`, 0..n. */
  instructionNote?: string[];
  /** `cbc:PaymentID`, 0..n. */
  paymentId?: UblIdentifier[];
  /** `cac:CardAccount`, 0..1. */
  cardAccount?: UblCardAccount;
  /** `cac:PayerFinancialAccount`, 0..1. */
  payerFinancialAccount?: UblFinancialAccount;
  /** `cac:PayeeFinancialAccount`, 0..1. */
  payeeFinancialAccount?: UblFinancialAccount;
  /** `cac:CreditAccount`, 0..1. */
  creditAccount?: UblCreditAccount;
  /** `cac:PaymentMandate`, 0..1. */
  paymentMandate?: UblPaymentMandate;
  /** `cac:TradeFinancing`, 0..1. */
  tradeFinancing?: UblTradeFinancing;
}

/** UBL 2.1 `PaymentTermsType`. */
export interface UblPaymentTerms {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:PaymentMeansID`, 0..n. */
  paymentMeansId?: UblIdentifier[];
  /** `cbc:PrepaidPaymentReferenceID`, 0..1. */
  prepaidPaymentReferenceId?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:ReferenceEventCode`, 0..1. */
  referenceEventCode?: UblCode;
  /** `cbc:SettlementDiscountPercent`, 0..1. */
  settlementDiscountPercent?: string;
  /** `cbc:PenaltySurchargePercent`, 0..1. */
  penaltySurchargePercent?: string;
  /** `cbc:PaymentPercent`, 0..1. */
  paymentPercent?: string;
  /** `cbc:Amount`, 0..1. */
  amount?: UblAmount;
  /** `cbc:SettlementDiscountAmount`, 0..1. */
  settlementDiscountAmount?: UblAmount;
  /** `cbc:PenaltyAmount`, 0..1. */
  penaltyAmount?: UblAmount;
  /** `cbc:PaymentTermsDetailsURI`, 0..1. */
  paymentTermsDetailsUri?: UblIdentifier;
  /** `cbc:PaymentDueDate`, 0..1. */
  paymentDueDate?: string;
  /** `cbc:InstallmentDueDate`, 0..1. */
  installmentDueDate?: string;
  /** `cbc:InvoicingPartyReference`, 0..1. */
  invoicingPartyReference?: string;
  /** `cac:SettlementPeriod`, 0..1. */
  settlementPeriod?: UblPeriod;
  /** `cac:PenaltyPeriod`, 0..1. */
  penaltyPeriod?: UblPeriod;
  /** `cac:ExchangeRate`, 0..1. */
  exchangeRate?: UblExchangeRate;
  /** `cac:ValidityPeriod`, 0..1. */
  validityPeriod?: UblPeriod;
}

/** UBL 2.1 `PeriodType`. */
export interface UblPeriod {
  /** `cbc:StartDate`, 0..1. */
  startDate?: string;
  /** `cbc:StartTime`, 0..1. */
  startTime?: string;
  /** `cbc:EndDate`, 0..1. */
  endDate?: string;
  /** `cbc:EndTime`, 0..1. */
  endTime?: string;
  /** `cbc:DurationMeasure`, 0..1. */
  durationMeasure?: UblMeasure;
  /** `cbc:DescriptionCode`, 0..n. */
  descriptionCode?: UblCode[];
  /** `cbc:Description`, 0..n. */
  description?: string[];
}

/** UBL 2.1 `PersonType`. */
export interface UblPerson {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:FirstName`, 0..1. */
  firstName?: string;
  /** `cbc:FamilyName`, 0..1. */
  familyName?: string;
  /** `cbc:Title`, 0..1. */
  title?: string;
  /** `cbc:MiddleName`, 0..1. */
  middleName?: string;
  /** `cbc:OtherName`, 0..1. */
  otherName?: string;
  /** `cbc:NameSuffix`, 0..1. */
  nameSuffix?: string;
  /** `cbc:JobTitle`, 0..1. */
  jobTitle?: string;
  /** `cbc:NationalityID`, 0..1. */
  nationalityId?: UblIdentifier;
  /** `cbc:GenderCode`, 0..1. */
  genderCode?: UblCode;
  /** `cbc:BirthDate`, 0..1. */
  birthDate?: string;
  /** `cbc:BirthplaceName`, 0..1. */
  birthplaceName?: string;
  /** `cbc:OrganizationDepartment`, 0..1. */
  organizationDepartment?: string;
  /** `cac:Contact`, 0..1. */
  contact?: UblContact;
  /** `cac:FinancialAccount`, 0..1. */
  financialAccount?: UblFinancialAccount;
  /** `cac:IdentityDocumentReference`, 0..n. */
  identityDocumentReference?: UblDocumentReference[];
  /** `cac:ResidenceAddress`, 0..1. */
  residenceAddress?: UblAddress;
}

/** UBL 2.1 `PhysicalAttributeType`. */
export interface UblPhysicalAttribute {
  /** `cbc:AttributeID`, 1..1. */
  attributeId?: UblIdentifier;
  /** `cbc:PositionCode`, 0..1. */
  positionCode?: UblCode;
  /** `cbc:DescriptionCode`, 0..1. */
  descriptionCode?: UblCode;
  /** `cbc:Description`, 0..n. */
  description?: string[];
}

/** UBL 2.1 `PickupType`. */
export interface UblPickup {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:ActualPickupDate`, 0..1. */
  actualPickupDate?: string;
  /** `cbc:ActualPickupTime`, 0..1. */
  actualPickupTime?: string;
  /** `cbc:EarliestPickupDate`, 0..1. */
  earliestPickupDate?: string;
  /** `cbc:EarliestPickupTime`, 0..1. */
  earliestPickupTime?: string;
  /** `cbc:LatestPickupDate`, 0..1. */
  latestPickupDate?: string;
  /** `cbc:LatestPickupTime`, 0..1. */
  latestPickupTime?: string;
  /** `cac:PickupLocation`, 0..1. */
  pickupLocation?: UblLocation;
  /** `cac:PickupParty`, 0..1. */
  pickupParty?: UblParty;
}

/** UBL 2.1 `PowerOfAttorneyType`. */
export interface UblPowerOfAttorney {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:IssueDate`, 0..1. */
  issueDate?: string;
  /** `cbc:IssueTime`, 0..1. */
  issueTime?: string;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cac:NotaryParty`, 0..1. */
  notaryParty?: UblParty;
  /** `cac:AgentParty`, 1..1. */
  agentParty?: UblParty;
  /** `cac:WitnessParty`, 0..n. */
  witnessParty?: UblParty[];
  /** `cac:MandateDocumentReference`, 0..n. */
  mandateDocumentReference?: UblDocumentReference[];
}

/** UBL 2.1 `PriceType`. */
export interface UblPrice {
  /** `cbc:PriceAmount`, 1..1. */
  priceAmount?: UblAmount;
  /** `cbc:BaseQuantity`, 0..1. */
  baseQuantity?: UblQuantity;
  /** `cbc:PriceChangeReason`, 0..n. */
  priceChangeReason?: string[];
  /** `cbc:PriceTypeCode`, 0..1. */
  priceTypeCode?: UblCode;
  /** `cbc:PriceType`, 0..1. */
  priceType?: string;
  /** `cbc:OrderableUnitFactorRate`, 0..1. */
  orderableUnitFactorRate?: string;
  /** `cac:ValidityPeriod`, 0..n. */
  validityPeriod?: UblPeriod[];
  /** `cac:PriceList`, 0..1. */
  priceList?: UblPriceList;
  /** `cac:AllowanceCharge`, 0..n. */
  allowanceCharge?: UblAllowanceCharge[];
  /** `cac:PricingExchangeRate`, 0..1. */
  pricingExchangeRate?: UblExchangeRate;
}

/** UBL 2.1 `PriceExtensionType`. */
export interface UblPriceExtension {
  /** `cbc:Amount`, 1..1. */
  amount?: UblAmount;
  /** `cac:TaxTotal`, 0..n. */
  taxTotal?: UblTaxTotal[];
}

/** UBL 2.1 `PriceListType`. */
export interface UblPriceList {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:StatusCode`, 0..1. */
  statusCode?: UblCode;
  /** `cac:ValidityPeriod`, 0..n. */
  validityPeriod?: UblPeriod[];
  /** `cac:PreviousPriceList`, 0..1. */
  previousPriceList?: UblPriceList;
}

/** UBL 2.1 `PricingReferenceType`. */
export interface UblPricingReference {
  /** `cac:OriginalItemLocationQuantity`, 0..1. */
  originalItemLocationQuantity?: UblItemLocationQuantity;
  /** `cac:AlternativeConditionPrice`, 0..n. */
  alternativeConditionPrice?: UblPrice[];
}

/** UBL 2.1 `ProjectReferenceType`. */
export interface UblProjectReference {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:IssueDate`, 0..1. */
  issueDate?: string;
  /** `cac:WorkPhaseReference`, 0..n. */
  workPhaseReference?: UblWorkPhaseReference[];
}

/** UBL 2.1 `RailTransportType`. */
export interface UblRailTransport {
  /** `cbc:TrainID`, 1..1. */
  trainId?: UblIdentifier;
  /** `cbc:RailCarID`, 0..1. */
  railCarId?: UblIdentifier;
}

/** UBL 2.1 `ReceiptLineType`. */
export interface UblReceiptLine {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:UUID`, 0..1. */
  uuid?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:ReceivedQuantity`, 0..1. */
  receivedQuantity?: UblQuantity;
  /** `cbc:ShortQuantity`, 0..1. */
  shortQuantity?: UblQuantity;
  /** `cbc:ShortageActionCode`, 0..1. */
  shortageActionCode?: UblCode;
  /** `cbc:RejectedQuantity`, 0..1. */
  rejectedQuantity?: UblQuantity;
  /** `cbc:RejectReasonCode`, 0..1. */
  rejectReasonCode?: UblCode;
  /** `cbc:RejectReason`, 0..n. */
  rejectReason?: string[];
  /** `cbc:RejectActionCode`, 0..1. */
  rejectActionCode?: UblCode;
  /** `cbc:QuantityDiscrepancyCode`, 0..1. */
  quantityDiscrepancyCode?: UblCode;
  /** `cbc:OversupplyQuantity`, 0..1. */
  oversupplyQuantity?: UblQuantity;
  /** `cbc:ReceivedDate`, 0..1. */
  receivedDate?: string;
  /** `cbc:TimingComplaintCode`, 0..1. */
  timingComplaintCode?: UblCode;
  /** `cbc:TimingComplaint`, 0..1. */
  timingComplaint?: string;
  /** `cac:OrderLineReference`, 0..1. */
  orderLineReference?: UblOrderLineReference;
  /** `cac:DespatchLineReference`, 0..n. */
  despatchLineReference?: UblLineReference[];
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:Item`, 0..n. */
  item?: UblItem[];
  /** `cac:Shipment`, 0..n. */
  shipment?: UblShipment[];
}

/** UBL 2.1 `ResponseType`. */
export interface UblResponse {
  /** `cbc:ReferenceID`, 0..1. */
  referenceId?: UblIdentifier;
  /** `cbc:ResponseCode`, 0..1. */
  responseCode?: UblCode;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:EffectiveDate`, 0..1. */
  effectiveDate?: string;
  /** `cbc:EffectiveTime`, 0..1. */
  effectiveTime?: string;
  /** `cac:Status`, 0..n. */
  status?: UblStatus[];
}

/** UBL 2.1 `ResultOfVerificationType`. */
export interface UblResultOfVerification {
  /** `cbc:ValidatorID`, 0..1. */
  validatorId?: UblIdentifier;
  /** `cbc:ValidationResultCode`, 0..1. */
  validationResultCode?: UblCode;
  /** `cbc:ValidationDate`, 0..1. */
  validationDate?: string;
  /** `cbc:ValidationTime`, 0..1. */
  validationTime?: string;
  /** `cbc:ValidateProcess`, 0..1. */
  validateProcess?: string;
  /** `cbc:ValidateTool`, 0..1. */
  validateTool?: string;
  /** `cbc:ValidateToolVersion`, 0..1. */
  validateToolVersion?: string;
  /** `cac:SignatoryParty`, 0..1. */
  signatoryParty?: UblParty;
}

/** UBL 2.1 `RoadTransportType`. */
export interface UblRoadTransport {
  /** `cbc:LicensePlateID`, 1..1. */
  licensePlateId?: UblIdentifier;
}

/** UBL 2.1 `SecondaryHazardType`. */
export interface UblSecondaryHazard {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:PlacardNotation`, 0..1. */
  placardNotation?: string;
  /** `cbc:PlacardEndorsement`, 0..1. */
  placardEndorsement?: string;
  /** `cbc:EmergencyProceduresCode`, 0..1. */
  emergencyProceduresCode?: UblCode;
  /** `cbc:Extension`, 0..n. */
  extension?: string[];
}

/** UBL 2.1 `ServiceFrequencyType`. */
export interface UblServiceFrequency {
  /** `cbc:WeekDayCode`, 1..1. */
  weekDayCode?: UblCode;
}

/** UBL 2.1 `ServiceProviderPartyType`. */
export interface UblServiceProviderParty {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:ServiceTypeCode`, 0..1. */
  serviceTypeCode?: UblCode;
  /** `cbc:ServiceType`, 0..n. */
  serviceType?: string[];
  /** `cac:Party`, 1..1. */
  party?: UblParty;
  /** `cac:SellerContact`, 0..1. */
  sellerContact?: UblContact;
}

/** UBL 2.1 `ShareholderPartyType`. */
export interface UblShareholderParty {
  /** `cbc:PartecipationPercent`, 0..1. */
  partecipationPercent?: string;
  /** `cac:Party`, 0..1. */
  party?: UblParty;
}

/** UBL 2.1 `ShipmentType`. */
export interface UblShipment {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:ShippingPriorityLevelCode`, 0..1. */
  shippingPriorityLevelCode?: UblCode;
  /** `cbc:HandlingCode`, 0..1. */
  handlingCode?: UblCode;
  /** `cbc:HandlingInstructions`, 0..n. */
  handlingInstructions?: string[];
  /** `cbc:Information`, 0..n. */
  information?: string[];
  /** `cbc:GrossWeightMeasure`, 0..1. */
  grossWeightMeasure?: UblMeasure;
  /** `cbc:NetWeightMeasure`, 0..1. */
  netWeightMeasure?: UblMeasure;
  /** `cbc:NetNetWeightMeasure`, 0..1. */
  netNetWeightMeasure?: UblMeasure;
  /** `cbc:GrossVolumeMeasure`, 0..1. */
  grossVolumeMeasure?: UblMeasure;
  /** `cbc:NetVolumeMeasure`, 0..1. */
  netVolumeMeasure?: UblMeasure;
  /** `cbc:TotalGoodsItemQuantity`, 0..1. */
  totalGoodsItemQuantity?: UblQuantity;
  /** `cbc:TotalTransportHandlingUnitQuantity`, 0..1. */
  totalTransportHandlingUnitQuantity?: UblQuantity;
  /** `cbc:InsuranceValueAmount`, 0..1. */
  insuranceValueAmount?: UblAmount;
  /** `cbc:DeclaredCustomsValueAmount`, 0..1. */
  declaredCustomsValueAmount?: UblAmount;
  /** `cbc:DeclaredForCarriageValueAmount`, 0..1. */
  declaredForCarriageValueAmount?: UblAmount;
  /** `cbc:DeclaredStatisticsValueAmount`, 0..1. */
  declaredStatisticsValueAmount?: UblAmount;
  /** `cbc:FreeOnBoardValueAmount`, 0..1. */
  freeOnBoardValueAmount?: UblAmount;
  /** `cbc:SpecialInstructions`, 0..n. */
  specialInstructions?: string[];
  /** `cbc:DeliveryInstructions`, 0..n. */
  deliveryInstructions?: string[];
  /** `cbc:SplitConsignmentIndicator`, 0..1. */
  splitConsignmentIndicator?: string;
  /** `cbc:ConsignmentQuantity`, 0..1. */
  consignmentQuantity?: UblQuantity;
  /** `cac:Consignment`, 0..n. */
  consignment?: UblConsignment[];
  /** `cac:GoodsItem`, 0..n. */
  goodsItem?: UblGoodsItem[];
  /** `cac:ShipmentStage`, 0..n. */
  shipmentStage?: UblShipmentStage[];
  /** `cac:Delivery`, 0..1. */
  delivery?: UblDelivery;
  /** `cac:TransportHandlingUnit`, 0..n. */
  transportHandlingUnit?: UblTransportHandlingUnit[];
  /** `cac:ReturnAddress`, 0..1. */
  returnAddress?: UblAddress;
  /** `cac:OriginAddress`, 0..1. */
  originAddress?: UblAddress;
  /** `cac:FirstArrivalPortLocation`, 0..1. */
  firstArrivalPortLocation?: UblLocation;
  /** `cac:LastExitPortLocation`, 0..1. */
  lastExitPortLocation?: UblLocation;
  /** `cac:ExportCountry`, 0..1. */
  exportCountry?: UblCountry;
  /** `cac:FreightAllowanceCharge`, 0..n. */
  freightAllowanceCharge?: UblAllowanceCharge[];
}

/** UBL 2.1 `ShipmentStageType`. */
export interface UblShipmentStage {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:TransportModeCode`, 0..1. */
  transportModeCode?: UblCode;
  /** `cbc:TransportMeansTypeCode`, 0..1. */
  transportMeansTypeCode?: UblCode;
  /** `cbc:TransitDirectionCode`, 0..1. */
  transitDirectionCode?: UblCode;
  /** `cbc:PreCarriageIndicator`, 0..1. */
  preCarriageIndicator?: string;
  /** `cbc:OnCarriageIndicator`, 0..1. */
  onCarriageIndicator?: string;
  /** `cbc:EstimatedDeliveryDate`, 0..1. */
  estimatedDeliveryDate?: string;
  /** `cbc:EstimatedDeliveryTime`, 0..1. */
  estimatedDeliveryTime?: string;
  /** `cbc:RequiredDeliveryDate`, 0..1. */
  requiredDeliveryDate?: string;
  /** `cbc:RequiredDeliveryTime`, 0..1. */
  requiredDeliveryTime?: string;
  /** `cbc:LoadingSequenceID`, 0..1. */
  loadingSequenceId?: UblIdentifier;
  /** `cbc:SuccessiveSequenceID`, 0..1. */
  successiveSequenceId?: UblIdentifier;
  /** `cbc:Instructions`, 0..n. */
  instructions?: string[];
  /** `cbc:DemurrageInstructions`, 0..n. */
  demurrageInstructions?: string[];
  /** `cbc:CrewQuantity`, 0..1. */
  crewQuantity?: UblQuantity;
  /** `cbc:PassengerQuantity`, 0..1. */
  passengerQuantity?: UblQuantity;
  /** `cac:TransitPeriod`, 0..1. */
  transitPeriod?: UblPeriod;
  /** `cac:CarrierParty`, 0..n. */
  carrierParty?: UblParty[];
  /** `cac:TransportMeans`, 0..1. */
  transportMeans?: UblTransportMeans;
  /** `cac:LoadingPortLocation`, 0..1. */
  loadingPortLocation?: UblLocation;
  /** `cac:UnloadingPortLocation`, 0..1. */
  unloadingPortLocation?: UblLocation;
  /** `cac:TransshipPortLocation`, 0..1. */
  transshipPortLocation?: UblLocation;
  /** `cac:LoadingTransportEvent`, 0..1. */
  loadingTransportEvent?: UblTransportEvent;
  /** `cac:ExaminationTransportEvent`, 0..1. */
  examinationTransportEvent?: UblTransportEvent;
  /** `cac:AvailabilityTransportEvent`, 0..1. */
  availabilityTransportEvent?: UblTransportEvent;
  /** `cac:ExportationTransportEvent`, 0..1. */
  exportationTransportEvent?: UblTransportEvent;
  /** `cac:DischargeTransportEvent`, 0..1. */
  dischargeTransportEvent?: UblTransportEvent;
  /** `cac:WarehousingTransportEvent`, 0..1. */
  warehousingTransportEvent?: UblTransportEvent;
  /** `cac:TakeoverTransportEvent`, 0..1. */
  takeoverTransportEvent?: UblTransportEvent;
  /** `cac:OptionalTakeoverTransportEvent`, 0..1. */
  optionalTakeoverTransportEvent?: UblTransportEvent;
  /** `cac:DropoffTransportEvent`, 0..1. */
  dropoffTransportEvent?: UblTransportEvent;
  /** `cac:ActualPickupTransportEvent`, 0..1. */
  actualPickupTransportEvent?: UblTransportEvent;
  /** `cac:DeliveryTransportEvent`, 0..1. */
  deliveryTransportEvent?: UblTransportEvent;
  /** `cac:ReceiptTransportEvent`, 0..1. */
  receiptTransportEvent?: UblTransportEvent;
  /** `cac:StorageTransportEvent`, 0..1. */
  storageTransportEvent?: UblTransportEvent;
  /** `cac:AcceptanceTransportEvent`, 0..1. */
  acceptanceTransportEvent?: UblTransportEvent;
  /** `cac:TerminalOperatorParty`, 0..1. */
  terminalOperatorParty?: UblParty;
  /** `cac:CustomsAgentParty`, 0..1. */
  customsAgentParty?: UblParty;
  /** `cac:EstimatedTransitPeriod`, 0..1. */
  estimatedTransitPeriod?: UblPeriod;
  /** `cac:FreightAllowanceCharge`, 0..n. */
  freightAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:FreightChargeLocation`, 0..1. */
  freightChargeLocation?: UblLocation;
  /** `cac:DetentionTransportEvent`, 0..n. */
  detentionTransportEvent?: UblTransportEvent[];
  /** `cac:RequestedDepartureTransportEvent`, 0..1. */
  requestedDepartureTransportEvent?: UblTransportEvent;
  /** `cac:RequestedArrivalTransportEvent`, 0..1. */
  requestedArrivalTransportEvent?: UblTransportEvent;
  /** `cac:RequestedWaypointTransportEvent`, 0..n. */
  requestedWaypointTransportEvent?: UblTransportEvent[];
  /** `cac:PlannedDepartureTransportEvent`, 0..1. */
  plannedDepartureTransportEvent?: UblTransportEvent;
  /** `cac:PlannedArrivalTransportEvent`, 0..1. */
  plannedArrivalTransportEvent?: UblTransportEvent;
  /** `cac:PlannedWaypointTransportEvent`, 0..n. */
  plannedWaypointTransportEvent?: UblTransportEvent[];
  /** `cac:ActualDepartureTransportEvent`, 0..1. */
  actualDepartureTransportEvent?: UblTransportEvent;
  /** `cac:ActualWaypointTransportEvent`, 0..1. */
  actualWaypointTransportEvent?: UblTransportEvent;
  /** `cac:ActualArrivalTransportEvent`, 0..1. */
  actualArrivalTransportEvent?: UblTransportEvent;
  /** `cac:TransportEvent`, 0..n. */
  transportEvent?: UblTransportEvent[];
  /** `cac:EstimatedDepartureTransportEvent`, 0..1. */
  estimatedDepartureTransportEvent?: UblTransportEvent;
  /** `cac:EstimatedArrivalTransportEvent`, 0..1. */
  estimatedArrivalTransportEvent?: UblTransportEvent;
  /** `cac:PassengerPerson`, 0..n. */
  passengerPerson?: UblPerson[];
  /** `cac:DriverPerson`, 0..n. */
  driverPerson?: UblPerson[];
  /** `cac:ReportingPerson`, 0..1. */
  reportingPerson?: UblPerson;
  /** `cac:CrewMemberPerson`, 0..n. */
  crewMemberPerson?: UblPerson[];
  /** `cac:SecurityOfficerPerson`, 0..1. */
  securityOfficerPerson?: UblPerson;
  /** `cac:MasterPerson`, 0..1. */
  masterPerson?: UblPerson;
  /** `cac:ShipsSurgeonPerson`, 0..1. */
  shipsSurgeonPerson?: UblPerson;
}

/** UBL 2.1 `SignatureType`. */
export interface UblSignature {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:Note`, 0..n. */
  note?: string[];
  /** `cbc:ValidationDate`, 0..1. */
  validationDate?: string;
  /** `cbc:ValidationTime`, 0..1. */
  validationTime?: string;
  /** `cbc:ValidatorID`, 0..1. */
  validatorId?: UblIdentifier;
  /** `cbc:CanonicalizationMethod`, 0..1. */
  canonicalizationMethod?: string;
  /** `cbc:SignatureMethod`, 0..1. */
  signatureMethod?: string;
  /** `cac:SignatoryParty`, 0..1. */
  signatoryParty?: UblParty;
  /** `cac:DigitalSignatureAttachment`, 0..1. */
  digitalSignatureAttachment?: UblAttachment;
  /** `cac:OriginalDocumentReference`, 0..1. */
  originalDocumentReference?: UblDocumentReference;
}

/** UBL 2.1 `StatusType`. */
export interface UblStatus {
  /** `cbc:ConditionCode`, 0..1. */
  conditionCode?: UblCode;
  /** `cbc:ReferenceDate`, 0..1. */
  referenceDate?: string;
  /** `cbc:ReferenceTime`, 0..1. */
  referenceTime?: string;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:StatusReasonCode`, 0..1. */
  statusReasonCode?: UblCode;
  /** `cbc:StatusReason`, 0..n. */
  statusReason?: string[];
  /** `cbc:SequenceID`, 0..1. */
  sequenceId?: UblIdentifier;
  /** `cbc:Text`, 0..n. */
  text?: string[];
  /** `cbc:IndicationIndicator`, 0..1. */
  indicationIndicator?: string;
  /** `cbc:Percent`, 0..1. */
  percent?: string;
  /** `cbc:ReliabilityPercent`, 0..1. */
  reliabilityPercent?: string;
  /** `cac:Condition`, 0..n. */
  condition?: UblCondition[];
}

/** UBL 2.1 `StowageType`. */
export interface UblStowage {
  /** `cbc:LocationID`, 0..1. */
  locationId?: UblIdentifier;
  /** `cbc:Location`, 0..n. */
  location?: string[];
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
}

/** UBL 2.1 `SupplierPartyType`. */
export interface UblSupplierParty {
  /** `cbc:CustomerAssignedAccountID`, 0..1. */
  customerAssignedAccountId?: UblIdentifier;
  /** `cbc:AdditionalAccountID`, 0..n. */
  additionalAccountId?: UblIdentifier[];
  /** `cbc:DataSendingCapability`, 0..1. */
  dataSendingCapability?: string;
  /** `cac:Party`, 0..1. */
  party?: UblParty;
  /** `cac:DespatchContact`, 0..1. */
  despatchContact?: UblContact;
  /** `cac:AccountingContact`, 0..1. */
  accountingContact?: UblContact;
  /** `cac:SellerContact`, 0..1. */
  sellerContact?: UblContact;
}

/** UBL 2.1 `TaxCategoryType`. */
export interface UblTaxCategory {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:Percent`, 0..1. */
  percent?: string;
  /** `cbc:BaseUnitMeasure`, 0..1. */
  baseUnitMeasure?: UblMeasure;
  /** `cbc:PerUnitAmount`, 0..1. */
  perUnitAmount?: UblAmount;
  /** `cbc:TaxExemptionReasonCode`, 0..1. */
  taxExemptionReasonCode?: UblCode;
  /** `cbc:TaxExemptionReason`, 0..n. */
  taxExemptionReason?: string[];
  /** `cbc:TierRange`, 0..1. */
  tierRange?: string;
  /** `cbc:TierRatePercent`, 0..1. */
  tierRatePercent?: string;
  /** `cac:TaxScheme`, 1..1. */
  taxScheme?: UblTaxScheme;
}

/** UBL 2.1 `TaxSchemeType`. */
export interface UblTaxScheme {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:TaxTypeCode`, 0..1. */
  taxTypeCode?: UblCode;
  /** `cbc:CurrencyCode`, 0..1. */
  currencyCode?: UblCode;
  /** `cac:JurisdictionRegionAddress`, 0..n. */
  jurisdictionRegionAddress?: UblAddress[];
}

/** UBL 2.1 `TaxSubtotalType`. */
export interface UblTaxSubtotal {
  /** `cbc:TaxableAmount`, 0..1. */
  taxableAmount?: UblAmount;
  /** `cbc:TaxAmount`, 1..1. */
  taxAmount?: UblAmount;
  /** `cbc:CalculationSequenceNumeric`, 0..1. */
  calculationSequenceNumeric?: string;
  /** `cbc:TransactionCurrencyTaxAmount`, 0..1. */
  transactionCurrencyTaxAmount?: UblAmount;
  /** `cbc:Percent`, 0..1. */
  percent?: string;
  /** `cbc:BaseUnitMeasure`, 0..1. */
  baseUnitMeasure?: UblMeasure;
  /** `cbc:PerUnitAmount`, 0..1. */
  perUnitAmount?: UblAmount;
  /** `cbc:TierRange`, 0..1. */
  tierRange?: string;
  /** `cbc:TierRatePercent`, 0..1. */
  tierRatePercent?: string;
  /** `cac:TaxCategory`, 1..1. */
  taxCategory?: UblTaxCategory;
}

/** UBL 2.1 `TaxTotalType`. */
export interface UblTaxTotal {
  /** `cbc:TaxAmount`, 1..1. */
  taxAmount?: UblAmount;
  /** `cbc:RoundingAmount`, 0..1. */
  roundingAmount?: UblAmount;
  /** `cbc:TaxEvidenceIndicator`, 0..1. */
  taxEvidenceIndicator?: string;
  /** `cbc:TaxIncludedIndicator`, 0..1. */
  taxIncludedIndicator?: string;
  /** `cac:TaxSubtotal`, 0..n. */
  taxSubtotal?: UblTaxSubtotal[];
}

/** UBL 2.1 `TemperatureType`. */
export interface UblTemperature {
  /** `cbc:AttributeID`, 1..1. */
  attributeId?: UblIdentifier;
  /** `cbc:Measure`, 1..1. */
  measure?: UblMeasure;
  /** `cbc:Description`, 0..n. */
  description?: string[];
}

/** UBL 2.1 `TradeFinancingType`. */
export interface UblTradeFinancing {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:FinancingInstrumentCode`, 0..1. */
  financingInstrumentCode?: UblCode;
  /** `cac:ContractDocumentReference`, 0..1. */
  contractDocumentReference?: UblDocumentReference;
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
  /** `cac:FinancingParty`, 1..1. */
  financingParty?: UblParty;
  /** `cac:FinancingFinancialAccount`, 0..1. */
  financingFinancialAccount?: UblFinancialAccount;
  /** `cac:Clause`, 0..n. */
  clause?: UblClause[];
}

/** UBL 2.1 `TradingTermsType`. */
export interface UblTradingTerms {
  /** `cbc:Information`, 0..n. */
  information?: string[];
  /** `cbc:Reference`, 0..1. */
  reference?: string;
  /** `cac:ApplicableAddress`, 0..1. */
  applicableAddress?: UblAddress;
}

/** UBL 2.1 `TransactionConditionsType`. */
export interface UblTransactionConditions {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:ActionCode`, 0..1. */
  actionCode?: UblCode;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cac:DocumentReference`, 0..n. */
  documentReference?: UblDocumentReference[];
}

/** UBL 2.1 `TransportEquipmentType`. */
export interface UblTransportEquipment {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:ReferencedConsignmentID`, 0..n. */
  referencedConsignmentId?: UblIdentifier[];
  /** `cbc:TransportEquipmentTypeCode`, 0..1. */
  transportEquipmentTypeCode?: UblCode;
  /** `cbc:ProviderTypeCode`, 0..1. */
  providerTypeCode?: UblCode;
  /** `cbc:OwnerTypeCode`, 0..1. */
  ownerTypeCode?: UblCode;
  /** `cbc:SizeTypeCode`, 0..1. */
  sizeTypeCode?: UblCode;
  /** `cbc:DispositionCode`, 0..1. */
  dispositionCode?: UblCode;
  /** `cbc:FullnessIndicationCode`, 0..1. */
  fullnessIndicationCode?: UblCode;
  /** `cbc:RefrigerationOnIndicator`, 0..1. */
  refrigerationOnIndicator?: string;
  /** `cbc:Information`, 0..n. */
  information?: string[];
  /** `cbc:ReturnabilityIndicator`, 0..1. */
  returnabilityIndicator?: string;
  /** `cbc:LegalStatusIndicator`, 0..1. */
  legalStatusIndicator?: string;
  /** `cbc:AirFlowPercent`, 0..1. */
  airFlowPercent?: string;
  /** `cbc:HumidityPercent`, 0..1. */
  humidityPercent?: string;
  /** `cbc:AnimalFoodApprovedIndicator`, 0..1. */
  animalFoodApprovedIndicator?: string;
  /** `cbc:HumanFoodApprovedIndicator`, 0..1. */
  humanFoodApprovedIndicator?: string;
  /** `cbc:DangerousGoodsApprovedIndicator`, 0..1. */
  dangerousGoodsApprovedIndicator?: string;
  /** `cbc:RefrigeratedIndicator`, 0..1. */
  refrigeratedIndicator?: string;
  /** `cbc:Characteristics`, 0..1. */
  characteristics?: string;
  /** `cbc:DamageRemarks`, 0..n. */
  damageRemarks?: string[];
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:SpecialTransportRequirements`, 0..n. */
  specialTransportRequirements?: string[];
  /** `cbc:GrossWeightMeasure`, 0..1. */
  grossWeightMeasure?: UblMeasure;
  /** `cbc:GrossVolumeMeasure`, 0..1. */
  grossVolumeMeasure?: UblMeasure;
  /** `cbc:TareWeightMeasure`, 0..1. */
  tareWeightMeasure?: UblMeasure;
  /** `cbc:TrackingDeviceCode`, 0..1. */
  trackingDeviceCode?: UblCode;
  /** `cbc:PowerIndicator`, 0..1. */
  powerIndicator?: string;
  /** `cbc:TraceID`, 0..1. */
  traceId?: UblIdentifier;
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
  /** `cac:TransportEquipmentSeal`, 0..n. */
  transportEquipmentSeal?: UblTransportEquipmentSeal[];
  /** `cac:MinimumTemperature`, 0..1. */
  minimumTemperature?: UblTemperature;
  /** `cac:MaximumTemperature`, 0..1. */
  maximumTemperature?: UblTemperature;
  /** `cac:ProviderParty`, 0..1. */
  providerParty?: UblParty;
  /** `cac:LoadingProofParty`, 0..1. */
  loadingProofParty?: UblParty;
  /** `cac:SupplierParty`, 0..1. */
  supplierParty?: UblSupplierParty;
  /** `cac:OwnerParty`, 0..1. */
  ownerParty?: UblParty;
  /** `cac:OperatingParty`, 0..1. */
  operatingParty?: UblParty;
  /** `cac:LoadingLocation`, 0..1. */
  loadingLocation?: UblLocation;
  /** `cac:UnloadingLocation`, 0..1. */
  unloadingLocation?: UblLocation;
  /** `cac:StorageLocation`, 0..1. */
  storageLocation?: UblLocation;
  /** `cac:PositioningTransportEvent`, 0..n. */
  positioningTransportEvent?: UblTransportEvent[];
  /** `cac:QuarantineTransportEvent`, 0..n. */
  quarantineTransportEvent?: UblTransportEvent[];
  /** `cac:DeliveryTransportEvent`, 0..n. */
  deliveryTransportEvent?: UblTransportEvent[];
  /** `cac:PickupTransportEvent`, 0..n. */
  pickupTransportEvent?: UblTransportEvent[];
  /** `cac:HandlingTransportEvent`, 0..n. */
  handlingTransportEvent?: UblTransportEvent[];
  /** `cac:LoadingTransportEvent`, 0..n. */
  loadingTransportEvent?: UblTransportEvent[];
  /** `cac:TransportEvent`, 0..n. */
  transportEvent?: UblTransportEvent[];
  /** `cac:ApplicableTransportMeans`, 0..1. */
  applicableTransportMeans?: UblTransportMeans;
  /** `cac:HaulageTradingTerms`, 0..n. */
  haulageTradingTerms?: UblTradingTerms[];
  /** `cac:HazardousGoodsTransit`, 0..n. */
  hazardousGoodsTransit?: UblHazardousGoodsTransit[];
  /** `cac:PackagedTransportHandlingUnit`, 0..n. */
  packagedTransportHandlingUnit?: UblTransportHandlingUnit[];
  /** `cac:ServiceAllowanceCharge`, 0..n. */
  serviceAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:FreightAllowanceCharge`, 0..n. */
  freightAllowanceCharge?: UblAllowanceCharge[];
  /** `cac:AttachedTransportEquipment`, 0..n. */
  attachedTransportEquipment?: UblTransportEquipment[];
  /** `cac:Delivery`, 0..1. */
  delivery?: UblDelivery;
  /** `cac:Pickup`, 0..1. */
  pickup?: UblPickup;
  /** `cac:Despatch`, 0..1. */
  despatch?: UblDespatch;
  /** `cac:ShipmentDocumentReference`, 0..n. */
  shipmentDocumentReference?: UblDocumentReference[];
  /** `cac:ContainedInTransportEquipment`, 0..n. */
  containedInTransportEquipment?: UblTransportEquipment[];
  /** `cac:Package`, 0..n. */
  package?: UblPackage[];
  /** `cac:GoodsItem`, 0..n. */
  goodsItem?: UblGoodsItem[];
}

/** UBL 2.1 `TransportEquipmentSealType`. */
export interface UblTransportEquipmentSeal {
  /** `cbc:ID`, 1..1. */
  id?: UblIdentifier;
  /** `cbc:SealIssuerTypeCode`, 0..1. */
  sealIssuerTypeCode?: UblCode;
  /** `cbc:Condition`, 0..1. */
  condition?: string;
  /** `cbc:SealStatusCode`, 0..1. */
  sealStatusCode?: UblCode;
  /** `cbc:SealingPartyType`, 0..1. */
  sealingPartyType?: string;
}

/** UBL 2.1 `TransportEventType`. */
export interface UblTransportEvent {
  /** `cbc:IdentificationID`, 0..1. */
  identificationId?: UblIdentifier;
  /** `cbc:OccurrenceDate`, 0..1. */
  occurrenceDate?: string;
  /** `cbc:OccurrenceTime`, 0..1. */
  occurrenceTime?: string;
  /** `cbc:TransportEventTypeCode`, 0..1. */
  transportEventTypeCode?: UblCode;
  /** `cbc:Description`, 0..n. */
  description?: string[];
  /** `cbc:CompletionIndicator`, 0..1. */
  completionIndicator?: string;
  /** `cac:ReportedShipment`, 0..1. */
  reportedShipment?: UblShipment;
  /** `cac:CurrentStatus`, 0..n. */
  currentStatus?: UblStatus[];
  /** `cac:Contact`, 0..n. */
  contact?: UblContact[];
  /** `cac:Location`, 0..1. */
  location?: UblLocation;
  /** `cac:Signature`, 0..1. */
  signature?: UblSignature;
  /** `cac:Period`, 0..n. */
  period?: UblPeriod[];
}

/** UBL 2.1 `TransportHandlingUnitType`. */
export interface UblTransportHandlingUnit {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:TransportHandlingUnitTypeCode`, 0..1. */
  transportHandlingUnitTypeCode?: UblCode;
  /** `cbc:HandlingCode`, 0..1. */
  handlingCode?: UblCode;
  /** `cbc:HandlingInstructions`, 0..n. */
  handlingInstructions?: string[];
  /** `cbc:HazardousRiskIndicator`, 0..1. */
  hazardousRiskIndicator?: string;
  /** `cbc:TotalGoodsItemQuantity`, 0..1. */
  totalGoodsItemQuantity?: UblQuantity;
  /** `cbc:TotalPackageQuantity`, 0..1. */
  totalPackageQuantity?: UblQuantity;
  /** `cbc:DamageRemarks`, 0..n. */
  damageRemarks?: string[];
  /** `cbc:ShippingMarks`, 0..n. */
  shippingMarks?: string[];
  /** `cbc:TraceID`, 0..1. */
  traceId?: UblIdentifier;
  /** `cac:HandlingUnitDespatchLine`, 0..n. */
  handlingUnitDespatchLine?: UblDespatchLine[];
  /** `cac:ActualPackage`, 0..n. */
  actualPackage?: UblPackage[];
  /** `cac:ReceivedHandlingUnitReceiptLine`, 0..n. */
  receivedHandlingUnitReceiptLine?: UblReceiptLine[];
  /** `cac:TransportEquipment`, 0..n. */
  transportEquipment?: UblTransportEquipment[];
  /** `cac:TransportMeans`, 0..n. */
  transportMeans?: UblTransportMeans[];
  /** `cac:HazardousGoodsTransit`, 0..n. */
  hazardousGoodsTransit?: UblHazardousGoodsTransit[];
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
  /** `cac:MinimumTemperature`, 0..1. */
  minimumTemperature?: UblTemperature;
  /** `cac:MaximumTemperature`, 0..1. */
  maximumTemperature?: UblTemperature;
  /** `cac:GoodsItem`, 0..n. */
  goodsItem?: UblGoodsItem[];
  /** `cac:FloorSpaceMeasurementDimension`, 0..1. */
  floorSpaceMeasurementDimension?: UblDimension;
  /** `cac:PalletSpaceMeasurementDimension`, 0..1. */
  palletSpaceMeasurementDimension?: UblDimension;
  /** `cac:ShipmentDocumentReference`, 0..n. */
  shipmentDocumentReference?: UblDocumentReference[];
  /** `cac:Status`, 0..n. */
  status?: UblStatus[];
  /** `cac:CustomsDeclaration`, 0..n. */
  customsDeclaration?: UblCustomsDeclaration[];
  /** `cac:ReferencedShipment`, 0..n. */
  referencedShipment?: UblShipment[];
  /** `cac:Package`, 0..n. */
  package?: UblPackage[];
}

/** UBL 2.1 `TransportMeansType`. */
export interface UblTransportMeans {
  /** `cbc:JourneyID`, 0..1. */
  journeyId?: UblIdentifier;
  /** `cbc:RegistrationNationalityID`, 0..1. */
  registrationNationalityId?: UblIdentifier;
  /** `cbc:RegistrationNationality`, 0..n. */
  registrationNationality?: string[];
  /** `cbc:DirectionCode`, 0..1. */
  directionCode?: UblCode;
  /** `cbc:TransportMeansTypeCode`, 0..1. */
  transportMeansTypeCode?: UblCode;
  /** `cbc:TradeServiceCode`, 0..1. */
  tradeServiceCode?: UblCode;
  /** `cac:Stowage`, 0..1. */
  stowage?: UblStowage;
  /** `cac:AirTransport`, 0..1. */
  airTransport?: UblAirTransport;
  /** `cac:RoadTransport`, 0..1. */
  roadTransport?: UblRoadTransport;
  /** `cac:RailTransport`, 0..1. */
  railTransport?: UblRailTransport;
  /** `cac:MaritimeTransport`, 0..1. */
  maritimeTransport?: UblMaritimeTransport;
  /** `cac:OwnerParty`, 0..1. */
  ownerParty?: UblParty;
  /** `cac:MeasurementDimension`, 0..n. */
  measurementDimension?: UblDimension[];
}

/** UBL 2.1 `TransportationServiceType`. */
export interface UblTransportationService {
  /** `cbc:TransportServiceCode`, 1..1. */
  transportServiceCode?: UblCode;
  /** `cbc:TariffClassCode`, 0..1. */
  tariffClassCode?: UblCode;
  /** `cbc:Priority`, 0..1. */
  priority?: string;
  /** `cbc:FreightRateClassCode`, 0..1. */
  freightRateClassCode?: UblCode;
  /** `cbc:TransportationServiceDescription`, 0..n. */
  transportationServiceDescription?: string[];
  /** `cbc:TransportationServiceDetailsURI`, 0..1. */
  transportationServiceDetailsUri?: UblIdentifier;
  /** `cbc:NominationDate`, 0..1. */
  nominationDate?: string;
  /** `cbc:NominationTime`, 0..1. */
  nominationTime?: string;
  /** `cbc:Name`, 0..1. */
  name?: string;
  /** `cbc:SequenceNumeric`, 0..1. */
  sequenceNumeric?: string;
  /** `cac:TransportEquipment`, 0..n. */
  transportEquipment?: UblTransportEquipment[];
  /** `cac:SupportedTransportEquipment`, 0..n. */
  supportedTransportEquipment?: UblTransportEquipment[];
  /** `cac:UnsupportedTransportEquipment`, 0..n. */
  unsupportedTransportEquipment?: UblTransportEquipment[];
  /** `cac:CommodityClassification`, 0..n. */
  commodityClassification?: UblCommodityClassification[];
  /** `cac:SupportedCommodityClassification`, 0..n. */
  supportedCommodityClassification?: UblCommodityClassification[];
  /** `cac:UnsupportedCommodityClassification`, 0..n. */
  unsupportedCommodityClassification?: UblCommodityClassification[];
  /** `cac:TotalCapacityDimension`, 0..1. */
  totalCapacityDimension?: UblDimension;
  /** `cac:ShipmentStage`, 0..n. */
  shipmentStage?: UblShipmentStage[];
  /** `cac:TransportEvent`, 0..n. */
  transportEvent?: UblTransportEvent[];
  /** `cac:ResponsibleTransportServiceProviderParty`, 0..1. */
  responsibleTransportServiceProviderParty?: UblParty;
  /** `cac:EnvironmentalEmission`, 0..n. */
  environmentalEmission?: UblEnvironmentalEmission[];
  /** `cac:EstimatedDurationPeriod`, 0..1. */
  estimatedDurationPeriod?: UblPeriod;
  /** `cac:ScheduledServiceFrequency`, 0..n. */
  scheduledServiceFrequency?: UblServiceFrequency[];
}

/** UBL 2.1 `WorkPhaseReferenceType`. */
export interface UblWorkPhaseReference {
  /** `cbc:ID`, 0..1. */
  id?: UblIdentifier;
  /** `cbc:WorkPhaseCode`, 0..1. */
  workPhaseCode?: UblCode;
  /** `cbc:WorkPhase`, 0..n. */
  workPhase?: string[];
  /** `cbc:ProgressPercent`, 0..1. */
  progressPercent?: string;
  /** `cbc:StartDate`, 0..1. */
  startDate?: string;
  /** `cbc:EndDate`, 0..1. */
  endDate?: string;
  /** `cac:WorkOrderDocumentReference`, 0..n. */
  workOrderDocumentReference?: UblDocumentReference[];
}
