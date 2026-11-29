---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`PEPPOL-EN16931-R008` now reports an empty element inside an element the parser dropped at the
element's own XPath, as the Schematron does. Its `xpath` and `contextXPath` name the element:
an empty `cbc:DescriptionCode` in a third `cac:InvoicePeriod` is at
`/ubl:Invoice/cac:InvoicePeriod[3]/cbc:DescriptionCode`, not at the first period, and an empty
element the schema does not know is at its own XPath, not at the document element. Its `path`
stays the model path the element would have had, and `data.xpath` is unchanged. The verdict is
unchanged too.
