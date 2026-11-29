---
'einvoice-ts': patch
'@einvoice-ts/core': patch
'@einvoice-ts/parser': patch
'@einvoice-ts/serializer': patch
'@einvoice-ts/validator': patch
---

`@einvoice-ts/parser` now matches `cbc:DocumentTypeCode`, `cbc:ChargeIndicator` and the
`cac:AllowanceCharge` of a `cac:Price` by qualified name, as the Schematron does. A child of the
same local name in another namespace no longer decides these rules:

- `UBL-CR-665`, `UBL-CR-666` and `UBL-CR-673`, which depend on whether a document reference is
  an invoiced object (`130`);
- `UBL-SR-30` and `UBL-SR-31`, which depend on the charge indicator;
- `UBL-DT-01`, which does not check the amounts of a price with an allowance.

The verdict of such a document is unchanged, because the element in another namespace is already
fatal through `EINV-XML-UNKNOWN-ELEMENT`.
