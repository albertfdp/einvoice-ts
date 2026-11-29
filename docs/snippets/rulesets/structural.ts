// #region structural
import { defineRuleset, en16931Ruleset, peppolRuleset, validateXml } from '@albertfdp/einvoice';

import { xml } from '../first-invoice/create.ts';

// The same invoice with an element the Peppol subset of UBL does not use.
const withCopyIndicator = xml.replace(
  '</cbc:ID>',
  '</cbc:ID>\n  <cbc:CopyIndicator>false</cbc:CopyIndicator>',
);

const byDefault = validateXml(withCopyIndicator).warnings.map((issue) => issue.id); // ['UBL-CR-004']

const lenient = defineRuleset({ id: 'lenient', version: '1.0.0', disable: ['UBL-CR-*'] });

const quiet = validateXml(withCopyIndicator, {
  ruleset: [en16931Ruleset, peppolRuleset, lenient],
}).warnings; // []
// #endregion structural

export { byDefault, quiet, withCopyIndicator };
