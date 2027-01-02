/**
 * The elements of a parsed document that the model has no place for, kept as the parser read
 * them, so that the validator can evaluate rules on them, and the attributes of the elements it
 * holds that it has no place for, so that `readUbl()` can read them.
 *
 * The records are XML-shaped: the parser does not know which rule will read an element, or as
 * which model type, so it keeps names, attributes and text, and the validator gives them a model
 * shape when a rule selects them.
 */
import type { ModelPath } from './issue';

/**
 * One element the model does not hold, with everything below it.
 *
 * @example
 * ```ts
 * import type { DroppedElement } from '@einvoice-ts/core';
 *
 * const code: DroppedElement = {
 *   attributes: {},
 *   children: [],
 *   name: 'cbc:IdentificationCode',
 *   text: 'XX',
 *   xpath:
 *     '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cac:RegistrationAddress/cac:Country/cbc:IdentificationCode',
 * };
 * ```
 */
export interface DroppedElement {
  /**
   * Its attributes in no namespace, by name (`schemeID`, `currencyID`). Namespace declarations
   * and attributes in a namespace are left out. One whose prefix the document does not declare
   * keeps it (`zz:schemeID`).
   */
  readonly attributes: Readonly<Record<string, string>>;
  /** Its child elements, in document order, whatever their namespace. */
  readonly children: readonly DroppedElement[];
  /**
   * Its name: in a UBL namespace, the qualified name with the prefix the Peppol documentation
   * uses (`cac:Country`), whatever prefix the document chose; in any other namespace, the EQName
   * (`Q{urn:x}Signature`), as its XPath step spells it, so it never matches a UBL element of the
   * same local name.
   */
  readonly name: string;
  /**
   * Its own text, as written, when it is in a UBL namespace and has no child elements. Absent
   * otherwise, so that the content of an extension (a signature, an embedded document) is not
   * kept.
   */
  readonly text?: string;
  /**
   * Its XPath, with its true position, exactly as the parser's diagnostics spell it, so that
   * `ParseResult.locate()` finds it.
   */
  readonly xpath: string;
}

/**
 * An outermost element the model does not hold: one UBL does not define where it is, one the
 * Peppol syntax forbids (a `UBL-CR-*` warning), or an occurrence past the cap the model puts on
 * it.
 *
 * @example
 * ```ts
 * import type { DroppedRoot } from '@einvoice-ts/core';
 *
 * const second: DroppedRoot = {
 *   attributes: {},
 *   children: [],
 *   name: 'cac:PartyLegalEntity',
 *   parentPath: ['accountingSupplierParty', 'party'],
 *   xpath: '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity[2]',
 * };
 * ```
 */
export interface DroppedRoot extends DroppedElement {
  /**
   * The model path of the element it sits in, which the model holds. An issue about anything
   * inside the dropped element carries this path, as the parser's diagnostics about it do.
   */
  readonly parentPath: ModelPath;
}

/**
 * An attribute in no namespace of an element the model holds, which the model has no place for:
 * the Peppol syntax does not declare it there. `parse()` reports it (a `UBL-CR-*` or `UBL-DT-*`
 * rule, or `EINV-XML-UNKNOWN-ATTRIBUTE`) unless the only rule that names it has a condition the
 * document does not meet, and keeps it here, so that `readUbl()` puts it back on its element. The
 * validator does not read it.
 *
 * @example
 * ```ts
 * import type { DroppedAttribute } from '@einvoice-ts/core';
 *
 * const scheme: DroppedAttribute = {
 *   name: 'schemeID',
 *   path: ['accountingSupplierParty', 'party', 'partyTaxScheme', 0, 'companyId'],
 *   value: 'DK:SE',
 *   xpath:
 *     '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[1]/cbc:CompanyID/@schemeID',
 * };
 * ```
 */
export interface DroppedAttribute {
  /** Its name: `schemeID`, or `zz:schemeID` when the document does not declare the prefix. */
  readonly name: string;
  /** The model path of the element that carries it. */
  readonly path: ModelPath;
  /** Its value, as the parser read it. */
  readonly value: string;
  /** Its XPath, exactly as a diagnostic about it spells it: `.../cbc:CompanyID/@schemeID`. */
  readonly xpath: string;
}
