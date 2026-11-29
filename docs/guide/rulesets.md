# Rulesets and extensions

A ruleset is a constant that holds rules. You validate against an ordered list of rulesets, and each
constant in the list builds on the ones before it, as later entries of an ESLint flat config do.
This page covers the built-in rulesets, how a list is composed, and how to write your own: custom
rules, disabling and softening rules, defaults, and registration for a customization id.

## The built-in rulesets

| Constant               | Id                | Requires         | Rules                                                                      |
| ---------------------- | ----------------- | ---------------- | -------------------------------------------------------------------------- |
| `en16931Ruleset`       | `en16931`         | -                | EN 16931: `BR-*`, and the `UBL-*` rules the model can show                 |
| `peppolRuleset`        | `peppol`          | `en16931Ruleset` | Peppol BIS Billing 3.0: `PEPPOL-EN16931-*`, `PEPPOL-COMMON-*`              |
| `dkRuleset`            | `dk`              | `peppolRuleset`  | Danish national rules `DK-R-*`, for suppliers with a Danish address        |
| `esFaceRuleset`        | `es-face`         | `en16931Ruleset` | CIUS-ES-FACE 1.0.0 `ES-FACE-R*`, for Spanish public administrations        |
| `esFaceLenientRuleset` | `es-face-lenient` | `esFaceRuleset`  | Disables `ES-FACE-R007`: accepts a last DIR3 unit without its closing `\|` |

## Compose a list

<<< @/snippets/rulesets/compose.ts#compose

`requires` means "must appear earlier in the list". A list that leaves out a requirement, puts it
later (`[peppolRuleset, en16931Ruleset]`), names a constant twice or is empty throws a
`RulesetError`. Rules run in list order, so issues are reported in that order too, and
`result.ruleset` names the composition that ran.

## A company ruleset

Say ACME, a buyer, wants every invoice to carry its purchase order number, does not care about a
missing supporting document id, and receives documents from an old export that leaves out the
profile id. That is one constant, made with
[`defineRuleset()`](/api/@albertfdp/einvoice/functions/defineRuleset) and
[`rule.custom()`](/api/@albertfdp/einvoice/variables/rule):

<<< @/snippets/rulesets/company.ts#define

Each constant in a list is applied in turn:

1. `rules` are added. `rule.custom()` takes the severity and message inline and refuses the ids of
   the specification and ids starting with `EINV-`, which the library reserves; `at` anchors the
   rule at a model path (`'document'`, `'invoiceLine[]'`), and `test` returns `true`, `false`, or
   `{ at, data }` to point at the offending element.
2. `disable` removes rules defined earlier in the list, by id or glob (`'BR-CO-*'`). An entry that
   matches nothing throws, and so does a glob that starts with `*` (`'*-CR-001'`): it could match
   the library's own `EINV-` ids, so start it with a family prefix such as `'UBL-CR-*'`. An entry
   that matches a rule the same constant defines or replaces throws too: a constant cannot disable
   its own rules.
3. `override` patches `severity`, `message`, `test`, `when` or `context` of rules defined earlier.
   When two constants patch the same field, the later one wins.

`normalize` hooks run before the rules, in list order, on the document being validated.

<<< @/snippets/rulesets/company.ts#compose

::: warning `disable` cannot be undone
Once a constant disables a rule, no later constant can bring it back: an `override` of it throws,
and so does a constant that defines a rule with the same id. To change what a rule checks, list it
in `override` with a new `test` instead of disabling it.
:::

## Register it for a customization id

Documents that declare ACME's customization id can pick up the composition without a `ruleset`
option:

<<< @/snippets/rulesets/company.ts#register

[`registerRuleset()`](/api/@albertfdp/einvoice/functions/registerRuleset) compiles the list
immediately, so a broken composition fails when you register
it. A document's rules are resolved in this order: the `ruleset` option, an exact customization id
match, the longest registered prefix among registrations with `matchPrefix: true`, then the
default. The built-in Peppol registration matches by prefix, so an exact registration of a
suffixed Peppol id wins over it. Registering the same id twice throws.

## Structural rules

The `UBL-CR`, `UBL-SR` and `UBL-DT` rules are about the XML: elements the Peppol subset does not use,
elements that occur too often, attributes that are not allowed. The parser reports most of them.
Every composition sits on a base layer that defines these ids, so `disable` and `override` reach
them like any other rule, and `validateXml()` applies the result to the parser's diagnostics:

<<< @/snippets/rulesets/structural.ts#structural

For a rule the parser checks, `override` may change only `severity` and `message`. The library's
own `EINV-*` ids (`EINV-XML-*`, `EINV-XSD-LEXICAL`, `EINV-RULE-ERROR`) report data it could not read
or check and cannot be configured: a `disable` or `override` entry that can match one, `'EINV-*'`
and `'*'` included, throws. `result.diagnostics` always keeps the parser's report unfiltered.

::: warning Disabling a UBL-SR rule hides dropped data
When an element occurs more often than the syntax allows, the parser keeps what fits, drops the
rest and reports the `UBL-SR` rule for that limit. It reports `EINV-XML-CARDINALITY` only where no
`UBL-SR` rule covers the element. If your composition disables such a `UBL-SR` id or makes it a
warning, `validateXml()` can return `ok: true` for a document whose model silently lost elements.
Keep the `UBL-SR` rules fatal, or check `result.diagnostics` yourself.
:::

## Rules that read allowances and charges

A `cbc:ChargeIndicator` that is not an XSD boolean (`TRUE`, `yes`, an empty element) is reported once
as fatal `EINV-XSD-LEXICAL`. The document view's selectors, `docAllowances()`, `docCharges()`,
`lineAllowances()` and `lineCharges()`, take `{ unreadable }` to say what to do with such an
allowance or charge:

- `'exclude'`, the default, leaves it out of the selection. That suits a rule about each allowance
  or charge on its own.
- `'throw'` makes the selection throw, and the engine skips the rule's test for that node instead
  of reporting a failure. A rule that sums a selection must use it, or it computes a short total.

<<< @/snippets/rulesets/custom-sum.ts#sum

Your own casts behave the same way: `ctx.dec()` of a value that was reported as `EINV-XSD-LEXICAL`
throws, and the engine skips the test. Conventions for rules contributed to this library are in
[Contributing](/reference/contributing#adding-a-rule).
