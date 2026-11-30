# OIOUBL and other UBL documents

Danish OIOUBL documents (`CustomizationID` `OIOUBL-2.01`, `OIOUBL-2.02` or `OIOUBL-2.1`) use the
same UBL `Invoice-2` and `CreditNote-2` namespaces as Peppol BIS. To judge an OIOUBL 2.1 document
as the official pipeline does, import `validate()` from `einvoice-ts/oioubl`. The root
`einvoice-ts` judges every document as Peppol BIS Billing 3.0.

## Validate an OIOUBL 2.1 document

`validate()` from `einvoice-ts/oioubl` gives an OIOUBL 2.1 invoice or credit note the official
verdict. It checks that the document is valid UBL 2.1, then runs the OIOUBL 2.1 Schematron of the
Danish Business Authority, release 1.17.2. No EN 16931 or Peppol BIS rule runs. This invoice is
valid:

<<< @/snippets/oioubl/invoice-21.ts#xml

<<< @/snippets/oioubl/validate.ts#validate

Each failed check is an issue with the official rule id, such as `F-INV133`. A `W-` rule is a
`warning`, and every other rule is `fatal`. The message has its values filled in. `xpath` is where
the official stylesheet reports the failure, `location` is the line and column in the XML, and
`path` is where the failure is in `document`:

<<< @/snippets/oioubl/validate.ts#issues

The official run stops when a check cannot be evaluated on the document, for example a check that
computes with an amount that is not a number. `validate()` reports such a check as a fatal
`EINV-RULE-ERROR`, with the rule id and the XPath error code in `data`, and still runs the other
checks.

The UBL 2.1 check comes first, generated from the OASIS UBL 2.1 schemas. It reports what the
schemas reject, under the library's own ids: `EINV-XML-UNKNOWN-ELEMENT`, `EINV-XML-ORDER`,
`EINV-XML-CARDINALITY` (an element that occurs too often, or a required element or attribute that
is missing), `EINV-XML-UNKNOWN-ATTRIBUTE`, `EINV-XML-MIXED-CONTENT` and `EINV-XSD-LEXICAL`. Each of
them is fatal, and `issues` lists them before the rules' issues:

<<< @/snippets/oioubl/validate.ts#structure

`parse()` from `einvoice-ts/oioubl` reads the document as UBL 2.1 without running the rules. It
returns the UBL 2.1 check's issues and the document in the `Ubl*` types that `readUbl()` returns:

<<< @/snippets/oioubl/validate.ts#parse

XML that is not namespace-well-formed, such as an element with an undeclared prefix, throws
`XmlSyntaxError`: the official pipeline cannot read it either. The result of `parse()` is plain
data, so it can be logged as JSON or posted to a worker.

The content of an extension (`ext:UBLExtensions`) is read as the schemas' lax processing reads it:
a UBL element there is checked wherever it stands, and an element with an `xsi:type` is checked as
the type it names when that is a type of the UBL 2.1 grammar or a built-in type of XML Schema. A
built-in type is checked as xmllint checks it: the integer types within their bounds, `decimal`,
`float` and `double`; `date`, `time`, `dateTime`, `duration` and the `g` types; `boolean`,
`base64Binary`, `hexBinary`, `anyURI` and `language`; `Name`, `NCName`, `NMTOKEN`, `ID`, `IDREF`
and their lists, with the name characters of XML 1.0's fourth edition; and `QName`, whose prefix
must be declared. As in xmllint, `ENTITY` and `NOTATION` take no value there and `ENTITIES` only an
empty list, an `ID` need not be unique and an `IDREF` need not match one, and the string types
take any text.

Three limits apply. What the signature schemas UBL 2.1 imports declare (`ds:Signature`, XAdES and
the UBL signature elements) is not checked, with its content. An element whose `xsi:type` names a
type of the schemas that the grammar lacks, such as a data type (`udt:AmountType`), a signature type
or a type of the common libraries that no invoice uses, is not checked, with its content. Neither is
a `cac:` or `cbc:` element that no invoice or credit note holds, beyond its children. A document
type declaration is dropped, so its attribute defaults do not apply.

