# Payment

How the buyer pays: payment instructions
([BG-16](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-PaymentMeans/)) with a
means code from [UNCL4461](/reference/generated/codelists/payment-means), payment terms (BT-20), the
due date (BT-9) and amounts already paid. The snippets extend the
[base invoice](/guide/first-invoice).

## Credit transfer

Codes `30` (credit transfer) and `58` (SEPA credit transfer) need the account to pay into (BT-84).
`paymentId` (BT-83) is the text the buyer quotes, so you can match the payment.

<<< @/snippets/payment/payment.ts#credit-transfer

## Card

State only the last digits of the card number (BT-87), never the full number.

<<< @/snippets/payment/payment.ts#card

## Direct debit

A direct debit needs the mandate reference (BT-89), and usually the account to debit (BT-91).

<<< @/snippets/payment/payment.ts#direct-debit

## Terms and due date

An invoice with an amount due needs a due date or payment terms.

<<< @/snippets/payment/payment.ts#terms

## Prepaid amount and rounding

State what was paid in advance (BT-113) and any rounding (BT-114); the builder subtracts and adds
them.

<<< @/snippets/payment/payment.ts#prepaid-rounding

Computed: `payableAmount` (BT-115) = `taxInclusiveAmount` − `prepaidAmount` + `payableRoundingAmount`.
