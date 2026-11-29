import { describe, expect, it } from 'vitest';

import { LexicalError } from '../../src/engine/issue.ts';
import {
  chargeIndicatorCast,
  chargeIndicatorKind,
  normalizeSpace,
  selectPath,
  taxSchemeIsVatExact,
  taxSchemeIsVatNorm,
} from '../../src/engine/selectors.ts';

describe('normalizeSpace', () => {
  it.each([
    ['  EUR \n', 'EUR'],
    ['a \t\r\n b', 'a b'],
    ['', ''],
    ['   ', ''],
    [' x', 'x'],
    ['x ', 'x'],
    ['x', 'x'],
    [undefined, ''],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizeSpace(input)).toBe(expected);
  });

  it('treats only XML whitespace as whitespace, as XPath does', () => {
    expect(normalizeSpace(' EUR ')).toBe(' EUR ');
  });
});

describe('chargeIndicatorKind', () => {
  it.each([
    ['true', 'cen', 'charge'],
    ['1', 'cen', 'charge'],
    ['false', 'cen', 'allowance'],
    ['0', 'cen', 'allowance'],
    [' true ', 'cen', 'charge'],
    ['TRUE', 'cen', undefined],
    ['yes', 'cen', undefined],
    [undefined, 'cen', undefined],
    ['true', 'peppol', 'charge'],
    ['false', 'peppol', 'allowance'],
    ['\nfalse\t', 'peppol', 'allowance'],
    ['1', 'peppol', undefined],
    ['0', 'peppol', undefined],
    [undefined, 'peppol', undefined],
  ] as const)('reads %j under %s semantics as %j', (raw, semantics, expected) => {
    expect(chargeIndicatorKind(raw, semantics)).toBe(expected);
  });
});

describe('chargeIndicatorCast', () => {
  it.each([
    ['true', 'cen', 'charge'],
    ['0', 'cen', 'allowance'],
    [' false', 'peppol', 'allowance'],
    ['1', 'peppol', undefined],
    [undefined, 'cen', undefined],
    [undefined, 'peppol', undefined],
  ] as const)('reads %j under %s semantics as %j', (raw, semantics, expected) => {
    expect(chargeIndicatorCast(raw, semantics)).toBe(expected);
  });

  it.each(['TRUE', 'yes', '', ' ', 'tr ue'])('throws a LexicalError for %j', (raw) => {
    expect(() => chargeIndicatorCast(raw, 'cen')).toThrow(new LexicalError(raw, 'xs:boolean'));
    expect(() => chargeIndicatorCast(raw, 'peppol')).toThrow(LexicalError);
  });
});

describe('tax scheme comparisons', () => {
  it('compares exactly or after normalize-space(upper-case())', () => {
    expect(taxSchemeIsVatExact({ taxScheme: { id: 'VAT' } })).toBe(true);
    expect(taxSchemeIsVatExact({ taxScheme: { id: 'vat' } })).toBe(false);
    expect(taxSchemeIsVatExact({ taxScheme: { id: ' VAT' } })).toBe(false);
    expect(taxSchemeIsVatExact({})).toBe(false);
    expect(taxSchemeIsVatExact(undefined)).toBe(false);

    expect(taxSchemeIsVatNorm({ taxScheme: { id: ' vat ' } })).toBe(true);
    expect(taxSchemeIsVatNorm({ taxScheme: { id: 'VAT' } })).toBe(true);
    expect(taxSchemeIsVatNorm({ taxScheme: { id: 'TAX' } })).toBe(false);
    expect(taxSchemeIsVatNorm({ taxScheme: {} })).toBe(false);
    expect(taxSchemeIsVatNorm(undefined)).toBe(false);
  });
});

describe('selectPath', () => {
  const document = {
    invoiceLine: [
      { id: '1', item: { name: 'a' } },
      { id: '2' },
      'not an object',
      { id: '4', item: { name: 'd' } },
    ],
    kind: 'Invoice',
    legalMonetaryTotal: { payableAmount: { value: '1' } },
    taxTotal: [{ taxSubtotal: [{ taxAmount: { value: '1' } }, { taxAmount: { value: '2' } }] }, {}],
  };

  it('selects the root for `document`', () => {
    expect(selectPath(document, 'document')).toEqual([{ node: document, path: [] }]);
  });

  it('fans out over repeated segments and skips items that are not objects', () => {
    expect(selectPath(document, 'invoiceLine[].item')).toEqual([
      { node: { name: 'a' }, parent: document.invoiceLine[0], path: ['invoiceLine', 0, 'item'] },
      { node: { name: 'd' }, parent: document.invoiceLine[3], path: ['invoiceLine', 3, 'item'] },
    ]);
    expect(selectPath(document, 'taxTotal[].taxSubtotal[]').map((hit) => hit.path)).toEqual([
      ['taxTotal', 0, 'taxSubtotal', 0],
      ['taxTotal', 0, 'taxSubtotal', 1],
    ]);
  });

  it('selects a single aggregate with its parent', () => {
    expect(selectPath(document, 'legalMonetaryTotal')).toEqual([
      { node: document.legalMonetaryTotal, parent: document, path: ['legalMonetaryTotal'] },
    ]);
  });

  it('yields nothing for an absent or scalar segment', () => {
    expect(selectPath(document, 'payeeParty')).toEqual([]);
    expect(selectPath(document, 'legalMonetaryTotal.payableAmount.value')).toEqual([]);
    expect(selectPath(document, 'kind')).toEqual([]);
  });

  it('fans out an array met where the key expects one node, for leniently mapped documents', () => {
    expect(
      selectPath({ payeeParty: [{ a: 1 }, { a: 2 }] }, 'payeeParty').map((hit) => hit.path),
    ).toEqual([
      ['payeeParty', 0],
      ['payeeParty', 1],
    ]);
  });
});
