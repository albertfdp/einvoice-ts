import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { listSpecFiles, specFile } from '../../../scripts/lib/spec-files.ts';
import { serialize } from '../src/index.ts';
import { canonicalize, toDocument } from './example-xml.ts';
import { ublSchemaErrors } from './xsd.ts';

/** The official Peppol BIS Billing 3.0 example documents, by source-relative path. */
const examples = listSpecFiles('peppol-bis', 'rules/examples/*.xml');

describe('the official Peppol examples', () => {
  it('are all present', () => {
    expect(examples).toHaveLength(10);
  });
});

describe.each(examples)('%s', (path) => {
  const xml = readFileSync(specFile('peppol-bis', path), 'utf8');

  it('is canonically equal after mapping to the model and serializing', () => {
    const document = toDocument(xml);
    expect(canonicalize(serialize(document))).toBe(canonicalize(xml));
  });

  it('still validates against the UBL 2.1 XSD after serializing', async () => {
    const document = toDocument(xml);
    await expect(ublSchemaErrors(serialize(document), document.kind)).resolves.toStrictEqual([]);
  });
});

describe('canonicalize', () => {
  it('ignores indentation, prefixes, attribute order and empty-element spelling', () => {
    const a = `<?xml version="1.0"?>
      <Invoice xmlns="urn:a" xmlns:x="urn:b">
        <x:ID b="2" a="1">7</x:ID>
        <x:Note></x:Note>
      </Invoice>`;
    const b = `<i:Invoice xmlns:i="urn:a" xmlns:y="urn:b"><y:ID a="1" b="2">7</y:ID><y:Note/></i:Invoice>`;
    expect(canonicalize(a)).toBe(canonicalize(b));
  });

  it('sees a difference in content', () => {
    expect(canonicalize('<a xmlns="urn:a">1</a>')).not.toBe(canonicalize('<a xmlns="urn:a">2</a>'));
  });

  it('rejects a document without a root element', () => {
    expect(() => canonicalize('<!-- just a comment -->')).toThrow('Root element is missing');
  });
});

describe('toDocument', () => {
  it('rejects a root element that is not a Peppol document', () => {
    expect(() => toDocument('<Order xmlns="urn:x"/>')).toThrow('not a Peppol BIS Billing 3.0');
  });

  it('rejects a document without a root element', () => {
    expect(() => toDocument('<!-- just a comment -->')).toThrow('Root element is missing');
  });

  it('rejects an element the schema does not know', () => {
    const xml = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
      xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
      <cbc:UBLVersionID>2.1</cbc:UBLVersionID></Invoice>`;
    expect(() => toDocument(xml)).toThrow('`cbc:UBLVersionID` is not a child of `Invoice`');
  });
});
