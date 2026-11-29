/**
 * Identifiers, namespaces and documentation URLs of Peppol BIS Billing 3.0, plus the
 * specification identifier of the Spanish CIUS-ES-FACE.
 *
 * Every Peppol value is taken verbatim from the pinned specification artefacts (Peppol 3.0.22,
 * whose embedded EN 16931 Schematron declares 1.3.16), the CIUS-ES-FACE one from its
 * specification document (1.0.0); nothing here is derived at runtime.
 *
 * @module
 */

/** Root of the Peppol BIS Billing 3.0 documentation site (no trailing slash). */
const DOCS_BASE_URL = 'https://docs.peppol.eu/poacc/billing/3.0';

/**
 * Rule id prefixes whose documentation lives under `rules/ubl-peppol` - the Peppol rules
 * themselves plus the national rules of the nine country packs (`GR-` also covers `GR-S-008-1`).
 */
const PEPPOL_RULE_PREFIXES = [
  'DE-R-',
  'DK-R-',
  'GR-',
  'IS-R-',
  'IT-R-',
  'NL-R-',
  'NO-R-',
  'PEPPOL-',
  'SE-R-',
  'SK-R-',
];

/** Rule id prefixes whose documentation lives under `rules/ubl-tc434` (CEN TC 434 / UBL rules). */
const TC434_RULE_PREFIXES = ['BR-', 'UBL-'];

/**
 * Specification identifier (BT-24) of Peppol BIS Billing 3.0.
 *
 * `PEPPOL-EN16931-R004` requires `cbc:CustomizationID` to start with this value, so a CIUS that
 * extends the profile appends its own suffix to it.
 *
 * @example
 * ```ts
 * import { PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID } from '@einvoice-ts/core';
 *
 * invoice.customizationId = PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID;
 * ```
 */
export const PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID =
  'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0';

/**
 * Specification identifier (BT-24) of CIUS-ES-FACE 1.0.0, the CIUS for EN 16931 invoices sent to
 * Spanish public administrations through FACe.
 *
 * `validate()` resolves a document that declares exactly this id to `[en16931Ruleset,
 * esFaceRuleset]`.
 *
 * @example
 * ```ts
 * import { CIUS_ES_FACE_CUSTOMIZATION_ID } from '@einvoice-ts/core';
 *
 * invoice.customizationId = CIUS_ES_FACE_CUSTOMIZATION_ID;
 * ```
 */
export const CIUS_ES_FACE_CUSTOMIZATION_ID =
  'urn:cen.eu:en16931:2017#compliant#urn:face.gob.es:CIUS-ES-FACE:1.0.0';

/**
 * Business process identifier (BT-23) of the Peppol billing `01` process.
 *
 * This is the default `cbc:ProfileID` of an invoice or credit note built by this library.
 *
 * @example
 * ```ts
 * import { PEPPOL_BIS_BILLING_3_PROFILE_ID } from '@einvoice-ts/core';
 *
 * invoice.profileId = PEPPOL_BIS_BILLING_3_PROFILE_ID;
 * ```
 */
export const PEPPOL_BIS_BILLING_3_PROFILE_ID = 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0';

/**
 * Every `cbc:ProfileID` recognised by Peppol BIS Billing 3.0, mapped to the process code the
 * Schematron computes for it.
 *
 * Taken verbatim from the `$profile` `let` of `PEPPOL-EN16931-UBL.sch` 3.0.22, which knows
 * four ids: the billing id and the two French billing ids (`regulated`, `non-regulated`) are
 * `01`, billing with response is `02`. Anything else is `Unknown` to the Schematron and makes
 * `PEPPOL-EN16931-R007` fail.
 *
 * @example
 * ```ts
 * import { PROFILE_IDS } from '@einvoice-ts/core';
 *
 * const profile = PROFILE_IDS['urn:peppol:bis:billing_with_response'] ?? 'Unknown'; // '02'
 * ```
 */
export const PROFILE_IDS = {
  'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0': '01',
  'urn:peppol:bis:billing_with_response': '02',
  'urn:peppol:france:billing:non-regulated': '01',
  'urn:peppol:france:billing:regulated': '01',
} as const;

