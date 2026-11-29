<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/UNCL5305.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Duty or tax or fee category code (Subset of UNCL5305)

`UNCL5305`, version D.16B, published by UN/CEFACT: 10 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/).

```ts
import { isTaxCategoryCode, TAX_CATEGORY_CODES, taxCategoryCodeList } from '@einvoice-ts/core/codelists/tax-category';
```

`TAX_CATEGORY_CODES` holds the codes, `TaxCategoryCode` is their union type, `isTaxCategoryCode()`
narrows a string to it and `taxCategoryCodeList` is the list as data. `@einvoice-ts/core/codelists` and
`einvoice-ts/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `AE` | Vat Reverse Charge |
| `B` | Transferred (VAT), In Italy |
| `E` | Exempt from Tax |
| `G` | Free export item, VAT not charged |
| `K` | VAT exempt for EEA intra-community supply of goods and services |
| `L` | Canary Islands general indirect tax |
| `M` | Tax for production, services and importation in Ceuta and Melilla |
| `O` | Services outside scope of tax |
| `S` | Standard rate |
| `Z` | Zero rated goods |

:::
