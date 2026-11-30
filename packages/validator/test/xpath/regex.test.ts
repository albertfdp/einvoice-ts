/**
 * The regular expressions beyond the conformance table, whose cases Saxon checks: what the compiler
 * rejects and how it names it, what it shortens, the ambiguity analysis, the runtime's categories
 * and the cache.
 */
import { describe, expect, it } from 'vitest';

import { XPathDynamicError } from '../../src/xpath/errors.ts';
import { decodeRanges, xpathRegex } from '../../src/xpath/regex.ts';

/**
 * Compiles a pattern, returning the error it raises.
 *
 * @param pattern - The pattern.
 * @returns The error's message.
 */
function rejection(pattern: string): string {
  try {
    xpathRegex(pattern);
  } catch (error) {
    if (error instanceof XPathDynamicError && error.code === 'FORX0002') {
      return error.message;
    }
    throw error;
  }
  throw new Error(`${pattern} compiled.`);
}

/**
 * The strings among some that a pattern matches somewhere.
 *
 * @param pattern - The pattern.
 * @param inputs - The strings.
 * @returns Those it matches.
 */
function matching(pattern: string, inputs: readonly string[]): string[] {
  const regex = xpathRegex(pattern);
  return inputs.filter((input) => regex.test(input));
}

describe('xpathRegex', () => {
  it('rejects what JavaScript would answer differently from Saxon, naming it', () => {
    expect(rejection('^*a')).toBe(
      'Invalid regular expression "^*a": a quantifier on ^ or $, "^*", is outside the subset.',
    );
    expect(rejection('a$?')).toContain('a quantifier on ^ or $, "$?"');
    expect(rejection('(a+b|)*a')).toContain(
      'a quantifier on what can match the empty string, "(a+b|)*"',
    );
    expect(rejection('(^)?a')).toContain('a quantifier on what can match the empty string, "(^)?"');
    expect(rejection('a(?:b*)+')).toContain('"(?:b*)+"');
    // Saxon reads even ? and {1} on what can match the empty string as a repeat of it.
    expect(rejection('(a*)?b')).toContain('"(a*)?"');
    expect(rejection('(a|){1}a')).toContain('"(a|){1}"');
    expect(rejection('(a{0})*')).toContain('"(a{0})*"');
    expect(rejection('(?:(^){2})+')).toContain('"(?:(^){2})+"');
    expect(rejection('x\\d*^')).toContain('^ after "\\d*", which can match a character');
    expect(rejection('(a|bc)^')).toContain('^ after "(a|bc)"');
    expect(rejection('(?:^a)+')).toContain('^ after "(?:^a)+"');
    expect(rejection('(-\\d*)??-[a-z]')).toContain(
      'a reluctant quantifier on what has no fixed length, "(-\\d*)??"',
    );
    expect(rejection('^((a)|b)*\\2$')).toContain(
      'a back-reference to a group inside a repeat, "\\2"',
    );
    expect(rejection('^(a(b)??){2}\\2$')).toContain('"\\2"');
  });

  it('keeps what agrees with Saxon next to what it rejects', () => {
    expect(matching('^|a', ['', 'b'])).toEqual(['', 'b']);
    expect(matching('(^|x)a', ['a', 'ba', 'xa'])).toEqual(['a', 'xa']);
    expect(matching('x{0}^b', ['b', 'ab'])).toEqual(['b']);
    // ^ after what matches nothing: a back-reference to an empty group, a choice of anchors.
    expect(matching('()\\1^a', ['a', 'ba'])).toEqual(['a']);
    expect(matching('(^|$)^a', ['a', 'ba'])).toEqual(['a']);
    expect(matching('a{2,3}?b', ['ab', 'aab'])).toEqual(['aab']);
    expect(matching('(a|b)??d', ['d', 'ad'])).toEqual(['d', 'ad']);
    expect(matching('((a)|b)\\2', ['aa', 'b', 'ab'])).toEqual(['aa', 'b', 'ab']);
    expect(matching('(a)?\\1b', ['b', 'aab', 'ab'])).toEqual(['b', 'aab', 'ab']);
    expect(matching('(a)\\10', ['aa0', 'aa'])).toEqual(['aa0']);
    expect(matching('(a*)b\\1', ['aaba', 'b'])).toEqual(['aaba', 'b']);
  });

  it('rejects a repeat whose repetitions can divide one text in more than one way', () => {
    for (const [pattern, construct] of [
      ['^(\\d+\\.?)+$', '(\\d+\\.?)+'],
      ['^([a-z]+\\s?)+$', '([a-z]+\\s?)+'],
      ['^(a+)+$', '(a+)+'],
      ['^(a|a)*b', '(a|a)*'],
      ['^(?:a|ab|b)+$', '(?:a|ab|b)+'],
      ['^((a|aa){2})+$', '((a|aa){2})+'],
      ['^(([a-z])+.)+[A-Z]([a-z])+$', '(([a-z])+.)+'],
      ['^(\\d{1,3}[ ,]?){2,}$', '(\\d{1,3}[ ,]?){2,}'],
    ] as const) {
      expect(rejection(pattern)).toContain(
        `a repeat whose repetitions can divide one text in more than one way, "${construct}"`,
      );
    }
    // A back-reference matches what its group matched, which counts as the group's body again.
    expect(rejection('^(a)(?:\\1|a)+$')).toContain('"(?:\\1|a)+"');
  });

  it('keeps repeats whose repetitions divide a text one way, and counted ones', () => {
    expect(matching('^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$', ['a@b.c', 'a@b', 'a@b.c.d'])).toEqual([
      'a@b.c',
      'a@b.c.d',
    ]);
    expect(matching('^(a|ab)+$', ['abab', 'abb'])).toEqual(['abab']);
    expect(matching('^(?:ab)+(?:a|b)+$', ['abab', 'ab'])).toEqual(['abab']);
    expect(matching('^(a|aa){3}$', ['aaaa', 'aaaaaaa'])).toEqual(['aaaa']);
    expect(matching('^(a|aa){2,3}$', ['aa', 'aaaaaaa'])).toEqual(['aa']);
    expect(matching('^(a(b|c){2})+$', ['abcabb', 'abca'])).toEqual(['abcabb']);
    expect(matching('^(a)(?:\\1b)+$', ['aabab', 'aab'])).toEqual(['aabab', 'aab']);
    // Too many positions to unroll: a counted repeat is then taken as unbounded.
    expect(matching('^[0-9]{600}$', ['1'.repeat(600), '1'.repeat(599)])).toEqual(['1'.repeat(600)]);
    expect(rejection('^(a|aa){300}$')).toContain('"(a|aa){300}"');
    expect(matching('^(?:x[0-9]{300}){2}$', [`x${'1'.repeat(300)}`.repeat(2)])).toHaveLength(1);
  });

  it('shortens a pattern where that cannot change whether it matches somewhere', () => {
    // The Peppol telephone pattern on a long value with two digits: linear, not quadratic.
    const telephone = xpathRegex('.*([0-9].*){3,}.*');
    const third = 'a'.repeat(200_000);
    expect(telephone.test(`${third}1${third}1${third}`)).toBe(false);
    expect(telephone.test(`${third}1${third}1${third}1`)).toBe(true);
    expect(telephone.test('1\n2\n3')).toBe(false);
    // At an end, a repeat of repeats is one repetition: it answers where Saxon gives up.
    expect(matching('(a+)+$', [`${'a'.repeat(30)}!`, 'ba'])).toEqual(['ba']);
    expect(matching('.*|x', ['', 'y'])).toEqual(['', 'y']);
    expect(matching('a*b+c?', ['b', 'ac'])).toEqual(['b']);
    expect(matching('(?:x.*)', ['x'])).toEqual(['x']);
    expect(matching('^\\d{2,}', ['12', '1'])).toEqual(['12']);
    // Not shortened: with a back-reference, what a group captures matters.
    expect(matching('(a*)x\\1.*', ['aaxaa', 'x'])).toEqual(['aaxaa', 'x']);
  });

  it('raises XXXX9999 when the engine runs out of its stack, as Saxon gives up', () => {
    const email = xpathRegex('^[^@\\s]+@([^@.\\s]+\\.)+[^@.\\s]+$');
    expect(email.test(`a@${'a.'.repeat(2_000_000)}@`)).toBe(false);
    expect(() => email.test(`a@${'a.'.repeat(8_000_000)}@`)).toThrow(
      expect.objectContaining({ code: 'XXXX9999' }) as Error,
    );
  });

  it('takes a category no table serves from the runtime', () => {
    expect(matching('^\\p{Lu}$', ['A', 'a', '\u{1D400}', '\u{10400}'])).toEqual([
      'A',
      '\u{1D400}',
      '\u{10400}',
    ]);
    expect(matching('^\\P{Co}$', ['\u{E000}', '\u{D7FF}', 'a'])).toEqual(['\u{D7FF}', 'a']);
    expect(matching('^\\p{Cn}$', ['\u{FFFF}', '\u{10FFFF}', 'a'])).toEqual([
      '\u{FFFF}',
      '\u{10FFFF}',
    ]);
    expect(matching('^[\\w-[\\d]]+$', ['abc', 'a1', '_'])).toEqual(['abc']);
  });

  it('keeps a bounded number of compiled patterns', () => {
    const first = xpathRegex('^first$');
    expect(xpathRegex('^first$')).toBe(first);
    for (let index = 0; index < 1000; index += 1) {
      xpathRegex(`^${String(index)}$`);
    }
    expect(xpathRegex('^first$')).not.toBe(first);
    expect(xpathRegex('^first$').test('first')).toBe(true);
  });

  it('reads a hyphen before a class subtraction as a hyphen', () => {
    expect(matching('^[a--[a]]$', ['a', '-', 'b'])).toEqual(['-']);
    expect(matching('^[^a--[a]]$', ['a', '-', 'b'])).toEqual(['b']);
    expect(rejection('[a--]')).toContain(
      'an unescaped hyphen cannot follow a hyphen or end a range',
    );
  });
});

describe('decodeRanges', () => {
  it('reads a generated table', () => {
    expect(decodeRanges('1c.9,17q.9')).toEqual([
      [48, 57],
      [1632, 1641],
    ]);
  });
});
