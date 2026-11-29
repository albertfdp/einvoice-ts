# OIOUBL and other UBL documents

Danish OIOUBL 2.0x documents (`CustomizationID` `OIOUBL-2.01`, `OIOUBL-2.02` or `OIOUBL-2.1`) use
the same UBL `Invoice-2` and `CreditNote-2` namespaces as Peppol BIS, so `parse()` reads them. But
`parse()` maps a document into the Peppol model and drops every element the Peppol syntax does not
use. To read what such a document states, read it as UBL 2.1 with `readUbl()` from
`einvoice-ts/ubl`.

## Read the document as UBL 2.1

This OIOUBL 2.02 invoice, shortened to the elements this page reads, states its due date on the
payment means, the street number in `cbc:BuildingNumber`, the seller's VAT number with OIOUBL's
`schemeID="DK:SE"`, the VAT of its line and of its charge in `cac:TaxTotal`, and two payment terms.
The Peppol model holds only the first payment terms:

<<< @/snippets/oioubl/invoice.ts#xml

Pass what `parse()` returned to `readUbl()`:

<<< @/snippets/oioubl/oioubl.ts#read

`readUbl()` puts each element that `parse()` dropped back on the element it belongs to. The view
follows the UBL 2.1 schemas, not the Peppol subset:

- A property is the element's local name in lower camel case, as in the model.
- A property is a list exactly where UBL 2.1 lets the element repeat. `paymentTerms` is a list, and
  the second payment terms follow the first.
- An amount, quantity, measure, identifier, code or binary object is `{ value, ...attributes }`.
  Every other element is its text, as written.
- An element that UBL 2.1 does not define where it stands is not in the view. It stays in
  `dropped`. So does `ext:UBLExtensions`, because what an extension states follows the
  extension's own schema, which the view cannot type.

The attributes have one exception. On an element the Peppol model holds, only the attributes the
Peppol syntax declares are kept. `parse()` reports the others and does not keep them, so the view
does not have them either. OIOUBL writes the seller's VAT number with `schemeID="DK:SE"`, which the
Peppol syntax does not declare on `cac:PartyTaxScheme/cbc:CompanyID`:

<<< @/snippets/oioubl/oioubl.ts#attributes

An element that `parse()` dropped keeps every attribute UBL 2.1 gives it. So in one list, the
occurrence the model holds can lack an attribute that a later occurrence keeps.

The `Ubl*` types are generated from the UBL 2.1 schemas, one interface per complex type, named as
the schemas name it: `AddressType` is `UblAddress`. After `parse()`, the view is a `UblInvoice` or
a `UblCreditNote`, so narrow on `kind`. After `parseInvoice()` or `parseCreditNote()`, it is the
one type.

Every other element of UBL 2.1 reads the same way, with no function of its own. A Danish FIK
payment needs the card type, the payment reference and the creditor number, and the Peppol model
holds only the first:

<<< @/snippets/oioubl/oioubl.ts#fik

## `ok` is the Peppol verdict

`ok`, `diagnostics` and `validate()` judge the document as Peppol BIS Billing 3.0, and a valid
OIOUBL document often fails that judgment. The Peppol syntax allows one `cac:PaymentTerms` and
expects the VAT category of a line in `cac:ClassifiedTaxCategory`, so this invoice is not `ok`:

<<< @/snippets/oioubl/oioubl.ts#verdict

`readUbl()` neither changes that verdict nor depends on it. The view is as complete when `ok` is
`false`. To read a document that is not a Peppol BIS document, read the view whatever `ok` says.

## Check what the customization means

The view reports what the document states, under UBL's names, and does not interpret a
customization. A customization can give an element another meaning than Peppol gives it. OIOUBL
2.0x, for example, puts the FIK card type in `cbc:PaymentID`, which Peppol reads as the remittance
information (BT-83). It also uses `cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount` for the total VAT
amount, where Peppol means the total without VAT:

<<< @/snippets/oioubl/oioubl.ts#meaning

Read such elements with the customization's own documentation at hand.
