<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/UNCL5305.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Duty or tax or fee category code (Subset of UNCL5305)

`UNCL5305`, version D.16B, published by UN/CEFACT: 10 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/).

```ts
import { isTaxCategoryCode, TAX_CATEGORY_CODES, taxCategoryCodeList } from '@albertfdp/core/codelists/tax-category';
```

`TAX_CATEGORY_CODES` holds the codes, `TaxCategoryCode` is their union type, `isTaxCategoryCode()`
narrows a string to it and `taxCategoryCodeList` is the list as data. `@albertfdp/core/codelists` and
`@albertfdp/einvoice/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `AE` | Vat Reverse Charge |
| `E` | Exempt from Tax |
| `S` | Standard rate |
| `Z` | Zero rated goods |
| `G` | Free export item, VAT not charged |
| `O` | Services outside scope of tax |
| `K` | VAT exempt for EEA intra-community supply of goods and services |
| `L` | Canary Islands general indirect tax |
| `M` | Tax for production, services and importation in Ceuta and Melilla |
| `B` | Transferred (VAT), In Italy |

:::
