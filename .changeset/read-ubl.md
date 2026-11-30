---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

`readUbl()` reads a parsed document, typed as UBL 2.1. It is in the new
`einvoice-ts/ubl` and `@einvoice-ts/core/ubl` subpaths. It puts each element `parse()` dropped
back on the element it belongs to, so that a document in another UBL customization, such as a
Danish OIOUBL 2.0x invoice, can be read whole:

```ts
import { parse } from 'einvoice-ts';
import { readUbl } from 'einvoice-ts/ubl';

const ubl = readUbl(parse(xml));
ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01', which parse() drops under UBL-CR-412
```

A property is a list exactly where UBL 2.1 lets the element repeat. Amounts, quantities, measures,
identifiers, codes and binary objects are `{ value, ...attributes }`, and every other element is
its text. On an element the Peppol model holds, only the attributes the Peppol syntax declares are
kept, so OIOUBL's `schemeID="DK:SE"` on the seller's VAT number is reported by `parse()` and not
kept. The `Ubl*` types are generated from the pinned OASIS UBL 2.1 schemas. `parse()` and
`validate()` do not change, and `ok` is still the Peppol verdict.
