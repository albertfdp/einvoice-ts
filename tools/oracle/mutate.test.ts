import { schemaFor } from '@einvoice-ts/core/schema';
import { parse } from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

import {
  applySplices,
  disjoint,
  minimalInstance,
  mutationCorpus,
  seeded,
  singleMutations,
} from './mutate.ts';

const NS = [
  'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"',
  'xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"',
  'xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"',
].join(' ');

const invoice = `<Invoice ${NS}><cbc:ID>1</cbc:ID><cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="EUR">10.5</cbc:PayableAmount></cac:LegalMonetaryTotal></Invoice>`;

describe('seeded', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = seeded(18);
    const b = seeded(18);

    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(seeded(19)()).not.toBe(seeded(18)());
  });
});

describe('applySplices / disjoint', () => {
  it('applies non-overlapping edits in any order and rejects overlapping ones', () => {
    expect(
      applySplices('abcdef', [
        { end: 1, start: 0, text: 'A' },
        { end: 6, start: 4, text: '' },
        { end: 2, start: 2, text: '+' },
      ]),
    ).toBe('Ab+cd');
    expect(() =>
      applySplices('abcdef', [
        { end: 3, start: 0, text: '' },
        { end: 4, start: 2, text: '' },
      ]),
    ).toThrow('Overlapping');
    expect(disjoint({ end: 2, start: 0, text: '' }, { end: 5, start: 3, text: '' })).toBe(true);
    expect(disjoint({ end: 3, start: 0, text: '' }, { end: 5, start: 3, text: '' })).toBe(false);
  });
});

describe('singleMutations', () => {
  const mutations = singleMutations(invoice);
  const labels = mutations.map((mutation) => mutation.label);
  const applied = (label: string) =>
    applySplices(invoice, [mutations.find((mutation) => mutation.label === label)!.splice]);

  it('enumerates every operator where it applies', () => {
    expect(labels).toContain('remove-element@/ubl:Invoice[1]/cbc:ID[1]');
    expect(labels).toContain('code-xx@/ubl:Invoice[1]/cbc:InvoiceTypeCode[1]');
    expect(labels).toContain('insert-optional@/ubl:Invoice[1]/cbc:DueDate');
    expect(labels).not.toContain('insert-optional@/ubl:Invoice[1]/cbc:IssueDate');
    expect(labels).not.toContain('remove-element@/ubl:Invoice[1]');
    expect(
      labels
        .filter((label) => label.includes('PayableAmount[1]'))
        .map((label) => label.split('@')[0]),
    ).toEqual([
      'remove-element',
      'drop-attribute',
      'alter-attribute',
      'empty-value',
      'plus-cent',
      'minus-cent',
      'sign-flip',
      'third-decimal',
    ]);
  });

  it('splices values, attributes and elements, keeping the document well-formed', () => {
    const amount = '/ubl:Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]';

    expect(applied(`plus-cent@${amount}`)).toContain('>10.51<');
    expect(applied(`minus-cent@${amount}`)).toContain('>10.49<');
    expect(applied(`sign-flip@${amount}`)).toContain('>-10.5<');
    expect(applied(`third-decimal@${amount}`)).toContain('>10.501<');
    expect(applied(`empty-value@${amount}`)).toContain('currencyID="EUR"></cbc:PayableAmount>');
    expect(applied(`drop-attribute@${amount}/@currencyID`)).toContain('<cbc:PayableAmount>10.5<');
    expect(applied(`alter-attribute@${amount}/@currencyID`)).toContain('currencyID="XX"');
    expect(applied('remove-element@/ubl:Invoice[1]/cbc:ID[1]')).not.toContain('<cbc:ID>');
    const unparseable = mutations.filter((mutation) => {
      try {
        parse(applySplices(invoice, [mutation.splice]));
        return false;
      } catch {
        return true;
      }
    });
    expect(unparseable.map((mutation) => mutation.label)).toEqual([]);
  });

  it('inserts an optional element at its place in schema order', () => {
    const inserted = applied('insert-optional@/ubl:Invoice[1]/cbc:DueDate');

    expect(inserted.indexOf('<cbc:DueDate')).toBeGreaterThan(inserted.indexOf('<cbc:ID>'));
    expect(inserted.indexOf('<cbc:DueDate')).toBeLessThan(
      inserted.indexOf('<cbc:InvoiceTypeCode>'),
    );
    expect(parse(inserted).diagnostics.filter((issue) => issue.id === 'EINV-XML-ORDER')).toEqual(
      [],
    );
  });

  it('turns negative values positive', () => {
    const negative = invoice.replace('10.5', '-3');
    const flip = singleMutations(negative).find(
      (mutation) =>
        mutation.label ===
        'sign-flip@/ubl:Invoice[1]/cac:LegalMonetaryTotal[1]/cbc:PayableAmount[1]',
    )!;

    expect(applySplices(negative, [flip.splice])).toContain('>3<');
  });
});

describe('minimalInstance', () => {
  it('writes required attributes and children with plausible values', () => {
    const allowance = schemaFor('Invoice').children!.find(
      (child) => child.name === 'AllowanceCharge',
    )!;
    const xml = minimalInstance(allowance);

    expect(xml).toContain('<cbc:ChargeIndicator>');
    expect(xml).toContain('<cbc:Amount currencyID="EUR">1.00</cbc:Amount>');
    expect(xml.startsWith('<cac:AllowanceCharge xmlns:cac=')).toBe(true);
  });
});

describe('mutationCorpus', () => {
  it('is deterministic, distinct and sized as asked', () => {
    const small = mutationCorpus({ pairs: 5, singles: 20 });
    const again = mutationCorpus({ pairs: 5, singles: 20 });

    expect(small.documents.map((document) => document.name)).toEqual(
      again.documents.map((document) => document.name),
    );
    expect(small.documents.length).toBeGreaterThanOrEqual(20);
    expect(small.documents.length).toBeLessThanOrEqual(25);
    expect(small.documents.filter((document) => document.name.includes('+'))).toHaveLength(5);
    expect(new Set(small.documents.map((document) => document.xml)).size).toBe(
      small.documents.length,
    );
    expect(
      small.documents.every(
        (document) => document.part === 'mutation' && document.scope === 'peppol',
      ),
    ).toBe(true);
  });
});
