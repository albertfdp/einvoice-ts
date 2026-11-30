# Installation

The packages are ES modules only, with no CommonJS build. They need a runtime with ES2023: Node.js
22.12 or later, a current Bun or Deno, or a browser through a bundler.

## Install

::: code-group

```sh [pnpm]
pnpm add einvoice-ts
```

```sh [npm]
npm install einvoice-ts
```

```sh [yarn]
yarn add einvoice-ts
```

```sh [bun]
bun add einvoice-ts
```

```sh [deno]
deno add npm:einvoice-ts
```

:::

The packages bring their own type declarations. TypeScript resolves them with `moduleResolution`
set to `bundler`, `node16` or `nodenext`.

## Import

Everything is a named export of the umbrella package:

<<< @/snippets/installation/umbrella.ts#umbrella

The single packages export the same names:

<<< @/snippets/installation/packages.ts#packages

The code lists and the runtime schema are subpath exports. Each code list is its own module, so
importing the tax categories does not pull the 2162 unit codes into your bundle:

<<< @/snippets/installation/subpaths.ts#subpaths

`einvoice-ts/ubl` reads a parsed document as UBL 2.1, and `einvoice-ts/oioubl` validates a Danish
OIOUBL 2.1 document against the official OIOUBL rules instead of the Peppol BIS ones; see
[OIOUBL and other UBL documents](/recipes/oioubl).

## Runtimes

| Runtime         | Support                                                                          |
| --------------- | -------------------------------------------------------------------------------- |
| Node.js ≥ 22.12 | Supported. CI runs the tests and a smoke test of the packed packages on Node 24. |
| Bun, Deno       | Supported by design (no Node.js APIs in the packages); not tested in CI.         |
| Browsers        | Supported by design through a bundler; not tested in CI.                         |

The libraries never touch `process`, `Buffer`, the file system or the DOM, and CI builds them for a
neutral platform, so any `node:` import fails the build.
