import { describe, expect, it } from 'vitest';

import { splitLines, truncate } from '@/inspect/text';

describe('splitLines', () => {
  it('splits on CRLF, CR and LF alike', () => {
    expect(splitLines('a\r\nb\rc\nd')).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('truncate', () => {
  it('keeps short text as it is', () => {
    expect(truncate('abc', 3)).toBe('abc');
  });

  it('cuts long text and says how long it was', () => {
    expect(truncate('x'.repeat(12_345), 4)).toBe('xxxx… (12,345 characters)');
  });
});
