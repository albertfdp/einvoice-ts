---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`parse()` reports an attribute named like a member of every JavaScript object, such as
`constructor` or `toString`, as `EINV-XML-UNKNOWN-ATTRIBUTE`, as it does any other attribute the
Peppol syntax does not have. It used to throw a `TypeError`.

`PEPPOL-EN16931-R008` reads the XPath of an element or attribute in another namespace
(`Q{uri}name`) without splitting it inside the URI, so the time it takes no longer depends on what
the URI holds. It also names such an element correctly in `data.element` when the URI itself
contains `Q{`.
