---
name: verify-builder-totals
description: Check that createInvoice()/createCreditNote() still build documents that pass the EN 16931 and Peppol calculation rules (totals, VAT breakdown, line net amounts, computed allowances) and round every computed amount to the right cent. Use it when a change touches packages/core/src/create/, packages/core/src/decimal.ts, the serializer, the validator's calculation rules (BR-CO-*, BR-<category>-08/09, BR-DEC, PEPPOL-EN16931-R040/R053/R120), or the pinned Schematron or Saxon, and before you say such a change is safe.
---

# Verify the builder's totals

**Property.** For every input that states the lines, quantities, prices, VAT categories,
allowances and charges (by amount or by percentage of a base amount), a prepaid amount and a
rounding amount, but none of the amounts the builder computes, the document `createInvoice()` or
`createCreditNote()` returns passes every EN 16931 and Peppol BIS 3.0 calculation rule, and each
amount the builder computed is the exact amount rounded to the nearest cent.

**Harm when it breaks.** An invoice built with the library is rejected by the receiver's Peppol
access point, or it is accepted while stating a VAT amount or total that is off by a cent or more.

TypeScript has no verifier that runs on this code, so the check tests the real code with generated
inputs (fast-check) and checks the arithmetic it depends on exhaustively up to a bound:

| File (`tools/oracle/builder/`) | What it checks                                                                                                                                                                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `totals.test.ts`               | 10 000 generated inputs, built, serialized, run through `validateXml()` (EN 16931 + Peppol): no calculation rule fails, and `centFailures()` finds no computed amount more than half a cent from the exact value. Shrinks a failure to a small input. |
| `schematron.test.ts`           | 400 of the same inputs, through the official CEN and Peppol Schematron files with Saxon (the `pnpm test:oracle` machinery): no calculation assert fails. It shares no arithmetic with the library.                                                    |
| `decimal.test.ts`              | `Decimal` against an exact-rational reference of XPath `fn:round`, `+`, `-`, `*`, comparison and division, for every value in the bound; then the reference against Saxon on a sample.                                                                |
| `domain.ts`                    | The input generator (`builderInput()`) and the rule set (`isCalculationRule()`).                                                                                                                                                                      |
| `build.ts`                     | `build()`, `problemsOf()`, `calculationFailures()`, `centFailures()`, `propertyFailure()`, the seed, the failure folder.                                                                                                                              |
| `replay.ts`                    | Replays one saved input: prints what the builder computed and every problem, with `--schematron` the Schematron's verdict too.                                                                                                                        |

The calculation rules are BR-12 to BR-15, BR-45 to BR-48, BR-CO-10 to BR-CO-18, slots 01, 08 and 09
of the VAT families S, Z, E, AE, K (IC), G, O, L (AF) and M (AG), every BR-DEC rule,
PEPPOL-EN16931-R040, R053 and R120, and every `EINV-*` issue. Every other rule is about facts the
input supplies, so the generator does not try to satisfy it and the check ignores it.

## Does your change touch it?

```sh
git diff --stat 08faf0f26571bd1877e193713101d0eb1d4a9225 -- \
  packages/core/src/create packages/core/src/decimal.ts packages/serializer/src \
  packages/validator/src/rules/en16931/co.ts packages/validator/src/rules/en16931/dec.ts \
  packages/validator/src/rules/en16931/vat packages/validator/src/rules/peppol/r-allowances.ts \
  packages/validator/src/rules/peppol/r-lines.ts packages/validator/src/rules/peppol/r-currency.ts \
  packages/validator/src/engine spec/spec.lock.json tools/oracle/oracle.lock.json tools/oracle/builder
git status --short -- packages/core/src packages/serializer/src packages/validator/src spec tools/oracle
```

The first command lists committed and working-tree changes since the sync commit. The second also
lists untracked files, which `git diff` does not show. If either lists a covered path, run the
check.

## Run it

