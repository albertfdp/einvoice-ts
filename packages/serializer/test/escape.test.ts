import { describe, expect, it } from 'vitest';

import { escapeAttribute, escapeText } from '../src/escape.ts';

describe('escapeText', () => {
  it('leaves text without markup characters untouched', () => {
    expect(escapeText('Ordinary text, 100.00 EUR')).toBe('Ordinary text, 100.00 EUR');
  });

  it('escapes the three markup characters', () => {
    expect(escapeText('a & b < c > d')).toBe('a &amp; b &lt; c &gt; d');
  });

  it('escapes the ampersand first, so escapes are not double-escaped', () => {
    expect(escapeText('&lt;')).toBe('&amp;lt;');
  });

  it('escapes every occurrence, not just the first', () => {
    expect(escapeText('&&<<>>')).toBe('&amp;&amp;&lt;&lt;&gt;&gt;');
  });

  it('keeps quotes, apostrophes, tabs and newlines verbatim', () => {
    expect(escapeText('"it\'s"\t\n fine')).toBe('"it\'s"\t\n fine');
  });

  it('escapes the carriage return, which a parser would otherwise turn into a newline', () => {
    expect(escapeText('a\r\nb\rc')).toBe('a&#13;\nb&#13;c');
  });

  it('keeps non-ASCII characters verbatim (the output is UTF-8)', () => {
    expect(escapeText('Grüße — 日本語')).toBe('Grüße — 日本語');
  });
});

describe('escapeAttribute', () => {
  it('escapes the markup characters as in text', () => {
    expect(escapeAttribute('a & b < c > d')).toBe('a &amp; b &lt; c &gt; d');
  });

  it('escapes the double quote that delimits the value', () => {
    expect(escapeAttribute('say "hi"')).toBe('say &quot;hi&quot;');
  });

  it('escapes tab, newline and carriage return as character references', () => {
    expect(escapeAttribute('a\tb\nc\rd')).toBe('a&#9;b&#10;c&#13;d');
  });

  it('leaves the apostrophe alone (values are delimited by double quotes)', () => {
    expect(escapeAttribute("it's")).toBe("it's");
  });

  it('escapes the ampersand first, so character references are not double-escaped', () => {
    expect(escapeAttribute('&#9;')).toBe('&amp;#9;');
  });
});
