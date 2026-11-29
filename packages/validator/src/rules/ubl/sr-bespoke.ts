/**
 * The bespoke `UBL-SR` rules: the asserts of the EN 16931 UBL syntax binding that are not a plain
 * cardinality cap - those are reported by the parser from its generated tables - because they
 * compare values, filter with a predicate or count distinct occurrences.
 *
 * Each test is the Schematron assert transliterated over the model. Some ids are also reported by
 * the parser from its tables, which count on the XML, where every occurrence is visible. Each such
 * rule stands down where the parser decides, so every context fails once, whichever package
 * reports it:
 *
 * - `UBL-SR-19`, `20` and `21` AND a cap with a comparison, and are split. The parser counts the cap
 *   once per `cac:PayeeParty`. The rules here check the comparison, and pass a payee the parser
 *   already reported the id at.
 * - `UBL-SR-12` and `13` are counted on the model, for a document built in code. They are skipped
 *   when the parser reported the id. The model holds a subset of the XML's supplier tax schemes,
 *   with a scheme id the XML also has, so a count that is over on the model is over on the XML.
 *
 * `UBL-SR-48` is the parser's alone. A canonical line holds exactly one classified tax category,
 * and a line of an `Unchecked*` document without one fails `BR-CO-04`, which catches that on a
 * document built in code.
 */
import type {
  DocumentPaths,
  ModelPath,
  UncheckedPartyIdentification,
  UncheckedPartyTaxScheme,
  UncheckedPayeeParty,
} from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';

/** `cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme`, as a model path. */
const SUPPLIER_SCHEMES: ModelPath = ['accountingSupplierParty', 'party', 'partyTaxScheme'];

/** Which `cac:PartyTaxScheme` a count selects: the VAT ones, or the others. */
type SchemeKind = 'other' | 'vat';

/** `//cac:PartyIdentification`, in document order. */
const PARTY_IDENTIFICATIONS: readonly (keyof DocumentPaths)[] = [
  'accountingSupplierParty.party.partyIdentification[]',
  'accountingCustomerParty.party.partyIdentification',
  'payeeParty.partyIdentification',
];

/** `cac:PartyTaxScheme`, wherever it sits, in document order. */
const PARTY_TAX_SCHEMES: readonly (keyof DocumentPaths)[] = [
  'accountingSupplierParty.party.partyTaxScheme[]',
  'accountingCustomerParty.party.partyTaxScheme',
  'taxRepresentativeParty.partyTaxScheme',
];

/**
 * The hits of several `DocumentPaths` keys, in key order.
 *
 * @param view - The document view.
 * @param keys - The keys.
 * @returns The hits.
 */
function selectAll<N>(view: DocumentView, keys: readonly (keyof DocumentPaths)[]): Hit<N>[] {
  return keys.flatMap((key) => view.select(key) as readonly Hit<N>[]);
}

/**
 * `cac:TaxScheme/upper-case(cbc:ID)`: the empty string for a tax scheme without an id (XPath's
 * `upper-case()` of an empty sequence), `undefined` when there is no tax scheme at all - then
 * neither `= 'VAT'` nor `!= 'VAT'` holds.
 *
 * @param scheme - The party tax scheme.
 * @returns The upper-cased scheme id.
 */
function upperSchemeId(scheme: UncheckedPartyTaxScheme): string | undefined {
  return scheme.taxScheme === undefined ? undefined : (scheme.taxScheme.id ?? '').toUpperCase();
}

/**
 * `cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID) = 'VAT']/cbc:CompanyID` (or `!=`): the
 * indexes of the schemes whose company id the count selects.
 *
 * @param schemes - The party's tax schemes, in document order.
 * @param kind - Which schemes to select.
 * @returns The indexes.
 */
function companyIdsOf(
  schemes: readonly UncheckedPartyTaxScheme[] | undefined,
  kind: SchemeKind,
): number[] {
  return (schemes ?? []).flatMap((scheme, index) => {
    const id = upperSchemeId(scheme);
    const selected = kind === 'vat' ? id === 'VAT' : id !== undefined && id !== 'VAT';
    return selected && scheme.companyId !== undefined ? [index] : [];
  });
}