Once per worktree: `pnpm install` and `pnpm spec:fetch`. The Schematron half and the Saxon anchor
need Java 17 or later, found the way `tools/oracle/README.md` describes. Without Java, those tests
pass under a name that starts with `did not run:`, so read the test names before you trust a pass.

```sh
pnpm vitest run --config tools/oracle/builder/vitest.config.ts
```

It takes about 10 s, and the first run also downloads the oracle jars and compiles the
Schematron. Schematron reports are cached by document hash in `tools/oracle/.cache/svrl`, so a
rerun on unchanged builder output is instant. The check sits outside the root vitest projects:
`pnpm test`, the coverage gate and CI do not run it.

A pass prints `7 passed | 2 expected fail (9)`. The two expected failures are the open finding
below. Options:

- `BUILDER_VERIFY_SEED=<n>`: explore new inputs. The default seed is fixed, so two runs at one
  commit check the same documents. A `totals.test.ts` failure prints the `BUILDER_VERIFY_SEED`
  and `BUILDER_VERIFY_PATH` values that rerun exactly that search.
- `BUILDER_VERIFY_RUNS=<n>` (default 10000) and `BUILDER_VERIFY_SCHEMATRON_RUNS=<n>` (default
  400): search deeper before a release, or after a change to `totals.ts`.

## Read a failure

Each test file empties its own folder under `tools/oracle/.cache/builder-failures/` when it
starts, and saves only failures of the property. The `it.fails` tests save nothing. So after a run,
everything in that folder is a failure from that run.

- **`totals.test.ts`** prints the smallest failing input it found, one line per problem, the file
  it saved, and the commands to replay it:

  ```text
  The built Invoice fails (input shrunk 42 times):
    BR-CO-14 at taxTotal[0].taxAmount (expected 0.07): Invoice total VAT amount (BT-110) = Σ …
  Input: …/builder-failures/totals/counterexample.input.json
  Replay: pnpm exec tsx tools/oracle/builder/replay.ts …/counterexample.input.json
  Rerun this search: BUILDER_VERIFY_SEED=20261129 BUILDER_VERIFY_PATH=0:1:1:…
  ```

  A validator problem reads `<rule id> at <model path> (expected <value>): <message>`.
  A `centFailures()` problem reads `line 2 net amount is 95.00, exactly 105.0000…`.

- **`schematron.test.ts`** lists `<input file>: <cen|peppol>: <rule id> (<flag>) at <XPath>`, the
  first 20 with the total in the message. Each failing input is saved as
  `builder-failures/schematron/<Kind>-<n>.input.json`, next to the XML built from it.
- **`decimal.test.ts`** lists the operation and operands (`add: 1.5 ? -0.25`, `x.round(2)`), or
  `<expression>: Saxon …, reference …`.

To see a saved input in the code's terms, run
`pnpm exec tsx tools/oracle/builder/replay.ts <file>.input.json --schematron`. It prints the
totals and VAT breakdown the builder computed, every problem the TypeScript half finds, and the
calculation asserts of both Schematron files. Start from the `totals/` counterexample when there is
one, because it has been shrunk. The two halves name the same element in two ways: a model path,
counted from 0 (`taxTotal[0].taxAmount`), and an XPath, counted from 1 (`/Invoice[1]/TaxTotal[1]`).

**A real bug or a modeling error?**

1. If only the Saxon anchor fails, the reference in `decimal.test.ts` is wrong. Fix the
   reference, never `Decimal`, to match Saxon.
2. If the rule that fails is about something the input states (an exemption reason, a party, a
   code), not about an amount or breakdown the builder computes, `isCalculationRule()` is too
   wide. Narrow it, and say why in its JSDoc.
3. If the failing rule fails _because_ the input states something a caller could not legally
   state (a negative price, a breakdown line for a category no line uses, a percent on category
   `O`), the generator is wrong. Fix `builderInput()`, and record the excluded case under Scope.
   The inputs break rules outside the set on purpose: an exemption reason on category `S`, a VAT
   identifier a category needs. That does not count unless it is what makes the calculation rule
   fail. To find out, remove the statement from the saved input and replay it.
