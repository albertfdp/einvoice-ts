import type { Issue, ModelPath } from '@einvoice-ts/core';

import { pathToString } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { issueAncestors, issuesByLine, issuesByPath, pathExists } from '@/inspect/issue-index';

describe('pathExists', () => {
  const document = { invoiceLine: [{ price: { priceAmount: { value: '1' } } }], note: undefined };

  it.each<[ModelPath, boolean]>([
    [[], true],
    [['invoiceLine', 0, 'price', 'priceAmount'], true],
    [['note'], true],
    [['invoiceLine', 1], false],
    [['buyerReference'], false],
    [['invoiceLine', 0, 'price', 'priceAmount', 'value', 'length'], false],
  ])('%j exists: %s', (path, exists) => {
    expect(pathExists(document, path)).toBe(exists);
  });
});

function issue(id: string, path: ModelPath, line?: number): Issue {
  return {
    id,
    path,
    pathString: pathToString(path),
    ...(line !== undefined && { location: { column: 1, line, offset: 0 } }),
  } as Issue;
}

describe('issue indexes', () => {
  const root = issue('BR-S-02', []);
  const price = issue('BR-27', ['invoiceLine', 1, 'price', 'priceAmount'], 40);
  const otherPrice = issue('EINV-XSD-LEXICAL', ['invoiceLine', 1, 'price', 'priceAmount'], 40);
  const note = issue('EINV-XML-UNKNOWN-ELEMENT', ['note'], 7);

  it('groups issues by rendered path', () => {
    expect([...issuesByPath([root, price, otherPrice])]).toEqual([
      ['', [root]],
      ['invoiceLine[1].price.priceAmount', [price, otherPrice]],
    ]);
  });

  it('groups issues by source line and skips those without a location', () => {
    expect([...issuesByLine([root, price, note, otherPrice])]).toEqual([
      [40, [price, otherPrice]],
      [7, [note]],
    ]);
  });

  it('lists every strict ancestor of each issue path', () => {
    expect([...issueAncestors([root, price, note])]).toEqual([
      '',
      'invoiceLine',
      'invoiceLine[1]',
      'invoiceLine[1].price',
    ]);
  });
});
