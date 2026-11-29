<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/MimeCode.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Mime code (subset of IANA code list)

`MimeCode`, version 1.0, published by IANA: 6 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/MimeCode/).

```ts
import { isMimeCode, MIME_CODES, mimeCodeList } from '@einvoice-ts/core/codelists/mime';
```

`MIME_CODES` holds the codes, `MimeCode` is their union type, `isMimeCode()`
narrows a string to it and `mimeCodeList` is the list as data. `@einvoice-ts/core/codelists` and
`einvoice-ts/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `application/pdf` | application/pdf |
| `application/vnd.oasis.opendocument.spreadsheet` | application/vnd.oasis.opendocument.spreadsheet |
| `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | application/vnd.openxmlformats-officedocument.spreadsheetml.sheet |
| `image/jpeg` | image/jpeg |
| `image/png` | image/png |
| `text/csv` | text/csv |

:::
