---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`@einvoice-ts/parser` now matches model attributes and UBL attribute rules only in no namespace.
For example, `x:schemeName` with `xmlns:x="urn:x"` on a note reports `EINV-XML-UNKNOWN-ATTRIBUTE`
at `/ubl:Invoice/cbc:Note[1]/@Q{urn:x}schemeName`. It no longer triggers `UBL-DT-08`.
The XPath uses `@Q{uri}local` for namespaced attributes, including `xml:lang`, and keeps `@local`
for unqualified ones.
