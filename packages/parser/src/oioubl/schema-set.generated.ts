// AUTO-GENERATED from https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/@os-UBL-2.1 (2.1) by scripts/codegen/generate-ubl.ts — do not edit.
// The pinned UBL 2.1 schema set beyond the grammar, as the UBL 2.1 structure step of
// @einvoice-ts/parser/oioubl reads an extension's content against it.

/** The target namespace of every module of the schema set: a type resolves only in one of them. */
export const SCHEMA_NAMESPACES: readonly string[] = [
  'urn:un:unece:uncefact:data:specification:CoreComponentTypeSchemaModule:2',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:QualifiedDataTypes-2',
  'urn:oasis:names:specification:ubl:schema:xsd:SignatureAggregateComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:SignatureBasicComponents-2',
  'urn:oasis:names:specification:ubl:schema:xsd:UnqualifiedDataTypes-2',
  'http://uri.etsi.org/01903/v1.3.2#',
  'http://uri.etsi.org/01903/v1.4.1#',
  'http://www.w3.org/2000/09/xmldsig#',
  'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
  'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
];

/**
 * The global elements of the signature schemas UBL 2.1 imports, by namespace, separated by
 * spaces: what an extension may hold that the structure step does not check.
 */
export const SIGNATURE_ELEMENTS: Readonly<Record<string, string>> = {
  'urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2':
    'UBLDocumentSignatures',
  'urn:oasis:names:specification:ubl:schema:xsd:SignatureAggregateComponents-2':
    'SignatureInformation',
  'urn:oasis:names:specification:ubl:schema:xsd:SignatureBasicComponents-2':
    'ReferencedSignatureID',
  'http://uri.etsi.org/01903/v1.3.2#':
    'AllDataObjectsTimeStamp Any ArchiveTimeStamp AttrAuthoritiesCertValues AttributeCertificateRefs AttributeRevocationRefs AttributeRevocationValues CertificateValues CommitmentTypeIndication CompleteCertificateRefs CompleteRevocationRefs CounterSignature DataObjectFormat EncapsulatedPKIData Include IndividualDataObjectsTimeStamp ObjectIdentifier OtherTimeStamp QualifyingProperties QualifyingPropertiesReference ReferenceInfo RefsOnlyTimeStamp RevocationValues SPURI SPUserNotice SigAndRefsTimeStamp SignaturePolicyIdentifier SignatureProductionPlace SignatureTimeStamp SignedDataObjectProperties SignedProperties SignedSignatureProperties SignerRole SigningCertificate SigningTime UnsignedDataObjectProperties UnsignedProperties UnsignedSignatureProperties XAdESTimeStamp',
  'http://uri.etsi.org/01903/v1.4.1#': 'ArchiveTimeStampV2 TimeStampValidationData',
  'http://www.w3.org/2000/09/xmldsig#':
    'CanonicalizationMethod DSAKeyValue DigestMethod DigestValue KeyInfo KeyName KeyValue Manifest MgmtData Object PGPData RSAKeyValue Reference RetrievalMethod SPKIData Signature SignatureMethod SignatureProperties SignatureProperty SignatureValue SignedInfo Transform Transforms X509Data',
};
