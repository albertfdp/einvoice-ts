# einvoice-ts

## 0.5.1

### Patch Changes

- [#73](https://github.com/albertfdp/einvoice-ts/pull/73) [`b7d1cf9`](https://github.com/albertfdp/einvoice-ts/commit/b7d1cf99cb9c6c24389e6196c8cd2cab418b4eb9) [@albertfdp](https://github.com/albertfdp) - `PEPPOL-EN16931-R008` now reports an empty element inside an element the parser dropped at the
  element's own XPath, as the Schematron does. Its `xpath` and `contextXPath` name the element:
  an empty `cbc:DescriptionCode` in a third `cac:InvoicePeriod` is at
  `/ubl:Invoice/cac:InvoicePeriod[3]/cbc:DescriptionCode`, not at the first period, and an empty
  element the schema does not know is at its own XPath, not at the document element. Its `path`
  stays the model path the element would have had, and `data.xpath` is unchanged. The verdict is
  unchanged too.

- [#70](https://github.com/albertfdp/einvoice-ts/pull/70) [`b4b294c`](https://github.com/albertfdp/einvoice-ts/commit/b4b294c62b742788096e5d4c05331475d7d3cfe6) [@albertfdp](https://github.com/albertfdp) - `createInvoice()` and `createCreditNote()` now read a charge indicator as the Schematron reads
  the `xs:boolean`: spaces, tabs, carriage returns and line feeds around `true` or `1` no longer
  change it into an allowance. A line or document charge written `' true '` now raises the line net
  amount and the totals instead of lowering them, so the built document no longer fails BR-CO-11,
  BR-CO-12, BR-<category>-08 and PEPPOL-EN16931-R120.

- [#67](https://github.com/albertfdp/einvoice-ts/pull/67) [`876b734`](https://github.com/albertfdp/einvoice-ts/commit/876b734a8c62a4e5519020d7c3a93961ad53faa8) [@albertfdp](https://github.com/albertfdp) - `@einvoice-ts/parser` now matches `cbc:DocumentTypeCode`, `cbc:ChargeIndicator` and the
  `cac:AllowanceCharge` of a `cac:Price` by qualified name, as the Schematron does. A child of the
  same local name in another namespace no longer decides these rules:
  
  - `UBL-CR-665`, `UBL-CR-666` and `UBL-CR-673`, which depend on whether a document reference is
    an invoiced object (`130`);
  - `UBL-SR-30` and `UBL-SR-31`, which depend on the charge indicator;
  - `UBL-DT-01`, which does not check the amounts of a price with an allowance.
  
  The verdict of such a document is unchanged, because the element in another namespace is already
  fatal through `EINV-XML-UNKNOWN-ELEMENT`.

- [#62](https://github.com/albertfdp/einvoice-ts/pull/62) [`32c420d`](https://github.com/albertfdp/einvoice-ts/commit/32c420d9e9fafb5ddd753567654733d2d8166b2b) [@albertfdp](https://github.com/albertfdp) - `@einvoice-ts/parser` now matches a supplier tax scheme and its id by qualified name, as the
  Schematron does, when it counts `UBL-SR-12` and `UBL-SR-13`. A `cbc:TaxScheme` or other
  wrong-namespace wrapper no longer counts as a tax scheme. A tax scheme whose id is in another
  namespace no longer counts as VAT. Such a document no longer reports a false `UBL-SR-12`, and
  reports `UBL-SR-13` where the Schematron does. Its verdict is unchanged, because the
  wrong-namespace element is already fatal through `EINV-XML-UNKNOWN-ELEMENT`.
- Updated dependencies [[`b7d1cf9`](https://github.com/albertfdp/einvoice-ts/commit/b7d1cf99cb9c6c24389e6196c8cd2cab418b4eb9), [`b4b294c`](https://github.com/albertfdp/einvoice-ts/commit/b4b294c62b742788096e5d4c05331475d7d3cfe6), [`876b734`](https://github.com/albertfdp/einvoice-ts/commit/876b734a8c62a4e5519020d7c3a93961ad53faa8), [`32c420d`](https://github.com/albertfdp/einvoice-ts/commit/32c420d9e9fafb5ddd753567654733d2d8166b2b)]:
  - @einvoice-ts/core@0.5.1
  - @einvoice-ts/parser@0.5.1
  - @einvoice-ts/serializer@0.5.1
  - @einvoice-ts/validator@0.5.1

## 0.5.0

### Minor Changes

- [#56](https://github.com/albertfdp/einvoice-ts/pull/56) [`8d950f5`](https://github.com/albertfdp/einvoice-ts/commit/8d950f522fa7fe9505c103adbb42ee8e9a04c286) Thanks [@albertfdp](https://github.com/albertfdp)! - Implements Peppol BIS Billing 3.0.22 (the October 2026 hotfix, tag `3.0.22`) with the EN 16931
  Schematron 1.3.16 it embeds. Earlier versions were built on a member-review snapshot of 3.0.21
  with CEN 1.3.15, so this also takes the changes of the final 3.0.21. `SPEC_VERSIONS` is now
  `{ cen: '1.3.16', peppol: '3.0.22' }` and `SPEC.release` is `'2026-10'`.
  
  Documents that passed before can now be rejected:
  
  - `PEPPOL-EN16931-P0112` also restricts invoice type code 389 to German parties. Code 384 is
    allowed between Slovak parties as well as between German ones.
  - `DK-R-003` and `DK-R-017` are fatal instead of warnings.
  - `BR-CO-26` no longer counts a seller identifier with scheme `SEPA` as identifying the seller.
  - `BR-B-02` counts a standard rated VAT breakdown, not only standard rated lines, allowances and
    charges.
  - `BR-CL-01` moves 502 and 503 from the invoice to the credit note type codes.
  - New fatal `UBL-SR-56`: at most one originator document reference (BT-17).
  - `UBL-SR-23` now reads the tax representative's own `cac:PartyTaxScheme`, and `UBL-CR-674` the
    real `cbc:PrimaryAccountNumberID/@schemeID`. Both could never fire before.
  - Code lists: EAS drops 14 codes (0037, 0147, 0154, 0170, 0177, 0193, 0194, 0202, 0203, 0205,
    0212, 0213, 0215, 0217) and adds 0242, 0246 and 0248. ISO 4217 drops ANG and BGN and adds XCG.
    `EAS_CODES`, `CURRENCY_CODES` and their types follow. `PEPPOL-EN16931-CL007` also takes STN in
    place of STD, which the CEN `BR-CL-03`..`05` lists keep.
  - `PEPPOL-COMMON-R057` (Dutch establishment number, scheme 0217, a warning) expects 12 digits
    instead of 20.
  
  Documents that were rejected before can now pass:
  
  - `BR-CO-25` (a due date or payment terms for a positive amount due) is withdrawn.
  - The French profile ids `urn:peppol:france:billing:regulated` and
    `urn:peppol:france:billing:non-regulated` are billing (`01`) profiles in `PROFILE_IDS`, so
    `PEPPOL-EN16931-R007` accepts them.
  - ICD adds 0246, 0247 and 0248, and the CEN currency lists add XCG.

### Patch Changes

- [#33](https://github.com/albertfdp/einvoice-ts/pull/33) [`9b9a643`](https://github.com/albertfdp/einvoice-ts/commit/9b9a643473dfd808f4ee36d0e1b601d99cf05d26) Thanks [@dependabot](https://github.com/apps/dependabot)! - `@einvoice-ts/parser` now depends on `@rgrove/parse-xml` 5.2.0 (was 5.0.0) and lets it enforce
  the 1,000-level nesting limit as it reads. The limit, the error class (`XmlSyntaxError`) and the
  reported position are unchanged; the error message now uses `@rgrove/parse-xml`'s wording. A
  document whose document type declaration holds `]>` inside a quoted entity value is no longer
  rejected as too deep.
  
  Parsing is also stricter about malformed XML. An `XmlSyntaxError` is now thrown for an XML
  declaration with a missing space or an empty `encoding` or `standalone` value, a document type
  declaration with no space before its system identifier, and a malformed internal subset.
  `@rgrove/parse-xml` 5.1.0 also closes a parser differential in where an internal subset ends
  (GHSA-wq5m-2ff9-78fr).

- [#46](https://github.com/albertfdp/einvoice-ts/pull/46) [`ee0fd68`](https://github.com/albertfdp/einvoice-ts/commit/ee0fd68510d8d77a8d10fefea169821429840eba) Thanks [@albertfdp](https://github.com/albertfdp)! - A document that holds a character XML 1.0 does not allow (a control character other than tab,
  line feed and carriage return, `U+FFFE`, `U+FFFF`, or half of a surrogate pair) in any text or
  attribute value no longer passes `validate()` and then serializes to XML that no parser accepts.
  
  - `validate()` reports each such value as a fatal `EINV-XSD-LEXICAL` issue at its path, an
    attribute value at the attribute's path. Text without a decimal, boolean or date datatype is in
    the new `xs:string` lexical space (`LexicalSpace`), and `lexicalSpaceOf()` returns it for every
    such leaf. The message names the code point (`U+000C`); `data.value` keeps the text as it is.
  - `serialize()` throws a `RangeError` naming the XPath and the code point instead of writing it.
  - `nonXmlChar()` from `@einvoice-ts/core` returns the first such code point of a string.

- [#46](https://github.com/albertfdp/einvoice-ts/pull/46) [`ee0fd68`](https://github.com/albertfdp/einvoice-ts/commit/ee0fd68510d8d77a8d10fefea169821429840eba) Thanks [@albertfdp](https://github.com/albertfdp)! - `parse()` counts only space, tab, carriage return and line feed as whitespace, as XPath's
  `normalize-space()` does. An element whose text is only `U+00A0`, `U+FEFF` or another Unicode space
  is no longer reported as `EINV-XML-EMPTY`, so `validateXml()` no longer reports a
  `PEPPOL-EN16931-R008` that the Schematron does not. The same text inside an aggregate is now
  `EINV-XML-MIXED-CONTENT`.
- Updated dependencies [[`9b9a643`](https://github.com/albertfdp/einvoice-ts/commit/9b9a643473dfd808f4ee36d0e1b601d99cf05d26), [`8d950f5`](https://github.com/albertfdp/einvoice-ts/commit/8d950f522fa7fe9505c103adbb42ee8e9a04c286), [`ee0fd68`](https://github.com/albertfdp/einvoice-ts/commit/ee0fd68510d8d77a8d10fefea169821429840eba), [`ee0fd68`](https://github.com/albertfdp/einvoice-ts/commit/ee0fd68510d8d77a8d10fefea169821429840eba)]:
  - @einvoice-ts/core@0.5.0
  - @einvoice-ts/parser@0.5.0
  - @einvoice-ts/serializer@0.5.0
  - @einvoice-ts/validator@0.5.0

## 0.4.1

### Patch Changes

- [#24](https://github.com/albertfdp/einvoice-ts/pull/24) [`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690) [@albertfdp](https://github.com/albertfdp) - The packages' `homepage` now points at the documentation site,
  https://albertfdp.github.io/einvoice-ts/: the umbrella package at its home page, the others at
  their API reference. No code changes.
- Updated dependencies [[`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690)]:
  - @einvoice-ts/core@0.4.1
  - @einvoice-ts/parser@0.4.1
  - @einvoice-ts/serializer@0.4.1
  - @einvoice-ts/validator@0.4.1

## 0.4.0

### Minor Changes

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) [@albertfdp](https://github.com/albertfdp) - First public release. The packages are published to the public npm registry as `@einvoice-ts/core`,
  `@einvoice-ts/parser`, `@einvoice-ts/serializer`, `@einvoice-ts/validator` and `einvoice-ts`,
  with npm provenance; the source is at `https://github.com/albertfdp/einvoice-ts`. Install
  them with `pnpm add einvoice-ts`; no `.npmrc` registry setting or access token is needed.

### Patch Changes

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) [@albertfdp](https://github.com/albertfdp) - Every package now ships a `NOTICE` that attributes the specification material in its generated
  files: Peppol BIS Billing 3.0 (OpenPeppol AISBL), the EN 16931-1 business terms (CEN), the rule
  messages of the CEN EN 16931 Schematron (EUPL-1.2) and OASIS UBL 2.1. Each generated file names
  its source and licence in its header. No code changes.

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) [@albertfdp](https://github.com/albertfdp) - `parse()`, `parseInvoice()`, `parseCreditNote()` and `validateXml()` reject a document whose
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

- [@albertfdp](https://github.com/albertfdp) - CIUS-ES-FACE 1.0.0, the CIUS for invoices sent to Spanish public administrations through FACe.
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

- [@albertfdp](https://github.com/albertfdp) - `validateXml()` fills `location` (line, column and offset in the XML) on the validation issues,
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

- [@albertfdp](https://github.com/albertfdp) - Rename the builder functions to `createInvoice()` and `createCreditNote()`, in `@einvoice-ts/core`
  and in the `einvoice-ts` re-exports. The earlier `build`-prefixed names are gone, with no
  aliases; behaviour is unchanged. The serializer's error for input that needs normalizing now points
  at `createInvoice()` / `createCreditNote()`.

- [@albertfdp](https://github.com/albertfdp) - Ship the umbrella package: one install for the whole library.
  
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

- [@albertfdp](https://github.com/albertfdp) - Make the document-level `cbc:Note` (BT-22) repeatable (0..n), as in UBL 2.1.
  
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

- [@albertfdp](https://github.com/albertfdp) - Documentation: every package README now describes what the 0.1.0 release contains and links to the
  guide and reference in the repository's `docs/`.
  `@einvoice-ts/validator` and `einvoice-ts` also export the `WithTaxScheme` and
  `SpecCodeListId` types, which `taxSchemeIsVatExact()`, `taxSchemeIsVatNorm()` and
  `RuleContext.codes.has()` are typed with.
- Updated dependencies:
  - @einvoice-ts/core@0.1.0
  - @einvoice-ts/parser@0.1.0
  - @einvoice-ts/serializer@0.1.0
  - @einvoice-ts/validator@0.1.0
