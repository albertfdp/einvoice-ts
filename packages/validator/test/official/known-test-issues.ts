/**
 * Official tests that are known to be wrong upstream, or to disagree with the Schematron that
 * is actually run, keyed by `<testSet name>#<test index>` (or by testSet name alone to skip the
 * whole file). Each entry carries the reason and, where one exists, the upstream link.
 *
 * Started empty with the engine skeleton: each rule family adds entries as it meets them, sorted
 * by key, and the coverage gate reviews the list.
 */

/**
 * Why the `PEPPOL-COMMON` testSets' `cbc:CompanyID` placements under `cac:Party` are skipped.
 */
const COMPANY_ID_UNDER_PARTY =
  'cbc:CompanyID directly under cac:Party is not UBL 2.1 syntax; the parser drops it (EINV-XML-UNKNOWN-ELEMENT), so there is no identifier to check';

export const KNOWN_TEST_ISSUES: ReadonlyMap<string, string> = new Map<string, string>([
  [
    'en16931/test/CreditNote-unit-UBL/BR-CL-18.xml#2',
    'the fragment puts cac:InvoiceLine inside a CreditNote, which the credit note model has no place for; BR-CL-18 on credit note lines is covered by the own tests',
  ],
  [
    'en16931/test/Invoice-unit-UBL/BR-CL-10.xml#2',
    'expects 6 but 3 schemeIDs sit where the Peppol UBL model has no place for them (a second cac:PartyIdentification for the buyer and the payee, one for the tax representative); the 3 representable ones are reported',
  ],
  [
    'en16931/test/Invoice-unit-UBL/BR-CL-11.xml#2',
    'expects 3 but one schemeID is under cac:PayeeParty/cac:Party/cac:PartyLegalEntity, which is not in the Peppol UBL model; the 2 representable ones are reported',
  ],
  [
    'en16931/test/Invoice-unit-UBL/BR-CL-14.xml#2',
    'expects 6 but 2 country codes are under cac:PartyLegalEntity/cac:RegistrationAddress, which is not in the Peppol UBL model; the 4 representable ones are reported',
  ],
  [
    'en16931/test/Invoice-unit-UBL/BR-CL-21.xml#2',
    'expects 3 but the fragment repeats cac:Item within one line, which the model holds once; the representable one is reported',
  ],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-EAS.xml#2',
    'The fragment wraps the EndpointID in cac:AccountingSellerParty, which is not a UBL element: the parser drops it (and the EndpointID with it), so PEPPOL-EN16931-CL008 has no context in the model. The Schematron matches any cbc:EndpointID, wherever it is.',
  ],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#9', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#12', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#15', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#18', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#21', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R054.xml#24', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#9', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#12', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#15', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#18', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#21', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R055.xml#24', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#10', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#13', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#16', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#19', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#22', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R056-1.xml#25', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#9', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#12', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#15', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#18', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#21', COMPANY_ID_UNDER_PARTY],
  ['peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-COMMON-R057.xml#24', COMPANY_ID_UNDER_PARTY],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-CL001.xml#2',
    'The fragment puts cbc:EmbeddedDocumentBinaryObject directly under the Invoice root, where the schema has no such element: the parser drops it, so the model has no attachment to check. The Schematron matches the element wherever it is.',
  ],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-CL002.xml#2',
    'The fragment repeats cbc:AllowanceChargeReasonCode three times in one allowance and expects 3 issues; the element is capped at one, so the parser keeps the first and reports the rest as a cardinality diagnostic. Only 1 issue can be found in the model.',
  ],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-CL003.xml#2',
    'The fragment repeats cbc:AllowanceChargeReasonCode three times in one charge and expects 3 issues; the element is capped at one, so the parser keeps the first and reports the rest as a cardinality diagnostic. Only 1 issue can be found in the model.',
  ],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-CL006.xml#2',
    'The fragment repeats cac:InvoicePeriod three times and expects 3 issues; the element is capped at one, so the parser keeps the first and reports the rest as a cardinality diagnostic. Only 1 issue can be found in the model.',
  ],
  [
    'peppol-bis/rules/unit-UBL-PEPPOL/PEPPOL-EN16931-F001.xml#2',
    'The fragment puts cbc:StartDate, cbc:EndDate and cbc:ActualDeliveryDate directly under the Invoice root and expects 6 issues; those three are not document children in the schema, so the parser drops them and only the 3 root dates (IssueDate, DueDate, TaxPointDate) reach the model.',
  ],
]);

/**
 * Why a test is skipped, or `undefined` when it must run.
 *
 * @param setName - The testSet's name.
 * @param index - The test's 1-based index.
 * @returns The reason.
 */
export function knownIssue(setName: string, index: number): string | undefined {
  return KNOWN_TEST_ISSUES.get(setName) ?? KNOWN_TEST_ISSUES.get(`${setName}#${String(index)}`);
}
