# @einvoice-ts/parser

Namespace-aware, schema-driven UBL XML parser for Peppol BIS Billing 3.0 documents: XML in,
`Unchecked*` model plus structural diagnostics out. Depends on `@einvoice-ts/core` and
`@rgrove/parse-xml` (the only third-party runtime dependency in the monorepo).

Part of [einvoice-ts](../../README.md). To parse and validate in one call, use `validateXml()` from
[`einvoice-ts`](../einvoice). Guide: [parsing, validating and
serializing](../../docs/guide/read-validate-write.md).

## Install

```sh
pnpm add @einvoice-ts/parser
```

## Parsing

```ts
import { parse, parseCreditNote, parseInvoice } from '@einvoice-ts/parser';

const { diagnostics, document, ok } = parse(xml);

document.kind; // 'Invoice' | 'CreditNote'
ok; // no diagnostic is fatal
```

`parse()` reads the document element to decide which kind it is; `parseInvoice()` and
`parseCreditNote()` narrow the result and throw a `DocumentKindError` when the document is the
other one. The model is always returned, however wrong the document is, so that one parse plus one
validation report every problem at once.

What the model has no place for is returned next to it. `dropped` holds every element the Peppol
syntax does not use there, with its content, for `validate()` to check as the Schematron does.
`droppedAttributes` holds every attribute in no namespace it does not declare on an element the
model holds, such as OIOUBL's `schemeID="DK:SE"` on `cbc:CompanyID`, with the model path of that
element; the validator does not read it. `readUbl()` from `@einvoice-ts/core/ubl` reads the
document whole from all three.

Three things are thrown rather than reported, because they are about the call and not about the
document's contents:

| Error                      | When                                                               |
| -------------------------- | ------------------------------------------------------------------ |
| `XmlSyntaxError`           | the text is not well-formed XML, or nests deeper than 1,000 levels |
| `UnsupportedDocumentError` | the document element is neither a UBL Invoice nor a UBL CreditNote |
| `DocumentKindError`        | `parseInvoice()` was given a credit note, or the other way round   |

Documents are matched on namespace **URIs**, never on prefixes: a document that writes `n1:` for
the aggregate namespace and makes `Invoice-2` the default parses into exactly the same model as one
that writes `cac:`. A byte order mark is accepted and does not shift the reported positions. No
document type declaration is ever expanded: `@rgrove/parse-xml` discards it and a reference to an
entity it defines is a syntax error, so an XXE payload never reaches the file system.

Elements may nest at most 1,000 levels deep, the document element being the first and an empty
element counting at its own level. A UBL invoice nests fewer than 20. A deeper document is an
`XmlSyntaxError` pointing at the start tag that goes past the limit: `@rgrove/parse-xml`, which
recurses once per element, stops there before it could overflow the call stack. Hostile input
therefore never escapes `parse()` as a `RangeError`.

## Structural diagnostics

Every diagnostic is an `Issue` of `@einvoice-ts/core` with `source: 'structure'` and carries the
model `path`, the `pathString`, the `xpath` and the `location` (`offset`, 1-based `line` and
`column`) of what it is about. The `xpath` writes the document element as `ubl:Invoice` or
`ubl:CreditNote`, and the UBL component namespaces with the `cac`, `cbc` and `ext` prefixes,
whatever prefixes the document uses. Any other element is written as the EQName `Q{uri}local`,
as the Schematron's SVRL writes it, so `<cbc:Note xmlns:cbc="urn:x"/>` is
`/ubl:Invoice/Q{urn:x}Note` and never the XPath of a real `cbc:Note`. That includes an element
in no namespace (`Q{}Note`) and one that forgets its prefix in a document whose default namespace
is the invoice namespace (`Q{urn:oasis:names:specification:ubl:schema:xsd:Invoice-2}Note`).

UBL attributes are in no namespace, so only an unprefixed attribute is read as one, and a prefixed
one is reported as `EINV-XML-UNKNOWN-ATTRIBUTE` whatever its local name. In the `xpath` an
attribute in a namespace is an EQName too, `cbc:Note[1]/@Q{urn:x}schemeName`, except that `xml:lang`
stays `@xml:lang`. An attribute whose prefix the document does not declare has no namespace to
name, so it keeps the prefix: `@zz:schemeName`. `xsi:` attributes are not reported.

The EN 16931 UBL syntax rules that only the XML can show are reported under their own ids, with
the specification's wording and severity, from the tables generated out of the Schematron:

| Family            | What it is about                                          |
| ----------------- | --------------------------------------------------------- |
| `UBL-CR-001..682` | an element or an attribute the Peppol subset does not use |
| `UBL-SR-01..55`   | an element that appears more often than it may            |
| `UBL-DT-08..28`   | an attribute forbidden wherever it appears                |

What no rule covers is reported under this library's own codes:

| Code                         | Severity | When                                                  |
| ---------------------------- | -------- | ----------------------------------------------------- |
| `EINV-XML-UNKNOWN-ELEMENT`   | fatal    | an element the syntax does not know and no rule names |
| `EINV-XML-UNKNOWN-ATTRIBUTE` | warning  | likewise for an attribute; its value is in `data`     |
| `EINV-XML-CARDINALITY`       | fatal    | too many of an element no `UBL-SR` rule caps          |
| `EINV-XML-ORDER`             | fatal    | a sibling out of the XSD sequence                     |
| `EINV-XML-MIXED-CONTENT`     | fatal    | text inside an aggregate                              |
| `EINV-XML-EMPTY`             | warning  | an element with no children and no text (`R008`)      |

