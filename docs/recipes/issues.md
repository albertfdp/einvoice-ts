# Handling validation issues

What `validate()`, `validateXml()` and `parse()` report, and how to act on it: the fields of an
[`Issue`](/api/einvoice-ts/interfaces/Issue), fixing a document by rule id, where the
parser's diagnostics point, and the
[`ValidationError`](/api/einvoice-ts/classes/ValidationError) of `assertValid()`. The rule ids and messages are those of the
[rule index](/reference/generated/rules-index).

## What an issue says

<<< @/snippets/issues/issues.ts#anatomy

`path` is the same place as `pathString`, as an array. An issue can also carry `bt` (the business
terms the rule is about), `data` (expected and actual values), `contextXPath` (the element the rule
was evaluated on) and `ruleset` (the composition that ran).

## Fix by rule id

Rule ids change far less often than messages, so test ids in your code. Messages are the
specification's wording and may change with any release.

<<< @/snippets/issues/issues.ts#by-id

## Parser diagnostics

Diagnostics of the parser also carry a `location`, with the line and column in the XML.
`validateXml()` gives its other issues one too (see [Values the schema would reject](#values-the-schema-would-reject)):
the start tag of the element the issue names, or, for an element the document lacks, of the element
the rule was checked on. `validate()` works on a model with no XML behind it, so its issues have no
`location`; `parse()` returns `locate(xpath)` to look one up yourself.

<<< @/snippets/issues/issues.ts#parser

The ids are the syntax rules of EN 16931 (`UBL-CR-*`, `UBL-SR-*`, `UBL-DT-*`) or, where no rule covers
the problem, this library's `EINV-XML-*` codes.

## Values the schema would reject

A decimal, boolean or date written in a form the UBL schema does not allow is reported once as
`EINV-XSD-LEXICAL`, and the rules that would read the value skip it rather than report follow-up
errors.

The same issue reports any text or attribute value that holds a character XML 1.0 does not allow:
a control character other than tab, line feed and carriage return, `U+FFFE`, `U+FFFF`, or half of
a surrogate pair. Its message names the code point (`U+000C`), and `data.value` keeps the text as
it is. `parse()` never returns such a value, so this only concerns documents you build.

<<< @/snippets/issues/issues.ts#lexical

## ValidationError

`assertValid()` throws a `ValidationError` whose message lists the fatal rule ids and whose `issues`
holds every issue, warnings included.

<<< @/snippets/issues/issues.ts#validation-error
