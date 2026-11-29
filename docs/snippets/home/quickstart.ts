// #region quickstart
import { createInvoice, serialize, validateXml } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

const invoice = createInvoice(baseInvoice); // defaults applied, totals computed
const xml = serialize(invoice); // UBL 2.1 XML

const result = validateXml(xml); // EN 16931 + Peppol, chosen by the customization id
for (const issue of result.fatal) {
  console.error(issue.id, issue.xpath, issue.message);
}
// #endregion quickstart

export { invoice, result, xml };
