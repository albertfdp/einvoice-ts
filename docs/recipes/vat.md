# VAT

Every line, allowance and charge has a VAT category
([UNCL5305](/reference/generated/codelists/tax-category)), and the invoice sums them in a VAT
breakdown ([BG-23](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-TaxTotal/cac-TaxSubtotal/)).
The builder computes the breakdown; you add what it cannot know, such as why a category is exempt.
The snippets change the one line of the [base invoice](/guide/first-invoice), which is standard rated
(`S`, 25 %).

The snippets share one helper: `inCategory()` returns the base invoice with its line moved to another
category, plus whatever else that category needs, and `buyerWithVat` adds the buyer's VAT identifier.

<<< @/snippets/vat/vat.ts#helper

## Zero rated and exempt (Z, E)

A zero rated line has rate 0. An exempt one also needs the exemption reason (BT-120 or BT-121),
which lives on the VAT breakdown line: state that one `taxSubtotal` without amounts.

<<< @/snippets/vat/vat.ts#zero-exempt

Computed: `taxableAmount` and `taxAmount` of the stated breakdown line, and a breakdown line for any
other category the invoice uses. Exemption reason codes come from the
[VATEX list](/reference/generated/codelists/vat-exemption-reason).

## Reverse charge (AE)

Reverse charge needs the VAT identifiers of both the seller and the buyer, and a reason.

<<< @/snippets/vat/vat.ts#reverse-charge

## Intra-community supply (K)

An intra-community supply also needs the delivery date (BT-72) or an invoicing period, and the
country it is delivered to (BT-80).

<<< @/snippets/vat/vat.ts#intra-community

## Export outside the EU (G)

An export outside the EU has rate 0. It needs the seller's VAT identifier and an exemption reason,
such as `VATEX-EU-G`.

<<< @/snippets/vat/vat.ts#export

Computed: the breakdown line's amounts, as for the other exempt categories.

## Not subject to VAT (O)

A line outside the scope of VAT has no rate, the seller and buyer state no VAT identifier, and an
invoice with category `O` has no other category. Identify the seller by another identifier instead.

<<< @/snippets/vat/vat.ts#outside-scope

## Canary Islands and Ceuta and Melilla (L, M)

IGIC (`L`) and IPSI (`M`) work like standard rated VAT, with their own rates.

<<< @/snippets/vat/vat.ts#canary-ceuta

## Your own VAT breakdown

State the amounts yourself when your system has already computed them. The builder keeps them as
written and computes only the document totals.

<<< @/snippets/vat/vat.ts#own-breakdown

## VAT in another currency

When VAT is accounted in a currency other than the invoice currency, set `taxCurrencyCode` (BT-6)
and add a second tax total with the VAT amount in that currency (BT-111).

<<< @/snippets/vat/vat.ts#tax-currency

Computed: only the first tax total. The builder has no exchange rate, so it throws a `TypeError` when
the second one has no `taxAmount`.
