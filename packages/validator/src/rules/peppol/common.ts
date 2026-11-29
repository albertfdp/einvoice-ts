/**
 * Peppol identifier rules (`PEPPOL-COMMON-R040`..`R062`): the format and check-digit tests the
 * Peppol Schematron applies to identifiers by their `@schemeID`, and to VAT identifiers by their
 * country prefix.
 *
 * Every rule but four has the context
 * `cbc:EndpointID[@schemeID = 'x'] | cac:PartyIdentification/cbc:ID[@schemeID = 'x'] | cbc:CompanyID[@schemeID = 'x']`,
 * which matches anywhere in the document: the parties' endpoints, their party identifications
 * (supplier, customer, payee) and their legal entity identifiers. The scheme is compared exactly,
 * as `@schemeID = 'x'` does. `PEPPOL-COMMON-R046` selects endpoints only, and
 * `PEPPOL-COMMON-R062`, `R056-2` and `R058` select the VAT identifiers that start with `BE`, `NL`
 * and (upper-cased) `LU`.
 *
 * The tests read the identifier either whitespace-normalized (`normalize-space()`) or raw
 * (`string()`, the Danish rules); the checks themselves are the `identifiers/` ports.
 * `PEPPOL-COMMON-R048` (partita IVA on a `9906` endpoint) is commented out upstream and is not
 * implemented.
 *
 * Model gap: upstream, `cbc:CompanyID[@schemeID = 'x']` also matches
 * `cac:PartyTaxScheme/cbc:CompanyID`. The Peppol syntax has no `schemeID` there, so the parser
 * reports it (`UBL-CR-652`, a warning) and drops the attribute, and these rules never see a party
 * tax scheme identifier. That also changes which rule fires, because the Schematron evaluates only
 * the first matching rule of a pattern: `<cbc:CompanyID schemeID="0088">NL12</cbc:CompanyID>` in a
 * `VAT` party tax scheme fails `PEPPOL-COMMON-R040` upstream, but fails `PEPPOL-COMMON-R056-2`
 * here. The three prefixes are exclusive, so the VAT rules never compete with each other.
 */
import type { ModelPath, UncheckedIdentifier, UncheckedPartyTaxScheme } from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule } from '../../engine/rule';
import type { AttributeLeaf, DocumentView } from '../../engine/view';
import type { SpecRuleId } from '../../generated/spec-messages.generated';

import { rule } from '../../engine/rule';

/** Which of the three context elements an identifier is. */
type IdentifierElement = 'CompanyID' | 'EndpointID' | 'PartyIdentification/ID';

/** An identifier element that carries a `@schemeID`, with where it is. */
interface SchemeIdentifier {
  /** Which context element it is. */
  readonly element: IdentifierElement;
  /** The element, with its model path and the aggregate holding it. */
  readonly hit: Hit<UncheckedIdentifier>;
  /** The `@schemeID`, raw. */
  readonly scheme: string;
}

/** The identifiers of each document view, collected once per view. */
const IDENTIFIERS = new WeakMap<DocumentView, readonly SchemeIdentifier[]>();

/**
 * The `PartyTaxScheme` aggregates of a document, as `DocumentPaths` keys: the supplier's (up to
 * two), the customer's and the tax representative's.
 */
const PARTY_TAX_SCHEMES = [
  'accountingSupplierParty.party.partyTaxScheme[]',
  'accountingCustomerParty.party.partyTaxScheme',
  'taxRepresentativeParty.partyTaxScheme',
] as const;

/**
 * Which context element carries an attribute, if any: `cbc:EndpointID/@schemeID`,
 * `cbc:CompanyID/@schemeID`, or `cac:PartyIdentification/cbc:ID/@schemeID` (an `ID` whose
 * closest named ancestor property is `partyIdentification`).
 *
 * @param attribute - An attribute of the document.
 * @returns The element, or `undefined` when the attribute is not a scheme of a context element.
 */
function contextElement(attribute: AttributeLeaf): IdentifierElement | undefined {
  if (attribute.name !== 'schemeID') {
    return undefined;
  }
  if (attribute.element === 'EndpointID' || attribute.element === 'CompanyID') {
    return attribute.element;
  }
  const owner = attribute.path
    .slice(0, -2)
    .filter((segment) => typeof segment === 'string')
    .at(-1);
  return attribute.element === 'ID' && owner === 'partyIdentification'
    ? 'PartyIdentification/ID'
    : undefined;
}

/**
 * The value at a model path.
 *
 * @param root - The document.
 * @param path - The path, which the walker that produced it guarantees to exist.
 * @returns The value.
 */
function valueAt(root: object, path: ModelPath): unknown {
  return path.reduce<unknown>(
    (node, segment) => (node as Readonly<Record<number | string, unknown>>)[segment],
    root,
  );
}

/**
 * Every identifier element of the context set that has a `@schemeID`, in schema order.
 *
 * @param view - The document view.
 * @returns The identifiers, computed once per view.
 */
