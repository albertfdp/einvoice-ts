---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

`validateXml()` rejects an invalid country code inside an element the Peppol syntax forbids, as the
official validator does. A seller `cac:RegistrationAddress` (`UBL-CR-185`, a warning) or an
`ext:UBLExtensions` that holds a `cac:Country/cbc:IdentificationCode` outside the code list now
gets a fatal `BR-CL-14` at that code's XPath, where `validateXml()` used to return `ok: true`.

`parse()` returns `dropped`: every element the model has no place for, with its content, as
`DroppedRoot` records from `@einvoice-ts/core`. `validate()` takes it as `ValidateOptions.dropped`,
next to `diagnostics`, so pass both after `parse()`. A rule selects that content with
`DocumentView.match()`, which takes a Schematron context such as
`'cac:Country/cbc:IdentificationCode'` and returns the elements the model holds, then the dropped
ones in the model's shape, each dropped one with a path that starts with its XPath.
