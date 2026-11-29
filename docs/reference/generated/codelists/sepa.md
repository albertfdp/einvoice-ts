<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/SEPA.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# SEPA indicator

`SEPA`, version 1.0, published by OpenPEPPOL: 1 code. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/SEPA/).

```ts
import { isSepaCode, SEPA_CODES, sepaCodeList } from '@einvoice-ts/core/codelists/sepa';
```

`SEPA_CODES` holds the codes, `SepaCode` is their union type, `isSepaCode()`
narrows a string to it and `sepaCodeList` is the list as data. `@einvoice-ts/core/codelists` and
`einvoice-ts/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `SEPA` | SEPA unique bank assigned creditor identifier |

:::
