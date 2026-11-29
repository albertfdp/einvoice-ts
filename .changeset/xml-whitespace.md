---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`parse()` counts only space, tab, carriage return and line feed as whitespace, as XPath's
`normalize-space()` does. An element whose text is only `U+00A0`, `U+FEFF` or another Unicode space
is no longer reported as `EINV-XML-EMPTY`, so `validateXml()` no longer reports a
`PEPPOL-EN16931-R008` that the Schematron does not. The same text inside an aggregate is now
`EINV-XML-MIXED-CONTENT`.
