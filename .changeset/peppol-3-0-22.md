---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

Implements Peppol BIS Billing 3.0.22 (November 2026, mandatory from 2027-02-24) with the EN 16931
Schematron 1.3.16 it embeds. The previous pin was a pre-release snapshot of 3.0.21, so this also
takes the changes of the final 3.0.21. `SPEC_VERSIONS` is now `{ cen: '1.3.16', peppol: '3.0.22' }`.

Documents that passed before can now be rejected:

- `PEPPOL-EN16931-R140`..`R276` (fatal, new): each element the Peppol structure declares mandatory
  must occur exactly once in its parent, for example the seller's `cac:PartyLegalEntity`, a line's
  `cac:Price` or a document allowance's `cac:TaxCategory`. A second seller `cac:PartyLegalEntity`
  is now rejected by the official pipeline too.
- `PEPPOL-COMMON-R054`, `R055`, `R056-1`, `R056-2`, `R057` (Dutch identifiers) and `DK-R-003`,
  `DK-R-017` are fatal instead of warnings. `R057` now expects 12 digits, `R040` a 13-digit GLN,
  and `R043` a Belgian number starting with 0 or 1.
- `PEPPOL-EN16931-P0112` also restricts invoice type code 389 to German parties; 384 is allowed
  between Slovak parties as well.
- `BR-B-02` counts a standard rated VAT breakdown, and `BR-CL-01` moves 502 and 503 to the credit
  note codes. The EAS list drops 14 codes, ISO 4217 drops ANG and BGN and adds XCG, ICD adds
  0246..0248.

And some that were rejected now pass: `BR-CO-25` (a due date or payment terms for a positive
amount due) is withdrawn, `BR-CO-26` no longer counts a SEPA identifier as the seller identifier,
and the French profile ids `urn:peppol:france:billing:regulated` and `non-regulated` are billing
(`01`) profiles in `PROFILE_IDS`, so `PEPPOL-EN16931-R007` accepts them.

New warnings: `PEPPOL-COMMON-R058` (Luxembourg VAT number), `R059` (Luxembourg matricule, scheme 0240) and `R062` (Belgian VAT number), with the checks `identifiers.luVat` and
`identifiers.luMatricule`. The Slovak national rules (`SK-R-*`) are not implemented yet.
