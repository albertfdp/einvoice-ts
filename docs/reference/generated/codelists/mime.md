<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/MimeCode.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Mime code (subset of IANA code list)

`MimeCode`, version 1.0, published by IANA: 6 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/).

```ts
import { isMimeCode, MIME_CODES, mimeCodeList } from '@albertfdp/core/codelists/mime';
```

`MIME_CODES` holds the codes, `MimeCode` is their union type, `isMimeCode()`
narrows a string to it and `mimeCodeList` is the list as data. `@albertfdp/core/codelists` and
`@albertfdp/einvoice/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `text/csv` | text/csv |
| `application/pdf` | application/pdf |
| `image/png` | image/png |
| `image/jpeg` | image/jpeg |
| `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | application/vnd.openxmlformats-officedocument.spreadsheetml.sheet |
| `application/vnd.oasis.opendocument.spreadsheet` | application/vnd.oasis.opendocument.spreadsheet |

:::
