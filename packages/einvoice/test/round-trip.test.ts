/**
 * Parse, serialize, parse again: the parser and the serializer agree on every official example.
 *
 * These need `pnpm spec:fetch`; CI runs it before the test job.
 */
import { parse, serialize } from 'einvoice-ts';
import { describe, expect, it } from 'vitest';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';

const examples = listSpecFiles('peppol-bis', 'rules/examples/*.xml');
const nationalExamples = listSpecFiles('peppol-bis', 'rules/national-examples/**/*.xml');

/**
 * What the first parse of each national example reports, as the parser tests pin it. The
 * serializer writes what the model holds in schema order, so the second parse reports nothing.
 */
const NATIONAL_DIAGNOSTICS: Readonly<Record<string, readonly string[]>> = {
  'rules/national-examples/GR/GR-base-example-correct.xml': ['EINV-XML-ORDER', 'EINV-XML-ORDER'],
  'rules/national-examples/GR/GR-base-example-TaxRepresentative.xml': [
    'EINV-XML-ORDER',
    'EINV-XML-ORDER',
  ],
  'rules/national-examples/NO/Norwegian-example-1.xml': [
    'UBL-CR-679',
    'UBL-CR-679',
    'UBL-CR-679',
    'UBL-CR-679',
  ],
};

describe('parse, serialize, parse', () => {
  it('covers the ten examples and the three national ones', () => {
    expect(examples).toHaveLength(10);
    expect(nationalExamples.sort()).toEqual(Object.keys(NATIONAL_DIAGNOSTICS).sort());
  });

  it.each([...examples, ...nationalExamples])(
    '%s parses back into the same model, and serializes to the same text',
    (path) => {
      const first = parse(readSpecFile('peppol-bis', path));
      const xml = serialize(first.document);
      const second = parse(xml);

      expect(first.diagnostics.map((issue) => issue.id)).toEqual(NATIONAL_DIAGNOSTICS[path] ?? []);
      expect(second.diagnostics).toEqual([]);
      expect(second.document).toEqual(first.document);
      expect(serialize(second.document)).toBe(xml);
    },
  );

  it('keeps every document-level note, in order', () => {
    // cbc:Note is repeatable in UBL 2.1 (0..n), so the model holds notes as a list.
    const typeCode = '<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>';
    const base = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
    const xml = base.replace(
      typeCode,
      `${typeCode}<cbc:Note>First note</cbc:Note><cbc:Note>Second note</cbc:Note>`,
    );
    const first = parse(xml);
    const written = serialize(first.document);
    const second = parse(written);

    expect(xml).not.toBe(base);
    expect(first.diagnostics).toEqual([]);
    expect(first.document.note).toEqual(['First note', 'Second note']);
    // Every cbc:Note of the written document, in order: the two document-level notes where the
    // schema puts them, then the base example's own cac:PaymentTerms/cbc:Note.
    expect(written.match(/<cbc:Note>[^<]*<\/cbc:Note>/g)).toEqual([
      '<cbc:Note>First note</cbc:Note>',
      '<cbc:Note>Second note</cbc:Note>',
      '<cbc:Note>Payment within 10 days, 2% discount</cbc:Note>',
    ]);
    expect(second.diagnostics).toEqual([]);
    expect(second.document).toEqual(first.document);
  });

  it('keeps tab, line feed, carriage return, U+FFFD and a surrogate pair, in text and attributes', () => {
    const text = ' a\u0009b\u000Ac\u000D\u000Ad\u000De\uFFFD\u{1F600} ';
    const { document } = parse(readSpecFile('peppol-bis', 'rules/examples/base-example.xml'));
    const edited = {
      ...document,
      accountingSupplierParty: {
        ...document.accountingSupplierParty,
        party: {
          ...document.accountingSupplierParty?.party,
          endpointId: { schemeId: text, value: text },
        },
      },
      note: [text],
    };
    const second = parse(serialize(edited));

    expect(second.diagnostics).toEqual([]);
    expect(second.document).toEqual(edited);
  });
});
