/**
 * EN 16931 core rules whose Schematron context is an invoice or credit note line
 * (`cac:InvoiceLine | cac:CreditNoteLine`: `BR-21`..`BR-28`) or something inside one: the line
 * period (`BR-30`), item attributes (`BR-54`), the item standard identifier (`BR-64`) and the
 * item classification (`BR-65`).
 *
 * The line level allowances and charges (`BR-41`..`BR-44`) live in `core-allowances.ts`.
 */
import type {
  DocumentKind,
  UncheckedAdditionalItemProperty,
  UncheckedClassificationCode,
  UncheckedIdentifier,
  UncheckedLinePeriod,
} from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { endNotBeforeStart } from '../../engine/dates';
import { rule } from '../../engine/rule';

/**
 * The model property of a line's quantity: `cbc:InvoicedQuantity` or `cbc:CreditedQuantity`.
 *
 * @param kind - The document kind.
 * @returns The property.
 */
function quantityProp(kind: DocumentKind): 'creditedQuantity' | 'invoicedQuantity' {
  return kind === 'Invoice' ? 'invoicedQuantity' : 'creditedQuantity';
}

/**
 * `cac:InvoiceLine/cac:InvoicePeriod | cac:CreditNoteLine/cac:InvoicePeriod`.
 *
 * @param view - The document view.
 * @returns The line periods, in document order.
 */
function linePeriods(view: DocumentView): Hit<UncheckedLinePeriod>[] {
  return view
    .lines()
    .flatMap(({ node, path }) =>
      node.invoicePeriod === undefined
        ? []
        : [{ node: node.invoicePeriod, parent: node, path: [...path, 'invoicePeriod'] }],
    );
}

/**
 * `//cac:AdditionalItemProperty`: item attributes only occur in line items.
 *
 * @param view - The document view.
 * @returns The item attributes, in document order.
 */
function itemProperties(view: DocumentView): Hit<UncheckedAdditionalItemProperty>[] {
  return view.lines().flatMap(({ node, path }) =>
    (node.item?.additionalItemProperty ?? []).map((property, index) => ({
      node: property,
      parent: node.item,
      path: [...path, 'item', 'additionalItemProperty', index],
    })),
  );
}

/**
 * `cac:InvoiceLine/cac:Item/cac:StandardItemIdentification/cbc:ID` and its credit note twin.
 *
 * @param view - The document view.
 * @returns The item standard identifiers, in document order.
 */
function standardItemIds(view: DocumentView): Hit<UncheckedIdentifier>[] {
  return view.lines().flatMap(({ node, path }) => {
    const identification = node.item?.standardItemIdentification;
    return identification?.id === undefined
      ? []
      : [
          {
            node: identification.id,
            parent: identification,
            path: [...path, 'item', 'standardItemIdentification', 'id'],
          },
        ];
  });
}

/**
 * `cac:InvoiceLine/cac:Item/cac:CommodityClassification/cbc:ItemClassificationCode` and its
 * credit note twin.
 *
 * @param view - The document view.
 * @returns The item classification codes, in document order.
 */