function schemeIdentifiers(view: DocumentView): readonly SchemeIdentifier[] {
  const cached = IDENTIFIERS.get(view);
  if (cached !== undefined) {
    return cached;
  }
  const found = view.attributes().flatMap((attribute): SchemeIdentifier[] => {
    const element = contextElement(attribute);
    if (element === undefined) {
      return [];
    }
    const path = attribute.path.slice(0, -1);
    return [
      {
        element,
        hit: {
          node: valueAt(view.root, path) as UncheckedIdentifier,
          parent: valueAt(view.root, path.slice(0, -1)),
          path,
        },
        scheme: attribute.value,
      },
    ];
  });
  IDENTIFIERS.set(view, found);
  return found;
}

/**
 * `cbc:EndpointID[@schemeID = 'x'] | cac:PartyIdentification/cbc:ID[@schemeID = 'x'] | cbc:CompanyID[@schemeID = 'x']`.
 *
 * @param view - The document view.
 * @param scheme - The scheme, e.g. `0088`.
 * @returns The identifiers with that scheme.
 */
function withScheme(view: DocumentView, scheme: string): readonly Hit<UncheckedIdentifier>[] {
  return schemeIdentifiers(view)
    .filter((identifier) => identifier.scheme === scheme)
    .map((identifier) => identifier.hit);
}

/**
 * `cbc:EndpointID[@schemeID = 'x']`.
 *
 * @param view - The document view.
 * @param scheme - The scheme, e.g. `9907`.
 * @returns The endpoints with that scheme.
 */
function endpointsWithScheme(
  view: DocumentView,
  scheme: string,
): readonly Hit<UncheckedIdentifier>[] {
  return schemeIdentifiers(view)
    .filter((identifier) => identifier.element === 'EndpointID' && identifier.scheme === scheme)
    .map((identifier) => identifier.hit);
}

/**
 * `cac:PartyTaxScheme[normalize-space(cac:TaxScheme/cbc:ID) = 'VAT']/cbc:CompanyID[starts-with(p, prefix)]`,
 * where `p` is `normalize-space(.)`, upper-cased when `upperCase` is set.
 *
 * Upstream these rules come after `@schemeID` rules in the same pattern, so a tax scheme
 * identifier that also carries one of their schemes is judged by that rule instead. The parser
 * drops that attribute (see the module comment), so here these rules always apply.
 *
 * @param prefix - The country prefix, e.g. `NL`.
 * @param upperCase - Whether the identifier is upper-cased before the prefix is compared.
 * @returns The context: the VAT identifiers with that prefix, with their paths.
 */
function vatIdentifiers(
  prefix: string,
  upperCase: boolean,
): (view: DocumentView, ctx: RuleContext) => readonly Hit<string>[] {
  return (view, ctx) =>
    PARTY_TAX_SCHEMES.flatMap((key) => view.select(key)).flatMap((hit) => {
      const scheme = hit.node as UncheckedPartyTaxScheme;
      const companyId = scheme.companyId;
      if (companyId === undefined || ctx.normSpace(scheme.taxScheme?.id) !== 'VAT') {
        return [];
      }
      const reading = ctx.normSpace(companyId);
      return (upperCase ? reading.toUpperCase() : reading).startsWith(prefix)
        ? [{ node: companyId, parent: scheme, path: [...hit.path, 'companyId'] }]
        : [];
    });
}

/**
 * A rule over the identifiers of one scheme, in all three context elements.
 *
 * @param id - The rule id.
 * @param scheme - The `@schemeID`.
 * @param test - The assert's test on the identifier.
 * @returns The rule.
 */
function schemeRule(
  id: SpecRuleId,
  scheme: string,
  test: (identifier: UncheckedIdentifier, ctx: RuleContext) => boolean,
): Rule<UncheckedIdentifier> {
  return rule(id, { context: (view) => withScheme(view, scheme), test });
}

/**
 * `normalize-space()` of an identifier.
 *
 * @param identifier - The identifier.
 * @param ctx - The rule context.
 * @returns The normalized text.
 */
function normalized(identifier: UncheckedIdentifier, ctx: RuleContext): string {
  return ctx.normSpace(identifier.value);
}

/**
 * `string()` of an identifier: its text as it is, empty for an empty element.
 *
 * @param identifier - The identifier.
 * @returns The raw text.
 */
