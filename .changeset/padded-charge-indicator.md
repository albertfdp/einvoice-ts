---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`createInvoice()` and `createCreditNote()` now read a charge indicator as the Schematron reads
the `xs:boolean`: spaces, tabs, carriage returns and line feeds around `true` or `1` no longer
change it into an allowance. A line or document charge written `' true '` now raises the line net
amount and the totals instead of lowering them, so the built document no longer fails BR-CO-11,
BR-CO-12, BR-<category>-08 and PEPPOL-EN16931-R120.
