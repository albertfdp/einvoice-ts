/**
 * EN 16931 code-list rules (`BR-CL-*`), the `Codesmodel` pattern of the pinned CEN file.
 *
 * Most tests read `(not(contains(normalize-space(x), ' ')) and contains(' A B C ',
 * concat(' ', normalize-space(x), ' ')))`. The lists in `SPEC_CODE_LISTS` are those literals
 * split on their single spaces, so that test is exactly membership of `normalize-space(x)` in
 * the Set. The lists are the Schematron's own, which differ from `@einvoice-ts/core/codelists`
 * and from the Peppol lists (BR-CL-01 has 52 invoice type codes, BR-CL-25 101 EAS codes).
 *
 * A context is the element the Schematron names; where the test is about an attribute
 * (`cbc:ID[@schemeID]`, `@currencyID`, `@unitCode`, ...) a failure points at the attribute.
 */
import type {
  DocumentPaths,
  ModelPath,
  UncheckedAllowanceChargeTaxCategory,
  UncheckedTaxSubtotalTaxCategory,
} from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule, Verdict } from '../../engine/rule';
import type { AttributeLeaf, DocumentView } from '../../engine/view';
import type { SpecCodeListId } from '../../generated/codelists.generated';

import { rule } from '../../engine/rule';
import { SPEC_CODE_LISTS } from '../../generated/codelists.generated';

/** The amount elements of BR-CL-03's context, by local name. */
const AMOUNT_ELEMENTS: ReadonlySet<string> = new Set([
  'AllowanceTotalAmount',
  'Amount',
  'BaseAmount',
  'ChargeTotalAmount',
  'LineExtensionAmount',
  'PayableAmount',
  'PayableRoundingAmount',
  'PrepaidAmount',
  'PriceAmount',
  'TaxableAmount',
  'TaxAmount',
  'TaxExclusiveAmount',
  'TaxInclusiveAmount',
]);

/** The quantity elements of BR-CL-23's context, by local name. */
const QUANTITY_ELEMENTS: ReadonlySet<string> = new Set([
  'BaseQuantity',
  'CreditedQuantity',
  'InvoicedQuantity',
]);

/**
 * Where a `cac:Country` can be, in document order. Exported for the test that checks it against
 * the runtime schema; not part of the package API.
 */
export const COUNTRIES: readonly Extract<keyof DocumentPaths, `${string}.country`>[] = [
  'accountingSupplierParty.party.postalAddress.country',
  'accountingCustomerParty.party.postalAddress.country',
  'taxRepresentativeParty.postalAddress.country',
  'delivery.deliveryLocation.address.country',
];

/** BR-CL-10's `ancestor::cac:AccountingSupplierParty or ancestor::cac:PayeeParty`, as root properties. */
const SEPA_ANCESTORS: ReadonlySet<unknown> = new Set(['accountingSupplierParty', 'payeeParty']);

/**
 * BR-CL-08's list as the string the test searches: `contains(' AAA AAB ... ZZZ ', $code)` is a
 * substring search without surrounding spaces, so a three-character code such as `A A` matches.
 */
const BR_CL_08_LIST = ` ${[...SPEC_CODE_LISTS['BR-CL-08']].join(' ')} `;

/**
 * `(not(contains(normalize-space(x), ' ')) and contains(' LIST ', concat(' ', normalize-space(x), ' ')))`.
 *
 * @param ctx - The rule context.
 * @param list - The rule's list.
 * @param value - The value, raw; an absent attribute normalizes to `''`, which no list has.
 * @returns `true` when the normalized value is in the list.
 */
function inList(ctx: RuleContext, list: SpecCodeListId, value: string | undefined): boolean {
  return ctx.codes.has(list, ctx.normSpace(value));
}

/**
 * The child elements under a property of each parent that has it: one step down an XPath.
 *
 * @param parents - The parent hits.
 * @param prop - The child's model property.
 * @returns The children present, in document order.
 */