Two kinds of document are read differently from the official pipeline, by the XML reader the Peppol
entry shares. An `xml:space` attribute with a value other than `default` or `preserve` throws
`XmlSyntaxError`, while the official pipeline reads the document. A name with a character that only
XML 1.0's fifth edition allows in names, such as U+2160 in `<x:aⅠ/>`, is read, as xmllint reads it,
while the XML parser of the official Schematron step reads names by the fourth edition and refuses
the document.

## Read an OIOUBL 2.0x document as UBL 2.1

`parse()` of `einvoice-ts` maps a document into the Peppol model and drops every element the Peppol
syntax does not use. To read what an OIOUBL 2.0x document states, read it as UBL 2.1 with
`readUbl()` from `einvoice-ts/ubl`.

This OIOUBL 2.02 invoice, shortened to the elements this page reads, states its due date on the
payment means, the street number in `cbc:BuildingNumber`, the seller's VAT number with OIOUBL's
`schemeID="DK:SE"`, the VAT of its line and of its charge in `cac:TaxTotal`, and two payment terms.
The Peppol model holds only the first payment terms:

<<< @/snippets/oioubl/invoice.ts#xml

Pass what `parse()` returned to `readUbl()`:

<<< @/snippets/oioubl/oioubl.ts#read

`readUbl()` puts each element that `parse()` dropped back on the element it belongs to, and each
attribute it did not keep back on its element. The view follows the UBL 2.1 schemas, not the Peppol
subset:

- A property is the element's local name in lower camel case, as in the model.
- A property is a list exactly where UBL 2.1 lets the element repeat. `paymentTerms` is a list, and
  the second payment terms follow the first.
- An amount, quantity, measure, identifier, code or binary object is `{ value, ...attributes }`,
  with every attribute UBL 2.1 gives it that the document states. Every other element is its text,
  as written.
- An element that UBL 2.1 does not define where it stands is not in the view. It stays in
  `dropped`. So does `ext:UBLExtensions`, because what an extension states follows the
  extension's own schema, which the view cannot type.

An element the Peppol model holds reads the same way. OIOUBL writes the seller's VAT number with
`schemeID="DK:SE"`, which the Peppol syntax does not declare on `cac:PartyTaxScheme/cbc:CompanyID`.
`parse()` reports it and keeps it in `droppedAttributes`, and the view has it:

<<< @/snippets/oioubl/oioubl.ts#attributes

The `Ubl*` types are generated from the UBL 2.1 schemas, one interface per complex type, named as
the schemas name it: `AddressType` is `UblAddress`. After `parse()`, the view is a `UblInvoice` or
a `UblCreditNote`, so narrow on `kind`. After `parseInvoice()` or `parseCreditNote()`, it is the
one type.

Every other element of UBL 2.1 reads the same way, with no function of its own. A Danish FIK
payment needs the card type, the payment reference and the creditor number, and the Peppol model
holds only the first:

<<< @/snippets/oioubl/oioubl.ts#fik

### `ok` is the Peppol verdict

`ok`, `diagnostics` and `validate()` judge the document as Peppol BIS Billing 3.0, and a valid
OIOUBL document often fails that judgment. The Peppol syntax allows one `cac:PaymentTerms` and
expects the VAT category of a line in `cac:ClassifiedTaxCategory`, so this invoice is not `ok`:

<<< @/snippets/oioubl/oioubl.ts#verdict

`readUbl()` neither changes that verdict nor depends on it. The view is as complete when `ok` is
`false`. To read a document that is not a Peppol BIS document, read the view whatever `ok` says.
For the OIOUBL 2.1 verdict, use `validate()` from `einvoice-ts/oioubl`.

### Check what the customization means

The view reports what the document states, under UBL's names, and does not interpret a
customization. A customization can give an element another meaning than Peppol gives it. OIOUBL
2.0x, for example, puts the FIK card type in `cbc:PaymentID`, which Peppol reads as the remittance
information (BT-83). It also uses `cac:LegalMonetaryTotal/cbc:TaxExclusiveAmount` for the total VAT
amount, where Peppol means the total without VAT:

<<< @/snippets/oioubl/oioubl.ts#meaning

Read such elements with the customization's own documentation at hand.