function raw(identifier: UncheckedIdentifier): string {
  return identifier.value ?? '';
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // matches(normalize-space(), '^[0-9]{13}$') and u:gln(normalize-space())
  schemeRule('PEPPOL-COMMON-R040', '0088', (id, ctx) => {
    const value = normalized(id, ctx);
    return /^[0-9]{13}$/.test(value) && ctx.ids.gln(value);
  }),
  // matches(normalize-space(), '^[0-9]{9}$') and u:mod11(normalize-space())
  schemeRule('PEPPOL-COMMON-R041', '0192', (id, ctx) => {
    const value = normalized(id, ctx);
    return /^[0-9]{9}$/.test(value) && ctx.ids.mod11(value);
  }),
  // (string-length(string()) = 10 and substring(string(), 1, 2) = 'DK' and <eight digits>)
  // or (string-length(string()) = 8) and <eight digits>
  schemeRule('PEPPOL-COMMON-R042', '0184', (id, ctx) => ctx.ids.dkCvr(raw(id))),
  // matches(normalize-space(), '^[01][0-9]{9}$') and u:mod97-0208(normalize-space())
  schemeRule('PEPPOL-COMMON-R043', '0208', (id, ctx) => {
    const value = normalized(id, ctx);
    return /^[01][0-9]{9}$/.test(value) && ctx.ids.mod97Be(value);
  }),
  // matches(upper-case(normalize-space(.)), '^BE[01][0-9]{9}$') and
  // u:mod97-0208(substring(upper-case(normalize-space(.)), 3))
  rule('PEPPOL-COMMON-R062', {
    context: vatIdentifiers('BE', false),
    test: (companyId, ctx) => {
      const value = ctx.normSpace(companyId).toUpperCase();
      return /^BE[01][0-9]{9}$/.test(value) && ctx.ids.mod97Be(value.slice(2));
    },
  }),
  // u:checkCodiceIPA(normalize-space())
  schemeRule('PEPPOL-COMMON-R044', '0201', (id, ctx) =>
    ctx.ids.checkCodiceIPA(normalized(id, ctx)),
  ),
  // u:checkCF(normalize-space())
  schemeRule('PEPPOL-COMMON-R045', '0210', (id, ctx) => ctx.ids.checkCF(normalized(id, ctx))),
  // cbc:EndpointID[@schemeID = '9907']: u:checkCF(normalize-space())
  rule('PEPPOL-COMMON-R046', {
    context: (view) => endpointsWithScheme(view, '9907'),
    test: (id, ctx) => ctx.ids.checkCF(normalized(id, ctx)),
  }),
  // u:checkPIVAseIT(normalize-space())
  schemeRule('PEPPOL-COMMON-R047', '0211', (id, ctx) => ctx.ids.checkPIVAseIT(normalized(id, ctx))),
  // string-length(normalize-space()) = 10 and string(number(normalize-space())) != 'NaN' and
  // u:checkSEOrgnr(normalize-space()); the port only accepts ASCII digits, which are always a
  // number and one code point each, so the length and number() tests reduce to `length === 10`
  schemeRule('PEPPOL-COMMON-R049', '0007', (id, ctx) => {
    const value = normalized(id, ctx);
    return value.length === 10 && ctx.ids.luhnSe(value);
  }),
  // matches(normalize-space(), '^[0-9]{11}$') and u:abn(normalize-space()); the port has the guard
  schemeRule('PEPPOL-COMMON-R050', '0151', (id, ctx) => ctx.ids.abn(normalized(id, ctx))),
  // (string-length(string()) = 10) and <ten digits>
  schemeRule('PEPPOL-COMMON-R052', '0096', (id, ctx) => ctx.ids.dkPNumber(raw(id))),
  // string-length(string()) = 10 and substring(string(), 1, 2) = 'DK' and <eight digits>
  schemeRule('PEPPOL-COMMON-R053', '0198', (id, ctx) => ctx.ids.dkSeNumber(raw(id))),
  // matches(normalize-space(), '^[0-9]{8}$')
  schemeRule('PEPPOL-COMMON-R054', '0106', (id, ctx) => ctx.ids.nlKvk(normalized(id, ctx))),
  // matches(normalize-space(), '^[0-9]{20}$')
  schemeRule('PEPPOL-COMMON-R055', '0190', (id, ctx) => ctx.ids.nlOin(normalized(id, ctx))),
  // matches(normalize-space(), '^NL[0-9]{9}B[0-9]{2}$')
  schemeRule('PEPPOL-COMMON-R056-1', '9944', (id, ctx) => ctx.ids.nlVat(normalized(id, ctx))),
  // matches(normalize-space(.), '^NL[0-9]{9}B[0-9]{2}$')
  rule('PEPPOL-COMMON-R056-2', {
    context: vatIdentifiers('NL', false),
    test: (companyId, ctx) => ctx.ids.nlVat(ctx.normSpace(companyId)),
  }),
  // matches(normalize-space(), '^[0-9]{12}$')
  schemeRule('PEPPOL-COMMON-R057', '0217', (id, ctx) => /^[0-9]{12}$/.test(normalized(id, ctx))),
  // matches(upper-case(normalize-space(.)), '^LU[0-9]{8}$') and u:mod89-LU_VAT(.)
  rule('PEPPOL-COMMON-R058', {
    context: vatIdentifiers('LU', true),
    test: (companyId, ctx) => ctx.ids.luVat(ctx.normSpace(companyId).toUpperCase()),
  }),
  // u:check-lux-0240(normalize-space(.))
  schemeRule('PEPPOL-COMMON-R059', '0240', (id, ctx) => ctx.ids.luMatricule(normalized(id, ctx))),
];