function children<P extends object, K extends keyof P & string>(
  parents: readonly Hit<P>[],
  prop: K,
): Hit<NonNullable<P[K]>>[] {
  return parents.flatMap((parent) => {
    const node = parent.node[prop];
    return node === undefined
      ? []
      : [{ node: node as NonNullable<P[K]>, parent: parent.node, path: [...parent.path, prop] }];
  });
}

/**
 * The aggregates at a `DocumentPaths` key.
 *
 * @param view - The document view.
 * @param key - The key.
 * @returns The hits, typed after the key.
 */
function selectKey<K extends keyof DocumentPaths>(
  view: DocumentView,
  key: K,
): readonly Hit<DocumentPaths[K]>[] {
  return view.select(key) as readonly Hit<DocumentPaths[K]>[];
}

/**
 * The document root as a hit, for the rules whose context is a child of the root.
 *
 * @param view - The document view.
 * @returns The hit.
 */
function rootHit(view: DocumentView): Hit<DocumentView['root']> {
  return { node: view.root, path: [] };
}

/**
 * `[<parent>/]cbc:<element>[@<name>]`: the elements carrying an attribute, each hit being the
 * element's path with the attribute as the node.
 *
 * @param view - The document view.
 * @param name - The attribute name, e.g. `schemeID`.
 * @param elements - The element local names, e.g. `ID`.
 * @param parent - The parent element's model property, when the context names one.
 * @returns The hits, in document order.
 */
function attributesOf(
  view: DocumentView,
  name: string,
  elements: ReadonlySet<string>,
  parent?: string,
): Hit<AttributeLeaf>[] {
  return view
    .attributes()
    .filter(
      (attribute) =>
        attribute.name === name &&
        elements.has(attribute.element) &&
        (parent === undefined || parentProp(attribute.path) === parent),
    )
    .map((attribute) => ({ node: attribute, path: attribute.path.slice(0, -1) }));
}

/**
 * The model property of the element that contains an attribute's element.
 *
 * @param path - The attribute's path: `[..., parent, index?, element, attribute]`.
 * @returns The parent property, or `undefined` for an element at the root.
 */
function parentProp(path: ModelPath): string | undefined {
  const segments = path.slice(0, -2).filter((segment) => typeof segment === 'string');
  return segments.at(-1);
}

/**
 * A code-list test on an attribute, failing at the attribute.
 *
 * @param attribute - The attribute.
 * @param ctx - The rule context.
 * @param list - The rule's list.
 * @returns The verdict.
 */
