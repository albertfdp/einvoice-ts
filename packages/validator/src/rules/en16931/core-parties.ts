/**
 * EN 16931 core rules whose Schematron context is a party: the seller's and buyer's postal
 * address (`BR-09`, `BR-11`) and electronic address (`BR-62`, `BR-63`), the payee (`BR-17`), the
 * tax representative (`BR-18`..`BR-20`, `BR-56`) and the deliver-to address (`BR-57`).
 *
 * The party asserts whose context is the document root (`BR-06`..`BR-08`, `BR-10`) live in
 * `core-document.ts`.
 */
import type {
  UncheckedCustomerParty,
  UncheckedIdentifier,
  UncheckedSupplierParty,
} from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';

import { rule } from '../../engine/rule';
import { taxSchemeIsVatNorm } from '../../engine/selectors';

/**
 * `cac:Party/cbc:EndpointID` of the seller or the buyer, as a rule context.
 *
 * @param party - The party, when the document has it.
 * @returns The electronic address, or nothing.
 */
function endpointOf(
  party: Hit<UncheckedCustomerParty | UncheckedSupplierParty> | undefined,
): Hit<UncheckedIdentifier>[] {
  if (party?.node.endpointId === undefined) {
    return [];
  }
  return [{ node: party.node.endpointId, parent: party.node, path: [...party.path, 'endpointId'] }];
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // cac:AccountingSupplierParty/cac:Party/cac:PostalAddress:
  // normalize-space(cac:Country/cbc:IdentificationCode) != ''
  rule('BR-09', {
    at: 'accountingSupplierParty.party.postalAddress',
    test: (address, ctx) =>
      ctx.normSpace(address.country?.identificationCode) !== '' ||
      ctx.fail({ at: ['country', 'identificationCode'] }),
  }),
  // cac:AccountingCustomerParty/cac:Party/cac:PostalAddress:
  // normalize-space(cac:Country/cbc:IdentificationCode) != ''
  rule('BR-11', {
    at: 'accountingCustomerParty.party.postalAddress',
    test: (address, ctx) =>
      ctx.normSpace(address.country?.identificationCode) !== '' ||
      ctx.fail({ at: ['country', 'identificationCode'] }),
  }),
  // cac:PayeeParty: exists(cac:PartyName/cbc:Name) and
  //   (not(cac:PartyName/cbc:Name = ../cac:AccountingSupplierParty/cac:Party/cac:PartyName/cbc:Name) and
  //    not(cac:PartyIdentification/cbc:ID = ../cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID))
  // General comparisons of element text: exact string equality, false against a missing side.
  rule('BR-17', {
    at: 'payeeParty',
    test: (payee, ctx) => {
      const seller = ctx.view.root.accountingSupplierParty?.party;
      const name = payee.partyName?.name;
      if (name === undefined || name === seller?.partyName?.name) {
        return ctx.fail({ at: ['partyName', 'name'] });
      }
      const id = payee.partyIdentification?.id?.value;
      return (
        id === undefined ||
        !(seller?.partyIdentification ?? []).some(
          (identification) => identification.id?.value === id,
        ) ||
        ctx.fail({ at: ['partyIdentification', 'id'] })
      );
    },
  }),
  // cac:TaxRepresentativeParty: normalize-space(cac:PartyName/cbc:Name) != ''
  rule('BR-18', {
    at: 'taxRepresentativeParty',
    test: (party, ctx) =>
      ctx.normSpace(party.partyName?.name) !== '' || ctx.fail({ at: ['partyName', 'name'] }),
  }),
  // cac:TaxRepresentativeParty: exists(cac:PostalAddress)
  rule('BR-19', {
    at: 'taxRepresentativeParty',
    test: (party, ctx) => party.postalAddress !== undefined || ctx.fail({ at: ['postalAddress'] }),
  }),
  // cac:TaxRepresentativeParty/cac:PostalAddress:
  // normalize-space(cac:Country/cbc:IdentificationCode) != ''
  rule('BR-20', {
    at: 'taxRepresentativeParty.postalAddress',
    test: (address, ctx) =>
      ctx.normSpace(address.country?.identificationCode) !== '' ||
      ctx.fail({ at: ['country', 'identificationCode'] }),
  }),
  // cac:TaxRepresentativeParty:
  // exists(cac:PartyTaxScheme[cac:TaxScheme/(normalize-space(upper-case(cbc:ID)) = 'VAT')]/cbc:CompanyID)
  rule('BR-56', {
    at: 'taxRepresentativeParty',
    test: (party, ctx) =>
      (taxSchemeIsVatNorm(party.partyTaxScheme) && party.partyTaxScheme?.companyId !== undefined) ||
      ctx.fail({ at: ['partyTaxScheme', 'companyId'] }),
  }),
  // cac:Delivery/cac:DeliveryLocation/cac:Address: exists(cac:Country/cbc:IdentificationCode)
  rule('BR-57', {
    at: 'delivery.deliveryLocation.address',
    test: (address, ctx) =>
      address.country?.identificationCode !== undefined ||
      ctx.fail({ at: ['country', 'identificationCode'] }),
  }),
  // cac:AccountingSupplierParty/cac:Party/cbc:EndpointID: exists(@schemeID)
  rule('BR-62', {
    context: (view) => endpointOf(view.parties().supplier),
    test: (endpoint, ctx) => endpoint.schemeId !== undefined || ctx.fail({ at: ['schemeId'] }),
  }),
  // cac:AccountingCustomerParty/cac:Party/cbc:EndpointID: exists(@schemeID)
  rule('BR-63', {
    context: (view) => endpointOf(view.parties().customer),
    test: (endpoint, ctx) => endpoint.schemeId !== undefined || ctx.fail({ at: ['schemeId'] }),
  }),
];
