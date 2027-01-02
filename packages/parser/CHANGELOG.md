# @einvoice-ts/parser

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

- [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab) [@albertfdp](https://github.com/albertfdp) - `parse()`, `parseInvoice()`, `parseCreditNote()` and `validateXml()` reject a document whose
  elements nest deeper than 1,000 levels with an `XmlSyntaxError` that points at the start tag past
  the limit. Before, about 20,000 nested elements made the XML parser overflow the call stack, and a
  `RangeError` escaped instead of one of the documented errors.
- Updated dependencies [[`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab), [`c7df9d1`](https://github.com/albertfdp/einvoice-ts/commit/c7df9d1c9d8032a40c48c48b8554511ddd4e64ab)]:
  - @einvoice-ts/core@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies:
  - @einvoice-ts/core@0.3.0

## 0.2.0

### Minor Changes

- [@albertfdp](https://github.com/albertfdp) - `ParseResult` has a `locate(xpath)` function that gives the line, column and offset in the source
  XML of the element an XPath names, spelled as the diagnostics and the validator's issues spell it
  (`/ubl:Invoice/cac:InvoiceLine[2]/cbc:ID`). A step without a position is its first occurrence, an
  XPath ending in an attribute names its element, and elements the model dropped are found at the
  XPath their diagnostic reports. The walk only records where elements start; the index is built on
  the first call.

### Patch Changes

- [@albertfdp](https://github.com/albertfdp) - `DocumentKindError` spells kinds as the `kind` discriminant does in both packages. `parseInvoice()`
  given a credit note now reports `expected: 'Invoice'` and `actual: 'CreditNote'` ("expected Invoice,
  found CreditNote"), where it said `invoice` and `creditNote`. `validate()` given a document without
  a `kind` now says "found no `kind`", where it said "found undefined".
- Updated dependencies:
  - @einvoice-ts/core@0.2.0

## 0.1.0

### Minor Changes

- [@albertfdp](https://github.com/albertfdp) - Count the `UBL-SR` caps per Schematron context, and report each one once per context, as the
  Schematron does.
  
  - A cap counts every element it selects inside its context element: mapped ones, ones over a
    sibling cap, and ones anywhere below an element the parser drops. One classified tax category in
    each of two `cac:Item`s is `UBL-SR-48`, and two `cac:PartyName/cbc:Name` in a dropped second
    `cac:TaxRepresentativeParty` are `UBL-SR-22`. Three line notes are `UBL-SR-34` once, not twice.
  - A cap diagnostic points at the occurrence that takes its context past the cap, and carries the
    Schematron context as `contextPath` and `contextXPath` (`/ubl:Invoice` for a cap on the
    document).
  - `UBL-SR-48` is the parser's alone, and checks both bounds: a line whose items hold no classified
    tax category is reported at the line, with `data.min` and `data.path`.
  - `UBL-SR-12` and `UBL-SR-13` join the tables and count the supplier's company ids in every tax
    scheme. The parser decides them for a parsed document, and the validator checks them on a
    document built in code.
  - `UBL-SR-19`, `20` and `21` table their count, and the validator keeps their payee name
    comparison.
  - `UblSrRule` gains `min`, and `UblSrSpecial` gains `tax-scheme-not-vat` and `scheme-id-not-sepa`.
  - Every element in a dropped subtree has its true positional XPath (`cac:Item[2]`,
    `cac:Signature[2]`) next to the model path it maps to. The forbidden-element rules and the caps
    are also checked below an element that has no schema node: two address lines under
    `cac:Signature/cac:SignatoryParty/cac:PostalAddress` are `UBL-SR-51`.

- [@albertfdp](https://github.com/albertfdp) - Report the structural diagnostics the Schematron raises inside the elements the parser drops, match
  the structural rules by namespace, and report the count-based `UBL-SR` caps under their own ids.
  
  - Unknown, forbidden and over-cap elements are walked for diagnostics only; nothing in them enters
    the model. The walk keeps its own stack, so deep nesting does not grow the call stack.
    - On every element below one: `EINV-XML-EMPTY` for an empty element
      (`<cac:Signature><cbc:ID/></cac:Signature>`), `UBL-DT-01` on the raw text of an amount, and
      the attribute rules `UBL-DT-08..28`, `UBL-CR-648..679` and `UBL-SR-46`
      (`<cbc:UUID schemeName="x">` is now `UBL-CR-005` and `UBL-DT-08`).
    - Below a dropped element that has a schema node, such as an over-cap `cac:InvoicePeriod`: also
      the forbidden-element rules, and a child over its sibling cap under its `UBL-SR` id (a
      `cbc:StartTime` in a second invoice period is `UBL-CR-012`).
    - Each finding is reported once, at the element's own offset. Inside an over-cap element, it
      uses the model path and XPath the model would have given the content.
  - Document-wide caps count every occurrence, dropped ones included, and are reported once per
    document: two payment due dates in an invoice are `UBL-CR-412` twice and `UBL-SR-45` once.
  - The structural tables name elements by their qualified name (`cac:InvoicePeriod`, `cbc:UUID`),
    and `segments`, `childSegments`, `contextSegments` and `allowedOn` change accordingly. The parser
    matches a document's elements by namespace, so an element in another namespace, or in the wrong
    UBL namespace, never matches a rule: `<x:UUID>` is `EINV-XML-UNKNOWN-ELEMENT`, not `UBL-CR-005`.
  - `UBL-SR-48` and `UBL-SR-51`
    (`not(cac:AddressLine) or count(cac:AddressLine) = 1`) are reported under their own ids instead
    of `EINV-XML-CARDINALITY`. `UBL-SR-18` counts the company ids of every buyer VAT tax scheme,
    including one over the cap. The generated `UblSrRule` gains an optional `special`
    (`UblSrSpecial`), and `UBL_RULE_TABLE` also words `UBL-DT-01`.
  - Three upstream namespace typos in the CEN Schematron are handled explicitly, and codegen now
    checks every table segment against the pinned UBL 2.1 schemas.
    - `UBL-CR-629` and `UBL-CR-630` name `cbc:ValidityPeriod` and `cbc:PriceList`, which exist only
      as `cac:`. The tables match the `cac:` elements, so a price's validity period or price list is
      still the warning these rules describe, not a fatal unknown element.
    - `UBL-CR-674` names `cbc:PrimaryAccountNumber`, which does not exist, so it never fires on a
      schema-valid document.

- [@albertfdp](https://github.com/albertfdp) - Add `parse()`, `parseInvoice()` and `parseCreditNote()`: namespace-aware, schema-driven parsing of
  Peppol BIS Billing 3.0 UBL documents into the `Unchecked*` model, with the structural diagnostics
  of the EN 16931 UBL syntax rules.
  
  - `ParseResult<T> { document, diagnostics, ok }`. The model is always returned, mapped as far as
    the document allowed, so one parse plus one validation report every problem at once. Only the
    three things the caller has to fix in code are thrown: `XmlSyntaxError`,
    `UnsupportedDocumentError` and `DocumentKindError`.
  - Documents are matched on namespace URIs, never on prefixes; a byte order mark does not shift the
    reported positions; no document type declaration is ever expanded, so an XXE payload is a syntax
    error rather than a file read.
  - The runtime schema of `@einvoice-ts/core` drives the mapping: known children are assigned to their
    model property (repeated ones into arrays), declared attributes to theirs, and leaf text is kept
    verbatim.
  - Structural diagnostics carry the specification's own id, wording and severity - `UBL-CR-xxx` for
    a forbidden element or attribute (longest path wins, and the conditional rules are evaluated),
    `UBL-SR-xx` for an element that appears too often (counted between siblings, or over the whole
    document for the rules whose Schematron context is the document element), `UBL-DT-08..28` for an
    attribute forbidden everywhere - and fall back to `EINV-XML-UNKNOWN-ELEMENT`,
    `EINV-XML-UNKNOWN-ATTRIBUTE`, `EINV-XML-CARDINALITY`, `EINV-XML-ORDER`,
    `EINV-XML-MIXED-CONTENT` and `EINV-XML-EMPTY`. Each one carries `path`, `pathString`, `xpath`,
    `location { offset, line, column }` and its `family` (`UBL-CR`, `UBL-SR`, `UBL-DT` or `xml`).
  - Also exported: the generated structural tables, now including `UBL_RULE_TABLE` - the wording and
    severity of every rule they name.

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
