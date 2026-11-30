import { describe, expect, it } from 'vitest';

import { readSpecFile } from '../../scripts/lib/spec-files.ts';
import { xsdErrors } from './xsd.ts';

const invoice = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
const creditNote = readSpecFile('peppol-bis', 'rules/examples/base-creditnote-correction.xml');

describe('xsdErrors', () => {
  it('accepts the official base invoice and credit note, each against its own schema', async () => {
    const errors = await xsdErrors([
      { name: 'invoice', xml: invoice },
      { name: 'credit note', xml: creditNote },
    ]);

    expect([...errors]).toEqual([
      ['invoice', []],
      ['credit note', []],
    ]);
  });

  it('reports the schema errors of each document, across batches', async () => {
    const unknown = invoice.replace(
      '<cbc:ID>Snippet1</cbc:ID>',
      '<cbc:ID>Snippet1</cbc:ID><cbc:Foo>1</cbc:Foo>',
    );
    const reordered = invoice
      .replace('<cbc:ID>Snippet1</cbc:ID>', '')
      .replace(
        '<cbc:IssueDate>2017-11-13</cbc:IssueDate>',
        '<cbc:IssueDate>2017-11-13</cbc:IssueDate><cbc:ID>Snippet1</cbc:ID>',
      );
    const lexical = creditNote.replace(
      /<cbc:PayableAmount currencyID="EUR">[^<]*</,
      '<cbc:PayableAmount currencyID="EUR">4E2<',
    );
    const documents = [
      ...Array.from({ length: 260 }, (_, index) => ({
        name: `valid-${String(index)}`,
        xml: invoice,
      })),
      { name: 'unknown', xml: unknown },
      { name: 'reordered', xml: reordered },
      { name: 'lexical', xml: lexical },
    ];

    const errors = await xsdErrors(documents);

    expect(errors.get('valid-259')).toEqual([]);
    expect(errors.get('unknown')).toEqual([expect.stringContaining('Foo')]);
    expect(errors.get('reordered')).toEqual([expect.stringContaining('IssueDate')]);
    expect(errors.get('lexical')).toEqual([expect.stringContaining("'4E2'")]);
    expect([...errors.values()].filter((messages) => messages.length > 0)).toHaveLength(3);
  });

  it('keeps a message that quotes a value with a line break whole, on its own document', async () => {
    const broken = invoice.replace(
      '<cbc:IssueDate>2017-11-13</cbc:IssueDate>',
      '<cbc:IssueDate>2017-11-13\n</cbc:IssueDate>',
    );

    const errors = await xsdErrors([
      { name: 'broken', xml: broken },
      { name: 'valid', xml: invoice },
    ]);

    expect(errors.get('broken')).toEqual([expect.stringMatching(/'2017-11-13\n.*xs:date/su)]);
    expect(errors.get('valid')).toEqual([]);
  });
});