function attributeInList(
  attribute: AttributeLeaf,
  ctx: RuleContext,
  list: SpecCodeListId,
): Verdict {
  return inList(ctx, list, attribute.value) || ctx.fail({ at: attribute.path.slice(-1) });
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // (self::cbc:InvoiceTypeCode and (... ' 71 80 ... 935 ' ...)) or
  // (self::cbc:CreditNoteTypeCode and (... ' 81 83 ... 532 ' ...))
  rule('BR-CL-01', {
    context: (view) => {
      const { root } = view;
      return root.kind === 'Invoice'
        ? children([{ node: root, path: [] }], 'invoiceTypeCode')
        : children([{ node: root, path: [] }], 'creditNoteTypeCode');
    },
    test: (code, ctx) => inList(ctx, ctx.kind === 'Invoice' ? 'BR-CL-01-1' : 'BR-CL-01-2', code),
  }),
  // cbc:Amount | cbc:BaseAmount | ... | cbc:PayableAmount: the @currencyID
  rule('BR-CL-03', {
    context: (view) =>
      view
        .amounts()
        .filter((amount) => AMOUNT_ELEMENTS.has(amount.name))
        .map((amount) => ({ node: amount.value, path: amount.path })),
    test: (amount, ctx) =>
      inList(ctx, 'BR-CL-03', amount.currencyId) || ctx.fail({ at: ['currencyId'] }),
  }),
  rule('BR-CL-04', {
    context: (view) => children([rootHit(view)], 'documentCurrencyCode'),
    test: (code, ctx) => inList(ctx, 'BR-CL-04', code),
  }),
  rule('BR-CL-05', {
    context: (view) => children([rootHit(view)], 'taxCurrencyCode'),
    test: (code, ctx) => inList(ctx, 'BR-CL-05', code),
  }),
  // cac:InvoicePeriod/cbc:DescriptionCode (a line period has no description code)
  rule('BR-CL-06', {
    context: (view) => children(selectKey(view, 'invoicePeriod'), 'descriptionCode'),
    test: (code, ctx) => inList(ctx, 'BR-CL-06', code),
  }),
  // cac:AdditionalDocumentReference[cbc:DocumentTypeCode = '130']/cbc:ID[@schemeID] |
  // cac:DocumentReference[cbc:DocumentTypeCode = '130']/cbc:ID[@schemeID]
  rule('BR-CL-07', {
    context: (view) =>
      children(
        [
          ...selectKey(view, 'additionalDocumentReference[]'),
          ...children(view.lines(), 'documentReference'),
        ].filter(
          (hit) => hit.node.documentTypeCode === '130' && hit.node.id?.schemeId !== undefined,
        ),
        'id',
      ),
    test: (id, ctx) => inList(ctx, 'BR-CL-07', id.schemeId) || ctx.fail({ at: ['schemeId'] }),
  }),
  // /ubl:Invoice/cbc:Note:
  // (contains(., '#') and string-length(substring-before(substring-after(., '#'), '#')) = 3 and
  //   contains(' AAA ... ZZZ ', substring-before(substring-after(., '#'), '#'))) or
  // not(contains(., '#')) or not(string-length(substring-before(substring-after(., '#'), '#')) = 3)
  rule('BR-CL-08', {
    context: (view) =>
      (view.root.note ?? []).map((note, index) => ({
        node: note,
        parent: view.root,
        path: ['note', index],
      })),
    test: (note) => {
      const hash = note.indexOf('#');
      if (hash === -1) {
        return true;
      }
      const rest = note.slice(hash + 1);
      const end = rest.indexOf('#');
      const code = end === -1 ? '' : rest.slice(0, end);
      return Array.from(code).length !== 3 || BR_CL_08_LIST.includes(code);
    },
  }),
  // cac:PartyIdentification/cbc:ID[@schemeID]: an ICD code, or SEPA under the seller or the payee
  rule('BR-CL-10', {
    context: (view) => attributesOf(view, 'schemeID', new Set(['ID']), 'partyIdentification'),
    test: (attribute, ctx) =>
      (ctx.normSpace(attribute.value) === 'SEPA' && SEPA_ANCESTORS.has(attribute.path[0])) ||
      attributeInList(attribute, ctx, 'BR-CL-10'),
  }),
  // cac:PartyLegalEntity/cbc:CompanyID[@schemeID]
  rule('BR-CL-11', {
    context: (view) => attributesOf(view, 'schemeID', new Set(['CompanyID']), 'partyLegalEntity'),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-11'),
  }),
  // cac:CommodityClassification/cbc:ItemClassificationCode[@listID]
  rule('BR-CL-13', {
    context: (view) =>
      attributesOf(view, 'listID', new Set(['ItemClassificationCode']), 'commodityClassification'),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-13'),
  }),
  // cac:Country/cbc:IdentificationCode
  rule('BR-CL-14', {
    context: (view) =>
      children(
        COUNTRIES.flatMap((key) => selectKey(view, key)),
        'identificationCode',
      ),
    test: (code, ctx) => inList(ctx, 'BR-CL-14', code),
  }),
  // cac:OriginCountry/cbc:IdentificationCode
  rule('BR-CL-15', {
    context: (view) =>
      children(children(children(view.lines(), 'item'), 'originCountry'), 'identificationCode'),
    test: (code, ctx) => inList(ctx, 'BR-CL-15', code),
  }),
  // cac:PaymentMeans/cbc:PaymentMeansCode
  rule('BR-CL-16', {
    context: (view) => children(selectKey(view, 'paymentMeans[]'), 'paymentMeansCode'),
    test: (code, ctx) => inList(ctx, 'BR-CL-16', code.value),
  }),
  // cac:TaxCategory/cbc:ID: document level allowances and charges, then the VAT breakdown
  rule('BR-CL-17', {
    context: (view) =>
      children<UncheckedAllowanceChargeTaxCategory | UncheckedTaxSubtotalTaxCategory, 'id'>(
        [
          ...selectKey(view, 'allowanceCharge[].taxCategory'),
          ...selectKey(view, 'taxTotal[].taxSubtotal[].taxCategory'),
        ],
        'id',
      ),
    test: (code, ctx) => inList(ctx, 'BR-CL-17', code),
  }),
  // cac:ClassifiedTaxCategory/cbc:ID
  rule('BR-CL-18', {
    context: (view) =>
      children(children(children(view.lines(), 'item'), 'classifiedTaxCategory'), 'id'),
    test: (code, ctx) => inList(ctx, 'BR-CL-18', code),
  }),
  // cac:AllowanceCharge[cbc:ChargeIndicator = false()]/cbc:AllowanceChargeReasonCode
  rule('BR-CL-19', {
    context: (view) =>
      children(
        [...view.docAllowances('cen'), ...view.lineAllowances('cen')],
        'allowanceChargeReasonCode',
      ),
    test: (code, ctx) => inList(ctx, 'BR-CL-19', code),
  }),
  // cac:AllowanceCharge[cbc:ChargeIndicator = true()]/cbc:AllowanceChargeReasonCode
  rule('BR-CL-20', {
    context: (view) =>
      children(
        [...view.docCharges('cen'), ...view.lineCharges('cen')],
        'allowanceChargeReasonCode',
      ),
    test: (code, ctx) => inList(ctx, 'BR-CL-20', code),
  }),
  // cac:StandardItemIdentification/cbc:ID[@schemeID]
  rule('BR-CL-21', {
    context: (view) =>
      attributesOf(view, 'schemeID', new Set(['ID']), 'standardItemIdentification'),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-21'),
  }),
  // cbc:TaxExemptionReasonCode: ... concat(' ', normalize-space(upper-case(.)), ' ') ...
  rule('BR-CL-22', {
    context: (view) =>
      children(children(view.taxSubtotals(), 'taxCategory'), 'taxExemptionReasonCode'),
    test: (code, ctx) => ctx.codes.has('BR-CL-22', ctx.normSpace(code.toUpperCase())),
  }),
  // cbc:InvoicedQuantity[@unitCode] | cbc:BaseQuantity[@unitCode] | cbc:CreditedQuantity[@unitCode]
  rule('BR-CL-23', {
    context: (view) => attributesOf(view, 'unitCode', QUANTITY_ELEMENTS),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-23'),
  }),
  // cbc:EmbeddedDocumentBinaryObject[@mimeCode]: @mimeCode = 'application/pdf' or ..., no
  // normalization
  rule('BR-CL-24', {
    context: (view) => attributesOf(view, 'mimeCode', new Set(['EmbeddedDocumentBinaryObject'])),
    test: (attribute, ctx) =>
      ctx.codes.has('BR-CL-24', attribute.value) || ctx.fail({ at: attribute.path.slice(-1) }),
  }),
  // cbc:EndpointID[@schemeID]
  rule('BR-CL-25', {
    context: (view) => attributesOf(view, 'schemeID', new Set(['EndpointID'])),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-25'),
  }),
  // cac:DeliveryLocation/cbc:ID[@schemeID]
  rule('BR-CL-26', {
    context: (view) => attributesOf(view, 'schemeID', new Set(['ID']), 'deliveryLocation'),
    test: (attribute, ctx) => attributeInList(attribute, ctx, 'BR-CL-26'),
  }),
];
