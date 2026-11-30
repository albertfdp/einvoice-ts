# einvoice-ts

TypeScript pnpm monorepo implementing Peppol BIS Billing 3.0 (EN 16931) UBL invoices and credit
notes: parse, build, validate and serialize. ESM-only, isomorphic (Node, Bun, Deno, browsers).

## Package map (strict DAG, released together as one fixed group)

| Package                   | Path                  | Owns                                                                         | Depends on                |
| ------------------------- | --------------------- | ---------------------------------------------------------------------------- | ------------------------- |
| `@einvoice-ts/core`       | `packages/core`       | model types, runtime schema, code lists, `Decimal`, `Issue`/errors, builders | nothing                   |
| `@einvoice-ts/parser`     | `packages/parser`     | UBL XML to `Unchecked*` model, structural diagnostics                        | core, `@rgrove/parse-xml` |
| `@einvoice-ts/serializer` | `packages/serializer` | model to deterministic UBL XML                                               | core                      |
| `@einvoice-ts/validator`  | `packages/validator`  | rule engine, `defineRuleset()`, EN 16931 / Peppol / national rulesets        | core (never parser)       |
| `einvoice-ts`             | `packages/einvoice`   | umbrella re-exports plus `validateXml()`                                     | all four                  |

Dev-time code lives outside the packages: `scripts/` (spec fetch, codegen, hook guards),
`tools/` (Schematron oracle, smoke test), `docs/` (`@einvoice-ts/docs`, private workspace package:
VitePress site, its snippets and their tests).

`apps/demo` (`@einvoice-ts/demo`, private, never released) is a React/Vite SPA that uses the
packages from source: invoice form, live validation, UBL XML and a PDF rendered with Forme/pdfcn.
It is outside the library rules: DOM allowed, no JSDoc requirement, not under the coverage gate,
and its vendored shadcn/pdfcn files (`src/components/{ui,pdf}`, `src/lib/pdf-*`) are not linted.
See `apps/demo/README.md`.

## Commands (repo root; Node 24 from `.nvmrc`, pnpm from `packageManager`)

- `pnpm install` - dependencies plus git hooks (lefthook)
- `pnpm lint` / `pnpm lint:fix` - oxlint (warnings fail, typed rules through oxlint-tsgolint) and oxfmt
- `pnpm typecheck` - `tsc` for dev code (`tsconfig.dev.json`) and each package's `src`
- `pnpm test` / `pnpm test:watch` - vitest across every project except the oracle runs
- `pnpm test:coverage` then `pnpm coverage:check` - the coverage gate: `vitest.coverage.config.ts`
  selects the library packages, `scripts` and the oracle tooling's unit tests, with 100% per-file
  thresholds on `packages/*/src`; `coverage:check` fails when the report is empty. Never select
  coverage projects with `--project` filters: with vitest 5 they empty the report, and the
  thresholds pass vacuously
- `pnpm build` - tsdown workspace build, then publint and attw (`esm-only`)
- `pnpm size` - size-limit budgets in `.size-limit.json` (needs a build)
- `pnpm demo` / `pnpm demo:build` - run or build the demo SPA in `apps/demo`
- `pnpm test:docs` - type-check and run every documentation snippet (outside the coverage gate)
- `pnpm docs:dev` / `pnpm docs:build` - serve or build the site; the build runs typedoc first
  (warnings are errors) and fails on dead links
- `pnpm docs:preview` - build (`pnpm docs:site`) and serve the site as it is deployed, with the
  demo under `demo/`. `DOCS_DEMO_URL` sets where the site links to the demo, and unset means no
  link: `docs:dev` points at `pnpm demo` on port 5173, and the docs dev server uses 5174
- `pnpm spec:fetch` - download and verify the pinned spec artefacts into `spec/vendor`
  (gitignored, never redistributed), then write the generated files that are never committed;
  `pnpm spec:fetch --update [--source x --ref y]` re-pins, `pnpm spec:drift` reports what the
  moving upstream refs would change
