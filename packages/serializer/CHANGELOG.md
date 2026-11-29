# @einvoice-ts/serializer

## 0.4.1

### Patch Changes

- [#24](https://github.com/albertfdp/einvoice-ts/pull/24) [`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690) Thanks [@albertfdp](https://github.com/albertfdp)! - The packages' `homepage` now points at the documentation site,
  https://albertfdp.github.io/einvoice-ts/: the umbrella package at its home page, the others at
  their API reference. No code changes.
- Updated dependencies [[`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690)]:
  - @einvoice-ts/core@0.4.1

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
- Updated dependencies [[`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab), [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab)]:
  - @einvoice-ts/core@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies:
  - @einvoice-ts/core@0.3.0

## 0.2.0

### Minor Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - `@einvoice-ts/core` and `@einvoice-ts/serializer` export `PACKAGE_NAME`, as the parser, the
  validator and the umbrella already do. `einvoice-ts` still exports its own.

### Patch Changes

- Updated dependencies:
  - @einvoice-ts/core@0.2.0

## 0.1.0

### Minor Changes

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

- Thanks [@albertfdp](https://github.com/albertfdp)! - Add `serialize(document, options?)`: a schema-driven, deterministic UBL 2.1 serializer for
  `Invoice`, `CreditNote` and their unchecked counterparts.
  
  - Walks the runtime schema of `@einvoice-ts/core`, so elements and attributes are always written in
    the order of the Peppol BIS Billing 3.0 syntax, never in the order of the object's keys. Absent
    values are skipped, empty aggregates become empty elements, and properties the schema does not
    know (including the `kind` discriminant) are ignored; `UBLVersionID` and `UBLExtensions` are
    never written and the root carries exactly the three namespace declarations.
  - Options `{ declaration = true, indent = 2 }`: `indent` takes a number of spaces, an indent
    string, or `false` for no formatting whitespace at all.
  - Text escapes `&`, `<`, `>` and the carriage return (which a parser would otherwise rewrite as
    a newline); attribute values additionally escape `"`, tab and newline, so values survive a
    round trip unchanged.
  - Throws a `TypeError` naming the XPath of the offending element when a leaf holds something
    other than a string or a recognizable leaf object (a number, a class instance such as a
    `Decimal` or a `Date`, or an object with neither a `value` nor a known attribute - a typo like
    `{ amount: '1.00' }` is an error, not a silently empty element), when an aggregate holds
    something other than an object, or when an array is used for an element that does not repeat
    (or the other way round). `serialize()` also rejects a non-document argument outright.
  - The output of the package's full fixtures and of all ten official Peppol example documents is
    valid against the OASIS UBL 2.1 XSDs, and the examples are canonically unchanged by a
    map-and-serialize round trip.

### Patch Changes

- Thanks [@albertfdp](https://github.com/albertfdp)! - Documentation: every package README now describes what the 0.1.0 release contains and links to the
  guide and reference in the repository's `docs/`.
  `@einvoice-ts/validator` and `einvoice-ts` also export the `WithTaxScheme` and
  `SpecCodeListId` types, which `taxSchemeIsVatExact()`, `taxSchemeIsVatNorm()` and
  `RuleContext.codes.has()` are typed with.
- Updated dependencies:
  - @einvoice-ts/core@0.1.0
