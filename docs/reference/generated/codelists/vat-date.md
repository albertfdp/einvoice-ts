<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/UNCL2005.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# VAT date code (UNCL2005 subset)

`UNCL2005`, version D.16B, published by UN/CEFACT: 3 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL2005/).

```ts
import { isVatDateCode, VAT_DATE_CODES, vatDateCodeList } from '@einvoice-ts/core/codelists/vat-date';
```

`VAT_DATE_CODES` holds the codes, `VatDateCode` is their union type, `isVatDateCode()`
narrows a string to it and `vatDateCodeList` is the list as data. `@einvoice-ts/core/codelists` and
`einvoice-ts/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `3` | Invoice document issue date time |
| `35` | Delivery date/time, actual |
| `432` | Paid to date |

:::
