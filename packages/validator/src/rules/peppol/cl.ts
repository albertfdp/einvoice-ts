/**
 * Peppol code-list rules (`PEPPOL-EN16931-CL001`..`CL003`, `CL006`..`CL008`), from the
 * "Restricted code lists and formatting" pattern.
 *
 * Each test is `some $code in $LIST satisfies X = $code`, where `$LIST` is a `<let>` of the
 * pattern: membership in the Set `SPEC_CODE_LIST_RULES` names for the rule. Attribute tests
 * (`@mimeCode`, `@currencyID`, `@schemeID`) compare the raw value; element tests compare
 * `normalize-space(text())`. A failure on an attribute points at the attribute.
 */
import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';
import { allowanceCharges } from './r-allowances';
import { AMOUNT_ELEMENTS } from './r-currency';

/**
 * `cbc:Element[@attribute]`: the elements carrying an attribute, with the attribute's value as
 * the node.
 *
 * @param view - The document view.
 * @param element - The element's local name.
 * @param attribute - The attribute's XML name.
 * @returns One hit per element, at the element's path.
 */
function withAttribute(view: DocumentView, element: string, attribute: string): Hit<string>[] {
  return view
    .attributes()
    .filter((leaf) => leaf.element === element && leaf.name === attribute)
    .map((leaf) => ({ node: leaf.value, path: leaf.path.slice(0, -1) }));
}

/**
 * `cac:AllowanceCharge[cbc:ChargeIndicator = 'x']/cbc:AllowanceChargeReasonCode`: the indicator
 * is compared as it is, without normalization.
 *
 * @param view - The document view.
 * @param indicator - `false` for allowances, `true` for charges.
 * @returns The reason codes.
 */
function reasonCodes(view: DocumentView, indicator: 'false' | 'true'): Hit<string>[] {
  return allowanceCharges(view).flatMap(({ node, path }) =>
    node.chargeIndicator === indicator && node.allowanceChargeReasonCode !== undefined
      ? [
          {
            node: node.allowanceChargeReasonCode,
            parent: node,
            path: [...path, 'allowanceChargeReasonCode'],
          },
        ]
      : [],
  );
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // context cbc:EmbeddedDocumentBinaryObject[@mimeCode]: some $code in $MIMECODE satisfies @mimeCode = $code
  rule('PEPPOL-EN16931-CL001', {
    context: (view) => withAttribute(view, 'EmbeddedDocumentBinaryObject', 'mimeCode'),
    test: (mimeCode, ctx) => ctx.codes.has('MIMECODE', mimeCode) || ctx.fail({ at: ['mimeCode'] }),
  }),
  // some $code in $UNCL5189 satisfies normalize-space(text()) = $code
  rule('PEPPOL-EN16931-CL002', {
    context: (view) => reasonCodes(view, 'false'),
    test: (code, ctx) => ctx.codes.has('UNCL5189', ctx.normSpace(code)) || ctx.fail(),
  }),
  // some $code in $UNCL7161 satisfies normalize-space(text()) = $code
  rule('PEPPOL-EN16931-CL003', {
    context: (view) => reasonCodes(view, 'true'),
    test: (code, ctx) => ctx.codes.has('UNCL7161', ctx.normSpace(code)) || ctx.fail(),
  }),
  // context cac:InvoicePeriod/cbc:DescriptionCode: some $code in $UNCL2005 satisfies normalize-space(text()) = $code
  rule('PEPPOL-EN16931-CL006', {
    context: (view) => {
      const period = view.root.invoicePeriod;
      return period?.descriptionCode === undefined
        ? []
        : [
            {
              node: period.descriptionCode,
              parent: period,
              path: ['invoicePeriod', 'descriptionCode'],
            },
          ];
    },
    test: (code, ctx) => ctx.codes.has('UNCL2005', ctx.normSpace(code)) || ctx.fail(),
  }),
  // context: the amounts: some $code in $ISO4217 satisfies @currencyID = $code
  rule('PEPPOL-EN16931-CL007', {
    context: (view) =>
      view
        .amounts()
        .filter(({ name }) => AMOUNT_ELEMENTS.has(name))
        .map(({ path, value }) => ({ node: value, path })),
    test: (amount, ctx) =>
      ctx.codes.has('ISO4217', amount.currencyId) || ctx.fail({ at: ['currencyId'] }),
  }),
  // context cbc:EndpointID[@schemeID]: some $code in $eaid satisfies @schemeID = $code
  rule('PEPPOL-EN16931-CL008', {
    context: (view) => withAttribute(view, 'EndpointID', 'schemeID'),
    test: (scheme, ctx) => ctx.codes.has('eaid', scheme) || ctx.fail({ at: ['schemeId'] }),
  }),
];
