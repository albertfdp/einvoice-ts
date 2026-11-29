import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region embedded
// btoa() exists in Node.js, Bun, Deno and browsers; no Buffer needed.
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

const csv = new TextEncoder().encode('date,hours\n2017-11-01,7.5\n');

const embedded: InvoiceInput['additionalDocumentReference'] = [
  {
    id: 'TS-2017-11',
    documentDescription: 'Timesheet November 2017',
    attachment: {
      embeddedDocumentBinaryObject: {
        value: toBase64(csv),
        mimeCode: 'text/csv', // one of the MIME codes Peppol allows
        filename: 'timesheet.csv',
      },
    },
  },
];
// #endregion embedded

// #region external
const external: InvoiceInput['additionalDocumentReference'] = [
  {
    id: 'DRAWING-7',
    documentDescription: 'Technical drawing',
    attachment: { externalReference: { uri: 'https://supplier.example/drawings/7.pdf' } },
  },
];
// #endregion external

export const withEmbedded = createInvoice({
  ...baseInvoice,
  additionalDocumentReference: embedded,
});
export const withExternal = createInvoice({
  ...baseInvoice,
  additionalDocumentReference: external,
});
