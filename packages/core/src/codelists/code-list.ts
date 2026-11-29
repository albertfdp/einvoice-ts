// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@38d693d71d28d813781323a6ca97324edcc4d239 (3.0.22) by scripts/codegen/generate-codelists.ts — do not edit.
// Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE.

/**
 * A Peppol BIS Billing 3.0 code list: the metadata the specification publishes alongside the
 * codes, so that a validation message can name the list a value was checked against.
 *
 * @example
 * ```ts
 * import { taxCategoryCodeList } from '@einvoice-ts/core/codelists/tax-category';
 *
 * taxCategoryCodeList.id; // 'UNCL5305'
 * ```
 */
export interface CodeList {
  /** Publishing agency, e.g. `UN/CEFACT`, `ISO`, `IANA`, `CEF` or `OpenPEPPOL`. */
  readonly agency: string;
  /** Every code of the list, in the order the specification publishes them. */
  readonly codes: readonly string[];
  /** The list's page in the Peppol documentation. */
  readonly docsUrl: string;
  /** Identifier the specification uses for the list, e.g. `UNCL5305`. */
  readonly id: string;
  /** Title, verbatim from the specification. */
  readonly title: string;
  /** Version, for the lists that state one (`eas`, `ICD` and `vatex` do not). */
  readonly version?: string;
}
