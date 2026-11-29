// #region validate-xml
import { validateXml } from '@albertfdp/einvoice';

import { xml } from '../first-invoice/create.ts';

const result = validateXml(xml);

const valid = result.ok; // no fatal issue from the parser or from a rule
const report = result.issues.map((issue) => `${issue.severity} ${issue.id} at ${issue.xpath}`);
const parserDiagnostics = result.diagnostics; // what the parser reported, unfiltered
// #endregion validate-xml

export { parserDiagnostics, report, result, valid };
