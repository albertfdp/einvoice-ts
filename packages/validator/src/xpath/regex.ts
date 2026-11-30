/**
 * XPath regular expressions as JavaScript ones.
 *
 * XPath's dialect (XML Schema's, plus anchors, reluctant quantifiers and back-references) reads
 * like JavaScript's but means something else in places: `\d` is every Unicode decimal digit, `.`
 * excludes only carriage return and line feed, `\s` is the four XML whitespace characters and
 * `\w` excludes punctuation, separators and other characters. Those escapes are rewritten; the
 * rest compiles in Unicode mode, which rejects most of what XPath rejects too.
 *
 * Outside the subset, and rejected: the XML name escapes `\i`, `\I`, `\c`, `\C`, block escapes
 * (`\p{IsBasicLatin}`), character class subtraction (`[a-z-[aeiou]]`), and `\S` or `\w` inside a
 * character class.
 */
import { XPathDynamicError } from './errors';

/** Escapes rewritten outside a character class. */
const ESCAPES: Readonly<Record<string, string>> = {
  D: '\\P{Nd}',
  d: '\\p{Nd}',
  S: '[^ \\t\\n\\r]',
  s: '[ \\t\\n\\r]',
  W: '[\\p{P}\\p{Z}\\p{C}]',
  w: '[^\\p{P}\\p{Z}\\p{C}]',
};

/** Escapes rewritten inside a character class, where a nested class cannot go. */
const CLASS_ESCAPES: Readonly<Record<string, string>> = {
  D: '\\P{Nd}',
  d: '\\p{Nd}',
  s: ' \\t\\n\\r',
  W: '\\p{P}\\p{Z}\\p{C}',
};

/** Compiled expressions, by pattern. */
const cache = new Map<string, RegExp>();

/**
 * Compiles an XPath regular expression.
 *
 * @param pattern - The XPath pattern.
 * @returns A JavaScript expression that matches the same strings, unanchored as `matches()` is.
 * @throws {XPathDynamicError} `FORX0002` when the pattern is invalid or outside the subset.
 * @example
 * ```ts
 * xpathRegex('[^\\d]+').test('abc'); // true
 * ```
 */
export function xpathRegex(pattern: string): RegExp {
  let compiled = cache.get(pattern);
  if (compiled === undefined) {
    compiled = compile(pattern);
    cache.set(pattern, compiled);
  }
  return compiled;
}

/**
 * Translates and compiles a pattern.
 *
 * @param pattern - The XPath pattern.
 * @returns The JavaScript expression.
 * @throws {XPathDynamicError} `FORX0002` when the pattern is invalid or outside the subset.
 */
function compile(pattern: string): RegExp {
  let source = '';
  let inClass = false;
  // Code units, not code points: every character this looks at is ASCII, and the halves of a
  // surrogate pair are copied one after the other.
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern.charAt(index);
    if (char === '\\') {
      index += 1;
      const escaped = pattern.charAt(index);
      if (/^[CIci]$/u.test(escaped) || (inClass && (escaped === 'S' || escaped === 'w'))) {
        throw invalid(pattern, `the escape \\${escaped} is outside the subset`);
      }
      if ((escaped === 'p' || escaped === 'P') && pattern.startsWith('{Is', index + 1)) {
        throw invalid(pattern, 'block escapes are outside the subset');
      }
      source += (inClass ? CLASS_ESCAPES : ESCAPES)[escaped] ?? `\\${escaped}`;
    } else if (inClass) {
      if (char === '-' && pattern.charAt(index + 1) === '[') {
        throw invalid(pattern, 'character class subtraction is outside the subset');
      }
      inClass = char !== ']';
      source += char;
    } else {
      inClass = char === '[';
      source += char === '.' ? '[^\\n\\r]' : char;
    }
  }
  try {
    return new RegExp(source, 'u');
  } catch (error) {
    // RegExp throws nothing but a SyntaxError, whose message names the problem.
    throw invalid(pattern, (error as SyntaxError).message, error);
  }
}

/**
 * The error of an invalid pattern.
 *
 * @param pattern - The pattern.
 * @param reason - What is wrong with it.
 * @param cause - The JavaScript error behind it, if any.
 * @returns A `FORX0002` error.
 */
function invalid(pattern: string, reason: string, cause?: unknown): XPathDynamicError {
  return new XPathDynamicError(
    'FORX0002',
    `Invalid regular expression ${JSON.stringify(pattern)}: ${reason}.`,
    { cause },
  );
}