```ts
import { parseInvoice } from '@einvoice-ts/parser';

const { diagnostics } = parseInvoice(xml);

for (const issue of diagnostics) {
  console.error(`${issue.id} at ${issue.xpath} (line ${issue.location?.line}): ${issue.message}`);
}
```

Leaf text is kept **verbatim** - no trimming, no collapsing - because the rules apply
`normalize-space()` exactly where the Schematron does. An element that carries nothing becomes the
empty string and an `EINV-XML-EMPTY` warning, which the validator unions with its own model walk
for `PEPPOL-EN16931-R008`.

## `@einvoice-ts/parser/oioubl`

`parse(xml)` from `@einvoice-ts/parser/oioubl` reads a document as UBL 2.1, as the OIOUBL 2.1
profile of `einvoice-ts/oioubl` reads it. The UBL 2.1 structure step checks the document's tree
against the grammar of `@einvoice-ts/core/ubl`, which is generated from the pinned OASIS schemas,
and reads it into the UBL 2.1 view in the same walk. It reports what the schemas reject, as
xmllint rejects it on the same schemas, under the library's own ids: `EINV-XML-UNKNOWN-ELEMENT`,
`EINV-XML-ORDER`, `EINV-XML-CARDINALITY` (past the one occurrence UBL 2.1 allows, or a required
element or attribute missing), `EINV-XML-UNKNOWN-ATTRIBUTE`, `EINV-XML-MIXED-CONTENT` and
`EINV-XSD-LEXICAL`. It reports no Peppol BIS diagnostic, and every element UBL 2.1 defines is in
the view. Each issue's `xpath` is written as the OIOUBL Schematron writes a location
(`/Invoice[1]/cac:InvoiceLine[2]/cbc:ID[1]`). XML that is not namespace-well-formed (an undeclared
prefix, a prefix declared empty, a colon in a processing instruction's target) throws
`XmlSyntaxError`, as the official pipeline cannot read it.

An extension's content is read as the schema's lax processing reads it: an element the grammar
declares is checked wherever it stands in the content, an element with an `xsi:type` is checked as
the type it names when the grammar has that type or it is a built-in type of XML Schema, and any
other element is passed through to its children. Every built-in type is checked as xmllint checks
it: the numbers (the integer types within their bounds, `decimal`, `float`, `double`), the dates,
times and durations (`date`, `time`, `dateTime`, `duration`, the `g` types), `boolean`,
`base64Binary`, `hexBinary`, `anyURI`, `language`, the names and their lists (`Name`, `NCName`,
`NMTOKEN`, `ID`, `IDREF`, with the name characters of XML 1.0's fourth edition) and `QName`, whose
prefix must be declared. As in xmllint, `ENTITY` and `NOTATION` take no value there and `ENTITIES`
only an empty list, an `ID` need not be unique and an `IDREF` need not match one, and the string
types take any text.

Three things are not checked: what the signature schemas UBL 2.1 imports declare
(`sig:UBLDocumentSignatures`, `sac:SignatureInformation`, `ds:Signature`, XAdES), with its content;
an element whose `xsi:type` names a type of the schemas that the grammar lacks (a data type such as
`udt:AmountType`, a signature type, a type of the common libraries that no invoice uses), with its
content; and a `cac:` or `cbc:` element of the common libraries that no invoice or credit note
holds, beyond its children.

Two kinds of document are read differently from the official pipeline, by the XML reader the Peppol
entry shares. An `xml:space` attribute with a value other than `default` or `preserve` throws
`XmlSyntaxError`, while the official pipeline reads the document. A name with a character that only
XML 1.0's fifth edition allows in names, such as U+2160 in `<x:aⅠ/>`, is read, as xmllint reads it,
while the XML parser of the official Schematron step reads names by the fourth edition and refuses
the document.

The result is plain data, which JSON and structured cloning keep whole. The tree it was read from
travels with it, out of sight, for `validateParsed()` of `@einvoice-ts/validator/oioubl`.

```ts
import { parse } from '@einvoice-ts/parser/oioubl';

const { document, issues, ok } = parse(xml);
JSON.stringify(parse(xml)); // the view and the issues
```

## Also exported

The structural tables generated from the Schematron - `UBL_CR_TABLE`, `UBL_CR_ATTRIBUTE_TABLE`,
`UBL_SR_TABLE`, `UBL_DT_ATTRIBUTE_TABLE`, `UBL_RULE_TABLE`, `UBL_SR_BESPOKE_IDS` and
`UBL_DT_BESPOKE_IDS` - so that a rule-coverage report can tell which `UBL-*` rule is answered
where. Everything else (the namespace stack, the locator, the table matchers) is an implementation
detail of the walk and is not part of the public surface.

## License

MIT. Some generated files reproduce specification text from OpenPeppol, CEN (EUPL-1.2) and OASIS; see
[NOTICE](./NOTICE).
