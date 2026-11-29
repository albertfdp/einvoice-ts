/**
 * EN 16931 core rules on payment: the payment means (`BR-49`, `BR-61`), the payee account of a
 * credit transfer (`BR-50`) and the card account (`BR-51`).
 */
import type {
  UncheckedCreditNotePaymentMeans,
  UncheckedInvoicePaymentMeans,
  UncheckedPayeeFinancialAccount,
} from '@einvoice-ts/core';

import type { Hit, Rule } from '../../engine/rule';
import type { DocumentView } from '../../engine/view';

import { rule } from '../../engine/rule';

/**
 * `cac:PaymentMeans`, whatever the document.
 *
 * @param view - The document view.
 * @returns The payment means, in document order.
 */
function paymentMeans(
  view: DocumentView,
): readonly (UncheckedCreditNotePaymentMeans | UncheckedInvoicePaymentMeans)[] {
  return view.root.paymentMeans ?? [];
}

/**
 * `cac:PaymentMeans[cbc:PaymentMeansCode='30' or cbc:PaymentMeansCode='58']/cac:PayeeFinancialAccount`:
 * the code is compared exactly, without whitespace normalization.
 *
 * @param view - The document view.
 * @returns The payee accounts of credit transfers, in document order.
 */
function creditTransferAccounts(view: DocumentView): Hit<UncheckedPayeeFinancialAccount>[] {
  return paymentMeans(view).flatMap((means, index) => {
    const code = means.paymentMeansCode?.value;
    return (code === '30' || code === '58') && means.payeeFinancialAccount !== undefined
      ? [
          {
            node: means.payeeFinancialAccount,
            parent: means,
            path: ['paymentMeans', index, 'payeeFinancialAccount'],
          },
        ]
      : [];
  });
}

/**
 * `cac:PaymentMeans/cac:CardAccount/cbc:PrimaryAccountNumberID`.
 *
 * @param view - The document view.
 * @returns The card numbers, in document order.
 */
function cardNumbers(view: DocumentView): Hit<string>[] {
  return paymentMeans(view).flatMap((means, index) => {
    const card = means.cardAccount;
    return card?.primaryAccountNumberId === undefined
      ? []
      : [
          {
            node: card.primaryAccountNumberId,
            parent: card,
            path: ['paymentMeans', index, 'cardAccount', 'primaryAccountNumberId'],
          },
        ];
  });
}

/** The rules of this family. */
export const rules: readonly Rule[] = [
  // cac:PaymentMeans: exists(cbc:PaymentMeansCode)
  rule('BR-49', {
    at: 'paymentMeans[]',
    test: (means, ctx) =>
      means.paymentMeansCode !== undefined || ctx.fail({ at: ['paymentMeansCode'] }),
  }),
  // cac:PaymentMeans[cbc:PaymentMeansCode='30' or cbc:PaymentMeansCode='58']/cac:PayeeFinancialAccount:
  // normalize-space(cbc:ID) != ''
  rule('BR-50', {
    context: creditTransferAccounts,
    test: (account, ctx) => ctx.normSpace(account.id) !== '' || ctx.fail({ at: ['id'] }),
  }),
  // cac:PaymentMeans/cac:CardAccount/cbc:PrimaryAccountNumberID:
  // string-length(normalize-space(.)) <= 10 (in characters, i.e. code points)
  rule('BR-51', {
    context: cardNumbers,
    test: (pan, ctx) => Array.from(ctx.normSpace(pan)).length <= 10,
  }),
  // cac:PaymentMeans: (exists(cac:PayeeFinancialAccount/cbc:ID) and
  //   ((normalize-space(cbc:PaymentMeansCode) = '30') or (normalize-space(cbc:PaymentMeansCode) = '58')))
  //   or ((normalize-space(cbc:PaymentMeansCode) != '30') and (normalize-space(cbc:PaymentMeansCode) != '58'))
  rule('BR-61', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      const code = ctx.normSpace(means.paymentMeansCode?.value);
      return (
        (code !== '30' && code !== '58') ||
        means.payeeFinancialAccount?.id !== undefined ||
        ctx.fail({ at: ['payeeFinancialAccount', 'id'] })
      );
    },
  }),
];