4. Otherwise it is a builder bug. Report it with the shrunk input and the failing rule in the
   code's terms ("with a shaped breakdown line and an L 7 % line of 1.00, `fillTaxTotal` states a
   VAT total of 0.00; BR-CO-14 expects 0.07, the sum of the breakdown"). Do not
   change the property, the rule set or the generator to make it pass, and do not change product
   code unless asked.
5. If `totals.test.ts` fails and `schematron.test.ts` passes on the same seed, look at the
   validator first: the TypeScript and Schematron readings differ, which `pnpm test:oracle` should
   also show. If only `centFailures()` fails, the Schematron is too tolerant to see the error, so
   it is still a builder bug.

## Open finding

`computeTotals` treats an allowance or charge as a charge only when its `chargeIndicator` is
exactly `'true'` or `'1'` (`isCharge` and `CHARGE_VALUES` in `totals.ts`). Both Schematron files
read the indicator with whitespace normalised, so `' true '` is a charge to them and an allowance
to the builder. A 10.00 freight charge written `' true '` lowers the totals by 10.00 instead of
raising them, and BR-CO-11, BR-CO-12, BR-<category>-08 and R120 fail. `domain.ts` keeps padded
indicators out of `builderInput()`, and both test files assert the bug with
`it.fails('… surrounding whitespace')`. When the builder is fixed, those tests turn red. Then
delete both `it.fails` blocks, add the padded spellings to `canonicalIndicator`, and update
`centFailures()`, which reads `chargeIndicator === 'true'`, to the same rule.

## When the change is intended

- **The builder computes a new amount, or computes one differently:** add the amount to
  `centFailures()` with its exact formula, and widen `builderInput()` so inputs reach it.
- **A new VAT category or rate:** add it to `CATEGORIES` in `domain.ts` with every spelling a
  caller may use, and add its family prefix to the slot regex in `CALCULATION_RULES`, if it has
  breakdown rules.
- **A spec or Schematron bump (`spec/spec.lock.json`):** check that the rule ids in
  `CALCULATION_RULES` still exist (`packages/validator/src/generated/spec-messages.generated.ts`)
  and still mean calculation, then rerun.
- **Input types change (`packages/core/src/model/*.generated.ts`):** `pnpm typecheck` flags
  `domain.ts`. Keep it stating no computed amount.

After any of these, break the code once and check that the run fails (see the next section).
Then revert the break.

## Shown to fail

At the sync commit, each of these breaks in the real code made the named tests fail:

| Break                                                                                    | Caught by                                                                                            |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `vatOf` rounds to 1 decimal instead of `AMOUNT_SCALE`                                    | `totals.test.ts` only (`centFailures`): the Schematron allows ±1                                     |
| document allowances not subtracted from the category taxable amount                      | `totals.test.ts`, `schematron.test.ts`                                                               |
| `sameCategory` compares rates as strings (`25` vs `'25.0'`)                              | `totals.test.ts`, `schematron.test.ts`                                                               |
| payable amount ignores `payableRoundingAmount`                                           | `totals.test.ts`, `schematron.test.ts`                                                               |
| allowance percentage not divided by 100 in `fillAmounts`                                 | `totals.test.ts`, `schematron.test.ts`                                                               |
| `fillTaxTotal` takes the first breakdown line's tax amount as the VAT total, not the sum | `totals.test.ts`, `schematron.test.ts` (BR-CO-14). Caught by an agent that followed this skill cold. |
| `lineNet` ignores the price base quantity                                                | `totals.test.ts`, `schematron.test.ts`                                                               |
| a line allowance subtracted twice in `lineNet`                                           | `totals.test.ts`, `schematron.test.ts`                                                               |
| `Decimal.round` sends negative halves away from zero (`<= -factor`)                      | `decimal.test.ts` only: ties fall inside the builder tolerances                                      |
| the reference's `fn:round` floors instead of rounding                                    | `decimal.test.ts`, the Saxon anchor included                                                         |

Removing `.round(AMOUNT_SCALE)` from `lineNet` changes nothing, because `amountOf` rounds the same
value. That break is equivalent to the original code, not a gap in the check.

