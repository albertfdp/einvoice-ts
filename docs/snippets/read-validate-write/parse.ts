// #region parse
import { parse } from '@albertfdp/einvoice';

import { xml } from '../first-invoice/create.ts';

const { document, diagnostics, ok } = parse(xml);

const kind = document.kind; // 'Invoice'
const payable = document.legalMonetaryTotal?.payableAmount?.value; // '3500.00': text, as written
// #endregion parse

export { diagnostics, document, kind, ok, payable };
