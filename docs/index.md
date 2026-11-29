---
layout: home

hero:
  name: einvoice-ts
  text: Peppol BIS Billing 3.0 invoices for TypeScript
  tagline: Parse, build, validate and serialize EN 16931 UBL invoices and credit notes, in Node.js, Bun, Deno and browsers.
  actions:
    - theme: brand
      text: Get started
      link: /guide/
    - theme: alt
      text: GitHub
      link: https://github.com/albertfdp/einvoice-ts
---

## Quickstart

Build an invoice, write it as UBL XML and validate the XML:

<<< @/snippets/home/quickstart.ts#quickstart

`baseInvoice` is the invoice input of [Your first invoice](/guide/first-invoice).
