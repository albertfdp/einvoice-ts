import { parse } from '@einvoice-ts/parser/oioubl';
/**
 * The UBL 2.1 structure step against xmllint on the pinned UBL 2.1 schemas, which is the XSD step
 * the oracle runs: the lexical cases split as xmllint splits them, and `parse()` from
 * `@einvoice-ts/parser/oioubl` reports a fatal issue on exactly the documents xmllint rejects.
 * xmllint runs as WebAssembly, so this needs no Java; it needs `pnpm spec:fetch`.
 */
import { describe, expect, it } from 'vitest';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';
import { xsdErrors } from '../../../tools/oracle/xsd.ts';
import { LEXICAL_CASES } from './lexical-cases.ts';
import { STRUCTURE_CASES } from './structure-cases.ts';

/**
 * Escapes text for an attribute value or element content.
 *
 * @param text - The text.
 * @returns The escaped text.
 */
const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/**
 * A UBL 2.1 invoice with one field of the given XSD type set to a value, valid otherwise.
 *
 * @param type - The XSD type.
 * @param value - The value.
 * @returns The invoice.
 */
function invoiceWith(type: string, value: string): string {
  const field = (of: string, fallback: string): string => escape(type === of ? value : fallback);
  return `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID schemeURI="${field('anyURI', 'x')}">1</cbc:ID><cbc:CopyIndicator>${field('boolean', 'true')}</cbc:CopyIndicator><cbc:IssueDate>${field('date', '2020-01-01')}</cbc:IssueDate><cbc:IssueTime>${field('time', '10:00:00')}</cbc:IssueTime><cbc:Note languageID="${field('language', 'da')}">n</cbc:Note><cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID><cac:Attachment><cbc:EmbeddedDocumentBinaryObject mimeCode="a">${field('base64Binary', 'QUJD')}</cbc:EmbeddedDocumentBinaryObject></cac:Attachment></cac:AdditionalDocumentReference><cac:AccountingSupplierParty/><cac:AccountingCustomerParty/><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="DKK">${field('decimal', '1')}</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="DKK">1</cbc:LineExtensionAmount><cac:Item/></cac:InvoiceLine></Invoice>`;
}

describe('the lexical cases, through xmllint', () => {
  it('split as the table says', { timeout: 60_000 }, async () => {
    // xmllint's messages quote the value, so a value with a line break would break them apart.
    const cases = Object.entries(LEXICAL_CASES).flatMap(([type, { invalid, valid }]) =>
      [
        ...valid.map((value) => [type, value, true] as const),
        ...invalid.map((value) => [type, value, false] as const),
      ].filter(([, value]) => !value.includes('\n')),
    );
    const errors = await xsdErrors(
      cases.map(([type, value], index) => ({ name: String(index), xml: invoiceWith(type, value) })),
    );
    expect(
      cases.flatMap(([type, value, valid], index) =>
        (errors.get(String(index))?.length === 0) === valid
          ? []
          : [`${type} ${JSON.stringify(value)}`],
      ),
    ).toEqual([]);
  });
});

describe('the structure step, against xmllint', () => {
  it('rejects exactly the documents xmllint rejects', { timeout: 60_000 }, async () => {
    const documents = [
      ...STRUCTURE_CASES.map(({ name, xml }) => ({ name, xml })),
      ...listSpecFiles('oioubl', 'Eksempelfiler/*.xml').map((path) => ({
        name: path,
        xml: readSpecFile('oioubl', path),
      })),
    ];
    const errors = await xsdErrors(documents);

    expect(
      documents.flatMap(({ name, xml }) =>
        parse(xml).ok === (errors.get(name)?.length === 0) ? [] : [name],
      ),
    ).toEqual([]);
  });
});
