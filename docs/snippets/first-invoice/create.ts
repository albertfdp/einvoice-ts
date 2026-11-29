import { createInvoice, serialize } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region create
const invoice = createInvoice(baseInvoice);

const lineAmount = invoice.invoiceLine[0]?.lineExtensionAmount; // { value: '2800.00', currencyId: 'EUR' }
const vat = invoice.taxTotal[0]?.taxAmount; // { value: '700.00', currencyId: 'EUR' }
const payable = invoice.legalMonetaryTotal.payableAmount; // { value: '3500.00', currencyId: 'EUR' }
// #endregion create

// #region serialize
const xml = serialize(invoice);
// <?xml version="1.0" encoding="UTF-8"?>
// <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" ...>
//   <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
//   <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
//   <cbc:ID>Snippet1</cbc:ID>
//   ...
// #endregion serialize

export { invoice, lineAmount, payable, vat, xml };
