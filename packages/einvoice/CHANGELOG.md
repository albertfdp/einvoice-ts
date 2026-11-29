# einvoice-ts

## 0.4.1

### Patch Changes

- [#24](https://github.com/albertfdp/einvoice-ts/pull/24) [`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690) Thanks [@albertfdp](https://github.com/albertfdp)! - The packages' `homepage` now points at the documentation site,
  https://albertfdp.github.io/einvoice-ts/: the umbrella package at its home page, the others at
  their API reference. No code changes.
- Updated dependencies [[`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690)]:
  - @einvoice-ts/core@0.4.1
  - @einvoice-ts/parser@0.4.1
  - @einvoice-ts/serializer@0.4.1
  - @einvoice-ts/validator@0.4.1

## 0.4.0

### Minor Changes

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) Thanks [@albertfdp](https://github.com/albertfdp)! - First public release. The packages are published to the public npm registry as `@einvoice-ts/core`,
  `@einvoice-ts/parser`, `@einvoice-ts/serializer`, `@einvoice-ts/validator` and `einvoice-ts`,
  with npm provenance; the source is at `https://github.com/albertfdp/einvoice-ts`. Install
  them with `pnpm add einvoice-ts`; no `.npmrc` registry setting or access token is needed.

### Patch Changes

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) Thanks [@albertfdp](https://github.com/albertfdp)! - Every package now ships a `NOTICE` that attributes the specification material in its generated
  files: Peppol BIS Billing 3.0 (OpenPeppol AISBL), the EN 16931-1 business terms (CEN), the rule
  messages of the CEN EN 16931 Schematron (EUPL-1.2) and OASIS UBL 2.1. Each generated file names
  its source and licence in its header. No code changes.

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) Thanks [@albertfdp](https://github.com/albertfdp)! - `parse()`, `parseInvoice()`, `parseCreditNote()` and `validateXml()` reject a document whose
  elements nest deeper than 1,000 levels with an `XmlSyntaxError` that points at the start tag past
  the limit. Before, about 20,000 nested elements made the XML parser overflow the call stack, and a
  `RangeError` escaped instead of one of the documented errors.
- Updated dependencies [[`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab), [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab), [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab)]:
  - @einvoice-ts/core@0.4.0
  - @einvoice-ts/parser@0.4.0
  - @einvoice-ts/serializer@0.4.0
  - @einvoice-ts/validator@0.4.0

## 0.3.0

### Minor Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - CIUS-ES-FACE 1.0.0, the CIUS for invoices sent to Spanish public administrations through FACe.
  `validate()` and `validateXml()` now resolve a document whose `cbc:CustomizationID` is
  `CIUS_ES_FACE_CUSTOMIZATION_ID` (new in `@einvoice-ts/core`) to
  `[en16931Ruleset, esFaceRuleset]` instead of EN 16931 alone. Such documents can now fail where they
  passed before.
  
  `esFaceRuleset` adds the `ES-FACE-R*` rules:
  
  - invoice type code `380` or `384`;
  - PDF or HTML attachments only;
  - at most one preceding invoice reference;
  - the DIR3 units of the accounting (`01`), managing (`02`) and executing (`03`) offices in the
    buyer reference (BT-10), each as `ID|CODE|`;
  - the FacturaE lengths of the CIUS's value-domain table;
  - at most eight decimals for percentages, VAT rates and prices.
  
  Amounts keep EN 16931's two decimals. `esFaceLenientRuleset` disables only `ES-FACE-R007`, so a
  last DIR3 unit without its closing `|`, as in FACe's own samples, is accepted. It is never applied
  by default.

### Patch Changes

- Updated dependencies:
  - @einvoice-ts/core@0.3.0
  - @einvoice-ts/validator@0.3.0
  - @einvoice-ts/parser@0.3.0
  - @einvoice-ts/serializer@0.3.0

## 0.2.0

### Minor Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - `validateXml()` fills `location` (line, column and offset in the XML) on the validation issues,
  not only on the parser's diagnostics. It uses the first of these XPaths that names an element of
  the document: `data.xpath`, when a rule sets it, names the element the issue is about (as
  `PEPPOL-EN16931-R008` does for an empty element the model does not hold); then the issue's
  `xpath`; then its `contextXPath`, so an issue about a missing element points at the element it is
  missing from. A `location` the parser already gave a diagnostic is kept, and `validate()` is
  unchanged.

### Patch Changes

- Updated dependencies:
  - @einvoice-ts/core@0.2.0
  - @einvoice-ts/serializer@0.2.0
  - @einvoice-ts/parser@0.2.0
  - @einvoice-ts/validator@0.2.0

## 0.1.0

### Minor Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - Rename the builder functions to `createInvoice()` and `createCreditNote()`, in `@einvoice-ts/core`
  and in the `einvoice-ts` re-exports. The earlier `build`-prefixed names are gone, with no
  aliases; behaviour is unchanged. The serializer's error for input that needs normalizing now points
  at `createInvoice()` / `createCreditNote()`.

- Thanks [@albertfdp](https://github.com/albertfdp)! - Ship the umbrella package: one install for the whole library.
  
  - `einvoice-ts` re-exports every public name of `@einvoice-ts/core`, `@einvoice-ts/parser`,
    `@einvoice-ts/serializer` and `@einvoice-ts/validator`, types included. `PACKAGE_NAME` is the
    umbrella's own (`'einvoice-ts'`). `einvoice-ts/codelists` and
    `einvoice-ts/schema` re-expose `@einvoice-ts/core/codelists` and
    `@einvoice-ts/core/schema`.
  - New `validateXml(xml, options?)`. It parses a UBL invoice or credit note, validates it with
    `validate(document, { ...options, diagnostics })` and returns a `ValidationResult` whose
    `issues`, `fatal`, `warnings`, `counts` and `ok` include the parser's structural diagnostics.
    It also returns those diagnostics unfiltered as `diagnostics`. Each diagnostic appears once,
    ahead of the validation issues, and a fatal diagnostic makes the result not `ok`.
    `options.ruleset` takes the same composition list as `validate()`, and the default is resolved
    from `cbc:CustomizationID` in the same way.
  - The composition's `disable` and `override` of structural ids (`UBL-CR-*`, `UBL-SR-*`,
    `UBL-DT-*`) apply to the merged diagnostics: disabled ids are dropped, overridden severities
    and messages are applied, and `ok` follows. The library's own `EINV-` diagnostics cannot be
    configured.
  - An `EINV-XML-EMPTY` warning is dropped from the merged issues where `PEPPOL-EN16931-R008` or
    `EINV-XSD-LEXICAL` reports the same element, so an empty element is reported once. It stays in
    `diagnostics`.
  - New types: `ValidateXmlOptions` (the options of `validate()` without `diagnostics`) and
    `XmlValidationResult`.

- Thanks [@albertfdp](https://github.com/albertfdp)! - Make the document-level `cbc:Note` (BT-22) repeatable (0..n), as in UBL 2.1.
  
  - **Breaking type change.** `note` on `Invoice`, `CreditNote`, their `Input` variants and their
    `Unchecked` variants is now `string[]` instead of `string`. The runtime schema's `max` for it is
    `Infinity`. The same break reaches `einvoice-ts`, which re-exports these types: write
    `note: ['A note']` instead of `note: 'A note'`.
  - **Parser.** Every document-level note is kept. Before, a second note was reported as a fatal
    `EINV-XML-CARDINALITY` and dropped. Diagnostics on a note now point at `note[i]` /
    `cbc:Note[i+1]`. The line-level `cbc:Note` (BT-127) stays 0..1 and is still capped by UBL-SR-34.
  - **Serializer.** Writes every note, in order.
  - **Validator.**
    - `PEPPOL-EN16931-R002` counts the notes in the model and reports the second one, unless both
      the seller and the buyer are German by address. Two notes between German parties now pass
      parsing and validation.
    - `BR-CL-08` checks every note.

### Patch Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - Documentation: every package README now describes what the 0.1.0 release contains and links to the
  guide and reference in the repository's `docs/`.
  `@einvoice-ts/validator` and `einvoice-ts` also export the `WithTaxScheme` and
  `SpecCodeListId` types, which `taxSchemeIsVatExact()`, `taxSchemeIsVatNorm()` and
  `RuleContext.codes.has()` are typed with.
- Updated dependencies:
  - @einvoice-ts/core@0.1.0
  - @einvoice-ts/parser@0.1.0
  - @einvoice-ts/serializer@0.1.0
  - @einvoice-ts/validator@0.1.0
