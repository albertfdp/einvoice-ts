---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`@einvoice-ts/parser` now matches a supplier tax scheme and its id by qualified name, as the
Schematron does, when it counts `UBL-SR-12` and `UBL-SR-13`. A `cbc:TaxScheme` or other
wrong-namespace wrapper no longer counts as a tax scheme. A tax scheme whose id is in another
namespace no longer counts as VAT. Such a document no longer reports a false `UBL-SR-12`, and
reports `UBL-SR-13` where the Schematron does. Its verdict is unchanged, because the
wrong-namespace element is already fatal through `EINV-XML-UNKNOWN-ELEMENT`.
