# einvoice-ts

[![npm](https://img.shields.io/npm/v/@albertfdp/einvoice)](https://www.npmjs.com/package/@albertfdp/einvoice)
[![CI](https://github.com/albertfdp/einvoice-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/albertfdp/einvoice-ts/actions/workflows/ci.yml)
![Peppol BIS Billing 3.0.21](https://img.shields.io/badge/Peppol_BIS_Billing-3.0.21-2f6fb3)
![EN 16931 rules 1.3.15](https://img.shields.io/badge/EN_16931_rules-1.3.15-2f6fb3)
![ESM only](https://img.shields.io/badge/modules-ESM_only-555)
![License MIT](https://img.shields.io/badge/license-MIT-555)

Peppol BIS Billing 3.0 (EN 16931) UBL invoices and credit notes for TypeScript: parse UBL XML into a
typed model, build documents with computed totals, validate them against the EN 16931, Peppol and
Danish rules without a Schematron engine, and serialize them to UBL XML. ESM-only and isomorphic (no
Node.js APIs in the libraries), with one third-party runtime dependency (`@rgrove/parse-xml`, in the
parser).

**Documentation:** [albertfdp.github.io/einvoice-ts](https://albertfdp.github.io/einvoice-ts/), built from [`docs/`](docs/index.md): a [guide](docs/guide/index.md) to read in
order, [recipes](docs/recipes/parties.md) for each area of an invoice, the
[rule index](docs/reference/generated/rules-index.md) and other reference pages, and an API reference
generated with typedoc (`pnpm docs:dev` serves it locally).

## Quickstart

```ts
import { createInvoice, parse, serialize, validate } from '@albertfdp/einvoice';

const { document } = parse(xml); // UBL XML to model; structural problems go to `diagnostics`
const result = validate(document); // EN 16931 + Peppol, chosen by the customization id
if (!result.ok) console.error(result.fatal.map((issue) => `${issue.id}: ${issue.message}`));

const invoice = createInvoice(input); // an InvoiceInput: defaults applied, totals computed
const out = serialize(invoice); // model to UBL 2.1 XML
```

Only `validate()` and `validateXml()` check rules; the parser, the builder and the serializer never
do. [Your first invoice](docs/guide/first-invoice.md) builds a complete `input`.

## Packages

| Package                                        | Purpose                                                                                |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`@albertfdp/einvoice`](packages/einvoice)     | Umbrella: re-exports the four packages below and adds `validateXml()`                  |
| [`@albertfdp/core`](packages/core)             | Model types, `createInvoice()`, runtime schema, code lists, `Decimal`, `Issue`, errors |
| [`@albertfdp/parser`](packages/parser)         | UBL XML to model, with structural diagnostics                                          |
| [`@albertfdp/serializer`](packages/serializer) | Model to deterministic, schema-ordered UBL XML                                         |
| [`@albertfdp/validator`](packages/validator)   | Rule engine, the EN 16931, Peppol and Danish rulesets, and the extension API           |

All five are versioned and released together.

## Install

The packages are published to the npm registry:

```sh
pnpm add @albertfdp/einvoice   # or npm, yarn, bun, `deno add npm:@albertfdp/einvoice`
```

## Status and versioning

The packages are pre-1.0. They follow semver with the 0.x convention: a minor release (0.4 to 0.5)
may change the API or make validation stricter, and a patch release only fixes bugs. All five
packages are always released together with the same version. Known gaps are tracked as
[issues](https://github.com/albertfdp/einvoice-ts/issues), and every release is in the package
changelogs.

## Runtimes

| Runtime         | Support                                                                          |
| --------------- | -------------------------------------------------------------------------------- |
| Node.js ≥ 22.12 | Supported. CI runs the tests and a smoke test of the packed packages on Node 24. |
| Bun, Deno       | Supported by design (no Node.js APIs in the packages); not tested in CI.         |
| Browsers        | Supported by design through a bundler; not tested in CI.                         |

## What is validated

| Ruleset                | Rules                                                                | Default                                 |
| ---------------------- | -------------------------------------------------------------------- | --------------------------------------- |
| `en16931Ruleset`       | EN 16931 business and syntax rules (the Schematron in Peppol 3.0.21) | always                                  |
| `peppolRuleset`        | Peppol BIS Billing 3.0.21 rules                                      | when the document declares Peppol       |
| `dkRuleset`            | Danish national rules                                                | never: list it to use it                |
| `esFaceRuleset`        | CIUS-ES-FACE 1.0.0, for Spanish public administrations (FACe)        | when the document declares CIUS-ES-FACE |
| `esFaceLenientRuleset` | `esFaceRuleset` accepting a last DIR3 unit without its closing `\|`  | never: list it to use it                |

The official Peppol validator applies national rules by the supplier's country; this library runs
them only when you list them. The other national rule packs of the Peppol release are not implemented
yet. Invoices for Spanish public administrations are covered by CIUS-ES-FACE; see
[Non-Peppol EN 16931 invoices](docs/recipes/other-cius.md). See
[E-invoicing concepts](docs/guide/concepts.md) and the [FAQ](docs/reference/faq.md).

## Demo

`pnpm demo` starts the demo app in [`apps/demo`](apps/demo): an invoice form with live validation,
the UBL XML and a PDF preview, and an inspector for existing UBL files.

The documentation site and the demo link to each other. Locally, run `pnpm docs:dev` and `pnpm demo`
side by side, or `pnpm docs:preview` to build and serve the site as it is deployed, with the demo
under `demo/`.

## Development

Requires Node 24 (`.nvmrc`) and pnpm (selected from `packageManager`).

```sh
pnpm install          # also installs the git hooks
pnpm spec:fetch       # download the pinned specification artefacts
pnpm lint             # eslint + prettier --check
pnpm typecheck
pnpm test:coverage    # vitest, 100% per-file coverage thresholds
pnpm coverage:check   # fails when the coverage report is empty
pnpm build            # tsdown + publint + attw
pnpm test:docs        # run every documentation snippet
pnpm docs:build       # API reference and documentation site
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and releases, and [SECURITY.md](SECURITY.md)
for reporting vulnerabilities.

## Specification sources and licence

The code in this repository is [MIT](LICENSE) licensed. The specification artefacts it is generated
from are not included: `pnpm spec:fetch` downloads them from pinned commits into `spec/vendor/`, which
is never committed or published. They remain their owners': Peppol BIS Billing 3.0 belongs to
OpenPeppol AISBL and is used under its terms of use; the EN 16931 validation artefacts of CEN/TC 434
(`CEN-EN16931-UBL.sch`, embedded in the Peppol release, and the `ConnectingEurope/eInvoicing-EN16931`
test material) are licensed under the EUPL-1.2; the EN 16931-1 business terms are CEN's; and the
UBL 2.1 schemas are OASIS's, under the OASIS IPR Policy. The model types, runtime schema, code lists
and rule tables in this repository are generated from them, and the rule messages are reproduced
verbatim: [NOTICE](NOTICE) lists what comes from where, and every package ships it. See
[spec/README.md](spec/README.md) for the pins.

Peppol is a trademark of OpenPeppol AISBL. This project is not affiliated with or endorsed by
OpenPeppol AISBL, CEN or OASIS.
