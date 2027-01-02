// #region validate
import { parse, validate } from 'einvoice-ts/oioubl';

import { xml } from './invoice-21.ts';

const result = validate(xml);
const ok = result.ok; // true
const count = result.issues.length; // 0
const release = `${result.ruleset.id}@${result.ruleset.version}`; // 'oioubl@1.17.2'
// #endregion validate

// #region issues
const wrongTotal = xml.replace('1000.00</cbc:PayableAmount>', '1001.00</cbc:PayableAmount>');
const [issue] = validate(wrongTotal).issues;
const failed = [issue?.id, issue?.severity, issue?.xpath];
// ['F-INV133', 'fatal', '/Invoice[1]/cac:LegalMonetaryTotal[1]']
const path = issue?.path; // ['legalMonetaryTotal']
// #endregion issues

// #region structure
const misplaced = xml.replace(
  '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>',
  '<cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode><cbc:DueDate>2026-12-30</cbc:DueDate>',
);
const structure = validate(misplaced).issues.map((found) => `${found.id} ${found.xpath}`);
// ['EINV-XML-ORDER /Invoice[1]/cbc:DueDate[1]']
// #endregion structure

// #region parse
const parsed = parse(xml);
const payable =
  parsed.document.kind === 'Invoice'
    ? parsed.document.legalMonetaryTotal?.payableAmount
    : undefined;
// { value: '1000.00', currencyId: 'DKK' }
// #endregion parse

export { count, failed, ok, path, payable, release, structure };
