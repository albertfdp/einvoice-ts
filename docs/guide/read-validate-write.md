# Parsing, validating and serializing

The pipeline has four steps, each in its own package: `parse()` turns XML into the model,
`validate()` checks a document against a ruleset, `createInvoice()` builds one, and `serialize()`
writes XML. Only `validate()` checks rules.

## Parse

<<< @/snippets/read-validate-write/parse.ts#parse

[`parse()`](/api/einvoice-ts/functions/parse) detects whether the document is an invoice or
a credit note; `parseInvoice()` and
`parseCreditNote()` narrow the result. The document is always returned, however broken, so one
parse and one validation report every problem at once. Values stay text, exactly as written: the
parser never trims or converts them.

`diagnostics` lists what is wrong with the XML's structure, under the EN 16931 syntax rule ids
(`UBL-CR-*` for elements the Peppol subset does not use, `UBL-SR-*` for elements that occur too
often, `UBL-DT-*` for attributes that are not allowed) or, where no rule covers it, under this
library's `EINV-XML-*` codes. `ok` is `false` when one of them is fatal.

`dropped` lists the elements the model has no place for, each with its content: an element the
Peppol subset forbids, one UBL does not define there, or an occurrence past the model's cap. Pass
it to `validate()` with `diagnostics`, as below, so that the rules check that content too, as the
official validator does. `droppedAttributes` lists the attributes the Peppol subset does not
declare on an element the model holds, such as OIOUBL's `schemeID="DK:SE"` on a VAT number; the
validator does not read it. To read what a document states beyond the Peppol model, such as an
OIOUBL invoice's due date, see [OIOUBL and other UBL documents](/recipes/oioubl).

Three errors are thrown instead, because they are about the call rather than the document:

| Error                      | When                                                                   |
| -------------------------- | ---------------------------------------------------------------------- |
| `XmlSyntaxError`           | The text is not well-formed XML.                                       |
| `UnsupportedDocumentError` | The root element is neither a UBL `Invoice` nor a UBL `CreditNote`.    |
| `DocumentKindError`        | `parseInvoice()` got a credit note, or `parseCreditNote()` an invoice. |

Elements may nest at most 1,000 levels deep, counting the root element as the first. Real UBL
documents nest fewer than 20 levels, so a deeper file is hostile or broken: it is rejected with an
`XmlSyntaxError` that points at the start tag past the limit, never with a stack overflow. These
three classes are the only errors parsing throws, whatever the input, so an app that parses
untrusted uploads can treat them as a rejected file.

## Validate

<<< @/snippets/read-validate-write/validate.ts#validate

[`validate()`](/api/einvoice-ts/functions/validate) takes a parsed or a built document and
returns every issue: `issues` in evaluation
order, split into `fatal` and `warnings`. `ok` is `true` when nothing is fatal, and only then does
`result.document` hold the document, typed as the canonical `Invoice` or `CreditNote`.

Rule failures are never thrown. A rule that crashes becomes one fatal `EINV-RULE-ERROR` issue, so
a run always completes. Without a `ruleset` option, the rules come from the customization id; see
[which rules run by default](./concepts#which-rules-run-by-default).

A decimal, boolean or date the UBL schema would reject (`12,50`, `TRUE`, `2017-13-01`) is reported
once, as a fatal `EINV-XSD-LEXICAL` issue, and the rules that would read the value are skipped for
it. That mirrors the official pipeline, which validates against the XSD before it runs the rules.
So is any text or attribute value that holds a character XML 1.0 does not allow, such as a form feed
or a NUL pasted from a PDF: no XML document can carry it.

To fail fast instead, [`assertValid()`](/api/einvoice-ts/functions/assertValid) returns the
canonical document or throws a [`ValidationError`](/api/einvoice-ts/classes/ValidationError)
whose `issues` list what was found:

<<< @/snippets/read-validate-write/validate.ts#assert

## Parse and validate in one call

<<< @/snippets/read-validate-write/validate-xml.ts#validate-xml

[`validateXml()`](/api/einvoice-ts/functions/validateXml) from `einvoice-ts` parses
the XML and validates the document against the
same composition `validate()` would pick. The parser's diagnostics come first in `issues` and
count towards `ok`, so a document with a fatal structural problem is not valid even when every rule
passes. Your ruleset's `disable` and `override` of structural ids apply to them; `diagnostics` keeps
the parser's report unfiltered. Every issue it can place in the XML carries a `location`: the line
and column of the element it is about or, for an element the document lacks (when neither the
issue's `data.xpath` nor its `xpath` is in the document), of the rule's context element, the
element it is missing from.

## Serialize

<<< @/snippets/read-validate-write/serialize.ts#serialize

[`serialize()`](/api/einvoice-ts/functions/serialize) accepts a canonical or a parsed
document and writes the elements in schema order.
It applies no defaults and computes nothing: pass the document through `createInvoice()` or
`createCreditNote()` for that. A value that is not a string where the schema expects text, such as
a number, throws a `TypeError` naming the element's XPath. A text or attribute value that holds a
character XML 1.0 does not allow throws a `RangeError` naming the XPath and the code point, because
no escape can write it; `validate()` reports the same value as `EINV-XSD-LEXICAL`.
