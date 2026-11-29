# @albertfdp/demo

A private single-page app that shows the einvoice-ts packages working together in the browser.
It is not published.

- **Create**: fill in a Peppol BIS Billing 3.0 invoice. As you type, the form runs
  `createInvoice()` (defaults and every total), `validate()` (EN 16931 + Peppol BIS 3, or the
  rulesets you choose) and
  `serialize()` (UBL XML). It renders the result as a PDF with [Forme](https://www.formepdf.com/)
  (Rust compiled to WASM) and [pdfcn](https://www.pdfcn.dev/) components. The vendored shadcn/ui and pdfcn
  files keep their MIT notices in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **Inspect**: drop, choose or paste a UBL invoice or credit note, or load the valid or broken
  sample, or send the Create tab's XML over. `parse()` maps it into the unchecked model, and
  `validateXml()` from `@albertfdp/einvoice` reports its structural diagnostics and rule issues as
  one list, for the rulesets its customization id calls for (EN 16931, plus Peppol for a Peppol
  document), or the rulesets you choose. You get a status per layer, the issue list, the parsed
  model with issue markers, the XML source with the offending lines highlighted, and the same PDF
  rendering.
- **Rules** (both tabs, one shared choice): Auto lets the customization id pick the rulesets and
  shows which it picked. Custom composes them in dependency order: EN 16931, Peppol, the Danish
  national rules (which need Peppol), and optionally a ruleset that hides the `UBL-CR` warnings.
- **PDF themes**: a selector next to either PDF preview switches between the professional, minimal
  and detailed themes. A theme sets the style tokens, the layout (page, header, section order and
  arrangement, table columns, footer), the content (which sections and fields print) and the
  labels.

```sh
pnpm install
pnpm demo        # dev server on http://localhost:5173
pnpm demo:build  # production build into apps/demo/dist
```

## How it is put together

| Path                                                       | What                                                                                                  |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `src/create/form-schema.ts`                                | zod schema for the form and a valid sample invoice                                                    |
| `src/create/to-invoice-input.ts`                           | form values to `InvoiceInput`                                                                         |
| `src/create/pipeline.ts`                                   | `createInvoice` → `validate` → `serialize`                                                            |
| `src/create/issue-fields.ts`                               | maps a validation issue's model path to the form field that fixes it                                  |
| `src/inspect/inspect-xml.ts`                               | `parse` for the unchecked model, `validateXml` for the merged issues                                  |
| `src/inspect/samples.ts`                                   | the valid sample as XML and a broken variant with planted mistakes                                    |
| `src/inspect/summary.ts`                                   | status per layer (UBL structure, then each ruleset) via `definedBy`                                   |
| `src/lib/rules-choice.ts`                                  | the rules choice, its dependency-aware toggles and its composition                                    |
| `src/components/rules-picker.tsx`                          | the Auto/Custom rules picker both tabs share                                                          |
| `src/pdf/to-pdf-view.ts`                                   | any (even unchecked) invoice or credit note to label-free printable values                            |
| `src/pdf/theme/`                                           | `InvoiceTheme` types, default labels, and `select.ts`: the sections, columns and rows a theme renders |
| `src/pdf/themes/`                                          | the built-in professional, minimal and detailed themes                                                |
| `src/pdf/sections/`                                        | one small renderer per body section, looked up by id                                                  |
| `src/pdf/invoice-pdf.tsx`                                  | the PDF document: page, header, the resolved body tree and footer                                     |
| `src/components/ui`, `src/components/pdf`, `src/lib/pdf-*` | vendored by the shadcn CLI (shadcn/ui, pdfcn)                                                         |

zod only checks what a single field can get wrong: required values, number and date formats,
and code lists. Business rules are left to the validator, and its issues appear under the
matching field.

Vendored components are added with the shadcn CLI (`components.json` registers the `@pdfcn`
registry), for example `pnpm dlx shadcn@latest add @pdfcn/forme/table -c apps/demo`. eslint skips
them; prettier still formats them. The pdfcn CLI writes the theme types to `src/types` and
`src/lib/pdf-themes` but imports them from `@/components/...`, so fix those imports after adding
a pdfcn item. Our copies also take the theme as an explicit `theme` prop instead of
`usePdfcnTheme()`: Forme's serializer calls components as plain functions, without React context,
so replace that call in a newly added item as well.

The tests in `test/` cover the pure modules and render the PDF in Node. The demo is outside the
libraries' 100% coverage gate.
