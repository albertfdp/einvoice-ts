---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`@einvoice-ts/parser` now writes an element below the document element that is not in the
`cac`, `cbc` or `ext` namespace as the EQName `Q{uri}local` in a diagnostic's `xpath`,
`data.element` and message, as the Schematron's SVRL does, whatever prefix the document gives it.
That includes an element in no namespace (`Q{}Note`) and an element in the invoice or credit note
namespace, such as a `Note` that forgets its `cbc:` prefix in a document whose default namespace
is the invoice namespace, which was `ubl:Note`.

Before, an element in another namespace kept the prefix the document wrote, so
`<cbc:Note xmlns:cbc="urn:x"/>` had the XPath of a real `cbc:Note`. `validateXml()` then located
its `PEPPOL-EN16931-R008` at the real `cbc:Note`, and `ParseResult.locate()` could not find it.
Now that element is `/ubl:Invoice/Q{urn:x}Note`, and `locate()` and `validateXml()` locate it at
its own start tag. `PEPPOL-EN16931-R008` names such an element the same way in `data.element`,
also when the namespace URI holds a `/`. The verdict of such a document is unchanged, because the
element is already fatal through `EINV-XML-UNKNOWN-ELEMENT`.

The message of `EINV-XML-UNKNOWN-ATTRIBUTE` now names the element that carries the attribute
(`Attribute made-up of cbc:ID`), where it repeated the attribute's name.
