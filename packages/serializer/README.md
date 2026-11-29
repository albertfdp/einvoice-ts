# @einvoice-ts/serializer

Deterministic, schema-ordered UBL XML serializer for Peppol BIS Billing 3.0 documents: model in,
XML out. Depends only on `@einvoice-ts/core`.

Part of [einvoice-ts](../../README.md). Guide: [your first
invoice](../../docs/guide/first-invoice.md).

## Install

```sh
pnpm add @einvoice-ts/serializer
```

## Usage

```ts
import { serialize } from '@einvoice-ts/serializer';

const xml = serialize(invoice);
// <?xml version="1.0" encoding="UTF-8"?>
// <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
//          xmlns:cac="..." xmlns:cbc="...">
//   <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#...</cbc:CustomizationID>
//   ...
// </Invoice>

serialize(invoice, { declaration: false, indent: false }); // one line, no prolog
serialize(creditNote, { indent: '\t' }); // tab-indented
```

`serialize()` accepts any document of the model - canonical (`Invoice`, `CreditNote`) or unchecked
(the parser's output) - and returns a string.

| Option        | Type                        | Default | Meaning                                               |
| ------------- | --------------------------- | ------- | ----------------------------------------------------- |
| `declaration` | `boolean`                   | `true`  | Write `<?xml version="1.0" encoding="UTF-8"?>` first  |
| `indent`      | `false \| number \| string` | `2`     | Spaces per level, the indent string, or no whitespace |

## What it guarantees

- **Deterministic.** Elements and attributes are written in the order of the Peppol BIS Billing 3.0
  syntax, taken from the runtime schema in `@einvoice-ts/core` - never in the order of the object's
  keys. Two equal documents always produce byte-identical XML.
- **XSD-valid.** The output of the package's fixtures and of every official Peppol example
  validates against the OASIS UBL 2.1 schemas (checked in the test suite with `xmllint-wasm`).
- **Faithful.** Absent (`undefined`, `null`) values are skipped, empty aggregates are written as
  empty elements, and text is kept verbatim apart from `&`, `<`, `>` and the carriage return -
  which a parser would otherwise rewrite as a newline (attribute values additionally escape `"`,
  tab and newline). The root carries exactly three namespace declarations; `UBLVersionID` and
  `UBLExtensions` are never written.
- **Nothing else.** No defaults, no computed totals, no reformatting of decimals - run the document
  through `createInvoice()` / `createCreditNote()` from `@einvoice-ts/core` for that. A value that is
  not a string where the schema expects one - a number, a `Decimal`, a `Date`, or an object with
  neither a `value` nor a known attribute - throws a `TypeError` naming the XPath of the element,
  rather than being written as an empty element.

## License

MIT. Some generated files reproduce specification text from OpenPeppol, CEN (EUPL-1.2) and OASIS; see
[NOTICE](./NOTICE).
