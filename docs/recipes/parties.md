# Seller and buyer

The parties of an invoice: the seller ([BG-4](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/)),
the buyer ([BG-7](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingCustomerParty/)),
a payee (BG-10) and a tax representative (BG-11). Each snippet replaces one part of the
[base invoice](/guide/first-invoice); imports are as on that page.

## Seller

The electronic address (`endpointId`, BT-34) is where Peppol delivers documents to the seller; its
`schemeId` comes from the [EAS code list](/reference/generated/codelists/eas). The VAT identifier
(BT-31) starts with the country code.

<<< @/snippets/parties/parties.ts#seller

Defaulted: `taxScheme: { id: 'VAT' }` on each `partyTaxScheme`.

## Buyer

The buyer has the same parts. A buyer's VAT identifier (BT-48) is needed for reverse charge and
intra-community supplies; see [VAT](./vat).

<<< @/snippets/parties/parties.ts#buyer

Note that a buyer has at most one `partyIdentification` and one `partyTaxScheme`, so they are objects,
where the seller's are arrays.

## Payee

State a payee only when someone other than the seller receives the payment, such as a factoring
company. Its name (BT-59) is required.

<<< @/snippets/parties/parties.ts#payee

## Tax representative

A seller without a VAT registration in the buyer's country can name a tax representative, with its
name (BT-62), address with country (BT-69) and VAT identifier (BT-63).

<<< @/snippets/parties/parties.ts#tax-representative

Defaulted: `taxScheme: { id: 'VAT' }`.
