import { describe, expect, it } from 'vitest';

import { droppedElements, negativeZeros } from './dropped.ts';

const NS = [
  'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"',
  'xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"',
  'xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"',
].join(' ');

describe('droppedElements', () => {
  it('holds every element of a schema-valid document', () => {
    expect(
      droppedElements(
        `<Invoice ${NS}><cbc:ID>1</cbc:ID><cac:InvoicePeriod><cbc:StartDate>2026-01-01</cbc:StartDate></cac:InvoicePeriod><cac:InvoiceLine><cbc:ID>1</cbc:ID></cac:InvoiceLine><cac:InvoiceLine><cbc:ID>2</cbc:ID></cac:InvoiceLine></Invoice>`,
      ),
    ).toEqual([]);
  });

  it('drops every occurrence past the cap, not only the first one the parser reports', () => {
    expect(
      droppedElements(
        `<Invoice ${NS}><cac:InvoicePeriod/><cac:InvoicePeriod><cbc:DescriptionCode>35</cbc:DescriptionCode></cac:InvoicePeriod><cac:InvoicePeriod/></Invoice>`,
      ),
    ).toEqual(['/ubl:Invoice[1]/cac:InvoicePeriod[2]', '/ubl:Invoice[1]/cac:InvoicePeriod[3]']);
  });

  it('drops unknown, misplaced and wrong-namespace elements, as the outermost element only', () => {
    expect(
      droppedElements(
        `<Invoice ${NS} xmlns:x="urn:x"><cbc:StartDate>2026-01-01</cbc:StartDate><cac:AccountingSellerParty><cac:Party/></cac:AccountingSellerParty><x:ID>1</x:ID><cbc:UUID>u</cbc:UUID><Note>n</Note></Invoice>`,
      ),
    ).toEqual([
      '/ubl:Invoice[1]/Q{urn:x}ID[1]',
      '/ubl:Invoice[1]/cac:AccountingSellerParty[1]',
      '/ubl:Invoice[1]/cbc:StartDate[1]',
      '/ubl:Invoice[1]/cbc:UUID[1]',
      '/ubl:Invoice[1]/ubl:Note[1]',
    ]);
  });

  it('walks credit notes with their own schema, and nested declarations', () => {
    expect(
      droppedElements(
        '<cn:CreditNote xmlns:cn="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"><cac:InvoiceLine xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"/><cac:CreditNoteLine xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"><cbc:ID xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">1</cbc:ID></cac:CreditNoteLine></cn:CreditNote>',
      ),
    ).toEqual(['/cn:CreditNote[1]/cac:InvoiceLine[1]']);
  });

  it('drops element children of a leaf, and unprefixed elements without a default namespace', () => {
    expect(
      droppedElements(`<Invoice ${NS}><cbc:ID>1<cbc:ID>2</cbc:ID></cbc:ID></Invoice>`),
    ).toEqual(['/ubl:Invoice[1]/cbc:ID[1]/cbc:ID[1]']);
    expect(
      droppedElements(
        '<u:Invoice xmlns:u="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"><ID/></u:Invoice>',
      ),
    ).toEqual(['/ubl:Invoice[1]/ID[1]']);
  });
});

describe('negativeZeros', () => {
  it('finds the leaves whose text is a negative zero, with their attributes', () => {
    expect(
      negativeZeros(
        `<Invoice ${NS}><cac:TaxTotal><cbc:TaxAmount currencyID="SEK"> -0.00 </cbc:TaxAmount></cac:TaxTotal><cac:InvoiceLine><cac:Price><cbc:PriceAmount currencyID="EUR">1</cbc:PriceAmount></cac:Price></cac:InvoiceLine><cac:InvoiceLine><cac:Price><cbc:PriceAmount currencyID="EUR">-0</cbc:PriceAmount></cac:Price></cac:InvoiceLine></Invoice>`,
      ),
    ).toEqual([
      {
        attributes: { currencyID: 'EUR' },
        location: '/ubl:Invoice[1]/cac:InvoiceLine[2]/cac:Price[1]/cbc:PriceAmount[1]',
      },
      {
        attributes: { currencyID: 'SEK' },
        location: '/ubl:Invoice[1]/cac:TaxTotal[1]/cbc:TaxAmount[1]',
      },
    ]);
  });

  it('ignores zero, other negatives, a lone sign and the text of a parent', () => {
    expect(
      negativeZeros(
        `<Invoice ${NS}><cbc:A>0.00</cbc:A><cbc:B>-0.01</cbc:B><cbc:C>-</cbc:C><cbc:D>-.</cbc:D><cac:E><cbc:F>1</cbc:F></cac:E></Invoice>`,
      ),
    ).toEqual([]);
    expect(negativeZeros(`<Invoice ${NS}/>`)).toEqual([]);
  });
});
