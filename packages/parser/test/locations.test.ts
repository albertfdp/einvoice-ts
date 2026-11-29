import { describe, expect, it } from 'vitest';

import type { ElementStart } from '../src/locations.ts';

import { createElementLocator, createLocator, indexElements } from '../src/locations.ts';

/**
 * The records of a document element with a chain of dropped `cbc:X` elements below it, each one
 * character after its parent.
 *
 * @param depth - How many `cbc:X` there are.
 * @returns The records, parent first.
 */
function chain(depth: number): ElementStart[] {
  const starts: ElementStart[] = [[-1, 'ubl:Invoice', 1, 0, true]];
  for (let level = 1; level <= depth; level += 1) {
    starts.push([level - 1, 'cbc:X', 1, level, false]);
  }
  return starts;
}

describe('createLocator', () => {
  it('reports 1-based line and column with the original offset', () => {
    const locate = createLocator('<a>\n  <b/>\n</a>');

    expect(locate(0)).toEqual({ column: 1, line: 1, offset: 0 });
    expect(locate(6)).toEqual({ column: 3, line: 2, offset: 6 });
    expect(locate(11)).toEqual({ column: 1, line: 3, offset: 11 });
  });

  it('counts a CRLF pair as one line break', () => {
    const xml = '<a>\r\n  <b/>\r\n</a>';
    const locate = createLocator(xml);

    expect(locate(xml.indexOf('<b/>'))).toEqual({ column: 3, line: 2, offset: 7 });
    expect(locate(xml.indexOf('</a>'))).toEqual({ column: 1, line: 3, offset: 13 });
  });

  it('counts a lone carriage return as a line break, as the XML specification does', () => {
    const xml = '<a>\r  <b/>\r</a>';
    const locate = createLocator(xml);

    expect(locate(xml.indexOf('<b/>'))).toEqual({ column: 3, line: 2, offset: 6 });
    expect(locate(xml.indexOf('</a>'))).toEqual({ column: 1, line: 3, offset: 11 });
  });

  it('builds the line index once, on the first call', () => {
    const locate = createLocator('a\nb\nc');

    expect(locate(4)).toEqual({ column: 1, line: 3, offset: 4 });
    expect(locate(2)).toEqual({ column: 1, line: 2, offset: 2 });
  });

  it('finds every offset of a many-line document, line boundaries included', () => {
    // Nine lines of four characters (`nnn\n`), so line n starts at offset 4 * (n - 1).
    const lines = Array.from(
      { length: 9 },
      (_, index) => `${String(index)}${String(index)}${String(index)}`,
    );
    const locate = createLocator(lines.join('\n'));

    for (const [index] of lines.entries()) {
      const start = index * 4;
      expect(locate(start)).toEqual({ column: 1, line: index + 1, offset: start });
      expect(locate(start + 2)).toEqual({ column: 3, line: index + 1, offset: start + 2 });
    }
  });

  it('clamps an offset past the end of the input onto the last line', () => {
    const locate = createLocator('ab\ncd');

    expect(locate(99)).toEqual({ column: 97, line: 2, offset: 99 });
  });

  it('reports the start of the document for an unknown offset', () => {
    const locate = createLocator('ab\ncd');

    expect(locate(-1)).toEqual({ column: 1, line: 1, offset: 0 });
  });
});

describe('indexElements', () => {
  it('keys every element by its parent and its step, so no key grows with the depth', () => {
    const depth = 10_000;
    const keys = [...indexElements(chain(depth)).keys()];

    expect(keys).toHaveLength(depth + 1);
    expect(keys.at(-1)).toBe(`${String(depth - 1)} cbc:X`);
    expect(Math.max(...keys.map((key) => key.length))).toBe(' ubl:Invoice'.length);
  });

  it('writes a position after the first into the step', () => {
    const index = indexElements([
      [-1, 'ubl:Invoice', 1, 0, true],
      [0, 'cac:InvoiceLine', 1, 10, true],
      [0, 'cac:InvoiceLine', 2, 20, true],
    ]);

    expect([...index].map(([key, entry]) => [key, entry.offset])).toEqual([
      [' ubl:Invoice', 0],
      ['0 cac:InvoiceLine', 10],
      ['0 cac:InvoiceLine[2]', 20],
    ]);
  });

  it('lets an element the model holds win over a dropped one, and a first dropped one over a later one', () => {
    const index = indexElements([
      [-1, 'ubl:Invoice', 1, 0, true],
      [0, 'cbc:Note', 1, 10, false],
      [0, 'cbc:Note', 1, 20, true],
      [0, 'x:Foo', 1, 30, false],
      [0, 'x:Foo', 1, 40, false],
      [4, 'x:Bar', 1, 50, false],
    ]);
    const foo = index.get('0 x:Foo');

    expect(index.get('0 cbc:Note')?.offset).toBe(20);
    expect(foo?.offset).toBe(30);
    // Both x:Foo share one entry, so the second one's child is found under it.
    expect(index.get(`${String(foo?.id)} x:Bar`)?.offset).toBe(50);
  });
});

describe('createElementLocator', () => {
  it('walks a 10,000-step XPath to its element (correctness only)', () => {
    const depth = 10_000;
    const locate = createElementLocator(chain(depth), createLocator('<'.repeat(depth + 1)));

    expect(locate(`/ubl:Invoice${'/cbc:X'.repeat(depth)}`)).toEqual({
      column: depth + 1,
      line: 1,
      offset: depth,
    });
    expect(locate(`/ubl:Invoice${'/cbc:X[1]'.repeat(depth)}/@schemeID`)).toEqual(
      locate(`/ubl:Invoice${'/cbc:X'.repeat(depth)}`),
    );
    expect(locate(`/ubl:Invoice${'/cbc:X'.repeat(depth + 1)}`)).toBeUndefined();
  });
});
