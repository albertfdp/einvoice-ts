---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`parse()` reads only an unprefixed attribute as the UBL one, because UBL attributes are in no
namespace. It used to match by local name, so **parsed values and validation results can change for
a document with a prefixed attribute** that shares its local name with a UBL attribute:

- `currencyID="EUR" x:currencyID="USD"` is now read as `EUR`, where the later attribute used to win.
- An amount with only `x:currencyID="EUR"` now has no currency, so `validateXml()` can reject a
  document it used to accept, as the official Schematron does.
- `x:schemeName="s"` no longer reports `UBL-DT-08`, nor any other rule that forbids or counts an
  attribute.

An attribute with an undeclared prefix (`zz:currencyID`) or the `xml` prefix is not the UBL
attribute either. All of them are reported as `EINV-XML-UNKNOWN-ATTRIBUTE`, a warning. `xsi:`
attributes are still ignored.

A diagnostic now names an attribute in a namespace by the EQName in its `xpath`, its
`data.attribute` and its message, as the Schematron's SVRL does: `.../cbc:Note[1]/@Q{urn:x}foo`,
which was `@x:foo`. `xml:lang` is still `@xml:lang`. An undeclared prefix has no namespace, so the
attribute keeps its name as written, `@zz:foo`, and `droppedAttributes` and the `attributes` of a
dropped element now hold it as `zz:foo`, where they had `foo`.
