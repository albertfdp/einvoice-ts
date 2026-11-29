/**
 * The Danish national rules of Peppol BIS Billing 3.0 (`DK-R-*`, the `DENMARK` pattern of
 * `PEPPOL-EN16931-UBL.sch`), wired into the opt-in `dkRuleset`.
 *
 * The pattern derives `$DKSupplierCountry` and `$DKCustomerCountry` by `concat()`-ing the raw
 * address country codes, and every one of its rule contexts requires `$DKSupplierCountry = 'DK'`.
 * That shared predicate is the ruleset gate (`supplierIsDanish`); the contexts that also require
 * `$DKCustomerCountry = 'DK'` (and, for the payment means rules, an invoice root) add it as the
 * rule's own `when`. `DK-R-016` reads `$DKCustomerCountry` inside its test instead, so it stays
 * there.
 */
import type {
  ModelPath,
  UncheckedAllowanceCharge,
  UncheckedLineAllowanceCharge,
  UncheckedPartyIdentification,
} from '@einvoice-ts/core';

import type { RuleContext } from '../../engine/context';
import type { Hit, Rule } from '../../engine/rule';

import { rule } from '../../engine/rule';
import { SPEC_CODE_LISTS } from '../../generated/codelists.generated';

/** `cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:CompanyID`. */
const SUPPLIER_COMPANY_ID: ModelPath = [
  'accountingSupplierParty',
  'party',
  'partyLegalEntity',
  'companyId',
];

/**
 * DK-R-005's list as the Schematron writes it, `' 1 10 31 ... 97 '`, so that `contains()` keeps
 * its substring semantics.
 */
const DK_PAYMENT_MEANS = ` ${[...SPEC_CODE_LISTS['DK-R-005']].join(' ')} `;

/** DK-R-008's Giro account: seven or eight digits, matched on the raw text. */
const GIRO_ACCOUNT = /^[0-9]{7,8}$/;

/** The lexical space of `xs:double`, after whitespace collapsing. */
const XS_DOUBLE = /^(?:[+-]?(?:(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[Ee][+-]?[0-9]+)?|INF)|NaN)$/;

/**
 * `$DKCustomerCountry = 'DK'`.
 *
 * @param ctx - The rule context.
 * @returns Whether the customer's raw address country code is `DK`.
 */
function customerIsDanish(ctx: RuleContext): boolean {
  return ctx.country.customerAddressRaw === 'DK';
}

/**
 * `ubl-invoice:Invoice[$DKSupplierCountry = 'DK' and $DKCustomerCountry = 'DK']`, the supplier
 * half being the pack gate.
 *
 * @param ctx - The rule context.
 * @returns Whether the document is an invoice to a Danish customer.
 */
function invoiceToDanishCustomer(ctx: RuleContext): boolean {
  return ctx.kind === 'Invoice' && customerIsDanish(ctx);
}

/**
 * `substring(x, 1, 3)`: the first three characters (code points); empty for an absent value.
 *
 * @param value - The text.
 * @returns The prefix.
 */
function prefix3(value: string | undefined): string {
  return Array.from(value ?? '')
    .slice(0, 3)
    .join('');
}

/**
 * `string-length(x)`: the number of characters (code points); `0` for an absent value.
 *
 * @param value - The text.
 * @returns The length.
 */
function stringLength(value: string | undefined): number {
  return Array.from(value ?? '').length;
}

/**
 * `number(x)`: the `xs:double` cast of the text, `NaN` when it is not castable. This is XPath's
 * double arithmetic on purpose (DK-R-004 compares a reason against `0` and `9999`), not an
 * amount calculation; amounts go through `ctx.dec()`.
 *
 * @param value - The text.
 * @returns The number.
 */
function xpathNumber(value: string): number {
  const collapsed = value.replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
  return XS_DOUBLE.test(collapsed) ? Number(collapsed.replace('INF', 'Infinity')) : Number.NaN;
}

