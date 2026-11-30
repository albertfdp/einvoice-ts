# @einvoice-ts/core

Model types, runtime schema, code lists, `Decimal`, `Issue` and error classes, constants and the
`createInvoice` / `createCreditNote` builders for Peppol BIS Billing 3.0 UBL documents. Zero runtime
dependencies; isomorphic (Node, Bun, Deno, browsers).

Part of [einvoice-ts](../../README.md); most applications install
[`einvoice-ts`](../einvoice), which re-exports this package. Guide and recipes:
[documentation](../../docs/guide/index.md).

## Install

```sh
pnpm add @einvoice-ts/core
```

## Builders

`createInvoice()` and `createCreditNote()` turn what you know about a document into a canonical one:
they apply the defaults of the syntax (customization and profile ids, `VAT` tax schemes, currency
ids) and compute every amount you left out (line net amounts, the VAT breakdown, the document
totals). An amount you state is never changed, and nothing is validated.

```ts
import { createInvoice } from '@einvoice-ts/core';

const invoice = createInvoice({
  id: 'INV-1',
  issueDate: '2026-09-12',
  invoiceTypeCode: '380',
  documentCurrencyCode: 'EUR',
  buyerReference: 'PO-4711',
  accountingSupplierParty: supplier,
  accountingCustomerParty: customer,
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { value: 10, unitCode: 'C62' },
      item: { name: 'Widget', classifiedTaxCategory: { id: 'S', percent: 25 } },
      price: { priceAmount: 41 },
    },
  ],
});

invoice.legalMonetaryTotal.payableAmount; // { value: '512.50', currencyId: 'EUR' }
```

See [your first invoice](../../docs/guide/first-invoice.md) and the recipes for every area of an
invoice.

## Primitives

```ts
import { Decimal, createIssue, ruleDocsUrl } from '@einvoice-ts/core';

// Exact decimal arithmetic with XPath rounding (halves towards +infinity).
Decimal.from('0.1').add(Decimal.from('0.2')).toString(); // '0.3'
Decimal.from('-2.5').round().toString(); // '-2'
Decimal.parse('1e3'); // null: not a lexical XSD decimal

// Diagnostics shared by the parser and the validator.
const issue = createIssue({
  id: 'BR-CO-10',
  message: 'Sum of Invoice line net amount must equal the sum of the line amounts.',
  path: ['legalMonetaryTotal', 'lineExtensionAmount'],
  severity: 'fatal',
  source: 'rule',
  xpath: '/Invoice/cac:LegalMonetaryTotal/cbc:LineExtensionAmount',
});
issue.pathString; // 'legalMonetaryTotal.lineExtensionAmount'
issue.docsUrl; // ruleDocsUrl('BR-CO-10')
```

Also exported: the `EInvoiceError` hierarchy (`XmlSyntaxError`, `UnsupportedDocumentError`,
`DocumentKindError`, `InvalidDecimalError`, `RulesetError`, `ValidationError`), the Peppol
identifiers (`PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID`, `PEPPOL_BIS_BILLING_3_PROFILE_ID`,
`PROFILE_IDS`), the UBL namespaces (`NS`), `SPEC_VERSIONS` and the documentation URL builders
(`ruleDocsUrl`, `elementDocsUrl`, `codelistDocsUrl`), and `nonXmlChar`, which finds the first
character of a string that XML 1.0 does not allow.

## Code lists

The 17 code lists of Peppol BIS Billing 3.0 are generated from the specification and published one
module per list, so importing one does not pull in the others (the tax categories are 200 B
brotli, the 2162 unit codes are not in your bundle unless you ask for them):

```ts
import { isTaxCategoryCode, TAX_CATEGORY_CODES } from '@einvoice-ts/core/codelists/tax-category';

TAX_CATEGORY_CODES; // readonly ['AE', 'E', 'S', 'Z', 'G', 'O', 'K', 'L', 'M', 'B']
isTaxCategoryCode('S'); // true, and narrows the string to TaxCategoryCode
```

Each module exports the codes, the union type (`TaxCategoryCode`), the guard and the list as data
(`taxCategoryCodeList: CodeList`, with `id`, `version`, `agency`, `title`, `codes` and `docsUrl`).
`@einvoice-ts/core/codelists` re-exports all of them:
`allowance-reason`, `charge-reason`, `country`, `credit-note-type`, `currency`, `eas`, `icd`,
`invoice-type`, `invoiced-object-scheme`, `item-classification-scheme`, `mime`, `payment-means`,
`sepa`, `tax-category`, `unit`, `vat-date` and `vat-exemption-reason`.

## Model and schema

The document model is generated from the specification's structure files in three families:
`Invoice` / `CreditNote` (validated documents, with a `kind` discriminant), `InvoiceInput` /
`CreditNoteInput` (builder input: decimals may be numbers, `currencyId` and defaultable elements
are optional) and `UncheckedInvoice` / `UncheckedCreditNote` (parser output: everything
optional). Every property carries the specification's business term, description, cardinality,
code list, rules and documentation link in its JSDoc, and structurally identical elements share
one interface (`Address`, `Country`, `TaxScheme`, ...).

The runtime counterpart is the schema, one `SchemaNode` tree per document under
`@einvoice-ts/core/schema`:

```ts
import { nodeAt, toXPath } from '@einvoice-ts/core/schema';

toXPath(['invoiceLine', 2, 'item', 'name'], 'Invoice');
// '/ubl:Invoice/cac:InvoiceLine[3]/cac:Item/cbc:Name'
nodeAt(['taxTotal'], 'Invoice')?.max; // 2
```

## UBL view

`@einvoice-ts/core/ubl` reads a parsed document whole, as UBL 2.1. `readUbl()` takes what `parse()`
returned and puts each element the parser dropped back on the element it belongs to, so that a
document in another UBL customization, such as Danish OIOUBL 2.0x, can be read:

```ts
import { readUbl } from '@einvoice-ts/core/ubl';
import { parse } from '@einvoice-ts/parser';

const ubl = readUbl(parse(xml)); // an OIOUBL 2.02 invoice
ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01', which the Peppol model has no place for
ubl.accountingSupplierParty?.party?.postalAddress?.buildingNumber; // '11'
```

A property is a list exactly where UBL 2.1 lets the element repeat. Amounts, quantities, measures,
identifiers, codes and binary objects are `{ value, ...attributes }`, and every other element is
its text. The attributes include those the Peppol syntax does not declare on an element the model
holds: `parse()` reports them and keeps them in `droppedAttributes`, so OIOUBL's
`schemeID="DK:SE"` on the seller's VAT number is in the view. The `Ubl*` types are generated from the OASIS UBL 2.1 schemas, one per complex type
(`AddressType` is `UblAddress`). The view judges nothing: `ok` is still the Peppol verdict. See
[OIOUBL and other UBL documents](../../docs/recipes/oioubl.md).

The same subpath exports `UblParseResult`, what `parse()` of `@einvoice-ts/parser/oioubl` returns,
and `childrenOf()`, the UBL 2.1 grammar the view and the parser's UBL 2.1 structure step follow
(each type's children in schema order, how often each occurs, the XSD type of a leaf's value and
its attributes). `childrenOf()` is exported because the parser calls it, and the packages import
each other only through their exports; the shape of what it returns serves those two readers. The
grammar and the `Ubl*` types come from one run of one generator over the pinned schemas.

## License

MIT. Some generated files reproduce specification text from OpenPeppol, CEN (EUPL-1.2) and OASIS; see
[NOTICE](./NOTICE).