/**
 * The `when` of a rule on the document element that the parser also counts: it runs unless the
 * parser reported the id. The parser's count on the XML covers the model's, so a document it
 * decided needs no second report, and a document built in code has no diagnostics.
 *
 * @param id - The rule id.
 * @returns The gate.
 */
function unreportedByParser(id: string): (ctx: RuleContext) => boolean {
  return (ctx) => !ctx.diagnostics.some((diagnostic) => diagnostic.id === id);
}

/**
 * `(cac:PartyName/cbc:Name) != (../cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName)`:
 * an XPath general comparison, which holds only when both names exist and differ - a payee
 * without a name, or a seller without a registration name, fails it.
 *
 * @param payee - The payee party.
 * @param ctx - The rule context.
 * @returns Whether the payee is a different party from the seller.
 */
function payeeDiffersFromSeller(payee: UncheckedPayeeParty, ctx: RuleContext): boolean {
  const name = payee.partyName?.name;
  const seller = ctx.view.root.accountingSupplierParty?.party?.partyLegalEntity?.registrationName;
  return name !== undefined && seller !== undefined && name !== seller;
}

/**
 * The test of a payee rule whose count the parser reports: `(count(...) <= 1) and (payee name !=
 * seller name)`. It passes a payee the parser already reported the rule at - a diagnostic with the
 * rule's id whose `contextXPath` is the payee's - because the assert has failed there once
 * already, and otherwise checks the comparison.
 *
 * @param id - The rule id.
 * @returns The test.
 */
function payeeIsNotSeller(
  id: string,
): (payee: UncheckedPayeeParty, ctx: RuleContext, hit: Hit<UncheckedPayeeParty>) => boolean {
  return (payee, ctx, hit) => {
    const xpath = ctx.xpath(hit.path);
    return (
      ctx.diagnostics.some(
        (diagnostic) => diagnostic.id === id && diagnostic.contextXPath === xpath,
      ) || payeeDiffersFromSeller(payee, ctx)
    );
  };
}

/**
 * `count(//cbc:X[not(preceding::cbc:X/. = .)]) <= 1`, refined: the position of the first value
 * that differs from the first one, when there is such a value.
 *
 * @param values - The text of every occurrence, in document order; absent elements are skipped.
 * @returns The index of the second distinct value, or `undefined` when all values are equal.
 */
