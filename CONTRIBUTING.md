# Contributing

## Setup

- Node 24 (see `.nvmrc`) and pnpm. The exact pnpm version is pinned in the root `package.json`
  (`packageManager`) and selected automatically.
- `pnpm install` installs dependencies and the git hooks (lefthook).
- `pnpm spec:fetch` downloads the pinned specification artefacts into `spec/vendor/`; the generators
  and most tests need them. It then writes the generated files that are never committed (the
  OIOUBL rule table, whose licence is open, #92), which `pnpm typecheck`, `pnpm lint` and the tests
  need; `pnpm codegen --uncommitted` rewrites only them.

## Commands

| Command                           | What it does                                                              |
| --------------------------------- | ------------------------------------------------------------------------- |
| `pnpm lint` / `lint:fix`          | oxlint (warnings fail) and oxfmt                                          |
| `pnpm typecheck`                  | `tsc` for dev code and for every workspace package                        |
| `pnpm test` / `test:watch`        | Vitest across all projects except the Schematron oracle runs              |
| `pnpm test:coverage`              | The library tests with v8 coverage; 100% per-file thresholds are enforced |
| `pnpm coverage:check`             | After `test:coverage`: fails when the coverage report is empty            |
| `pnpm test:demo`                  | The demo app's tests (`apps/demo`), outside the coverage gate             |
| `pnpm test:docs`                  | Type-checks and runs every documentation snippet (`docs/`)                |
| `pnpm test:oracle`                | Schematron oracle parity (Java 17+); `-u` refreshes the parity summary    |
| `pnpm test:mutation`              | The oracle's mutation suite (Java 17+)                                    |
| `pnpm build`                      | tsdown for every package, then publint and attw                           |
| `pnpm size`                       | size-limit budgets (`.size-limit.json`), after a build                    |
| `pnpm spec:fetch`                 | Downloads and verifies the pinned spec artefacts; `--update` re-pins      |
| `pnpm spec:drift`                 | Reports what the moving upstream refs would change                        |
| `pnpm codegen` / `codegen:check`  | Regenerates / verifies the generated code and reference pages             |
| `pnpm demo` / `demo:build`        | Runs / builds the demo app                                                |
| `pnpm docs:dev` / `docs:build`    | Serves / builds the documentation site; the build runs typedoc first      |
| `pnpm docs:site` / `docs:preview` | Builds / builds and serves the site as deployed, with the demo in `demo/` |
| `pnpm changeset`                  | Adds a changeset describing a user-visible change                         |

Before opening a pull request run
`pnpm lint && pnpm typecheck && pnpm test:coverage && pnpm coverage:check && pnpm build`, plus `pnpm test:docs && pnpm docs:build` when you change the docs or a public API, and
`pnpm test:demo && pnpm demo:build` when you change `apps/demo` or shared config.

How the code generators, the rules and the documentation fit together is described on the
documentation site's [Contributing page](docs/reference/contributing.md): generated code, adding a
rule, the conformance tests and writing docs.

## Git hooks

- pre-commit: `oxlint --fix` and `oxfmt` on staged files, plus a guard that rejects
  hand-edited generated files (`*.generated.*`, the code-list modules and the generated reference
  pages) unless a generator or `spec/spec.lock.json` change is staged with them, or, for the rule
  coverage data, one of its inputs (see "Schematron oracle" below); `ALLOW_GENERATED=1 git commit`
  overrides deliberately.
- commit-msg: commitlint.
- pre-push: typecheck.

## Commit messages

[Conventional commits](https://www.conventionalcommits.org/) are enforced by commitlint:
`type(scope): summary`. The scope is optional and, when present, must be one of
`core`, `parser`, `serializer`, `validator`, `einvoice`, `demo`, `spec`, `codegen`, `docs`, `ci`,
`deps`, `release`.

## Conventions

- Test first. Coverage is 100% per file; `/* v8 ignore next -- @preserve */` is only for provably
  unreachable defensive branches, each with a comment saying why.
- The coverage gate selects its projects in `vitest.coverage.config.ts` (the library packages,
  `scripts` and the oracle tooling's unit tests); the thresholds apply to `packages/*/src`. Do not
  select coverage projects with `--project` filters: with vitest 5 they empty the report and the
  thresholds pass with nothing to check, which `pnpm coverage:check` (also in CI) rejects.
- Never hand-edit generated code: change the generator under `scripts/codegen/`, run `pnpm codegen`.
- `packages/*/src` is isomorphic: no `node:` imports, `process`, `Buffer`, `window`, `document` or
  `parseFloat`. oxlint and `types: []` in `tsconfig.base.json` enforce it.
- Every public export has JSDoc: a summary sentence, `@example`, and `@throws` where relevant. The API
  reference is generated from it with warnings as errors.
- Code samples in the documentation are modules under `docs/snippets/`, never inline code.

## Continuous integration

- `ci.yml`, on every pull request and on `main`: `lint` (including commit messages and
  `codegen:check`), `typecheck`, `test` (coverage gate and its non-empty report check, demo tests,
  documentation snippets), `build`
  (packages, size budgets, packed tarballs, demo app) and `smoke` (installs the packed tarballs).
- `conformance.yml`: `conformance` runs the Schematron oracle (see below) on every pull request that
  does not only touch docs, the demo, markdown or changesets, on `main` and nightly; `mutation` runs
  the mutation suite nightly, by hand, or on a pull request labelled `oracle-full`.
- `docs.yml`: builds the API reference and the documentation site on every pull request. The live
  site documents the latest release, never unreleased work on `main`: `release.yml` calls
  `docs.yml` after it publishes new versions, which builds the site, with the demo under `demo/`,
  from the published commit and deploys it to GitHub Pages (https://albertfdp.github.io/einvoice-ts/,
  base path `/einvoice-ts/`), with a sitemap. Run by hand on `main`, it redeploys the latest release
  tag. The nav shows the version the site documents. Deploying needs only the repository's Pages
  source set to "GitHub Actions"; there are no secrets.
- `spec-drift.yml`, nightly: opens or updates an issue when the moving upstream specification refs
  would change the pinned artefacts.

## Schematron oracle

`tools/oracle` compares `validateXml()` with the official pipeline (the UBL 2.1 XSDs, then the
Peppol and CEN Schematron) over the official corpus, the fixtures and probe documents; see
`tools/oracle/README.md`.

**When a difference appears.** Every difference must match an entry of
`tools/oracle/known-oracle-differences.ts`. Fix the library, or add a narrow entry with a reason
and a link; a library bug gets a follow-up issue, a `library-bug` entry linking it, and is deleted
with the fix.

**`tools/oracle/parity-summary.json`.** It records what the oracle saw per rule, and
`docs/reference/generated/rule-coverage.generated.json`, with the rule index's coverage columns, is
generated from it. It changes when the corpus, the probes or the known differences change, when a
rule is added or fixed, or on a spec bump; the parity test then fails with
`tools/oracle/parity-summary.json is stale`. To refresh it:

- **With Java 17 or later:** `pnpm test:oracle -u`, then `pnpm codegen`, and commit the changed
  files.
- **Without Java:** push, open the failed `conformance` run, download its `parity-report`
  artifact, copy `parity-summary.json` into `tools/oracle/`, run `pnpm codegen`, and commit the
  changed files.

The pre-commit guard accepts `rule-coverage.generated.json`, and the rule index that renders it,
staged together with one of their inputs (a validator rule module,
`packages/validator/test/intentional-differences.ts` or the parity summary), so these commits need
no `ALLOW_GENERATED=1`.

## Size budgets

`.size-limit.json` holds the brotli budgets `pnpm size` checks after a build. The validator's is
50 kB: about 43.5 kB measured at 0.1.0, plus about 15% headroom. Re-measure with
`pnpm build && pnpm size`, and raise a budget only with a reason in the pull request.

## Changesets and releases

All five packages form one fixed version group in `.changeset/config.json` and are released together.
Add a changeset (`pnpm changeset`) for any user-visible package change; changesets writes each
package's `CHANGELOG.md` when the version is bumped, so there is nothing to edit by hand.

The flow, as `release.yml` runs it on every push to `main`:

1. With pending changesets, the workflow opens or updates a "chore(release): version packages" pull
   request that bumps the versions (`pnpm release:version`), updates the changelogs and the lockfile.
2. Merging that pull request runs the workflow again. With no changesets left, it builds the packages
   and runs `pnpm changeset publish`, which publishes the new versions and tags them.
3. Only after a publish, the workflow runs `docs.yml` on the same commit, which deploys the
   documentation site for the new version. If that deploy fails, re-run the failed `docs` jobs of
   the Release run, or run the Docs workflow by hand on `main` (it deploys the latest release tag).

Packages publish to the public npm registry as `einvoice-ts` and `@einvoice-ts/*` through
[npm trusted publishing](https://docs.npmjs.com/trusted-publishers): `release.yml` has
`id-token: write` and no npm token, and every package names `albertfdp/einvoice-ts` and
`release.yml` as its trusted publisher on npmjs.com. Provenance comes with it
(`publishConfig.provenance`); every package's `publishConfig` and `.changeset/config.json` set
`"access": "public"`.

A new package has to exist on npm before it can have a trusted publisher, so its first version is
published by hand by a maintainer: `npm login --auth-type=web` (a 2FA session; a token that bypasses
2FA can neither create a package nor configure trust), then `pnpm build` and
`pnpm changeset publish` from an up-to-date `main`, and `git push --follow-tags`. Then, on
npmjs.com, the package's _Settings → Trusted Publisher → GitHub Actions_: user `albertfdp`,
repository `einvoice-ts`, workflow `release.yml`, no environment, and _Allow npm publish_ ticked,
since `release.yml` publishes directly. npm expires a new configuration that no publish validates
within two days.

From then on the workflow publishes it.

## Pull requests

- For anything beyond a small fix, open or pick an issue first, so the approach can be agreed before
  the work. Fork the repository (or, with write access, branch from `main`) as
  `feat/<issue>-<slug>` (or `fix/`, `chore/`, ...); never push to `main`.
- PR title is a conventional commit; the body starts with `Closes #<issue>` when there is one.
- Workflows on pull requests from forks run once a maintainer approves them.
- Do not put real invoices in fixtures, tests, docs or issues: use made-up parties and identifiers.
- Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).
- All CI jobs (`lint`, `typecheck`, `test`, `build`, `smoke`), the `docs` build and the
  `conformance` job must be green before review.
