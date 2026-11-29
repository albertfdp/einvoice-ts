# References

References tie an invoice to the documents and accounts it belongs to, so the buyer can route and
match it: the buyer reference (BT-10), purchase order (BT-13), contract (BT-12), project (BT-11),
despatch and receipt advice (BT-16, BT-15), tender (BT-17), invoicing period
([BG-14](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoicePeriod/)) and the
buyer's accounting reference (BT-19). The snippets extend the [base invoice](/guide/first-invoice).

## Buyer reference and purchase order

Peppol requires a buyer reference or a purchase order reference. Many public buyers route invoices
by the buyer reference.

<<< @/snippets/references/references.ts#buyer-order

## Contract and project

Name the contract the invoice is issued under (BT-12) and the buyer's project it belongs to (BT-11).
Both are plain identifiers the buyer matches against its own records.

<<< @/snippets/references/references.ts#contract-project

Defaulted: nothing.

## Despatch advice, receipt advice and tender

Point to the despatch advice that announced the delivery (BT-16), the receipt advice that confirmed
it (BT-15), and the tender or lot the contract was awarded in (BT-17).

<<< @/snippets/references/references.ts#despatch-receipt

Defaulted: nothing.

## Invoicing period and accounting reference

<<< @/snippets/references/references.ts#period-cost

An invoicing period's end date may not be before its start date (`BR-CO-19` requires at least one of
them).
