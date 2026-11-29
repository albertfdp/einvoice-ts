# Credit notes and corrections

A credit note ([UBL CreditNote](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/))
reduces or cancels an invoice. It has the same parts as an invoice, with credit note names, and
refers to the invoice it corrects in a preceding invoice reference (BG-3).

## Create a credit note

[`createCreditNote()`](/api/@albertfdp/einvoice/functions/createCreditNote) takes a
[`CreditNoteInput`](/api/@albertfdp/einvoice/interfaces/CreditNoteInput): `creditNoteTypeCode` (BT-3) instead of
`invoiceTypeCode`, `creditNoteLine` with `creditedQuantity` instead of `invoiceLine` with
`invoicedQuantity`. Amounts are positive: the type code says they are credited.

<<< @/snippets/credit-notes/credit-notes.ts#credit-note

Defaulted and computed exactly as for an invoice. A credit note has no `dueDate`; put a due date in
`paymentMeans[].paymentDueDate` instead.

## Type codes

Peppol allows five credit note type codes (`81`, `83`, `381`, `396` and `532`) and invoice type
codes such as `380` (commercial invoice) and `383` (debit note); the lists are in
[invoice types](/reference/generated/codelists/invoice-type) and
[credit note types](/reference/generated/codelists/credit-note-type). Code `384`, a corrected
invoice, is accepted only when both the seller and the buyer are in Germany
(`PEPPOL-EN16931-P0112`):

<<< @/snippets/credit-notes/credit-notes.ts#corrected-invoice

Everywhere else, correct an invoice with a credit note and, if needed, a new invoice.
