---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

`parse()` keeps the attributes the Peppol model has no place for, and `readUbl()` reads them. On
an element the model holds, every attribute in no namespace that the Peppol syntax does not
declare there is in the new `droppedAttributes` of the parse result, a `DroppedAttribute` with the
model path of its element and the XPath its diagnostic reports. `readUbl()` puts each one back on
its leaf where UBL 2.1 gives the leaf's term that attribute, so OIOUBL's `schemeID="DK:SE"` on the
seller's VAT number is in the view:

```ts
import { parse } from 'einvoice-ts';
import { readUbl } from 'einvoice-ts/ubl';

readUbl(parse(xml)).accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId;
// { value: 'DK16356706', schemeId: 'DK:SE' }
```

`UblSource` takes the list as an optional `droppedAttributes`. The diagnostics, the model types,
`ok` and `validate()` do not change; the validator does not read the list.
