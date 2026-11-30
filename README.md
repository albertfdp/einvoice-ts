# einvoice-ts

[![npm](https://img.shields.io/npm/v/einvoice-ts)](https://www.npmjs.com/package/einvoice-ts)
[![CI](https://github.com/albertfdp/einvoice-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/albertfdp/einvoice-ts/actions/workflows/ci.yml)
![Peppol BIS Billing 3.0.22](https://img.shields.io/badge/Peppol_BIS_Billing-3.0.22-2f6fb3)
![License MIT](https://img.shields.io/badge/license-MIT-555)

Build, read and validate Peppol e-invoices in TypeScript.

einvoice-ts handles UBL invoices and credit notes in the format of
[Peppol BIS Billing 3.0](https://docs.peppol.eu/poacc/billing/3.0/), the Peppol profile of the
European standard EN 16931. It runs the official validation rules in TypeScript, so you need no
Java, XSLT or Schematron engine. The same code runs in Node.js, Bun, Deno and the browser.

**[Documentation](https://albertfdp.github.io/einvoice-ts/)** ·
**[Live demo](https://albertfdp.github.io/einvoice-ts/demo/)** ·
[Rule index](https://albertfdp.github.io/einvoice-ts/reference/generated/rules-index)

## Install

```sh
npm install einvoice-ts
```

It needs Node.js 22.12 or later, Bun, Deno, or a bundler for the browser. The packages are ES
modules only.

## Build, write and validate an invoice

```ts
import { createInvoice, serialize, validateXml } from 'einvoice-ts';

const invoice = createInvoice({
  id: 'INV-1',
  issueDate: '2026-11-13',
  dueDate: '2026-12-01',
  invoiceTypeCode: '380',
  documentCurrencyCode: 'EUR',
  buyerReference: 'PO-4711',
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0088', value: '7300010000001' },
      postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
      partyTaxScheme: [{ companyId: 'GB1232434' }],
      partyLegalEntity: { registrationName: 'Seller Ltd' },
    },
  },
  accountingCustomerParty: {
    party: {
      endpointId: { schemeId: '0002', value: '4598375937' },
      postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
      partyLegalEntity: { registrationName: 'Buyer AB' },
    },
  },
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { value: 7, unitCode: 'DAY' },
      item: { name: 'Consulting', classifiedTaxCategory: { id: 'S', percent: 25 } },
      price: { priceAmount: 400 },
    },
  ],
});

invoice.legalMonetaryTotal.payableAmount; // { currencyId: 'EUR', value: '3500.00' }

const xml = serialize(invoice); // UBL 2.1 XML
const result = validateXml(xml); // EN 16931 and Peppol rules
for (const issue of result.fatal) console.error(issue.id, issue.xpath, issue.message);
```

`createInvoice()` adds the Peppol identifiers and computes the line amounts, the VAT breakdown and
the totals. It does not check the rules. Only `validate()` and `validateXml()` do that.

To check an invoice you received, pass its XML to `validateXml()`. Each issue carries the official
rule id, its message, the XPath of the element and a link to the rule on docs.peppol.eu.
[Your first invoice](https://albertfdp.github.io/einvoice-ts/guide/first-invoice) explains every
field of the example.

## What it checks

`validateXml()` always runs the EN 16931 rules. It adds the Peppol rules when the document declares
Peppol BIS Billing 3.0. Two more rulesets are built in. `dkRuleset` holds the Danish national rules
and runs only when you list it. `esFaceRuleset` holds CIUS-ES-FACE, for invoices to Spanish public
administrations, and runs when the document declares it. You can also write your own rules, and
disable or soften the built-in ones. See
[Rulesets and extensions](https://albertfdp.github.io/einvoice-ts/guide/rulesets).

The rules are ports of the official Schematron, with its rule ids, messages and severities. On each
pull request that changes code, and every night, CI runs the official XSDs and Schematron next to the
library over the official test documents and compares the results. The
[rule index](https://albertfdp.github.io/einvoice-ts/reference/generated/rules-index) shows, for each
rule, how many official tests exercise it and whether the two agree. The
[FAQ](https://albertfdp.github.io/einvoice-ts/reference/faq) lists the known differences.

einvoice-ts does not send invoices over the Peppol network, which is the job of an access point. It
does not render PDFs either.

## Packages

Most projects install `einvoice-ts`, which re-exports the other four. Each of them is also published
on its own.

| Package                                          | Contents                                                  |
| ------------------------------------------------ | --------------------------------------------------------- |
| [`einvoice-ts`](packages/einvoice)               | All of the below, plus `validateXml()`                    |
| [`@einvoice-ts/core`](packages/core)             | Model types, `createInvoice()`, `Decimal`, code lists     |
| [`@einvoice-ts/parser`](packages/parser)         | `parse()`: UBL XML to the model, with structural problems |
| [`@einvoice-ts/serializer`](packages/serializer) | `serialize()`: the model to UBL XML                       |
| [`@einvoice-ts/validator`](packages/validator)   | `validate()`, the built-in rulesets and the extension API |

## Status

The packages are pre-1.0. A minor release, such as 0.4 to 0.5, may change the API or make
validation stricter. A patch release only fixes bugs. All five packages are released together with
the same version, and the [changelog](packages/einvoice/CHANGELOG.md) lists every release.

This release implements Peppol BIS Billing 3.0.22 and CIUS-ES-FACE 1.0.0. The national rule packs of
the Peppol release other than the Danish one are not implemented yet. See
[Specification versions](https://albertfdp.github.io/einvoice-ts/reference/spec-versions) and the
[open issues](https://github.com/albertfdp/einvoice-ts/issues).

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the setup, the
tests and the release process. To get a working checkout with Node 24 and pnpm:

```sh
pnpm install      # dependencies and git hooks
pnpm spec:fetch   # the pinned specification files, and the tables generated from them
pnpm test
pnpm demo         # the demo app, on http://localhost:5173
```

To report a vulnerability, follow [SECURITY.md](SECURITY.md).

## License

The code is [MIT](LICENSE) licensed. Parts of it are generated from the Peppol, CEN and OASIS
specifications, which this repository does not include. [NOTICE](NOTICE) lists each source and its
licence, and [spec/README.md](spec/README.md) lists the pinned versions.

Peppol is a trademark of OpenPeppol AISBL. This project is not affiliated with or endorsed by
OpenPeppol AISBL, CEN or OASIS.
