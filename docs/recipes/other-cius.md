# Non-Peppol EN 16931 invoices

Not every EN 16931 invoice travels over Peppol. The customization id
([BT-24](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/)) decides
which rules `validate()` runs by default, and you can register your own composition for any id.

## A plain EN 16931 invoice

With the CEN id, or any id that does not start with the Peppol one (and is not the CIUS-ES-FACE
id), only the EN 16931 rules run, so you get no Peppol-specific errors:

<<< @/snippets/other-cius/other-cius.ts#cen

## Spanish public administrations (FACe)

Invoices sent to Spanish public administrations through [FACe](https://face.gob.es) follow
CIUS-ES-FACE 1.0.0 and declare its id, `CIUS_ES_FACE_CUSTOMIZATION_ID`. For that id, `validate()`
runs EN 16931 and `esFaceRuleset` (`ES-FACE-R*`), and no Peppol rules:

<<< @/snippets/other-cius/other-cius.ts#face

The CIUS adds these rules:

- **Type code.** The invoice type code (BT-3) is `380` or `384`. A correction is a corrected
  invoice (`384`), so a UBL credit note does not pass.
- **Attachments and preceding invoices.** Attachments are PDF or HTML, and an invoice has at most
  one preceding invoice reference (BG-3).
- **DIR3 units.** The buyer reference (BT-10) is mandatory. It lists the DIR3 units of the
  accounting office (`01`), the managing office (`02`) and the executing office (`03`), each as
  `ID|CODE|`, in any order. Units with roles `04` to `09` may follow. The contracting unit, or
  FACe's directory, gives the codes.
- **Lengths.** Text fields respect the FacturaE lengths of the CIUS's value-domain table, such as
  20 characters for the invoice number (BT-1) and 80 for the seller name (BT-27).
- **Decimals.** Percentages, VAT rates, prices and the price base quantity have at most eight
  decimals. Amounts keep EN 16931's two decimals (`BR-DEC-*`): a CIUS can only restrict EN 16931,
  and FACe asks for two decimals too.

FACe's own sample invoices leave out the closing `|` of the last DIR3 unit, which `ES-FACE-R007`
reports. To accept them, add `esFaceLenientRuleset`. It disables that one rule and nothing else:

<<< @/snippets/other-cius/other-cius.ts#face-lenient

## Register a composition for another CIUS

<<< @/snippets/other-cius/other-cius.ts#register

A registration applies to the exact id, or to every id that starts with it when you pass
`matchPrefix: true`. You can register the CEN id itself too. See
[Rulesets and extensions](/guide/rulesets) for writing the ruleset.

## Add the Danish rules

::: warning National rules are opt-in
The official Peppol validator applies national rules by the supplier's country; this library does
not. Add `dkRuleset` to validate the way it does for Danish suppliers.
:::

<<< @/snippets/other-cius/other-cius.ts#danish

The Danish rules are the only national rules in this release; CIUS-ES-FACE is a CIUS, not a
national rule pack.
