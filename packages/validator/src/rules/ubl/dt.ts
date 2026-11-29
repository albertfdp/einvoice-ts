/**
 * The bespoke `UBL-DT` rules: the datatype asserts that are about a value rather than about an
 * attribute being present at all (the forbidden attributes are reported by the parser from its
 * generated tables). `UBL-DT-01` counts the fraction digits of every amount but prices and price
 * allowances, on the raw text; `UBL-DT-06` and `07` require the attributes of a binary object.
 */
import type {
  ModelPath,
  UncheckedAmount,
  UncheckedAttachment,
  UncheckedBinaryObject,
} from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';

/**
 * `ancestor::cac:Price/cac:AllowanceCharge`: whether an amount sits under a price allowance.
 *
 * @param path - Model path of the amount.
 * @returns `true` under `cac:Price/cac:AllowanceCharge`.
 */
function underPriceAllowance(path: ModelPath): boolean {
  return path.some(
    (segment, index) => segment === 'price' && path[index + 1] === 'allowanceCharge',
  );
}

/**
 * The context of `UBL-DT-01`:
 * `//*[ends-with(name(), 'Amount') and not(ends-with(name(),'PriceAmount')) and not(ancestor::cac:Price/cac:AllowanceCharge)]`.
 *
 * @param view - The document view.
 * @returns Every amount but `cbc:PriceAmount` and the amounts of a price allowance.
 */
function amounts(view: DocumentView): Hit<UncheckedAmount>[] {
  return view
    .amounts()
    .filter((amount) => !amount.name.endsWith('PriceAmount') && !underPriceAllowance(amount.path))
    .map((amount) => ({ node: amount.value, path: amount.path }));
}

/**
 * The context of `UBL-DT-06` and `07`: `//*[ends-with(name(), 'BinaryObject')]`, which the
 * syntax has in one place, `cac:Attachment/cbc:EmbeddedDocumentBinaryObject`.
 *
 * @param view - The document view.
 * @returns Every binary object.
 */
function binaryObjects(view: DocumentView): Hit<UncheckedBinaryObject>[] {
  return view.select('additionalDocumentReference[].attachment').flatMap((hit) => {
    const attachment = hit.node as UncheckedAttachment;
    const binary = attachment.embeddedDocumentBinaryObject;
    return binary === undefined
      ? []
      : [{ node: binary, parent: attachment, path: [...hit.path, 'embeddedDocumentBinaryObject'] }];
  });
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // string-length(substring-after(.,'.'))<=2
  rule('UBL-DT-01', {
    context: amounts,
    test: (amount, ctx) => {
      const { value } = amount;
      return value === undefined || ctx.fractionDigits(value) <= 2 || ctx.fail({ data: { value } });
    },
  }),

  // (@mimeCode)
  rule('UBL-DT-06', {
    context: binaryObjects,
    test: (binary, ctx) => binary.mimeCode !== undefined || ctx.fail({ at: ['mimeCode'] }),
  }),

  // (@filename)
  rule('UBL-DT-07', {
    context: binaryObjects,
    test: (binary, ctx) => binary.filename !== undefined || ctx.fail({ at: ['filename'] }),
  }),
];
