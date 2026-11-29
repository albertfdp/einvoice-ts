# Invoice lines

An invoice line ([BG-25](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/))
states what is invoiced: a quantity, a price, the item and its VAT category. Each snippet is one
`invoiceLine` entry of the [base invoice](/guide/first-invoice).

## Quantity and price

`invoicedQuantity` (BT-129) carries a unit code (BT-130) from
[UN/ECE Recommendation 20](/reference/generated/codelists/unit). A price (BT-146) can apply to more
than one unit: state the `baseQuantity` (BT-149) it is for.

<<< @/snippets/lines/lines.ts#quantity-price

Computed: `lineExtensionAmount` (BT-131), rounded to two decimals.

## Gross price and discount

When the net price results from a discount on a gross price, state both in the price's
`allowanceCharge`: the discount (BT-147) and the gross price (BT-148).

<<< @/snippets/lines/lines.ts#gross-price

Defaulted: the price allowance's `chargeIndicator` is `'false'`. The builder does not derive the net
price from the gross price: state `priceAmount` yourself.

## Item identifiers, classification and attributes

The item (BG-31) needs a name (BT-153) and a VAT category (BG-30). Identify it with the buyer's,
the seller's or a standard identifier (BT-156, BT-155, BT-157), classify it (BT-158, with a
[classification scheme](/reference/generated/codelists/item-classification-scheme)) and describe it
with name-value attributes (BG-32).

<<< @/snippets/lines/lines.ts#item

## Line period, note and references

A line can carry its own period (BG-26), a note (BT-127), the buyer's accounting reference (BT-133)
and the line of the purchase order it answers (BT-132).

<<< @/snippets/lines/lines.ts#period-note

Defaulted: nothing. An `orderLineReference` needs an `orderReference` on the document.
