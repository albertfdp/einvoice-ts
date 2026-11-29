# Attachments

Supporting documents ([BG-24](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AdditionalDocumentReference/))
such as a timesheet or a drawing travel with the invoice, embedded as base64, or are referenced by
URL. Each needs a reference (BT-122). The snippets extend the [base invoice](/guide/first-invoice).

## Embed a file

The content is base64 text with a MIME code from the [list Peppol allows](/reference/generated/codelists/mime)
and a file name. Encode it with `btoa()`, which every runtime has; the libraries never use `Buffer`.

<<< @/snippets/attachments/attachments.ts#embedded

## Link to a file

<<< @/snippets/attachments/attachments.ts#external

A document reference holds either an embedded file or a link, not both.
