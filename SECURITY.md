# Security policy

## Supported versions

The project is pre-release; only the latest published version of each package receives fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through GitHub's
vulnerability reporting for this repository
([Security > Report a vulnerability](https://github.com/albertfdp/einvoice-ts/security/advisories/new)).
You will get an acknowledgement within a few days; fixes are released as patch versions of all
packages, with credit if you want it.

## Scope notes

- The library parses untrusted XML. The parser (`@rgrove/parse-xml`) does not resolve external
  entities or DTDs; reports about resource exhaustion on hostile inputs are in scope.
- Spec artefacts (Schematron, XSD, code lists) are downloaded at development time only and verified
  against pinned SHA-256 hashes; they are never redistributed in the published packages.