## Scope

Verified: the property above, for the inputs `builderInput()` draws. Those inputs have 1 to 4
categories and 1 to 6 lines. Quantities run from -100 to 1 000 000 with up to 4 decimals, prices
from 0 to 10 000 000 with up to 4, and base quantities from 1 to 1000 with up to 3. Each line has
up to 2 allowances or charges, and each document up to 3 more, stated as an amount from 0 to
100 000.00 or as a 0 to 100 % share of a base amount. Prepaid and rounding amounts are optional,
and so is one shaped breakdown line with an exemption reason. Rates are spelt several ways.
`Decimal` is checked exhaustively for unscaled values |u| ≤ 2000 at scales 0 to 4, rounding to -3
through 5 places, and for every pair with |u| ≤ 60 at scales 0 to 3.

Not verified:

- amounts the caller states for what the builder computes, which the builder keeps as written
  (line net amounts, totals, tax amounts), and a second `TaxTotal` (tax currency, BT-111);
- category `B` (split payment), which has no breakdown rules, and stated amounts with more than 2
  decimals, which already fail BR-DEC on the input;
- charge indicators other than `'true'` and `'false'` (see the open finding; `'1'` and `'0'` fail
  PEPPOL-EN16931-R043 anyway);
- national rulesets (`dkRuleset`, `esFaceRuleset`): the supplier is in GB, so Peppol applies no
  national rules;
- `Decimal.div` against Saxon beyond 18 decimals. Saxon 12 does not divide the way the
  `Decimal.div` JSDoc says: `5 div 9000000000000000000` gives
  `0.000000000000000000555555555555555556` in Saxon and an 18-decimal result in the library. The
  check holds the library's quotient only to within half a unit of its own last decimal, and
  compares it with Saxon only where it terminates. Invoice arithmetic never sees the difference.
  Validator parity at that depth belongs to `pnpm test:oracle`.

## Coverage record

| Covers                                                                                                                                                                                               | Through                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `packages/core/src/create/totals.ts`: `computeTotals`, `fillAmounts`, `lineNet`, `fillTaxTotal`, `completed`, `subtotalOf`, `vatOf`, `categoryOf`, `sameCategory`, `isCharge`, `amountOf`, `valueOf` | all three test files                    |
| `packages/core/src/create/index.ts`: `createInvoice`, `createCreditNote`; `packages/core/src/create/defaults.ts`: `applyDefaults`                                                                    | `totals.test.ts`, `schematron.test.ts`  |
| `packages/core/src/decimal.ts`: `Decimal.parse`, `from`, `add`, `sub`, `mul`, `div`, `cmp`, `round`, `toFixed`, `toString`                                                                           | `decimal.test.ts`                       |
| `packages/serializer/src/serialize.ts` (the XML the Schematron reads)                                                                                                                                | `schematron.test.ts`, `totals.test.ts`  |
| Validator rules that judge the TypeScript half: `en16931/co.ts`, `en16931/dec.ts`, `en16931/vat/template.ts`, `peppol/r-allowances.ts`, `peppol/r-lines.ts`, `peppol/r-currency.ts`                  | `totals.test.ts`                        |
| Pinned Schematron (`spec/spec.lock.json`, peppol-bis 3.0.22) and Saxon-HE 12.10 (`tools/oracle/oracle.lock.json`)                                                                                    | `schematron.test.ts`, `decimal.test.ts` |

**Sync commit:** `08faf0f26571bd1877e193713101d0eb1d4a9225` (2026-11-29). At this commit, the
verification was confirmed to describe the covered code, and the check passed with only the open
finding failing.

Move the sync commit forward only after you confirm that the verification still describes the
covered code at the new commit. Read the diff of the covered files since the sync commit. Update
the generator, the rule set or `centFailures()` for anything intended. Run the check, and break
the code once to see it fail. Then replace the SHA and date above in the same commit.
`/pstack:maintain-formal-verification-skill` walks through this when the code has drifted.