- `pnpm codegen` / `pnpm codegen:check` - run the generators in `scripts/codegen/` (needs
  `pnpm spec:fetch` first); `:check` asserts regeneration is byte-stable. The OIOUBL rule table
  (`packages/validator/src/generated/oioubl.rules.generated.ts`) is gitignored and never
  committed (its licence is open, #92). `pnpm spec:fetch` writes it (`typecheck`, `lint` and the
  tests need it), and `pnpm codegen --uncommitted` writes only it. Its text never leaves the
  machine: not in a commit, a CI log, an artifact or a coverage report (see Conventions)
- `pnpm test:oracle` / `pnpm test:mutation` - Schematron oracle parity and its mutation suite
  (`tools/oracle`; needs Java 17+, and says why it did not run without it); `pnpm test:oracle -u`
  refreshes `tools/oracle/parity-summary.json` and `tools/oracle/saxon-unicode.json`, then run
  `pnpm codegen`
- `pnpm changeset` - add a changeset; `pnpm changeset status` - what would be released

CI is the full gate. Every PR runs `lint` (oxlint, oxfmt, commitlint, `codegen:check`),
`typecheck`, `test` (`test:coverage`, `coverage:check`, `test:demo`, `test:docs`), `build` (with
`size` and `demo:build`), `smoke` and `docs:build`, and every PR that is not docs- or demo-only
runs the oracle parity. Do not re-run that list locally to confirm a green CI. Before you push a
change, run locally only the checks it touches: `pnpm lint` for lint or formatting,
`pnpm typecheck` plus the affected package's tests for code, `pnpm test:demo` for `apps/demo`,
`pnpm test:docs` for `docs/`, `pnpm codegen:check` for a generator. Also run what CI cannot
check, such as the demo in a browser.

## Conventions

- TDD: write the failing test first (`packages/<name>/test/*.test.ts`, type tests in
  `*.test-d.ts`), then the implementation. Keep coverage at 100% per file; use
  `/* v8 ignore next -- @preserve */` only for provably unreachable defensive branches, each with
  a comment saying why.
- Conventional commits, enforced by commitlint. Scopes: `core`, `parser`, `serializer`,
  `validator`, `einvoice`, `demo`, `spec`, `codegen`, `docs`, `ci`, `deps`, `release`.
- Never hand-edit generated code: every file starting with an `// AUTO-GENERATED` header (and
  every `*.generated.ts` / `*.generated.json`) comes from a generator under `scripts/codegen/`.
  Change the generator and run `pnpm codegen`; `pnpm codegen:check` guards this in CI, and the
  pre-commit guard rejects `*.generated.*` staged without a generator or `spec/spec.lock.json`
  change (`ALLOW_GENERATED=1` overrides, deliberately). It always rejects the uncommitted files
  of `scripts/lib/generated-paths.ts` (`UNCOMMITTED_GENERATED_FILES`), and any staged file
  holding their mark (`NEVER_COMMIT_MARK`, whatever the file is called) or, while the table is on
  disk, its text without the mark (a copy, a JSON dump, a snapshot), with no override, and
  `pnpm codegen` fails when one is tracked or not ignored. No text search finds an encoded
  (gzip, base64) copy. Never put their OIOUBL test or message
  text in a fixture, snapshot, log line or test message: assert counts, ids and shapes (a
  failing `toEqual` prints both sides), or read `spec/vendor` at test time. CI runs the steps
  that load the table through `scripts/table-text.ts run`, which withholds each output line
  holding its text, and scans every report and artifact before uploading it with
  `scripts/table-text.ts scan`; `scripts/lib/table-text.test.ts` fails when a committed file
  holds its text.
- `packages/*/src` is isomorphic: no `node:` imports, `process`, `Buffer`, `window`, `document`
  or `parseFloat` (oxlint, `types: []` in `tsconfig.base.json` and tsdown `platform: 'neutral'`
  enforce it). Tests, scripts and tools may use Node (`tsconfig.dev.json`).
