// #region subpaths
import { isTaxCategoryCode, TAX_CATEGORY_CODES } from '@einvoice-ts/core/codelists/tax-category';
import { toXPath } from 'einvoice-ts/schema';

isTaxCategoryCode('S'); // true, and narrows the string to TaxCategoryCode
const codes = TAX_CATEGORY_CODES.length; // 10
const xpath = toXPath(['invoiceLine', 0, 'price', 'priceAmount'], 'Invoice');
// '/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:PriceAmount'
// #endregion subpaths

export { codes, xpath };
