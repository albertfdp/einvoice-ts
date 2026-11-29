# Allowances and charges

Allowances lower the amount due, charges raise it. At document level they are
[BG-20 and BG-21](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AllowanceCharge/)
and carry a VAT category; at line level (BG-27, BG-28) they change the line's net amount. The
snippets extend the [base invoice](/guide/first-invoice).

## Document level

`chargeIndicator` is `'false'` for an allowance and `'true'` for a charge. Give a reason as text,
as a code ([UNCL5189](/reference/generated/codelists/allowance-reason) for allowances,
[UNCL7161](/reference/generated/codelists/charge-reason) for charges), or both. State the amount, or
a percentage and the base amount it applies to.

<<< @/snippets/allowances-charges/allowances-charges.ts#document-level

Computed: `amount` from `multiplierFactorNumeric` and `baseAmount` when you leave it out.

## Line level

A line allowance or charge has no VAT category of its own: it takes the line's.

<<< @/snippets/allowances-charges/allowances-charges.ts#line-level

Computed: the line's `lineExtensionAmount` includes them.

## Effect on the totals

<<< @/snippets/allowances-charges/allowances-charges.ts#totals

Computed: every total above, and the VAT breakdown, where each document level allowance or charge
counts in its VAT category.
