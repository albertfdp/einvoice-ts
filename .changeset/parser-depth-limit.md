---
'@albertfdp/parser': patch
'@albertfdp/einvoice': patch
---

`parse()`, `parseInvoice()`, `parseCreditNote()` and `validateXml()` reject a document whose
elements nest deeper than 1,000 levels with an `XmlSyntaxError` that points at the start tag past
the limit. Before, about 20,000 nested elements made the XML parser overflow the call stack, and a
`RangeError` escaped instead of one of the documented errors.