- Every public export has JSDoc: summary sentence, `@example`, `@throws` where relevant
  (lint-enforced). Amounts use `Decimal`, never binary floats.
- Docs code samples are modules in `docs/snippets/<page>/`, shown with
  `<<< @/snippets/<page>/<file>.ts#region`. `docs/test/snippets.test.ts` validates every exported
  `Invoice`/`CreditNote` and `<?xml` string (exports named `invalid*` are the counter-examples) and
  requires every snippet to be shown; a value a snippet states in a comment is asserted in
  `docs/test/claims.test.ts`. `docs/test/typecheck.test.ts` compiles each shown region with only
  what its page showed before it: the module's imports outside regions, earlier regions of the same
  module, and earlier `helper*` regions of other modules. Only `pnpm test:docs` catches a region
  leaning on unshown code (`pnpm typecheck` does not). `docs/reference/generated/` comes from `scripts/codegen/generate-docs.ts`.
- oxfmt formats everything; perfectionist sorts imports, objects and unions. Run
  `pnpm lint:fix` rather than hand-sorting.
- Dependencies are pinned exactly through the pnpm catalog (`pnpm-workspace.yaml`); Dependabot
  (`.github/dependabot.yml`) updates them and the SHA-pinned actions weekly. Do not touch
  `package.json` / `pnpm-lock.yaml` unless the issue says so.
- Cross-package imports go through each package's `exports` (`src` in the workspace, `dist` when
  published); the packages use no TypeScript `paths` or project references (only `apps/demo`
  has an app-internal `@/` alias).

## Where things live

- How the packages behave: the package READMEs and the docs site (`docs/guide`, `docs/recipes`,
  `docs/reference`); the issue you work on says what changes.
- Spec artefacts: `spec/README.md` (provenance, pins, how to re-pin), `spec/spec.lock.json`
  (every artefact pinned by commit SHA with a sha256), `spec/vendor/` (fetched, gitignored).
  Generators and tests reach them through `scripts/lib/spec-files.ts`
  (`specFile`, `readSpecFile`, `listSpecFiles`, `SPEC_VERSIONS`, `specProvenance`).
- Config: `tsconfig.base.json` (library), `tsconfig.dev.json` (tests/scripts/tools),
  `tsdown.config.ts`, `vitest.config.ts`, `.oxlintrc.json`, `lefthook.yml`,
  `commitlint.config.js`, `.changeset/config.json`, `.size-limit.json`.
- CI: `.github/workflows/ci.yml` (jobs `lint`, `typecheck`, `test`, `build`, `smoke`; Node 24
  only; a push to `main` skips them when a pull request run already passed on the same git tree,
  which its `passed` job records as a `ci-passed-<tree>` artifact), `docs.yml` (API reference and site build; only on a release, called by `release.yml`
  after it publishes, it deploys the site and the demo to GitHub Pages at
  `https://albertfdp.github.io/einvoice-ts/` (base `/einvoice-ts/`), with a sitemap; run by hand, it redeploys the latest release tag),
  `release.yml` (changesets, publishes to npm with provenance, then calls `docs.yml`), `conformance.yml` (Schematron oracle parity with
  Temurin 21 on pull requests except docs/demo-only ones, on `main` and nightly; the mutation suite
  nightly or with the `oracle-full` label) and `spec-drift.yml` (nightly; only ever opens an
  issue), all on the composite `.github/actions/setup`. Actions are pinned by SHA.

## PR flow

- Work in your own git worktree on `feat/<issue>-<slug>`; never push to `main`; never `git stash`
  (the stash is shared between worktrees).
- PR title is a conventional commit; the body starts with `Closes #<issue>`.
- All five CI jobs must be green. Do not merge your own PR.
- Add a changeset for user-visible package changes (all five packages bump together).