/**
 * XML namespace URIs of the UBL 2.1 vocabularies used by Peppol BIS Billing 3.0.
 *
 * Documents are recognised by these URIs, never by their prefixes.
 *
 * @example
 * ```ts
 * import { NS } from '@einvoice-ts/core';
 *
 * const isInvoice = root.namespace === NS.invoice;
 * ```
 */
export const NS = {
  cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
  cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
  creditNote: 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
  invoice: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
} as const;

/**
 * Versions of the specifications this library implements.
 *
 * `peppol` is the Peppol BIS Billing release, `cen` the EN 16931 (CEN TC 434) rule set version:
 * the one the Schematron embedded in that Peppol release declares about itself, which is what
 * Peppol validators run (the CEN repository tag `validation-1.3.17` only supplies the test corpus).
 *
 * @example
 * ```ts
 * import { SPEC_VERSIONS } from '@einvoice-ts/core';
 *
 * console.log(SPEC_VERSIONS.peppol); // '3.0.22'
 * ```
 */
export const SPEC_VERSIONS = { cen: '1.3.16', peppol: '3.0.22' } as const;

/**
 * Builds the documentation URL of a validation rule.
 *
 * Peppol and national rule ids are documented under `rules/ubl-peppol`, EN 16931 (`BR-*`) and
 * UBL (`UBL-*`) rule ids under `rules/ubl-tc434`. Ids that have no page on the Peppol
 * documentation site - custom rule ids and this library's own `EINV-*` diagnostics - yield
 * `undefined`.
 *
 * @param id - Rule id, for example `PEPPOL-EN16931-R001` or `BR-CO-10`.
 * @returns The documentation URL, or `undefined` when the id is not documented upstream.
 * @example
 * ```ts
 * import { ruleDocsUrl } from '@einvoice-ts/core';
 *
 * ruleDocsUrl('BR-01'); // 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/'
 * ruleDocsUrl('ACME-R-001'); // undefined
 * ```
 */
export function ruleDocsUrl(id: string): string | undefined {
  if (PEPPOL_RULE_PREFIXES.some((prefix) => id.startsWith(prefix))) {
    return `${DOCS_BASE_URL}/rules/ubl-peppol/${id}/`;
  }
  if (TC434_RULE_PREFIXES.some((prefix) => id.startsWith(prefix))) {
    return `${DOCS_BASE_URL}/rules/ubl-tc434/${id}/`;
  }
  return undefined;
}

/**
 * Builds the documentation URL of a UBL element.
 *
 * Segments are the qualified element names from the document root down to the leaf, written
 * either as `cac:Party` or as `cac-Party`; the documentation site spells them with a hyphen.
 *
 * @param segments - Qualified element names, outermost first. Empty yields the document root.
 * @param kind - Which document tree to link to. Defaults to `'invoice'`.
 * @returns The documentation URL, with a trailing slash.
 * @example
 * ```ts
 * import { elementDocsUrl } from '@einvoice-ts/core';
 *
 * elementDocsUrl(['cac:LegalMonetaryTotal', 'cbc:PayableAmount']);
 * // 'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableAmount/'
 * ```
 */
export function elementDocsUrl(
  segments: readonly string[],
  kind: 'creditNote' | 'invoice' = 'invoice',
): string {
  const tree = kind === 'invoice' ? 'ubl-invoice' : 'ubl-creditnote';
  const path = segments.map((segment) => segment.replace(':', '-')).join('/');
  return path === ''
    ? `${DOCS_BASE_URL}/syntax/${tree}/`
    : `${DOCS_BASE_URL}/syntax/${tree}/${path}/`;
}

/**
 * Builds the documentation URL of a code list.
 *
 * @param listId - Code list id as used by the documentation site, for example `UNCL5305`.
 * @returns The documentation URL, with a trailing slash.
 * @example
 * ```ts
 * import { codelistDocsUrl } from '@einvoice-ts/core';
 *
 * codelistDocsUrl('ISO4217'); // 'https://docs.peppol.eu/poacc/billing/3.0/codelist/ISO4217/'
 * ```
 */
export function codelistDocsUrl(listId: string): string {
  return `${DOCS_BASE_URL}/codelist/${listId}/`;
}
