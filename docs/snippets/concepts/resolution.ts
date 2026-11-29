import {
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  PROFILE_IDS,
  resolveDocumentRuleset,
} from 'einvoice-ts';

// #region resolution
const ids = (customizationId: string) =>
  resolveDocumentRuleset({ kind: 'Invoice', customizationId }).map((ruleset) => ruleset.id);

const peppol = ids(PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID); // ['en16931', 'peppol']
const suffixed = ids(`${PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID}#conformant#urn:example:cius`); // ['en16931', 'peppol']
const plain = ids('urn:cen.eu:en16931:2017'); // ['en16931']
// #endregion resolution

// #region profile
const profiles = Object.keys(PROFILE_IDS);
// ['urn:fdc:peppol.eu:2017:poacc:billing:01:1.0', 'urn:peppol:bis:billing_with_response',
//  'urn:peppol:france:billing:non-regulated', 'urn:peppol:france:billing:regulated']
// #endregion profile

export { peppol, plain, profiles, suffixed };
