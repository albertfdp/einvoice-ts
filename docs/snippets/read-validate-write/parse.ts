// #region parse
import { parse } from 'einvoice-ts';

import { xml } from '../first-invoice/create.ts';

const { document, diagnostics, dropped, ok } = parse(xml);

const kind = document.kind; // 'Invoice'
const payable = document.legalMonetaryTotal?.payableAmount?.value; // '3500.00': text, as written
// #endregion parse

export { diagnostics, document, dropped, kind, ok, payable };