function itemClassificationCodes(view: DocumentView): Hit<UncheckedClassificationCode>[] {
  return view.lines().flatMap(({ node, path }) =>
    (node.item?.commodityClassification ?? []).flatMap((classification, index) =>
      classification.itemClassificationCode === undefined
        ? []
        : [
            {
              node: classification.itemClassificationCode,
              parent: classification,
              path: [...path, 'item', 'commodityClassification', index, 'itemClassificationCode'],
            },
          ],
    ),
  );
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // normalize-space(cbc:ID) != ''
  rule('BR-21', {
    context: (view) => view.lines(),
    test: (line, ctx) => ctx.normSpace(line.id) !== '' || ctx.fail({ at: ['id'] }),
  }),
  // exists(cbc:InvoicedQuantity) or exists(cbc:CreditedQuantity)
  rule('BR-22', {
    context: (view) => view.lines(),
    test: (_line, ctx, hit) =>
      ctx.view.quantity(hit) !== undefined || ctx.fail({ at: [quantityProp(ctx.kind)] }),
  }),
  // exists(cbc:InvoicedQuantity/@unitCode) or exists(cbc:CreditedQuantity/@unitCode)
  rule('BR-23', {
    context: (view) => view.lines(),
    test: (_line, ctx, hit) =>
      ctx.view.quantity(hit)?.node.unitCode !== undefined ||
      ctx.fail({ at: [quantityProp(ctx.kind), 'unitCode'] }),
  }),
  // exists(cbc:LineExtensionAmount)
  rule('BR-24', {
    context: (view) => view.lines(),
    test: (line, ctx) =>
      line.lineExtensionAmount !== undefined || ctx.fail({ at: ['lineExtensionAmount'] }),
  }),
  // normalize-space(cac:Item/cbc:Name) != ''
  rule('BR-25', {
    context: (view) => view.lines(),
    test: (line, ctx) =>
      ctx.normSpace(line.item?.name) !== '' || ctx.fail({ at: ['item', 'name'] }),
  }),
  // exists(cac:Price/cbc:PriceAmount)
  rule('BR-26', {
    context: (view) => view.lines(),
    test: (line, ctx) =>
      line.price?.priceAmount !== undefined || ctx.fail({ at: ['price', 'priceAmount'] }),
  }),
  // (cac:Price/cbc:PriceAmount) >= 0: false for a missing price (an empty sequence compares
  // false). The Schematron compares the untyped text as an xs:double, so values that xs:decimal
  // rejects but xs:double accepts (`-1E2`, `NaN`, `-INF`) would not abort it; the XSD rejects
  // them first, which the lexical pre-pass mirrors (EINV-XSD-LEXICAL, and this rule is skipped).
  rule('BR-27', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      return (
        ctx.dec(line.price?.priceAmount)?.ge(Decimal.ZERO) === true ||
        ctx.fail({ at: ['price', 'priceAmount'] })
      );
    },
  }),
  // (cac:Price/cac:AllowanceCharge/cbc:BaseAmount) >= 0 or
  //   not(exists(cac:Price/cac:AllowanceCharge/cbc:BaseAmount))
  rule('BR-28', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      const value = ctx.dec(line.price?.allowanceCharge?.baseAmount);
      return (
        value === null ||
        value.ge(Decimal.ZERO) ||
        ctx.fail({ at: ['price', 'allowanceCharge', 'baseAmount'] })
      );
    },
  }),
  // cac:InvoiceLine/cac:InvoicePeriod | cac:CreditNoteLine/cac:InvoicePeriod: see
  // endNotBeforeStart
  rule('BR-30', {
    context: linePeriods,
    test: (period, ctx) => endNotBeforeStart(period) || ctx.fail({ at: ['endDate'] }),
  }),
  // //cac:AdditionalItemProperty: exists(cbc:Name) and exists(cbc:Value)
  rule('BR-54', {
    context: itemProperties,
    test: (property, ctx) => {
      if (property.name === undefined) {
        return ctx.fail({ at: ['name'] });
      }
      return property.value !== undefined || ctx.fail({ at: ['value'] });
    },
  }),
  // cac:InvoiceLine/cac:Item/cac:StandardItemIdentification/cbc:ID: exists(@schemeID)
  rule('BR-64', {
    context: standardItemIds,
    test: (id, ctx) => id.schemeId !== undefined || ctx.fail({ at: ['schemeId'] }),
  }),
  // cac:InvoiceLine/cac:Item/cac:CommodityClassification/cbc:ItemClassificationCode: exists(@listID)
  rule('BR-65', {
    context: itemClassificationCodes,
    test: (code, ctx) => code.listId !== undefined || ctx.fail({ at: ['listId'] }),
  }),
];
