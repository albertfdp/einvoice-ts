<!-- AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@f90a3914dde62b7ccb680e6442261fb5db79a8e5 (3.0.21) by scripts/codegen/generate-docs.ts — do not edit. -->
<!-- Source: structure/codelist/UNCL1001-inv.xml. -->
<!-- Licence: code lists of Peppol BIS Billing 3.0 (OpenPeppol AISBL); see NOTICE. -->

# Invoice type code (UNCL1001 subset)

`UNCL1001-inv`, version D.16B, published by UN/CEFACT: 27 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL1001-inv/).

```ts
import { INVOICE_TYPE_CODES, invoiceTypeCodeList, isInvoiceTypeCode } from '@albertfdp/core/codelists/invoice-type';
```

`INVOICE_TYPE_CODES` holds the codes, `InvoiceTypeCode` is their union type, `isInvoiceTypeCode()`
narrows a string to it and `invoiceTypeCodeList` is the list as data. `@albertfdp/core/codelists` and
`@albertfdp/einvoice/codelists` re-export them together with every other list.

::: v-pre

| Code | Name |
| --- | --- |
| `71` | Request for payment |
| `80` | Debit note related to goods or services |
| `82` | Metered services invoice |
| `84` | Debit note related to financial adjustments |
| `102` | Tax notification |
| `218` | Final payment request based on completion of work |
| `219` | Payment request for completed units |
| `326` | Partial invoice |
| `331` | Commercial invoice which includes a packing list |
| `380` | Commercial invoice |
| `382` | Commission note |
| `383` | Debit note |
| `384` | Corrected invoice |
| `386` | Prepayment invoice |
| `388` | Tax invoice |
| `389` | Self-billed invoice |
| `393` | Factored invoice |
| `395` | Consignment invoice |
| `553` | Forwarder's invoice discrepancy report |
| `575` | Insurer's invoice |
| `623` | Forwarder's invoice |
| `780` | Freight invoice |
| `817` | Claim notification |
| `870` | Consular invoice |
| `875` | Partial construction invoice |
| `876` | Partial final construction invoice |
| `877` | Final construction invoice |

:::
