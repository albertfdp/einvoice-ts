---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

`einvoice-ts/oioubl` validates a Danish OIOUBL 2.1 invoice or credit note as the official pipeline
does: valid UBL 2.1 first, then the OIOUBL 2.1 Schematron of the Danish Business Authority
(release 1.17.2), with no EN 16931 or Peppol BIS rule. A valid OIOUBL 2.1 document is `ok`, where
`validateXml()` rejects it under the Peppol rules.

```ts
import { parse, validate } from 'einvoice-ts/oioubl';

const result = validate(xml);
result.ok; // the official verdict
result.issues[0]; // { id: 'F-INV133', severity: 'fatal', xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]', ... }
parse(xml); // { document, issues, ok }: the document read as UBL 2.1, as plain data
```

Each rule issue has its official id (`W-` rules are warnings), its message with the values filled
in, the XPath the official stylesheet reports and the line and column. The UBL 2.1 check reports
under the library's `EINV-XML-*` and `EINV-XSD-LEXICAL` ids, and a rule the official run cannot
evaluate is a fatal `EINV-RULE-ERROR`. Both entry points use the library's `Issue` and throw its
`XmlSyntaxError` (also for XML that is not namespace-well-formed) and `UnsupportedDocumentError`.
Values of megabytes, such as an embedded attachment, are checked in time in proportion to their
length.

The building blocks are subpaths too: `@einvoice-ts/parser/oioubl` (`parse()`, the UBL 2.1
structure step), `@einvoice-ts/validator/oioubl` (`validateParsed()`, `OIOUBL_RULESET`), and in
`@einvoice-ts/core/ubl` `UblParseResult` and the UBL 2.1 grammar the parser reads
(`childrenOf()`). The root `einvoice-ts` and `validateXml()` do not change.