/**
 * `$DKSupplierCountry = 'DK'`: the predicate every DK rule context shares, carried by
 * `dkRuleset` as its gate.
 *
 * @param ctx - The rule context.
 * @returns Whether the supplier's raw address country code is `DK`.
 */
export function supplierIsDanish(ctx: RuleContext): boolean {
  return ctx.country.supplierAddressRaw === 'DK';
}

/** The 14 active `DK-R-*` rules, in the order of the Schematron. */
export const rules: readonly Rule[] = Object.freeze([
  // Document level: ubl-creditnote:CreditNote[$DKSupplierCountry = 'DK'] | ubl-invoice:Invoice[...]
  // normalize-space(cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:CompanyID/text()) != ''
  rule('DK-R-002', {
    at: 'document',
    test: (document, ctx) =>
      ctx.normSpace(document.accountingSupplierParty?.party?.partyLegalEntity?.companyId?.value) !==
        '' || ctx.fail({ at: SUPPLIER_COMPANY_ID }),
  }),
  // not(boolean(.../cbc:CompanyID) and normalize-space(.../cbc:CompanyID/@schemeID) != '0184')
  rule('DK-R-014', {
    at: 'document',
    test: (document, ctx) => {
      const companyId = document.accountingSupplierParty?.party?.partyLegalEntity?.companyId;
      return (
        companyId === undefined ||
        ctx.normSpace(companyId.schemeId) === '0184' ||
        ctx.fail({ at: [...SUPPLIER_COMPANY_ID, 'schemeId'] })
      );
    },
  }),
  // not((boolean(/ubl-creditnote:CreditNote) and $DKCustomerCountry = 'DK')
  //   and number(cac:LegalMonetaryTotal/cbc:PayableAmount/text()) < 0)
  // `number()` reads the text as an xs:double, but the XSD rejects anything that is not an
  // xs:decimal first (EINV-XSD-LEXICAL, and this rule is skipped); the sign of a decimal is the
  // sign of its double, and an absent amount is NaN, never below zero.
  rule('DK-R-016', {
    at: 'document',
    test: (document, ctx) =>
      !(
        ctx.kind === 'CreditNote' &&
        customerIsDanish(ctx) &&
        (ctx.dec(document.legalMonetaryTotal?.payableAmount)?.sign() ?? 0) < 0
      ) || ctx.fail({ at: ['legalMonetaryTotal', 'payableAmount'] }),
  }),

  // .../cac:AccountingSupplierParty/cac:Party/cac:PartyIdentification
  //   | .../cac:AccountingCustomerParty/cac:Party/cac:PartyIdentification
  // not(boolean(cbc:ID) and normalize-space(cbc:ID/@schemeID) = '')
  rule('DK-R-013', {
    context: (view) =>
      [
        ...view.select('accountingSupplierParty.party.partyIdentification[]'),
        ...view.select('accountingCustomerParty.party.partyIdentification'),
      ] as readonly Hit<UncheckedPartyIdentification>[],
    test: (identification, ctx) =>
      identification.id === undefined ||
      ctx.normSpace(identification.id.schemeId) !== '' ||
      ctx.fail({ at: ['id', 'schemeId'] }),
    when: customerIsDanish,
  }),

  // ubl-invoice:Invoice[$DKSupplierCountry = 'DK' and $DKCustomerCountry = 'DK']/cac:PaymentMeans
  // contains(' 1 10 31 42 48 49 50 58 59 93 97 ', concat(' ', cbc:PaymentMeansCode, ' '))
  rule('DK-R-005', {
    at: 'paymentMeans[]',
    test: (means, ctx) =>
      DK_PAYMENT_MEANS.includes(` ${means.paymentMeansCode?.value ?? ''} `) ||
      ctx.fail({ at: ['paymentMeansCode'] }),
    when: invoiceToDanishCustomer,
  }),
  // not((cbc:PaymentMeansCode = '31' or cbc:PaymentMeansCode = '42')
  //   and not(normalize-space(cac:PayeeFinancialAccount/cbc:ID/text()) != ''
  //     and normalize-space(cac:PayeeFinancialAccount/cac:FinancialInstitutionBranch/cbc:ID/text()) != ''))
  rule('DK-R-006', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      const code = means.paymentMeansCode?.value;
      if (code !== '31' && code !== '42') {
        return true;
      }
      const account = means.payeeFinancialAccount;
      if (ctx.normSpace(account?.id) === '') {
        return ctx.fail({ at: ['payeeFinancialAccount', 'id'] });
      }
      return (
        ctx.normSpace(account?.financialInstitutionBranch?.id) !== '' ||
        ctx.fail({ at: ['payeeFinancialAccount', 'financialInstitutionBranch', 'id'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),
  // not(cbc:PaymentMeansCode = '49'
  //   and not(normalize-space(cac:PaymentMandate/cbc:ID/text()) != ''
  //     and normalize-space(cac:PaymentMandate/cac:PayerFinancialAccount/cbc:ID/text()) != ''))
  rule('DK-R-007', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      if (means.paymentMeansCode?.value !== '49') {
        return true;
      }
      const mandate = means.paymentMandate;
      if (ctx.normSpace(mandate?.id) === '') {
        return ctx.fail({ at: ['paymentMandate', 'id'] });
      }
      return (
        ctx.normSpace(mandate?.payerFinancialAccount?.id) !== '' ||
        ctx.fail({ at: ['paymentMandate', 'payerFinancialAccount', 'id'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),
  // not(cbc:PaymentMeansCode = '50'
  //   and not(substring(cbc:PaymentID, 1, 3) = ('01#', '04#', '15#')
  //     and matches(cac:PayeeFinancialAccount/cbc:ID, '^[0-9]{7,8}$')))
  rule('DK-R-008', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      if (means.paymentMeansCode?.value !== '50') {
        return true;
      }
      if (!ctx.codes.has('DK-R-008', prefix3(means.paymentId))) {
        return ctx.fail({ at: ['paymentId'] });
      }
      return (
        GIRO_ACCOUNT.test(means.payeeFinancialAccount?.id ?? '') ||
        ctx.fail({ at: ['payeeFinancialAccount', 'id'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),
  // not(cbc:PaymentMeansCode = '50' and substring(cbc:PaymentID, 1, 3) = ('04#', '15#')
  //   and not(string-length(cbc:PaymentID) = 19))
  rule('DK-R-009', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      const prefix = prefix3(means.paymentId);
      return (
        !(
          means.paymentMeansCode?.value === '50' &&
          (prefix === '04#' || prefix === '15#') &&
          stringLength(means.paymentId) !== 19
        ) || ctx.fail({ at: ['paymentId'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),
  // not(cbc:PaymentMeansCode = '93'
  //   and not(substring(cbc:PaymentID, 1, 3) = ('71#', '73#', '75#')
  //     and string-length(cac:PayeeFinancialAccount/cbc:ID/text()) = 8))
  rule('DK-R-010', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      if (means.paymentMeansCode?.value !== '93') {
        return true;
      }
      if (!ctx.codes.has('DK-R-010', prefix3(means.paymentId))) {
        return ctx.fail({ at: ['paymentId'] });
      }
      return (
        stringLength(means.payeeFinancialAccount?.id) === 8 ||
        ctx.fail({ at: ['payeeFinancialAccount', 'id'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),
  // not(cbc:PaymentMeansCode = '93' and substring(cbc:PaymentID, 1, 3) = ('71#', '75#')
  //   and not(string-length(cbc:PaymentID) = 18 or string-length(cbc:PaymentID) = 19))
  rule('DK-R-011', {
    at: 'paymentMeans[]',
    test: (means, ctx) => {
      const prefix = prefix3(means.paymentId);
      const length = stringLength(means.paymentId);
      return (
        !(
          means.paymentMeansCode?.value === '93' &&
          (prefix === '71#' || prefix === '75#') &&
          length !== 18 &&
          length !== 19
        ) || ctx.fail({ at: ['paymentId'] })
      );
    },
    when: invoiceToDanishCustomer,
  }),

  // .../cac:AccountingCustomerParty/cac:Party
  // not(boolean(cac:PartyLegalEntity/cbc:CompanyID)
  //   and normalize-space(cac:PartyLegalEntity/cbc:CompanyID/@schemeID) != '0184')
  rule('DK-R-017', {
    at: 'accountingCustomerParty.party',
    test: (party, ctx) => {
      const companyId = party.partyLegalEntity?.companyId;
      return (
        companyId === undefined ||
        ctx.normSpace(companyId.schemeId) === '0184' ||
        ctx.fail({ at: ['partyLegalEntity', 'companyId', 'schemeId'] })
      );
    },
    when: customerIsDanish,
  }),

  // Line level: .../cac:CreditNoteLine | .../cac:InvoiceLine
  // not(cac:Item/cac:CommodityClassification/cbc:ItemClassificationCode/@listID = 'TST'
  //   and not(.../@listVersionID = ('19.05.01', '19.0501', '26.08.01', '26.0801')))
  // Both are general comparisons over every classification of the line, so the version may sit
  // on another classification than the one with listID TST.
  rule('DK-R-003', {
    context: (view) => view.lines(),
    test: (line, ctx) => {
      const codes = (line.item?.commodityClassification ?? []).map(
        (classification) => classification.itemClassificationCode,
      );
      const unspsc = codes.findIndex((code) => code?.listId === 'TST');
      return (
        unspsc === -1 ||
        codes.some((code) => ctx.codes.has('DK-R-003', code?.listVersionId)) ||
        ctx.fail({
          at: [
            'item',
            'commodityClassification',
            unspsc,
            'itemClassificationCode',
            'listVersionId',
          ],
        })
      );
    },
    when: customerIsDanish,
  }),

  // Mix level: cac:AllowanceCharge[$DKSupplierCountry = 'DK' and $DKCustomerCountry = 'DK'], the
  // document and line level ones. A price allowance (cac:Price/cac:AllowanceCharge) cannot carry
  // cbc:AllowanceChargeReasonCode in the model, so its test could never fail and it is not selected.
  // not(cbc:AllowanceChargeReasonCode = 'ZZZ'
  //   and not((string-length(normalize-space(cbc:AllowanceChargeReason/text())) = 4
  //       and number(cbc:AllowanceChargeReason) >= 0 and number(cbc:AllowanceChargeReason) <= 9999)
  //     or (cbc:AllowanceChargeReason and contains(cbc:AllowanceChargeReason, '#')
  //       and not(starts-with(cbc:AllowanceChargeReason, '#'))
  //       and not(ends-with(cbc:AllowanceChargeReason, '#')))))
  rule('DK-R-004', {
    context: (view) =>
      [
        ...view.select('allowanceCharge[]'),
        ...view.select(
          view.kind === 'Invoice'
            ? 'invoiceLine[].allowanceCharge[]'
            : 'creditNoteLine[].allowanceCharge[]',
        ),
      ] as readonly Hit<UncheckedAllowanceCharge | UncheckedLineAllowanceCharge>[],
    test: (charge, ctx) => {
      if (charge.allowanceChargeReasonCode !== 'ZZZ') {
        return true;
      }
      // An absent reason has no text: it fails both branches, as the existence test says.
      const reason = charge.allowanceChargeReason ?? '';
      const number = xpathNumber(reason);
      const taxCategory =
        stringLength(ctx.normSpace(reason)) === 4 && number >= 0 && number <= 9999;
      const hashed = reason.includes('#') && !reason.startsWith('#') && !reason.endsWith('#');
      return taxCategory || hashed || ctx.fail({ at: ['allowanceChargeReason'] });
    },
    when: customerIsDanish,
  }),
]);
