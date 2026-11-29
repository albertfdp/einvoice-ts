# Comparison with other libraries

How einvoice-ts compares with other libraries that validate Peppol BIS Billing 3.0 invoices, in
TypeScript, JavaScript, PHP and Java: how much of the specification each one checks, and how fast.

This is a one-off measurement, taken on 2026-11-29 with the versions listed below. It is not
re-run for each release, and every library in it, this one included, may have changed since.

## The libraries

| Library                                                                    | Version | Language   | How it checks the rules                                                                     |
| -------------------------------------------------------------------------- | ------- | ---------- | ------------------------------------------------------------------------------------------- |
| [einvoice-ts](https://github.com/albertfdp/einvoice-ts)                    | 0.4.1   | TypeScript | rules generated from the pinned CEN and Peppol Schematron                                   |
| [`@attestwire/en16931`](https://github.com/attestwire/en16931)             | 0.14.1  | TypeScript | rules written by hand (294 rules, according to its README)                                  |
| [`einvoicing`](https://github.com/esvit/einvoicing)                        | 0.0.3   | TypeScript | a UBL reader; `Document.validate()` runs its rulesets                                       |
| [SaxonJS](https://www.saxonica.com/saxon-js/) with the official Schematron | 2.7.0   | JavaScript | the official Schematron, compiled to XSLT and run by SaxonJS                                |
| [`intragile/php-einvoicing`](https://github.com/intragile/php-einvoicing)  | 1.3.0   | PHP        | the official Schematron, interpreted in PHP                                                 |
| [`josemmo/einvoicing`](https://github.com/josemmo/einvoicing)              | 0.3.1   | PHP        | a UBL reader; rules written by hand (27 EN 16931 rules and 4 Peppol rules)                  |
| [Saxon-HE](https://www.saxonica.com/) with the official Schematron (Java)  | 12.10   | Java       | the official validation pipeline, as phive and the KoSIT validator run it; performance only |

Left out: libraries that validate through a remote service (`@pixeldrive/peppol-toolkit`), that
generate or read UBL without checking rules (`peppol-bis-billing`, `@ekwo-ai/peppol-ubl`,
`@financica/ubl`, `num-num/ubl-invoice`), that only cover CII (`horstoeko/zugferd`), and
`peppol-validator`, whose Schematron step is the SaxonJS row.

## Method

**The reference.** Every document goes through the official validation pipeline: the UBL 2.1
XSD, then the CEN and Peppol Schematron of Peppol BIS Billing 3.0.21 (with the CEN rules it ships,
1.3.15), compiled to XSLT by SchXslt2 and run by Saxon-HE. This is the conformance pipeline
described in [Contributing](/reference/contributing#conformance). A document is valid when the XSD
accepts it and no fatal assert fails.

**The documents.** 3,837 in all:

- 1,837 from the specification itself: the Peppol examples and national examples, the CEN test
  files, and every test fragment of the Peppol and CEN test sets. The official pipeline accepts 60
  of them.
- 2,000 mutations of the Peppol examples: one or two small edits each (an amount off by a cent, a
  removed element, an invalid code, and so on). The official pipeline accepts 454 of them.

**The calls.** Each library validates each document once, in a process of its own, through its
documented API: `validateXml()` for einvoice-ts, `validate()` for `@attestwire/en16931`,
`UblReader` and then `validate()` for the two readers, and `Validator::en16931()` or
`Validator::peppol()` for `intragile/php-einvoicing`. Where a library lets the caller choose the
rules, it gets the ones the reference applies: EN 16931 alone for the CEN documents, Peppol for the
rest. `josemmo/einvoicing` stops at the first failed rule, so each of its rules was run separately
to collect every failure; the verdict is the same either way. A library that throws on a document
rejects it, and the throw counts as an error.

**The coverage figures.**

- _Valid accepted_: of the documents the official pipeline accepts, how many the library accepts.
  A miss is a false alarm on a valid invoice.
- _Invalid rejected_: of the documents the official pipeline rejects, how many the library
  rejects. A miss is an invalid invoice let through.
- _Rule recall_: of the (document, rule) pairs the Schematron reports as fatal, how many the
  library reports under the same rule id. _Precision_: of the official rule ids the library
  reports, how many the Schematron also reports on that document.
- _Rules always / never found_: of the distinct rules the Schematron reports, how many the library
  reports on every document where the Schematron does, and how many it never reports.

**The performance figures.** Each library validates the 40 complete documents the official
pipeline accepts (the examples and the CEN test files): 5 rounds untimed, then 20 rounds with every
call timed on its own, from the XML string to the verdict. _Load_ is the time to load the library
and its rules; _first_ is the first validation after that. einvoice-ts was installed from its
packed release tarballs, as from npm. The machine was an Apple M4 Pro with 24 GB of memory, with
Node 24.15, PHP 8.4.28 with opcache (in Docker, so in a Linux VM on the same machine) and Java 21.

## Coverage

### Documents from the specification

| Library                    | Valid accepted | Invalid rejected | Errors | Rule recall | Precision | Rules always / never found |
| -------------------------- | -------------- | ---------------- | -----: | ----------: | --------: | -------------------------- |
| einvoice-ts                | 60/60          | 1,765/1,777      |      0 |       99.2% |    100.0% | 278 / 64 of 356            |
| `@attestwire/en16931`      | 60/60          | 1,759/1,777      |      0 |       57.6% |     62.1% | 126 / 177 of 356           |
| `einvoicing`               | 41/60          | 427/1,777        |    446 |        0.0% |       n/a | 0 / 356 of 356             |
| SaxonJS                    | 60/60          | 1,776/1,777      |      0 |      100.0% |    100.0% | 356 / 0 of 356             |
| `intragile/php-einvoicing` | 60/60          | 1,776/1,777      |      0 |       98.8% |     99.8% | 335 / 21 of 356            |
| `josemmo/einvoicing`       | 60/60          | 1,676/1,777      |  1,498 |        3.3% |     93.5% | 0 / 346 of 356             |

### Mutations

| Library                    | Valid accepted | Invalid rejected | Errors | Rule recall | Precision | Rules always / never found |
| -------------------------- | -------------- | ---------------- | -----: | ----------: | --------: | -------------------------- |
| einvoice-ts                | 454/454        | 1,545/1,546      |      0 |      100.0% |    100.0% | 159 / 0 of 159             |
| `@attestwire/en16931`      | 453/454        | 1,133/1,546      |      0 |       49.2% |     85.3% | 85 / 32 of 159             |
| `einvoicing`               | 367/454        | 435/1,546        |    522 |        0.0% |       n/a | 0 / 159 of 159             |
| SaxonJS                    | 454/454        | 1,545/1,546      |    116 |      100.0% |    100.0% | 159 / 0 of 159             |
| `intragile/php-einvoicing` | 454/454        | 1,543/1,546      |      0 |       99.9% |    100.0% | 158 / 1 of 159             |
| `josemmo/einvoicing`       | 454/454        | 172/1,546        |     33 |        4.2% |     89.1% | 6 / 141 of 159             |

### Rule recall by rule family

Over all 3,837 documents. _Reported_ is how many (document, rule) pairs of the family the
Schematron reports.

| Family                       | Reported | einvoice-ts | `@attestwire/en16931` | `einvoicing` | SaxonJS | `intragile/php-einvoicing` | `josemmo/einvoicing` |
| ---------------------------- | -------: | ----------: | --------------------: | -----------: | ------: | -------------------------: | -------------------: |
| BR (core)                    |   21,484 |       99.9% |                 70.7% |         0.0% |  100.0% |                     100.0% |                 5.3% |
| BR-CO (calculations)         |    3,856 |       99.9% |                 35.4% |         0.0% |  100.0% |                      99.2% |                 0.0% |
| BR-CL (code lists)           |      615 |       99.5% |                 42.9% |         0.0% |  100.0% |                     100.0% |                 0.0% |
| BR-S, BR-Z, BR-E… (VAT)      |    2,497 |      100.0% |                 43.3% |         0.0% |  100.0% |                      85.7% |                 0.0% |
| UBL-CR, UBL-SR, UBL-DT       |      440 |       99.3% |                  0.0% |         0.0% |  100.0% |                     100.0% |                 0.0% |
| PEPPOL-EN16931               |    4,631 |      100.0% |                 30.3% |         0.0% |  100.0% |                     100.0% |                 0.1% |
| National (DE, DK, GR, IT, …) |      405 |       43.2% |                  0.0% |         0.0% |  100.0% |                     100.0% |                 0.0% |

## Performance

Medians and means are per document.

| Library                    | Runtime | Median   | Mean     | p95      | Documents/s | Load   | First  | Peak memory |
| -------------------------- | ------- | -------- | -------- | -------- | ----------: | ------ | ------ | ----------: |
| `einvoicing`               | Node 24 | 0.20 ms  | 0.23 ms  | 0.45 ms  |       4,346 | 47 ms  | 3 ms   |     175 MiB |
| `@attestwire/en16931`      | Node 24 | 0.28 ms  | 0.33 ms  | 0.65 ms  |       3,073 | 26 ms  | 10 ms  |     210 MiB |
| einvoice-ts                | Node 24 | 0.42 ms  | 0.47 ms  | 0.95 ms  |       2,137 | 42 ms  | 9 ms   |     131 MiB |
| `josemmo/einvoicing`       | PHP 8.4 | 0.56 ms  | 0.63 ms  | 1.04 ms  |       1,591 | 4 ms   | 8 ms   |      33 MiB |
| Saxon-HE, Schematron only  | Java 21 | 1.53 ms  | 1.83 ms  | 3.59 ms  |         548 | 815 ms | 103 ms |     568 MiB |
| Saxon-HE, XSD + Schematron | Java 21 | 1.88 ms  | 2.12 ms  | 3.94 ms  |         471 | 987 ms | 137 ms |     562 MiB |
| `intragile/php-einvoicing` | PHP 8.4 | 14.51 ms | 16.45 ms | 31.11 ms |          61 | 84 ms  | 50 ms  |      58 MiB |
| SaxonJS                    | Node 24 | 41.45 ms | 43.90 ms | 68.68 ms |          23 | 147 ms | 214 ms |     639 MiB |

`einvoicing` and `josemmo/einvoicing` run few or no rules, so their times are mostly reading the
document. Peak memory is the peak resident set size of the whole process, documents included.

## Reading the numbers

- **einvoice-ts was built against these documents.** Its agreement with the official pipeline is
  tested on the same specification documents and with the same kinds of mutation (other mutations
  of the same kinds here), and the other libraries were not. The documents are the specification's
  own tests, so they are a fair test of conformance, but part of the lead is home advantage.
- **Most test fragments are incomplete documents.** Each is written to trigger one rule, so it
  fails many others too, and the official pipeline rejects almost all of them. A library that
  rejects everything would score well on _invalid rejected_. Read that column next to _valid
  accepted_ and the rule recall.
- **Rule ids measure agreement with the Schematron, not whether a finding is right.** When a whole
  group is missing, the Schematron reports the rule whose context exists, such as BR-08 for a
  seller without a postal address. A library that checks its own model may report a neighbouring
  rule instead (BR-09, the country code), or rules the Schematron cannot evaluate without their
  context (BR-12 to BR-15 on a fragment without totals). Either counts as a miss and a false
  positive. `@attestwire/en16931` does this on many test fragments, which accounts for most of its
  lower precision on the specification documents.
- **Errors count as rejections.** The two readers throw on many test fragments, which raises
  their _invalid rejected_. `einvoicing` also throws on 19 of the 60 valid documents, for example
  on a document without payment means or an allowance whose tax category it cannot find. The SaxonJS errors are
  Schematron dynamic errors, such as an empty date, which Saxon-HE raises on the same documents;
  the official pipeline rejects those documents too.
- **`einvoicing` has no Peppol rules.** Its Peppol ruleset is empty. Its Danish ruleset has one
  rule, but it shares the Peppol customization id and is never selected.
- **Versions differ.** `intragile/php-einvoicing` ships Peppol 3.0.22 (with CEN 1.3.16) and CEN
  1.3.17 for plain EN 16931; the reference uses Peppol 3.0.21 with CEN 1.3.15. Almost all of its
  misses are on the CEN documents it validates with 1.3.17, so they are rule changes between
  releases rather than bugs.
- **National rules.** The Peppol Schematron applies national rules (DE, DK, GR, IT, NL, NO, SE)
  by supplier country. einvoice-ts implements the Danish ones only, so it misses the others: the
  12 invalid specification documents it accepts all fail a German or Dutch rule.
- **The XSD.** Only einvoice-ts (through its structural checks) and the Saxon-HE row with the XSD
  check the UBL schema. A document that only the XSD rejects counts against the others; there are
  few.
- **Performance is one machine and one run.** The figures come from a few dozen realistic
  documents, not a controlled benchmark: compare orders of magnitude, not the last digit. Load and
  first-call times include each runtime's start-up work for the library, such as the JVM compiling
  the XSLT or SaxonJS reading the compiled stylesheet, but not the process start.