function secondDistinct(values: readonly (string | undefined)[]): number | undefined {
  const seen = new Set<string>();
  for (const [index, value] of values.entries()) {
    if (value !== undefined) {
      seen.add(value);
      if (seen.size > 1) {
        return index;
      }
    }
  }
  return undefined;
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // count(cac:AdditionalDocumentReference[cbc:DocumentTypeCode='130']/cbc:ID) <= 1
  rule('UBL-SR-04', {
    at: 'document',
    test: (document, ctx) => {
      const [, second] = (document.additionalDocumentReference ?? []).flatMap((reference, index) =>
        reference.documentTypeCode === '130' && reference.id !== undefined ? [index] : [],
      );
      return (
        second === undefined || ctx.fail({ at: ['additionalDocumentReference', second, 'id'] })
      );
    },
  }),

  // cac:BillingReference: (cac:InvoiceDocumentReference/cbc:ID)
  rule('UBL-SR-07', {
    at: 'billingReference[]',
    test: (reference, ctx) =>
      reference.invoiceDocumentReference?.id !== undefined ||
      ctx.fail({ at: ['invoiceDocumentReference', 'id'] }),
  }),

  // count(cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)='VAT']/cbc:CompanyID) <= 1
  rule('UBL-SR-12', {
    at: 'document',
    test: (document, ctx) => {
      const [, second] = companyIdsOf(
        document.accountingSupplierParty?.party?.partyTaxScheme,
        'vat',
      );
      return second === undefined || ctx.fail({ at: [...SUPPLIER_SCHEMES, second, 'companyId'] });
    },
    when: unreportedByParser('UBL-SR-12'),
  }),

  // count(cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)!='VAT']/cbc:CompanyID) <= 1
  rule('UBL-SR-13', {
    at: 'document',
    test: (document, ctx) => {
      const [, second] = companyIdsOf(
        document.accountingSupplierParty?.party?.partyTaxScheme,
        'other',
      );
      return second === undefined || ctx.fail({ at: [...SUPPLIER_SCHEMES, second, 'companyId'] });
    },
    when: unreportedByParser('UBL-SR-13'),
  }),

  // cac:PayeeParty: (count(cac:PartyName/cbc:Name) <= 1) and (payee name != seller registration name)
  rule('UBL-SR-19', { at: 'payeeParty', test: payeeIsNotSeller('UBL-SR-19') }),

  // cac:PayeeParty: (count(cac:PartyIdentification/cbc:ID[upper-case(@schemeID) != 'SEPA']) <= 1) and (payee name != seller registration name)
  rule('UBL-SR-20', { at: 'payeeParty', test: payeeIsNotSeller('UBL-SR-20') }),

  // cac:PayeeParty: (count(cac:PartyLegalEntity/cbc:CompanyID) <= 1) and (payee name != seller registration name)
  rule('UBL-SR-21', { at: 'payeeParty', test: payeeIsNotSeller('UBL-SR-21') }),

  // count(//cac:PartyIdentification/cbc:ID[upper-case(@schemeID) = 'SEPA']) <= 1
  rule('UBL-SR-29', {
    at: 'document',
    test: (document, ctx) => {
      const [, second] = selectAll<UncheckedPartyIdentification>(
        ctx.view,
        PARTY_IDENTIFICATIONS,
      ).filter((hit) => hit.node.id?.schemeId?.toUpperCase() === 'SEPA');
      return second === undefined || ctx.fail({ at: [...second.path, 'id'] });
    },
  }),

  // cac:AdditionalDocumentReference: (cbc:DocumentTypeCode='130') or ((local-name(/*) = 'CreditNote') and (cbc:DocumentTypeCode='50')) or (not(cbc:ID/@schemeID) and not(cbc:DocumentTypeCode))
  rule('UBL-SR-43', {
    at: 'additionalDocumentReference[]',
    test: (reference, ctx) => {
      const code = reference.documentTypeCode;
      const schemeId = reference.id?.schemeId;
      if (
        code === '130' ||
        (ctx.kind === 'CreditNote' && code === '50') ||
        (schemeId === undefined && code === undefined)
      ) {
        return true;
      }
      return ctx.fail({ at: schemeId === undefined ? ['documentTypeCode'] : ['id', 'schemeId'] });
    },
  }),

  // count(//cbc:PaymentID[not(preceding::cbc:PaymentID/. = .)]) <= 1
  rule('UBL-SR-44', {
    at: 'document',
    test: (document, ctx) => {
      const second = secondDistinct((document.paymentMeans ?? []).map((means) => means.paymentId));
      return second === undefined || ctx.fail({ at: ['paymentMeans', second, 'paymentId'] });
    },
  }),

  // count(//cbc:PaymentMeansCode[not(preceding::cbc:PaymentMeansCode/. = .)]) <= 1
  rule('UBL-SR-47', {
    at: 'document',
    test: (document, ctx) => {
      const second = secondDistinct(
        (document.paymentMeans ?? []).map((means) =>
          means.paymentMeansCode === undefined ? undefined : (means.paymentMeansCode.value ?? ''),
        ),
      );
      return second === undefined || ctx.fail({ at: ['paymentMeans', second, 'paymentMeansCode'] });
    },
  }),

  // cac:PartyTaxScheme: exists(cac:TaxScheme/cbc:ID) and exists(cbc:CompanyID)
  rule('UBL-SR-53', {
    context: (view) => selectAll<UncheckedPartyTaxScheme>(view, PARTY_TAX_SCHEMES),
    test: (scheme, ctx) => {
      if (scheme.taxScheme?.id === undefined) {
        return ctx.fail({ at: ['taxScheme', 'id'] });
      }
      return scheme.companyId !== undefined || ctx.fail({ at: ['companyId'] });
    },
  }),
];
