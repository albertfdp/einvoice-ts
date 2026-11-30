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
import { inLexicalSpace } from '../src/oioubl/lexical.ts';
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

/** The XSD types a UBL 2.1 field has; the others are named by an `xsi:type`. */
const UBL_TYPES = new Set([
  'anyURI',
  'base64Binary',
  'boolean',
  'date',
  'decimal',
  'language',
  'time',
]);

/** Namespace URIs of XML Schema and of its instance attributes. */
const XSD = 'http://www.w3.org/2001/XMLSchema';
const XSI = 'http://www.w3.org/2001/XMLSchema-instance';

/**
 * A UBL 2.1 invoice with one field of the given XSD type set to a value, valid otherwise. A type
 * no UBL 2.1 field has is named by an `xsi:type` on an element of an extension, where the prefix
 * `p` is declared.
 *
 * @param type - The XSD type.
 * @param value - The value.
 * @returns The invoice.
 */
function invoiceWith(type: string, value: string): string {
  const field = (of: string, fallback: string): string => escape(type === of ? value : fallback);
  const extension = UBL_TYPES.has(type)
    ? ''
    : `<ext:UBLExtensions><ext:UBLExtension><ext:ExtensionContent><x:V xmlns:x="urn:x" xmlns:p="urn:p" xmlns:xs="${XSD}" xmlns:xsi="${XSI}" xsi:type="xs:${type}">${escape(value)}</x:V></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>`;
  return `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">${extension}<cbc:ID schemeURI="${field('anyURI', 'x')}">1</cbc:ID><cbc:CopyIndicator>${field('boolean', 'true')}</cbc:CopyIndicator><cbc:IssueDate>${field('date', '2020-01-01')}</cbc:IssueDate><cbc:IssueTime>${field('time', '10:00:00')}</cbc:IssueTime><cbc:Note languageID="${field('language', 'da')}">n</cbc:Note><cac:AdditionalDocumentReference><cbc:ID>1</cbc:ID><cac:Attachment><cbc:EmbeddedDocumentBinaryObject mimeCode="a">${field('base64Binary', 'QUJD')}</cbc:EmbeddedDocumentBinaryObject></cac:Attachment></cac:AdditionalDocumentReference><cac:AccountingSupplierParty/><cac:AccountingCustomerParty/><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="DKK">${field('decimal', '1')}</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="DKK">1</cbc:LineExtensionAmount><cac:Item/></cac:InvoiceLine></Invoice>`;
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

describe('the name characters, through xmllint', () => {
  it('are those xmllint takes, first and after the first', { timeout: 60_000 }, async () => {
    // Every character of the Basic Multilingual Plane XML allows but whitespace, which is trimmed,
    // and a few past it.
    const characters = [
      ...Array.from({ length: 0xff_fe - 0x21 }, (_, index) => index + 0x21),
      0x1_00_00,
      0x1_d1_1e,
      0x10_ff_fd,
    ]
      .filter((code) => code < 0xd8_00 || code > 0xdf_ff)
      .map((code) => String.fromCodePoint(code));
    const documents = (['', 'a'] as const).map((before) => ({
      name: before,
      xml: `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2" xmlns:xs="${XSD}" xmlns:xsi="${XSI}"><ext:UBLExtensions>${characters.map((character) => `<ext:UBLExtension><ext:ExtensionContent><x:V xmlns:x="urn:x" xsi:type="xs:NCName">${escape(`${before}${character}`)}</x:V></ext:ExtensionContent></ext:UBLExtension>`).join('')}</ext:UBLExtensions><cbc:ID>1</cbc:ID><cbc:IssueDate>2020-01-01</cbc:IssueDate><cac:AccountingSupplierParty/><cac:AccountingCustomerParty/><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="DKK">1</cbc:PayableAmount></cac:LegalMonetaryTotal><cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:LineExtensionAmount currencyID="DKK">1</cbc:LineExtensionAmount><cac:Item/></cac:InvoiceLine></Invoice>`,
    }));
    const errors = await xsdErrors(documents);
    const rejected = (before: string): Set<string> =>
      new Set(
        (errors.get(before) ?? []).map(
          (message) => /: '(.*)' is not a valid value/su.exec(message)?.[1] ?? message,
        ),
      );

    for (const before of ['', 'a']) {
      const xmllint = rejected(before);
      expect(
        characters.filter(
          (character) =>
            inLexicalSpace('NCName', `${before}${character}`) ===
            xmllint.has(`${before}${character}`),
        ),
      ).toEqual([]);
    }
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
