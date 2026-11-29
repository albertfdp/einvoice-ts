import type { InvoiceLineInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region quantity-price
const boxes: InvoiceLineInput = {
  id: '1',
  invoicedQuantity: { value: 10, unitCode: 'H87' }, // H87: piece
  item: { name: 'Printer paper', classifiedTaxCategory: { id: 'S', percent: 25 } },
  price: {
    priceAmount: 12.5,
    baseQuantity: { value: 5, unitCode: 'H87' }, // 12.50 per 5 pieces
  },
};
// lineExtensionAmount: 10 × 12.50 ÷ 5 = 25.00
// #endregion quantity-price

// #region gross-price
const discounted: InvoiceLineInput = {
  id: '2',
  invoicedQuantity: { value: 2, unitCode: 'H87' },
  item: { name: 'Toner', classifiedTaxCategory: { id: 'S', percent: 25 } },
  price: {
    priceAmount: 90, // net price (BT-146)
    allowanceCharge: { amount: 10, baseAmount: 100 }, // discount (BT-147) off the gross price (BT-148)
  },
};
// #endregion gross-price

// #region item
const identified: InvoiceLineInput = {
  id: '3',
  invoicedQuantity: { value: 1, unitCode: 'H87' },
  item: {
    description: 'Laser printer, 30 pages per minute',
    name: 'Printer',
    buyersItemIdentification: { id: 'B-4711' },
    sellersItemIdentification: { id: 'S-0815' },
    standardItemIdentification: { id: { schemeId: '0088', value: '7300010000001' } },
    originCountry: { identificationCode: 'DE' },
    commodityClassification: [{ itemClassificationCode: { value: '44101501', listId: 'STI' } }],
    classifiedTaxCategory: { id: 'S', percent: 25 },
    additionalItemProperty: [{ name: 'Colour', value: 'Black' }],
  },
  price: { priceAmount: 250 },
};
// #endregion item

// #region period-note
const subscription: InvoiceLineInput = {
  id: '4',
  note: 'Support subscription, renewed yearly',
  invoicedQuantity: { value: 12, unitCode: 'MON' },
  accountingCost: 'IT-4711',
  invoicePeriod: { startDate: '2017-01-01', endDate: '2017-12-31' },
  orderLineReference: { lineId: '3' },
  item: { name: 'Support', classifiedTaxCategory: { id: 'S', percent: 25 } },
  price: { priceAmount: 20 },
};
// #endregion period-note

export const withLines = createInvoice({
  ...baseInvoice,
  orderReference: { id: 'PO-4711' },
  invoiceLine: [boxes, discounted, identified, subscription],
});

export const lineAmounts = withLines.invoiceLine.map((line) => line.lineExtensionAmount.value);
// ['25.00', '180.00', '250.00', '240.00']
