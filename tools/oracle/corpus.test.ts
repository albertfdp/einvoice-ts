import { dkRuleset, peppolRuleset } from '@einvoice-ts/validator';
import { describe, expect, it } from 'vitest';

import {
  compositionFor,
  fixtureCorpus,
  officialCorpus,
  supplierAddressCountry,
  testSetFragments,
} from './corpus.ts';
import { probeCorpus, PROBES, replaceOnce } from './probes.ts';

const INVOICE_NS = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';

describe('officialCorpus', () => {
  const corpus = officialCorpus();

  it('takes every example, CEN test file and testSet fragment of the pinned specification', () => {
    const count = (part: string) =>
      corpus.documents.filter((document) => document.part === part).length;

    expect(count('example')).toBe(10);
    expect(count('national-example')).toBe(3);
    expect(count('cen-testfile')).toBe(29);
    expect(count('testset')).toBe(1795);
    expect(new Set(corpus.documents.map((document) => document.name)).size).toBe(
      corpus.documents.length,
    );
  });

  it('leaves out the fragments that are not invoices or credit notes, with the reason', () => {
    expect(corpus.excluded).toHaveLength(4);
    expect(
      corpus.excluded.every((entry) => entry.reason.endsWith('is not an invoice or credit note')),
    ).toBe(true);
  });

  it('runs CEN testSets and test files against the CEN Schematron, Peppol ones against both', () => {
    const scopeOf = (prefix: string) =>
      new Set(
        corpus.documents
          .filter((document) => document.name.startsWith(prefix))
          .map((document) => document.scope),
      );

    expect(scopeOf('en16931/')).toEqual(new Set(['cen']));
    expect(scopeOf('peppol-bis/')).toEqual(new Set(['peppol']));
  });
});

describe('testSetFragments', () => {
  it('cuts each test document out, with the namespaces declared on its ancestors', () => {
    const fragments = testSetFragments(
      `<testSet xmlns="http://difi.no/xsd/vefa/validator/1.0" xmlns:cbc="urn:cbc" configuration="peppolbis-en16931-base-3.0-ubl">
        <test><assert><success>X</success></assert><Invoice xmlns="${INVOICE_NS}"><cbc:ID>1</cbc:ID></Invoice></test>
        <test><assert><error>X</error></assert><Order xmlns="urn:order"/></test>
      </testSet>`,
      'set.xml',
    );

    expect(fragments.documents).toEqual([
      {
        name: 'set.xml#1',
        part: 'testset',
        scope: 'peppol',
        xml: `<Invoice xmlns:cbc="urn:cbc" xmlns="${INVOICE_NS}"><cbc:ID>1</cbc:ID></Invoice>`,
      },
    ]);
    expect(fragments.excluded).toEqual([
      { name: 'set.xml#2', reason: '<Order> is not an invoice or credit note' },
    ]);
  });

  it('rejects files that are not testSets, unknown configurations and tests without a document', () => {
    expect(() => testSetFragments('<other/>', 'x.xml')).toThrow('not a testSet');
    expect(() => testSetFragments('<testSet configuration="other"/>', 'x.xml')).toThrow(
      'unknown testSet configuration',
    );
    expect(() =>
      testSetFragments(
        '<testSet configuration="tc434-ubl"><test><assert/></test></testSet>',
        'x.xml',
      ),
    ).toThrow('has no document');
  });
});

describe('compositionFor', () => {
  const invoice = (country: string) =>
    `<Invoice xmlns="${INVOICE_NS}" xmlns:cac="urn:cac" xmlns:cbc="urn:cbc"><cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cac:Country><cbc:IdentificationCode>${country}</cbc:IdentificationCode></cac:Country></cac:PostalAddress></cac:Party></cac:AccountingSupplierParty></Invoice>`;

  it('validates CEN documents with EN 16931 alone, Peppol ones with Peppol, adding DK for a Danish supplier', () => {
    expect(compositionFor({ scope: 'cen', xml: invoice('DK') }).label).toBe('en16931');
    expect(compositionFor({ scope: 'peppol', xml: invoice('SE') })).toMatchObject({
      label: 'peppol',
    });
    expect(compositionFor({ scope: 'peppol', xml: invoice('SE') }).ruleset).toContain(
      peppolRuleset,
    );
    expect(compositionFor({ scope: 'peppol', xml: invoice('DK') }).ruleset).toContain(dkRuleset);
  });

  it('reads the supplier address country, or nothing', () => {
    expect(supplierAddressCountry(invoice('NO'))).toBe('NO');
    expect(supplierAddressCountry(`<Invoice xmlns="${INVOICE_NS}"/>`)).toBeUndefined();
  });
});

describe('fixtureCorpus', () => {
  it('serializes the fixtures, builder output and round-tripped examples as Peppol documents', () => {
    const { documents } = fixtureCorpus();

    expect(documents).toHaveLength(14);
    expect(
      documents.every((document) => document.part === 'fixture' && document.scope === 'peppol'),
    ).toBe(true);
  });
});

describe('probes', () => {
  it('edits the base invoice once per probe, each into a distinct document', () => {
    const { documents } = probeCorpus();

    expect(documents).toHaveLength(PROBES.length);
    expect(new Set(documents.map((document) => document.xml)).size).toBe(PROBES.length);
    expect(PROBES.every((probe) => probe.about.length > 20)).toBe(true);
  });

  it('insists on the text it edits', () => {
    expect(replaceOnce('<a>1</a>', '1', '2')).toBe('<a>2</a>');
    expect(replaceOnce('<a>$1</a>', /\$1/, '$&')).toBe('<a>$&</a>');
    expect(() => replaceOnce('<a/>', 'b', 'c')).toThrow('does not occur');
  });
});
