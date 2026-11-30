# einvoice-ts

Umbrella package for Peppol BIS Billing 3.0 UBL invoices in TypeScript: re-exports
`@einvoice-ts/core`, `@einvoice-ts/parser`, `@einvoice-ts/serializer` and `@einvoice-ts/validator`, and adds
`validateXml()` (parser diagnostics + validator issues in one call).

Part of [einvoice-ts](../../README.md). Guide, recipes and reference:
[documentation](../../docs/guide/index.md).

## Install

```sh
pnpm add einvoice-ts
```

## Usage

```ts
import { defineRuleset, dkRuleset, en16931Ruleset, peppolRuleset, validateXml } from 'einvoice-ts';

const result = validateXml(xml);
if (result.ok) {
  result.document; // Invoice | CreditNote
} else {
  result.fatal.map((issue) => `${issue.id} at ${issue.xpath}: ${issue.message}`);
}

validateXml(xml, { ruleset: [en16931Ruleset, peppolRuleset, dkRuleset] }); // + Danish rules
validateXml(faceXml).ruleset.ids; // ['en16931', 'es-face']: CIUS-ES-FACE, from its customization id

// Structural ids can be disabled or softened like rules.
const lenient = defineRuleset({
  id: 'lenient',
  version: '1.0.0',
  disable: ['UBL-DT-08'], // a warning you have decided to ignore
  override: { 'UBL-CR-666': { severity: 'warning' } }, // fatal by default
});
validateXml(xml, { ruleset: [en16931Ruleset, peppolRuleset, lenient] });
```

Keep the `UBL-SR` ids fatal: disabling or softening one can hide elements the parser dropped (see
[the warning in the rulesets guide](../../docs/guide/rulesets.md#structural-rules)).

`validateXml()` parses the document, validates it with the parser's diagnostics and returns one
result. The diagnostics come first in `issues`, `fatal` and `warnings` and count towards `ok`.
The composition's `disable` and `override` of structural ids (`UBL-CR-*`, `UBL-SR-*`,
`UBL-DT-*`) apply to them; the library's own `EINV-` diagnostics cannot be configured. An empty
element is reported once: the parser's `EINV-XML-EMPTY` warning is dropped where
`PEPPOL-EN16931-R008` or `EINV-XSD-LEXICAL` already reports it. `result.diagnostics` keeps every
parser diagnostic, unfiltered.

The code lists, the runtime schema and the UBL view are subpaths, as in `@einvoice-ts/core`:

```ts
import { isTaxCategoryCode } from 'einvoice-ts/codelists';
import { toXPath } from 'einvoice-ts/schema';
import { readUbl } from 'einvoice-ts/ubl';
```

`readUbl(parse(xml))` reads a document as UBL 2.1, the elements and attributes the Peppol model
drops included, so that a Danish OIOUBL 2.0x invoice can be read whole, down to the
`schemeID="DK:SE"` on the seller's VAT number. See
[OIOUBL and other UBL documents](../../docs/recipes/oioubl.md).

`einvoice-ts/oioubl` judges a Danish OIOUBL 2.1 invoice or credit note as the official pipeline
does: valid UBL 2.1 first, then the OIOUBL 2.1 Schematron of the Danish Business Authority, with
no EN 16931 or Peppol BIS rule. Each issue carries the official rule id (`F-INV133`), its message
with the values filled in, the stylesheet's XPath and the line and column:

```ts
import { parse, validate } from 'einvoice-ts/oioubl';

const result = validate(xml);
result.ok; // the official verdict
result.issues.map((issue) => `${issue.severity} ${issue.id} ${issue.xpath}`);
parse(xml).document; // the document as UBL 2.1, with the UBL 2.1 check's issues and no rules
```

## License

MIT. Some generated files reproduce specification text from OpenPeppol, CEN (EUPL-1.2) and OASIS; see
[NOTICE](./NOTICE).
