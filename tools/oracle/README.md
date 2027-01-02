# Schematron oracle

Checks that `validateXml()` from `einvoice-ts` reports what the official Peppol BIS Billing
3.0 validation pipeline reports. Every document of a corpus is validated against the pinned UBL
2.1 XSDs (with `xmllint-wasm`) and the pinned CEN and Peppol Schematron files (compiled with
SchXslt2, run through Saxon-HE); each document's failed asserts and verdict are compared with the
library's issues and `ok`, and every difference must be listed, with its reason, in
[`known-oracle-differences.ts`](./known-oracle-differences.ts).

Private and dev-only: nothing here is published.

## Running it

It needs a real Java runtime, version 17 or later (CI uses Temurin 21; Java 26 works too), and
`pnpm spec:fetch` once.

```sh
pnpm test:oracle      # parity over the official corpus, the fixtures and the probes
pnpm test:oracle -u   # the same, rewriting parity-summary.json and saxon-unicode.json when stale
pnpm test:mutation    # the mutation suite (nightly in CI, or a PR labelled oracle-full)
```

Java is looked up as `$JAVA_HOME/bin/java` when `JAVA_HOME` is set, then as `java` on the `PATH`,
and counts only when `java -version` succeeds. Without a usable Java, both suites print why and
report a test named `did not run: no usable Java runtime (...)` (the scripts use the verbose
reporter so the reason shows). On macOS, `/usr/bin/java` is a stub launcher that exists even
without a JDK and fails when run, so it counts as no Java. Install a JDK, for example:

```sh
brew install --cask temurin@21
```

