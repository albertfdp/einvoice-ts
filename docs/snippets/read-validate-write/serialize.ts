// #region serialize
import { serialize } from '@albertfdp/einvoice';

import { invoice } from '../first-invoice/create.ts';

const pretty = serialize(invoice); // 2-space indent, with the XML declaration
const tabs = serialize(invoice, { indent: '\t' });
const compact = serialize(invoice, { indent: false, declaration: false }); // one line
// #endregion serialize

export { compact, pretty, tabs };
