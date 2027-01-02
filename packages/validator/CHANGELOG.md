# @einvoice-ts/validator

## 0.6.0

### Minor Changes

- [#78](https://github.com/albertfdp/einvoice-ts/pull/78) [`c386974`](https://github.com/albertfdp/einvoice-ts/commit/c386974e39c19a880d73dbbd1c74b13068c4a82a) [@albertfdp](https://github.com/albertfdp) - `validateXml()` rejects an invalid country code inside an element the Peppol syntax forbids, as the
  official validator does. A seller `cac:RegistrationAddress` (`UBL-CR-185`, a warning) or an
  `ext:UBLExtensions` that holds a `cac:Country/cbc:IdentificationCode` outside the code list now
  gets a fatal `BR-CL-14` at that code's XPath, where `validateXml()` used to return `ok: true`.
  
  `parse()` returns `dropped`: every element the model has no place for, with its content, as
  `DroppedRoot` records from `@einvoice-ts/core`. `validate()` takes it as `ValidateOptions.dropped`,
  next to `diagnostics`, so pass both after `parse()`. A rule selects that content with
  `DocumentView.match()`, which takes a Schematron context such as
  `'cac:Country/cbc:IdentificationCode'` and returns the elements the model holds, then the dropped
  ones in the model's shape. A dropped hit carries its XPath in `Hit.xpath` and, as `path`, the model
  path of the held element it is in, and a verdict's `at` renders below that XPath.
  
  `ParseResult.dropped` and `DocumentView.match()` are required members. Code that builds a
  `ParseResult` or implements `DocumentView` itself, such as a test double, must add them. Code that
  only reads these types is unaffected, and `createDocumentView()` builds a view that has `match()`.

- [#105](https://github.com/albertfdp/einvoice-ts/pull/105) [`df11a48`](https://github.com/albertfdp/einvoice-ts/commit/df11a486bebc3a1279fce345b090a5c8469518b7) [@albertfdp](https://github.com/albertfdp) - `einvoice-ts/oioubl` validates a Danish OIOUBL 2.1 invoice or credit note as the official pipeline
  does: valid UBL 2.1 first, then the OIOUBL 2.1 Schematron of the Danish Business Authority
  (release 1.17.2), with no EN 16931 or Peppol BIS rule. A valid OIOUBL 2.1 document is `ok`, where
  `validateXml()` rejects it under the Peppol rules.
  
  ```ts
  import { parse, validate } from 'einvoice-ts/oioubl';
  
  const result = validate(xml);
  result.ok; // the official verdict
  result.issues[0]; // { id: 'F-INV133', severity: 'fatal', xpath: '/Invoice[1]/cac:LegalMonetaryTotal[1]', ... }
  parse(xml); // { document, issues, ok }: the document read as UBL 2.1, as plain data
  ```
  
  Each rule issue has its official id (`W-` rules are warnings), its message with the values filled
  in, the XPath the official stylesheet reports and the line and column. The UBL 2.1 check reports
  under the library's `EINV-XML-*` and `EINV-XSD-LEXICAL` ids, and a rule the official run cannot
  evaluate is a fatal `EINV-RULE-ERROR`. Both entry points use the library's `Issue` and throw its
  `XmlSyntaxError` (also for XML that is not namespace-well-formed) and `UnsupportedDocumentError`.
  Values of megabytes, such as an embedded attachment, are checked in time in proportion to their
  length.
  
  The building blocks are subpaths too: `@einvoice-ts/parser/oioubl` (`parse()`, the UBL 2.1
  structure step), `@einvoice-ts/validator/oioubl` (`validateParsed()`, `OIOUBL_RULESET`), and in
  `@einvoice-ts/core/ubl` `UblParseResult` and the UBL 2.1 grammar the parser reads
  (`childrenOf()`). The root `einvoice-ts` and `validateXml()` do not change.

- [#94](https://github.com/albertfdp/einvoice-ts/pull/94) [`848f119`](https://github.com/albertfdp/einvoice-ts/commit/848f119f190f59ddf9c4cff2aad7e20de2e95157) [@albertfdp](https://github.com/albertfdp) - `parse()` keeps the attributes the Peppol model has no place for, and `readUbl()` reads them. On
  an element the model holds, every attribute in no namespace that the Peppol syntax does not
  declare there is in the new `droppedAttributes` of the parse result, a `DroppedAttribute` with the
  model path of its element and the XPath its diagnostic reports. `readUbl()` puts each one back on
  its leaf where UBL 2.1 gives the leaf's term that attribute, so OIOUBL's `schemeID="DK:SE"` on the
  seller's VAT number is in the view:
  
  ```ts
  import { parse } from 'einvoice-ts';
  import { readUbl } from 'einvoice-ts/ubl';
  
  readUbl(parse(xml)).accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId;
  // { value: 'DK16356706', schemeId: 'DK:SE' }
  ```
  
  `UblSource` takes the list as an optional `droppedAttributes`. The diagnostics, the model types,
  `ok` and `validate()` do not change; the validator does not read the list.

- [#90](https://github.com/albertfdp/einvoice-ts/pull/90) [`5126296`](https://github.com/albertfdp/einvoice-ts/commit/5126296125ee3321596bfd2cafe7e9f758da3c14) [@albertfdp](https://github.com/albertfdp) - `readUbl()` reads a parsed document, typed as UBL 2.1. It is in the new
  `einvoice-ts/ubl` and `@einvoice-ts/core/ubl` subpaths. It puts each element `parse()` dropped
  back on the element it belongs to, so that a document in another UBL customization, such as a
  Danish OIOUBL 2.0x invoice, can be read whole:
  
  ```ts
  import { parse } from 'einvoice-ts';
  import { readUbl } from 'einvoice-ts/ubl';
  
  const ubl = readUbl(parse(xml));
  ubl.paymentMeans?.[0]?.paymentDueDate; // '2026-12-01', which parse() drops under UBL-CR-412
  ```
  
  A property is a list exactly where UBL 2.1 lets the element repeat. Amounts, quantities, measures,
  identifiers, codes and binary objects are `{ value, ...attributes }`, and every other element is
  its text. The `Ubl*` types are generated from the pinned OASIS UBL 2.1 schemas. `parse()` and
  `validate()` do not change, and `ok` is still the Peppol verdict.

### Patch Changes

- [#125](https://github.com/albertfdp/einvoice-ts/pull/125) [`09adac3`](https://github.com/albertfdp/einvoice-ts/commit/09adac3d9398dc9b6ddb874cb937a81b40ee16c6) [@albertfdp](https://github.com/albertfdp) - `parse()` reports an attribute named like a member of every JavaScript object, such as
  `constructor` or `toString`, as `EINV-XML-UNKNOWN-ATTRIBUTE`, as it does any other attribute the
  Peppol syntax does not have. It used to throw a `TypeError`.
  
  `PEPPOL-EN16931-R008` no longer splits the XPath of an element in another namespace (`Q{uri}name`)
  inside the URI, so the time it takes does not depend on what the URI holds. It also names such an
  element correctly in `data.element` when the URI itself contains `Q{`.

- [#76](https://github.com/albertfdp/einvoice-ts/pull/76) [`818f402`](https://github.com/albertfdp/einvoice-ts/commit/818f402c024b2b477ef4e718120a42cae8986a42) [@albertfdp](https://github.com/albertfdp) - `@einvoice-ts/parser` now writes an element below the document element that is not in the
  `cac`, `cbc` or `ext` namespace as the EQName `Q{uri}local` in a diagnostic's `xpath`,
  `data.element` and message, as the Schematron's SVRL does, whatever prefix the document gives it.
  That includes an element in no namespace (`Q{}Note`) and an element in the invoice or credit note
  namespace, such as a `Note` that forgets its `cbc:` prefix in a document whose default namespace
  is the invoice namespace, which was `ubl:Note`.
  
  Before, an element in another namespace kept the prefix the document wrote, so
  `<cbc:Note xmlns:cbc="urn:x"/>` had the XPath of a real `cbc:Note`. `validateXml()` then located
  its `PEPPOL-EN16931-R008` at the real `cbc:Note`, and `ParseResult.locate()` could not find it.
  Now that element is `/ubl:Invoice/Q{urn:x}Note`, and `locate()` and `validateXml()` locate it at
  its own start tag. `PEPPOL-EN16931-R008` names such an element the same way in `data.element`,
  also when the namespace URI holds a `/`. The verdict of such a document is unchanged, because the
  element is already fatal through `EINV-XML-UNKNOWN-ELEMENT`.
  
  The message of `EINV-XML-UNKNOWN-ATTRIBUTE` now names the element that carries the attribute
  (`Attribute made-up of cbc:ID`), where it repeated the attribute's name.
- Updated dependencies [[`09adac3`](https://github.com/albertfdp/einvoice-ts/commit/09adac3d9398dc9b6ddb874cb937a81b40ee16c6), [`c386974`](https://github.com/albertfdp/einvoice-ts/commit/c386974e39c19a880d73dbbd1c74b13068c4a82a), [`818f402`](https://github.com/albertfdp/einvoice-ts/commit/818f402c024b2b477ef4e718120a42cae8986a42), [`df11a48`](https://github.com/albertfdp/einvoice-ts/commit/df11a486bebc3a1279fce345b090a5c8469518b7), [`848f119`](https://github.com/albertfdp/einvoice-ts/commit/848f119f190f59ddf9c4cff2aad7e20de2e95157), [`5126296`](https://github.com/albertfdp/einvoice-ts/commit/5126296125ee3321596bfd2cafe7e9f758da3c14)]:
  - @einvoice-ts/core@0.6.0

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

## 0.4.1

### Patch Changes

- [#24](https://github.com/albertfdp/einvoice-ts/pull/24) [`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690) [@albertfdp](https://github.com/albertfdp) - The packages' `homepage` now points at the documentation site,
  https://albertfdp.github.io/einvoice-ts/: the umbrella package at its home page, the others at
  their API reference. No code changes.
- Updated dependencies [[`59af24c`](https://github.com/albertfdp/einvoice-ts/commit/59af24c91acccce276eb95d383f5826696b7d690)]:
  - @einvoice-ts/core@0.4.1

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
- Updated dependencies [[`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab), [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab)]:
  - @einvoice-ts/core@0.4.0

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

## 0.2.0

### Patch Changes

- [@albertfdp](https://github.com/albertfdp) - `DocumentKindError` spells kinds as the `kind` discriminant does in both packages. `parseInvoice()`
  given a credit note now reports `expected: 'Invoice'` and `actual: 'CreditNote'` ("expected Invoice,
  found CreditNote"), where it said `invoice` and `creditNote`. `validate()` given a document without
  a `kind` now says "found no `kind`", where it said "found undefined".

- [@albertfdp](https://github.com/albertfdp) - `PEPPOL-EN16931-R121` (a positive price base quantity) now reports the invoice or credit note line
  as its `contextPath`/`contextXPath`, as the Schematron's `cac:InvoiceLine | cac:CreditNoteLine`
  context does; `path` and `xpath` still point at `cac:Price/cbc:BaseQuantity`. The Schematron
  oracle found the context pointing at the base quantity itself.

- [@albertfdp](https://github.com/albertfdp) - Ruleset composition refuses three more mistakes and explains two refusals better.
  
  - `rule.custom()` throws a `RangeError` for an id that starts with `EINV-`, which the library
    reserves for its own ids.
  - A constant whose `disable` entry matches a rule it defines or replaces throws a `RulesetError`.
    Before, a replaced bespoke structural rule kept running in `validate()` while its parser
    diagnostics were dropped.
  - A `ruleset` option that is not a list of ruleset constants, such as `en16931Ruleset` on its own
    or `'peppol'`, throws a `RulesetError` from `validate()`, `assertValid()` and `validateXml()`
    instead of an unrelated `TypeError` or a message about a ruleset with id `undefined`.
  - A `disable` glob that starts with `*` now says to start it with a family prefix such as
    `UBL-CR-*`.
  - Overriding the `test`, `when` or `context` of a bespoke structural rule such as `UBL-DT-06`
    without `en16931Ruleset` earlier now says that `en16931Ruleset` must come earlier, not that the
    parser checks the rule.
- Updated dependencies:
  - @einvoice-ts/core@0.2.0

## 0.1.0

### Minor Changes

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

- [@albertfdp](https://github.com/albertfdp) - Implement the EN 16931 calculation, code-list and decimal rules: all 24 active `BR-CO-*`, 23
  `BR-CL-*` and 21 `BR-DEC-*` ids of the CEN Schematron embedded in Peppol BIS 3.0.21.
  
  - `BR-CO-*` use exact decimal arithmetic with XPath rounding (halves towards positive infinity)
    and branch on element presence exactly as the Schematron: BR-CO-10 sums, rounds and compares
    exactly; BR-CO-13/16 pick the formula from which totals exist; BR-CO-15 needs exactly one tax
    total in the document currency; BR-CO-17 rounds the rate before the zero test and compares
    within a strict +-1.
  - `BR-CL-*` check against the lists written in the CEN Schematron (not the published code-list
    files), including BR-CL-08's and BR-CO-09's substring matching and BR-CL-10's SEPA exception.
  - `BR-DEC-*` count fraction digits on the raw text, so `100.500` has three. BR-DEC-13 and
    BR-DEC-15 never fire, as in the pinned Schematron, whose predicate looks for the currency code
    under `cbc:TaxAmount`.

- [@albertfdp](https://github.com/albertfdp) - Implement the EN 16931 core business rules: every active `BR-nn` id of the pinned Schematron
  (`BR-01`..`BR-65`, 58 rules) now runs in `en16931Ruleset`, with verbatim messages
  and severities, refined paths and XPaths. The rules cover the document (specification
  identifier, number, dates, type and currency codes, seller and buyer names and addresses, totals,
  lines, the invoice period, the VAT breakdown, supporting documents, preceding invoice references
  and the VAT accounting currency), the parties (addresses, electronic address schemes, payee and
  tax representative), the lines (identifier, quantity and unit, net amount, item name, net and
  gross price, line period, item attributes, standard identifier and classification schemes),
  document and line level allowances and charges, and payment (means code, credit transfer
  account, card number length). Dates and amounts that are not lexically valid are left to the
  lexical checks rather than compared.

- [@albertfdp](https://github.com/albertfdp) - Replace the inheritance ruleset model with composable ruleset constants, and make national rules
  opt-in.
  
  `@einvoice-ts/validator` now exports `en16931Ruleset`, `peppolRuleset` and `dkRuleset`, immutable
  constants that callers compose as an ordered list of layers: `validate(doc, { ruleset:
  [en16931Ruleset, peppolRuleset, dkRuleset] })`. Later entries modify earlier ones, as in an
  ESLint flat config. `defineRuleset({ id, version, spec?, rules?, requires?, when?, disable?,
  override?, normalize? })` stays the one way to author a constant, including a company's own;
  `compileRulesets(list)` compiles a composition left to right, caches it per list and freezes it.
  `requires` means "must appear earlier": a missing or later requirement throws (`[peppolRuleset,
  en16931Ruleset]` is an error). A rule id already defined earlier, a constant listed twice, an
  empty list and a `disable` or `override` that matches nothing earlier in the list throw a
  `RulesetError`. An override of a gated rule keeps the gate, whether it patches or replaces the
  rule (`override.when` replaced the pack gate before). `registerRuleset({ customizationId,
  matchPrefix?, ruleset })` registers a composition for a customization id; `resolveRuleset()`
  returns a composition.
  
  Removed: `peppolBis3`, `en16931Ubl`, `defineRuleset`'s `extends`, `packs`, `customizationId` and
  `matchPrefix`, the `RulePack` and `CompileInput` types and `compileRuleset()`. Nothing was
  released with them.
  
  Defaults: `validate(doc)` resolves `[en16931Ruleset, peppolRuleset]` for the Peppol BIS Billing
  3.0 customization id (or an id starting with it) and `[en16931Ruleset]` for every other case (a
  missing or unknown id, the plain EN 16931 id, another CIUS), so Peppol rules run only when a
  document declares Peppol and a non-Peppol EN 16931 invoice gets no `PEPPOL-EN16931-R004` noise;
  `BR-01` still reports a missing id. Only the Peppol registration is built in. National rules
  are never part of a default composition: the official Peppol validator applies them by supplier
  country, so without `dkRuleset` in the list a Danish invoice it rejects can pass here; add
  `dkRuleset` to match it. `dkRuleset` carries the `$DKSupplierCountry = 'DK'` gate as its `when`.
  
  `disable` and `override` apply only to rules defined earlier in the list; when two constants
  patch the same field of a rule, the later one wins; a disable cannot be undone later. A
  constant's `when` gates its own rules, replacements included; patches apply unconditionally and
  never touch a gate.
  
  Issues are reported in evaluation order, which is the list order: with `[en16931Ruleset,
  peppolRuleset, dkRuleset]` that is EN 16931, then Peppol, then the Danish rules. With the former
  `peppolBis3` the national pack ran between the EN 16931 and the Peppol rules, so a document with
  `DK-R-*` issues now lists them after its `PEPPOL-*` ones. The issue sets and counts are
  unchanged.
  
  `@einvoice-ts/core`: `RulesetInfo` describes a composition. `chain` (ancestors, parent first) is
  replaced by `ids` and `versions` (the composed ruleset ids and versions, parallel, in list
  order); `id` and `version` are display strings that join them with `+` (`en16931+peppol`,
  `1.3.15+3.0.21`), so `ValidationError` still reads `Validation against <id>@<version> failed ...`.
  Both packages are pre-0.1.0, so these breaking changes ship as minor bumps.

- [@albertfdp](https://github.com/albertfdp) - `UBL-SR-18` and `UBL-SR-51` move to the parser, which now reports them from its structural tables,
  so the validator no longer implements them (they leave `SPEC_RULES` and `SpecRuleId` for
  `STRUCTURAL_RULES`). `PEPPOL-EN16931-R008` now reports an empty
  element inside an element the parser dropped, through `validate(document, { diagnostics })`.

- [@albertfdp](https://github.com/albertfdp) - Implement the Danish national rules: the 14 active `DK-R-*` ids of the pinned Peppol BIS Billing
  3.0.21 Schematron now run as the opt-in `dkRuleset` constant (`validate(doc, { ruleset:
  [en16931Ruleset, peppolRuleset, dkRuleset] })`), with verbatim messages and severities
  (`DK-R-003` and `DK-R-017` are warnings) and refined paths and XPaths. The constant is gated on
  a Danish supplier address and the rules that need a Danish customer, or an invoice, are gated on
  that too. The rules cover the supplier's CVR number and its scheme, negative credit note totals,
  party identifier schemes, the Danish payment means codes and their account, mandate, Giro and
  FIK requirements, the customer's CVR scheme, UNSPSC versions and non-VAT tax allowances and
  charges.

- [@albertfdp](https://github.com/albertfdp) - Add the validation engine of `@einvoice-ts/validator` and its extension API:
  
  - `validate()` / `assertValid()`: run a composition of rulesets over a parsed or built invoice
    or credit note and report every issue with its rule id, verbatim specification message,
    severity, business terms, documentation URL, family, refined path and XPath, Schematron
    context path and XPath, the composed ruleset ids and the defining ruleset. A rule that throws
    becomes one fatal
    `EINV-RULE-ERROR` issue; a run always completes. `validate()` narrows the returned document to
    `Invoice` / `CreditNote` on success.
  - `rule()` and `rule.custom()`: build rules from a `DocumentPaths` anchor or a selector over the
    `DocumentView` (lines, quantities, due date, document/line/price allowances and charges under
    CEN or Peppol `cbc:ChargeIndicator` semantics, tax totals and subtotals, a VAT category index,
    amounts, attributes, empty elements, parties). The `RuleContext` ports the Schematron's
    `xs:decimal`, `sum`, `round`, `u:slack`, `$profile`, `$documentCurrencyCode` and every country
    derivation variant, plus code-list membership and the identifier checks.
  - `defineRuleset()` (`requires`, a ruleset-level `when` gate, `disable` by id or glob,
    `override`, own rules, `normalize` defaults hook) builds a frozen ruleset constant;
    `compileRulesets()` compiles a list of constants with `RulesetError` on any inconsistency;
    `registerRuleset()` and customization-id resolution (exact, longest prefix, default
    `[en16931Ruleset]`).
  - `en16931Ruleset` and `peppolRuleset`, wired to every rule family file (rule families land in
    follow-up releases; `BR-01` and `PEPPOL-EN16931-R001` are included), with
    `spec: { cen: '1.3.15', cenTests: '1.3.16', peppol: '3.0.21', release: '2026-05' }`.
  - Ports of the Schematron identifier checks under `identifiers`: `gln`, `mod11`, `mod97Be`,
    `luhnSe`, `abn`, `tinGr`, `checkCF`, `checkPIVAseIT`, `checkCodiceIPA`, the Danish CVR/P/SE and
    the Dutch KVK/OIN/VAT formats.
  - The generated runtime message table now holds only the rules the validator implements; the
    table-driven `UBL-CR`/`UBL-SR`/`UBL-DT` messages moved to `structural-messages.generated.ts`.
  
  `@einvoice-ts/core`: `SPEC_VERSIONS.cen` is now `1.3.15`, the version the EN 16931 Schematron
  embedded in the pinned Peppol 3.0.21 release declares (the CEN tag `validation-1.3.16` supplies
  the unit-test corpus only).

- [@albertfdp](https://github.com/albertfdp) - Implement the Peppol identifier rules in `peppolRuleset`: `PEPPOL-COMMON-R040` (GLN),
  `R041` (Norwegian organisation number), `R042`, `R052` and `R053` (Danish CVR, P and SE numbers),
  `R043` (Belgian enterprise number), `R044` to `R047` (Italian IPA code, codice fiscale and
  partita IVA), `R049` (Swedish organisation number), `R050` (Australian ABN) and `R054` to `R057`
  (Dutch KVK, OIN, VAT and establishment numbers, including the `R056-2` check of `NL` VAT
  identifiers). They apply to every endpoint, party identification and legal entity identifier
  with the matching `schemeID`. `PEPPOL-COMMON-R048` stays unimplemented because it is disabled
  upstream.
  
  `identifiers.checkCF` now counts code points and accepts the whitespace that `castable as
  xs:integer` allows, as the Schematron's `u:checkCF` does.

- [@albertfdp](https://github.com/albertfdp) - Implement the Peppol BIS Billing 3.0 transaction, code-list, profile and format rules:
  `PEPPOL-EN16931-R002`..`R130` (all active R rules except `R008`), `CL001`..`CL008`,
  `P0100`..`P0112` and `F001`, transliterated from the pinned `PEPPOL-EN16931-UBL.sch` (3.0.21) and
  checked against the official `unit-UBL-PEPPOL` testSets.

- [@albertfdp](https://github.com/albertfdp) - Split the `UBL-SR` caps the parser now counts on the XML between the parser and the validator, so
  that each context fails once, whichever package reports it.
  
  - `UBL-SR-48` moves to the parser, which checks both of its bounds on the XML. It leaves
    `SPEC_RULES` and `SpecRuleId` for `STRUCTURAL_RULES`. A canonical line holds exactly one
    classified tax category, and a line of an `Unchecked*` document without one still fails
    `BR-CO-04`.
  - `UBL-SR-12` and `UBL-SR-13` stay, for a document built in code. They are skipped when the parser
    diagnostics passed to `validate(document, { diagnostics })` report the id.
  - `UBL-SR-19`, `20` and `21` keep the payee name comparison, and pass a payee the parser already
    reported them at, so each payee fails once.
    - The comparison sees only the model's payee name and seller registration name.
    - It fails where the Schematron passes for a payee whose first name is the seller's and whose
      second is not, and for a seller with a second, different registration name.
    - It is not checked on a second payee the model drops.
    - Every such document is already fatal.

- [@albertfdp](https://github.com/albertfdp) - Let compositions disable and override the structural rule ids (`UBL-CR-*`, `UBL-SR-*`,
  `UBL-DT-*`), as if a base layer before the first constant defined them.
  
  - `disable` entries match those ids as well as rules defined earlier: `disable: ['UBL-CR-*']`
    now compiles, and `disable: ['UBL-SR-*']` covers the parser's `UBL-SR` ids as well as the
    bespoke rules. An entry that matches nothing still throws, so `UBL-CR-9999` is still an error.
    Disabling a structural id cannot be undone, as for rules: a later `override` of it throws, and
    so does a later constant defining it (a bespoke `UBL-SR`/`UBL-DT` rule).
  - `override` may change the `severity` and `message` of a structural id. Setting `test`, `when`
    or `context` on one the parser checks throws a `RulesetError`. When two constants patch the
    same field, the later one wins.
  - New `CompiledRuleset.applyStructural(issue)` resolves the configuration for an issue:
    - `undefined` for a disabled structural id;
    - for a bespoke rule id such as `UBL-SR-19` or `UBL-DT-01`, the compiled rule's final severity
      and message, after every replacement and override;
    - otherwise the overridden severity and message, or the issue unchanged.
  
    `validate()` reports no parser diagnostics, so its results are unchanged; `validateXml()` in
    `einvoice-ts` applies this to the diagnostics it merges.
  
  - The library's own `EINV-` ids (`EINV-XML-*`, `EINV-XSD-LEXICAL`, `EINV-RULE-ERROR`) report data
    that could not be read or checked. A `disable` entry that can match one (`EINV-XML-EMPTY`,
    `EINV-*`, `*`), or an `override` of one, now throws a `RulesetError` that says so.
  - New `resolveDocumentRuleset(document, { ruleset })`: the composition `validate()` runs for a
    document, which `validate()` now uses itself.

- [@albertfdp](https://github.com/albertfdp) - Implement the structural rules the parser tables cannot express: the bespoke `UBL-SR` rules
  (`UBL-SR-04`, `07`, `12`, `13`, `18`, `19`, `20`, `21`, `29`, `43`, `44`, `47`, `48`, `51` and
  `53`), `UBL-DT-01`, `UBL-DT-06`, `UBL-DT-07` and `PEPPOL-EN16931-R008`.
  
  `validate()` and `assertValid()` take a new `diagnostics` option - the diagnostics
  `@einvoice-ts/parser` reported for the document - so that `PEPPOL-EN16931-R008` reports the parser's
  `EINV-XML-EMPTY` diagnostics as empty elements next to the ones it finds in the model, one issue
  per path. `RuleContext` exposes them to every rule as `ctx.diagnostics` (empty by default).

- [@albertfdp](https://github.com/albertfdp) - Implement the 98 EN 16931 per-VAT-category rules in `en16931Ruleset`:
  `BR-S`, `BR-Z`, `BR-E`, `BR-AE`, `BR-G`, `BR-AF`, `BR-AG` (`01`-`10` each), `BR-IC` (`01`-`12`),
  `BR-O` (`01`-`14`) and `BR-B` (`01`-`02`).
  
  The nine ten-slot families come from one parameterized template (`rules/en16931/vat/template.ts`)
  whose `VatSpec` names each family's reading of the Schematron: how categories are matched (plain
  or whitespace-normalized `cbc:ID`, with or without the `VAT` scheme filter), which party
  identifiers a line, allowance or charge of the category requires, what the rate must be, how the
  taxable amount reconciles (exact, or within one per rate) and whether an exemption reason is
  required or forbidden. `BR-IC-11`/`12`, `BR-O-11`-`14` and `BR-B-01`/`02` are explicit rules.
  
  The `BR-S/AF/AG-08` comparison is exact decimal arithmetic where the Schematron computes
  `TaxableAmount ± 1` in `xs:double`: for two-decimal amounts the two agree except when a document
  is exactly one off, which this implementation always rejects (the comparison is strict).

- [@albertfdp](https://github.com/albertfdp) - Add the lexical pre-pass: `validate()` now reports one fatal `EINV-XSD-LEXICAL` issue for every
  amount, quantity, percentage or numeric that is not an `xs:decimal` (`-1E2`, `NaN`, `INF`,
  `abc`, an empty value), every `cbc:ChargeIndicator` that is not an `xs:boolean` (`TRUE`) and
  every date that is not an `xs:date` (`2024-02-30`), at the leaf's path and XPath, with
  `data: { value, expected }`. The check is driven by the runtime schema's datatypes, so it runs
  on parsed and built documents alike and mirrors the XSD step that precedes the Schematron in
  the official pipeline.
  
  - Rules that cast such a value are skipped for that context node instead of failing or
    crashing: `ctx.dec()`, `ctx.sum()` and the `xs:date` helpers throw a `LexicalError`, which
    the engine recognises when the value is one the pre-pass reported. `BR-CO-13`/`15`/`16`/
    `17`/`25` and the `BR-*-05`..`07` rate rules no longer fail on a non-decimal operand, matching
    the Peppol rules (`R040`, `R046`, `R055`, `R120`, `R121`).
  - A `cbc:ChargeIndicator` that is not an `xs:boolean` (`TRUE`, `yes`, empty) is handled per
    node too. The rules whose context is the allowance or charge itself (`BR-31`..`44`,
    `BR-CO-05`..`08`/`21`..`24`, the `BR-*-06`/`07` rates, ...) leave that one node out and still
    judge every other allowance and charge. The rules that sum by indicator (`BR-CO-11`/`12`, the
    `BR-*-08` VAT sums, `PEPPOL-EN16931-R120` on that line) skip the test instead of summing a
    smaller set. `PEPPOL-EN16931-R043`/`R044` still read the text literally. `DK-R-016` reads the
    total as a decimal, so `-1E2` or `-INF` is now the pre-pass's rather than a Danish failure.
  - `DocumentView`'s `docAllowances`/`docCharges`/`lineAllowances`/`lineCharges` take an
    optional `AllowanceChargeSelection` (`{ unreadable: 'exclude' | 'throw' }`, new exported
    type): `exclude`, the default, leaves an unreadable indicator out; `throw` throws a
    `LexicalError` for it, for custom rules that sum a selection. `VatCategoryIndex` gains
    `unreadable`, the texts of the unreadable indicators of the category's document level
    allowances and charges, so code that implements or mocks the type must provide it.
  - `ValidationCounts` gains `testsSkippedByLexical` (rule x context node tests skipped from a
    test) and `rulesSkippedByLexical` (rules skipped from their gate or context selection);
    `evaluated + skippedByGate + rulesSkippedByLexical` is the ruleset's size.
  - `BR-CO-17` reports `data: { absent: 'taxAmount' | 'taxableAmount' }` where it used to say
    `invalid`, since a present value that is not a decimal no longer reaches the rule. A
    hand-built price allowance with a valueless `baseAmount: { currencyId }` now fails
    `PEPPOL-EN16931-R046` (an amount without a value is an empty sequence) instead of passing.
  - New exports: `XSD_LEXICAL_ID`, `LexicalError` and the `LexicalSpace` type.

### Patch Changes

- [@albertfdp](https://github.com/albertfdp) - Documentation: every package README now describes what the 0.1.0 release contains and links to the
  guide and reference in the repository's `docs/`.
  `@einvoice-ts/validator` and `einvoice-ts` also export the `WithTaxScheme` and
  `SpecCodeListId` types, which `taxSchemeIsVatExact()`, `taxSchemeIsVatNorm()` and
  `RuleContext.codes.has()` are typed with.

- [@albertfdp](https://github.com/albertfdp) - `PEPPOL-EN16931-R008` indexes the parser diagnostics once per validation instead of scanning them
  for every empty element the model holds, so reconciling a large parsed document with many
  `EINV-XML-EMPTY` diagnostics is no longer quadratic. The issues it reports are unchanged.
- Updated dependencies:
  - @einvoice-ts/core@0.1.0
