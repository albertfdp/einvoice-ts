---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`@einvoice-ts/parser` now depends on `@rgrove/parse-xml` 5.2.0 (was 5.0.0) and lets it enforce
the 1,000-level nesting limit as it reads. The limit, the error class (`XmlSyntaxError`) and the
reported position are unchanged; the error message now uses `@rgrove/parse-xml`'s wording. A
document whose document type declaration holds `]>` inside a quoted entity value is no longer
rejected as too deep.

Parsing is also stricter about malformed XML. An `XmlSyntaxError` is now thrown for an XML
declaration with a missing space or an empty `encoding` or `standalone` value, a document type
declaration with no space before its system identifier, and a malformed internal subset.
`@rgrove/parse-xml` 5.1.0 also closes a parser differential in where an internal subset ends
(GHSA-wq5m-2ff9-78fr).
