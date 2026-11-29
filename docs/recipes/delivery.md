# Delivery

Where and when the goods or services were delivered
([BG-13](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-Delivery/)): the delivery
date (BT-72), the location identifier (BT-71), the address (BG-15) and the party that received the
delivery (BT-70). The snippet extends the [base invoice](/guide/first-invoice).

## Delivery information

<<< @/snippets/delivery/delivery.ts#delivery

A delivery address needs a country code (`BR-57`). An intra-community supply needs the delivery date
or an invoicing period and the delivery country; see [VAT](./vat#intra-community-supply-k).