Homebrew's `openjdk` formula is keg-only: either link it into `/Library/Java/JavaVirtualMachines`
as the formula's caveats describe, or point `JAVA_HOME` at it for the run:

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home pnpm test:oracle
```

The first run downloads the jars pinned in [`oracle.lock.json`](./oracle.lock.json) (Saxon-HE
12.10, xmlresolver 5.3.3 and its data jar, SchXslt2 1.11.2), verifies their sha256, and compiles
each Schematron file once. Everything goes to `.cache/` (gitignored; cached in CI by the lock
hashes), including the SVRL report of every document, keyed by its sha256. Only reports are
cached: a document the Schematron cannot evaluate is evaluated again on the next run, and a Saxon
failure that is not about a document (a killed JVM, no memory) fails the run. `rm -rf
tools/oracle/.cache/svrl` starts the report cache afresh.

To see what the Schematron says about any file:

```sh
pnpm --filter @einvoice-ts/oracle oracle:run -- path/to/invoice.xml
pnpm --filter @einvoice-ts/oracle oracle:run -- path/to/invoice.xml --oioubl   # OIOUBL 2.1
```

## OIOUBL 2.1

`oioubl.ts` runs the official OIOUBL 2.1 Schematron of the Danish Business Authority, release
1.17.2 as pinned in `spec/spec.lock.json` (the `oioubl` source). The release ships its Schematron
compiled, so the oracle runs `Stylesheets/OIOUBL_Invoice_Schematron.xsl` and
`OIOUBL_CreditNote_Schematron.xsl` as published, through the same Saxon-HE, choosing the stylesheet
by the document's root element; there is no SchXslt2 step. The stylesheets were written for
msxsl, declare XSLT 2.0 and run on Saxon-HE 12 unchanged.

They do not write SVRL. Their report is a `<Schematron>` element with one `<Error>` per failed
assert (`<Description>`, `<Xpath>`), and the asserts have no `id` or `flag`: the rule id is the
bracketed prefix of the message (`[F-INV012] …`), an `F-` id is fatal and a `W-` id a warning. The
`OIOUBL-Common-GP*` emission-data rules have no letter; they count as fatal, as every failed assert
is written as an `<Error>`. Locations are the stylesheets' own paths (`/Invoice[1]/cbc:Note[1]`),
not SchXslt2's EQNames. Reports are cached like the SVRL ones, keyed by the stylesheet and the jars.

`oioubl-examples.test.ts` (part of `pnpm test:oracle`) checks that the stylesheets accept every
Invoice and CreditNote example of the release, and that two edited examples fail exactly the rules
they break.

`oioubl-evaluator-parity.test.ts` (part of `pnpm test:oracle`) compares `validate()` of
`einvoice-ts/oioubl` with the official pipeline per document: xmllint on the pinned UBL 2.1 schemas
(`xsd.ts`), then Saxon on the compiled stylesheet. On every Invoice and CreditNote example of the
release, the two OIOUBL 2.02 fixtures of `packages/einvoice/test/fixtures` and every edit of
`oioubl-edits.ts`, the rules fail exactly the asserts Saxon fails (ids, flags and locations), the
UBL 2.1 structure step reports an issue exactly where xmllint rejects the document, and the verdict
is the official one. Where Saxon stops at a dynamic error, the first `EINV-RULE-ERROR` has the code
Saxon stops with. `oioubl-evaluator.ts` reads `validate()`'s result in the oracle's terms.

## The XPath evaluator

The validator's internal XPath 2.0-subset evaluator (`packages/validator/src/xpath`, not exported)
is what will run the official Schematron as data. Four suites of `pnpm test:oracle` hold it to
Saxon:

- `xpath-conformance.test.ts` runs every case of the evaluator's conformance table
  (`packages/validator/test/xpath/conformance.ts`) through Saxon-HE, one small stylesheet per
  case, all in one JVM through `fn:transform()` (`xpath.ts`), and expects the value the table
  states: a case's items, or, for a test case, its effective boolean value as the test of an
  `xsl:when`, which is how the compiled Schematron evaluates an assert and where Saxon stops at
  the item that decides. The validator's tests run the same table through the evaluator.
- `oioubl-evaluator-parity.test.ts` runs the OIOUBL 2.1 rule table through the evaluator, as
  `validate()` of `einvoice-ts/oioubl` runs it (`packages/validator/src/oioubl/run.ts`), and
  compares the failed asserts and their locations with Saxon's (above). The table is what
  `pnpm codegen` reads from the compiled stylesheets (`scripts/codegen/generate-oioubl-rules.ts`),
  written to `packages/validator/src/generated/oioubl.rules.generated.ts`.
  `oioubl-evaluator.test.ts` checks the same without Java, in `pnpm test`, and fails when that file
  is stale.
- The shadow run of the CEN Schematron, in `parity.test.ts`: `cen-evaluator.ts` compiles the
  pinned `CEN-EN16931-UBL.sch` into a rule table at test time (in memory only; nothing is written
  or published) and runs it through the evaluator with the semantics of the stylesheet SchXslt2
  compiles. `cen-shadow.ts` compares the result with Saxon's report of the same document, which
  the parity run already has: per document and rule id, the same failed asserts with the same
  flags at the same `fn:path()` locations, and where Saxon stops with a dynamic error, an error
  with the same code. Every disagreement fails the test and is listed in
  `.cache/reports/cen-evaluator.{json,md}` with both sides' findings, beside per-rule counts.
  The mutation suite runs the same comparison over its mutations (`cen-evaluator-mutation.*`).
  `cen-evaluator.test.ts` and `cen-shadow.test.ts` check the table and the comparison without
  Java, in `pnpm test`.
- `saxon-unicode.test.ts` asks the pinned Saxon for its own character tables (`saxon-unicode.ts`):
  the characters of each Unicode general category the pinned Schematrons' regular expressions
  reach, and the characters outside ASCII its `upper-case()` maps to ASCII. Saxon's tables are of
  about Unicode 6, a JavaScript runtime's of its own version. The answers are committed as
  `saxon-unicode.json`, the test fails when the file is stale, and `pnpm test:oracle -u` rewrites
  it; `pnpm codegen` then writes the evaluator's tables (`unicode.generated.ts`) from it, and
  fails when a pinned Schematron (the CEN, Peppol or OIOUBL one) reaches a category the file has
  no table for, or has a regular expression outside the evaluator's subset.
  `saxon-unicode-tables.test.ts` checks, without Java, that the evaluator's `upper-case()` gives
  Saxon's result on every character whose result is ASCII.

`pnpm exec tsx tools/oracle/oioubl-evaluator.ts [<file.xml>...]` prints what `validate()` of
`einvoice-ts/oioubl` finds on the official examples, or on the given files: the UBL 2.1 structure
step's issues and each failed check with its message. It refuses a document with an internal DTD
subset: the tree drops it, while Saxon and xmllint apply its attribute defaults.
`pnpm exec tsx tools/oracle/cen-evaluator.ts <file.xml>...` prints what the evaluator finds with
the CEN Schematron.

`pnpm exec tsx tools/oracle/oioubl-mutants.ts [values|dupgarbage|structure|attributes ...]` is the
same comparison, through `validate()`, on mutants (`oioubl-mutants.ts`): edits of the examples
and of an enriched invoice and credit note, one value, element or attribute at a time, made in
memory and never written to the repository. Every base is valid: the command first runs the bases
through xmllint and Saxon, and stops when the official pipeline rejects one. Each mutant also runs
through xmllint, and the structure step must reject exactly the mutants xmllint rejects, with the
official verdict. A mutant xmllint rejects only for elements the signature schemas UBL 2.1 imports
declare (`ds:Signature` in `ext:ExtensionContent`), which the structure step does not check, is
counted apart, and its rules are still compared; so is one `validate()` refuses as XML that is not
namespace-well-formed where xmllint rejects it too. The command is opt-in and takes some minutes
for each kind. It prints how many mutants differ, by signature, writes each difference to
`.cache/reports/oioubl-mutants-<kind>.json`, and exits with 1 when any mutant differs.
`oioubl-mutants.test.ts` covers its parts without Java.

## What is compared

- **Corpus** (`corpus.ts`, `probes.ts`): the Peppol examples and national examples, the CEN
  `test/testfiles`, every `<test>` fragment of every Peppol and CEN testSet, the repository's
  fixtures (the serializer's complete documents, builder output, round-tripped examples), and the
  probes: base-invoice edits that pin each divergence the official corpus does not reach.
- **Compositions**: CEN documents run the CEN Schematron against `[en16931Ruleset]`; Peppol
  documents run both files against `[en16931Ruleset, peppolRuleset]`, plus `dkRuleset` when the
  supplier's address country is `DK`, since the official validator applies national rules by
  supplier country.
- **Policy** (`compare.ts`): per document and rule id, both sides report it or neither does, with
  the same flag, at the same multiset of canonical locations; rules whose context is the document
  element are compared as reported or not. The library's own `EINV-*` ids are counted apart. When
  one Schematron file cannot evaluate a document, the other file's report is still compared, with
  the library's issues on that file's rules.
- **Verdicts** (`parity.ts`): per document, the official verdict (the UBL 2.1 XSD, then the
  Schematron: any `fatal` failed assert, or a file that cannot run, rejects) against
  `validateXml(...).ok`. None of the official side depends on the library. When the verdicts differ
  through the XSD step, an `(xsd)` difference is recorded and must be explained; a fatal
  `EINV-XML-*` check on a document the official pipeline accepts is recorded even beside fatal
  rules. The library may accept what the official pipeline rejects only under
  `ACCEPTANCE_CATEGORIES` (the postponed national rules, the xs:double arithmetic of slot 08 and
  Saxon's ordering of a negative zero in untyped comparisons) or an entry with `allowsAcceptance`
  (a tracked library bug), and reject what it accepts only through an entry with `allowsRejection`
  (a tracked library bug).
- **Mutation suite** (`mutate.ts`): deterministic mutations of the official examples, compared the
  same way.

Every difference must match an entry of `known-oracle-differences.ts`: a category, a reason, a
link, and a narrow matcher (rule id, kind of difference, and evidence in the document). The parity
test also fails when an entry no longer matches anything. `library-bug` entries are differences
the library should not have, each linking its follow-up issue; delete the entry with the fix.

CI (`.github/workflows/conformance.yml`) writes `.cache/reports/parity.{json,md}` and
`mutation.{json,md}`, with the verdict counts, every verdict mismatch and its explanation, the
official examples' verdicts and the documents left out, shows the Markdown in the job summary, and
uploads them with the regenerated `parity-summary.json`.

## Rule coverage data

`parity-summary.json` records, per rule id, how often the Schematron fired it over the corpus and
which categories of known differences touched it, plus the corpus and verdict counts. The parity
test fails when it is stale and says how to refresh it (see CONTRIBUTING.md: `pnpm test:oracle -u`
with Java, or the conformance job's artifact without). `scripts/codegen/generate-rule-coverage.ts`
joins it with the rule index, the rule modules, the official testSets and the coverage gate's
exceptions into `docs/reference/generated/rule-coverage.generated.json` (guarded by
`pnpm codegen:check`), which the generated rule reference renders. Its format is the
`RuleCoverage` type of that generator:

- `source`: the pinned Peppol release the rules come from;
- `oracle`: the parity corpus and how many differences each known difference explained;
- `rules[id]`: `family`; `status` (`implemented`, `postponed` or `disabled`); `implementedBy`
  (`parser`, `validator` or both) and `files` (the implementing files); `officialTests` (how many
  official `<test>`s assert on the id); `note` (why an id is postponed, disabled or unreachable);
  and `parity`: `status` (`exercised`, `not-exercised`, `postponed`, `disabled` or `unreachable`),
  `reports` and `documents` (how often and where the Schematron reported it), and
  `knownDifferences` (the categories seen on it).
