---
'einvoice-ts': minor
'@einvoice-ts/core': minor
'@einvoice-ts/parser': minor
'@einvoice-ts/serializer': minor
'@einvoice-ts/validator': minor
---

Implements Peppol BIS Billing 3.0.22 (the October 2026 hotfix, tag `3.0.22`) with the EN 16931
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
