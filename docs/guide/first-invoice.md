# Your first invoice

This page builds a complete Peppol invoice with
[`createInvoice()`](/api/@albertfdp/einvoice/functions/createInvoice) and writes it as UBL XML. Every
recipe extends the same input.

## Describe the invoice

An [`InvoiceInput`](/api/@albertfdp/einvoice/interfaces/InvoiceInput) holds the facts of the business case: the invoice number (`BT-1`), issue date
(`BT-2`), type code (`BT-3`), currency (`BT-5`), a buyer reference (`BT-10`, or an order reference,
`BT-13`, which Peppol accepts instead), the seller (`BG-4`) and the buyer (`BG-7`) with their
electronic addresses, and at least one line (`BG-25`):

<<< @/snippets/base.ts#base

Decimals may be numbers or strings: `400` and `'400.00'` both work, and the precision you write is
kept. A `schemeId` on an identifier is the code of its identification scheme; `0088` is a GLN.

## Create it

<<< @/snippets/first-invoice/create.ts#create

`createInvoice()` adds what the syntax requires and you did not state:

- `customizationId` and `profileId`: Peppol BIS Billing 3.0, billing process `01`;
- `taxScheme: { id: 'VAT' }` on the party tax scheme and on every tax category;
- `currencyId` on every amount, from `documentCurrencyCode`.

It then computes each amount that is absent: each line's `lineExtensionAmount` (quantity × price ÷
base quantity, plus line charges, minus line allowances), `taxTotal` with one breakdown line per
VAT category and rate, and `legalMonetaryTotal`. Computed amounts are rounded to two decimals the
way the Schematron rounds.

::: tip The builder never overrides what you set
An amount you state is kept as written, even when it is wrong. That keeps parsed documents faithful
when you rebuild them and lets tests produce deliberately invalid documents. `validate()` tells you
whether the amounts add up.
:::

## Write the XML

<<< @/snippets/first-invoice/create.ts#serialize

The serializer writes elements in the order of the UBL schema, whatever the order of your object's
keys, and escapes text. It does not validate: [Parsing, validating and
serializing](./read-validate-write) covers that.

## Next steps

Each recipe adds one area of the invoice to `baseInvoice`: [the parties](/recipes/parties),
[lines](/recipes/lines), [VAT](/recipes/vat), [allowances and charges](/recipes/allowances-charges),
[payment](/recipes/payment) and more.
