<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/UNCL1001-cn.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Credit note type code (UNCL1001 subset)

`UNCL1001-cn`, version D.16B, published by UN/CEFACT: 5 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-cn/).

```ts
import { CREDIT_NOTE_TYPE_CODES, creditNoteTypeCodeList, isCreditNoteTypeCode } from '@einvoice-ts/core/codelists/credit-note-type';
```

`CREDIT_NOTE_TYPE_CODES` holds the codes, `CreditNoteTypeCode` is their union type, `isCreditNoteTypeCode()`
narrows a string to it and `creditNoteTypeCodeList` is the list as data. `@einvoice-ts/core/codelists` and
`einvoice-ts/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `81` | Credit note related to goods or services |
| `83` | Credit note related to financial adjustments |
| `381` | Credit note |
| `396` | Factored credit note |
| `532` | Forwarder's credit note |

:::
