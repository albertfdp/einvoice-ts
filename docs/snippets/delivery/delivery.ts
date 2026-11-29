import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region delivery
const delivery: InvoiceInput['delivery'] = {
  actualDeliveryDate: '2017-11-01', // BT-72
  deliveryLocation: {
    id: { schemeId: '0088', value: '7300010000001' }, // BT-71
    address: {
      streetName: 'Delivery street 2',
      additionalStreetName: 'Building 56',
      cityName: 'Stockholm',
      postalZone: '21234',
      country: { identificationCode: 'SE' }, // required whenever there is an address
    },
  },
  deliveryParty: { partyName: { name: 'Delivery party Name' } }, // BT-70
};
// #endregion delivery

export const withDelivery = createInvoice({ ...baseInvoice, delivery });
