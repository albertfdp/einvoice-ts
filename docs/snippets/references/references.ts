import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region buyer-order
const buyerAndOrder: Partial<InvoiceInput> = {
  buyerReference: '0150abc', // BT-10: the buyer's routing reference
  orderReference: { id: 'PO-4711', salesOrderId: 'SO-0815' }, // BT-13, BT-14
};
// #endregion buyer-order

// #region contract-project
const contractAndProject: Partial<InvoiceInput> = {
  contractDocumentReference: { id: 'CON-2017-12' }, // BT-12
  projectReference: { id: 'PRJ-42' }, // BT-11
};
// #endregion contract-project

// #region despatch-receipt
const despatchAndReceipt: Partial<InvoiceInput> = {
  despatchDocumentReference: { id: 'DESADV-123' }, // BT-16
  receiptDocumentReference: { id: 'RECADV-456' }, // BT-15
  originatorDocumentReference: { id: 'TENDER-2017-07' }, // BT-17: tender or lot
};
// #endregion despatch-receipt

// #region period-cost
const periodAndCost: Partial<InvoiceInput> = {
  invoicePeriod: { startDate: '2017-11-01', endDate: '2017-11-30' }, // BG-14
  accountingCost: '4025:123:4343', // BT-19: the buyer's accounting reference
};
// #endregion period-cost

export const withReferences = createInvoice({
  ...baseInvoice,
  ...buyerAndOrder,
  ...contractAndProject,
  ...despatchAndReceipt,
  ...periodAndCost,
});
