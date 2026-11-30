# Official spec artefacts

This directory pins the official Peppol, CEN, OASIS and Danish Business Authority artefacts that
`einvoice-ts` is built and tested against. **Nothing under `spec/vendor` is committed to git or shipped in an npm package.**
It is fetched on demand, verified against `spec.lock.json`, and used only at development time by
the code generators (`scripts/codegen/*`) and the conformance tests.

```sh
pnpm spec:fetch    # download and verify everything spec.lock.json pins (a second run is a no-op)
```

## Provenance

| Source (`spec/vendor/<source>`) | Upstream                                                                                        | Pinned                        | Licence / terms                                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `peppol-bis`                    | [`OpenPEPPOL/peppol-bis-invoice-3`](https://github.com/OpenPEPPOL/peppol-bis-invoice-3)         | release 3.0.22 (tag `3.0.22`) | OpenPEPPOL AISBL specification terms of use; its embedded `rules/sch/CEN-EN16931-UBL.sch` is EUPL-1.2             |
| `en16931`                       | [`ConnectingEurope/eInvoicing-EN16931`](https://github.com/ConnectingEurope/eInvoicing-EN16931) | tag `validation-1.3.16`       | EUPL-1.2                                                                                                          |
| `ubl-2.1`                       | [OASIS UBL 2.1 schemas](https://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/)                        | OASIS Standard `os-UBL-2.1`   | OASIS IPR Policy                                                                                                  |
| `oioubl`                        | [`openebusiness/common`](https://git.erst.dk/openebusiness/common) (`released/oioubl`)          | OIOUBL Schematron 1.17.2      | no licence file; the Schematron headers say it "can be used following the Common Creative License", read as CC BY |

The artefacts stay upstream's. What this repository publishes is the code generated **from** them
(types, runtime schema, code lists, rules) plus the lock file. The generated files reproduce upstream
text verbatim: business-term descriptions (© CEN, through Peppol BIS), code lists (OpenPeppol) and
rule identifiers and messages, the EN 16931 ones from `CEN-EN16931-UBL.sch` under the EUPL-1.2 and
the OIOUBL ones under Creative Commons Attribution. Each generated file names its source and
licence in its header, and the root [`NOTICE`](../NOTICE), copied into every package, lists them.

`OpenPEPPOL/peppol-bis-invoice-3` has no licence file and OpenPEPPOL's terms of use restrict
redistribution, which is exactly why `spec/vendor/` is in `.gitignore` and in no `files` array of
any package: the artefacts are an input to the build, never an output of it.

The `oioubl` source is the OIOUBL 2.1 Schematron of the Danish Business Authority
(Erhvervsstyrelsen), published as one zip archive per release in its GitLab repository. Its
headers name a "Common Creative License" without a variant or terms, read as Creative Commons
Attribution (CC BY). The archive is not redistributed: only what the oracle and the generator need
is extracted, the Invoice and CreditNote Schematron sources with the
`OIOUBL_Common_Schematron.xml` and `OIOUBL_Codelist_Schematron.xml` they include, the compiled
`OIOUBL_{Invoice,CreditNote}_Schematron.xsl` the official validation runs, and the Invoice and
CreditNote examples of `Eksempelfiler/`. The rule table `pnpm codegen` reads from the compiled
stylesheets (`scripts/codegen/generate-oioubl-rules.ts`) reproduces their rule identifiers, tests
and messages, and is committed like every generated file, with the attribution in `NOTICE`.

## How the pin works

`spec.lock.json` pins every source **by commit SHA**, because upstream branches move and a tag
can be re-pointed. `ref`/`refType` record where the SHA came from and are informational — except
that `refType` matters:
`ConnectingEurope/eInvoicing-EN16931` has a branch _and_ a tag named `validation-1.3.16` pointing
at different commits.

Each source lists:

- `include` — path globs selecting the artefacts to fetch out of the repository tree
  (`entryPoints` instead, for the OASIS schemas: their set is the transitive
  `xsd:import`/`xsd:include` closure, read from the schemas themselves; for the `oioubl` archive,
  the globs select entries of the archive).
- `files` — every selected file with the sha256 of its bytes.
- `archive` (archive sources only) — the release archive's path in the repository and the sha256
  of its bytes.

An archive source (`kind: "gitlab-archive"`) is downloaded through the GitLab API at the pinned
commit. The archive is checked against its sha256 before anything is read from it, it is read in
process (no `unzip`, nothing inside it is ever run), only the selected entries are written, and
each of those is checked against its own sha256. An entry name that could leave its directory, an
encrypted entry or a Zip64 archive fails the fetch.

`pnpm spec:fetch` skips a file that is already on disk with the recorded hash, re-downloads one
whose bytes differ, and **fails hard** when a download still does not match: the lock, not the
network, decides what this repository is built against.

Pin releases, never drafts. OpenPEPPOL publishes each release as a GitHub release with a version
tag (`3.0.22`, or `v3.0.20` for older ones). Its `YYYY-QN-MR` and `YYYY-QN-QA*` branches are the
member-review and QA drafts of the next release, and they change until it ships. The `en16931`
source is CEN's test corpus, so it is pinned to the CEN version that the pinned Peppol release
embeds in `rules/sch/CEN-EN16931-UBL.sch`, not to CEN's newest tag.

## Re-pinning (a spec upgrade)

```sh
pnpm spec:fetch --update                                             # re-resolve the pinned refs
pnpm spec:fetch --update --source peppol-bis --ref 3.0.22 --ref-type tag
pnpm spec:fetch --update --source en16931 --ref validation-1.3.16 --ref-type tag
pnpm spec:fetch --update --source oioubl --ref <commit> --ref-type commit \
  --archive released/oioubl/OIOUBL_Schematron_<date>_v<version>.<hash>.zip
pnpm spec:fetch --update --drift --dry-run                           # what the moving refs would change
```

An OIOUBL release is a new file in the repository's `released/oioubl` directory, so re-pinning it
names the archive (`--archive`) and the commit that published it: the latest commit touching that
directory, `GET /api/v4/projects/openebusiness%2Fcommon/repository/commits?path=released/oioubl`
on `git.erst.dk`. Its version is read from the archive name.

An update prints a file-level diff, rewrites `spec.lock.json` and refreshes `spec/vendor`. Follow
it with `pnpm codegen`, review the generated diff, and add a changeset — a spec bump is a minor
release.

`peppol-bis` has a `driftRef` that names how upstream publishes releases, not one release: a ref
type and a pattern (version tags). `--drift` lists the matching refs, compares the pin against the
highest by its numbers, and fails when no ref matches. `oioubl` has a `driftRef` that names a
branch, a directory and a file-name pattern: `--drift` lists the directory on the newest commit of
the branch, picks the highest version among the release archives (release candidates do not match),
reports what it would change and the `re-pin` command that adopts it, and fails when no file
matches. A source without a `driftRef` (`en16931`, `ubl-2.1`) is compared against its own pin,
which still reports a pin that moved. A CEN bump arrives through the Peppol release that embeds it.

`.github/workflows/spec-drift.yml` runs the last command nightly and opens or updates an issue
when a newer release exists or the pinned release moved. Drift never fails the run; a check that
cannot run does, so a broken drift check shows up as a red nightly run.

`GITHUB_TOKEN` is used when the environment provides one (higher GitHub rate limits); it is not
required for these public repositories, and it is never sent to `git.erst.dk` or any other host.
