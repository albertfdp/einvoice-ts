/**
 * XPath regular expressions as JavaScript ones.
 *
 * XPath's dialect (XML Schema's, plus `^` and `$` anchors, reluctant quantifiers, back-references
 * and non-capturing groups) reads like JavaScript's but differs both ways, so a pattern is read by
 * XPath's grammar and written out for a JavaScript expression in Unicode mode:
 *
 * - what XPath allows takes its JavaScript form: `\-` is a hyphen, `\d` every Unicode decimal
 *   digit, `\s` the four XML whitespace characters, `\w` everything but punctuation, separators
 *   and other characters, `.` everything but carriage return and line feed, and a hyphen after a
 *   multi-character escape in a class (`[\d-x]`) a hyphen;
 * - what only JavaScript has is an error: the escapes `\b`, `\B`, `\0`, `\x`, `\u`, `\k`, `\/`
 *   and the other letters, lookarounds, named groups, inline flags, `[^]` and `[]`, categories
 *   XML Schema does not name (`\p{Letter}`, `\p{Script=Latin}`, `\p{Cs}`), a back-reference to a
 *   group not closed before it, and an unescaped `{`, `}` or `]` outside a quantifier or class,
 *   or `[` inside a class.
 *
 * Outside the subset, and rejected: the XML name escapes `\i`, `\I`, `\c`, `\C`, block escapes
 * (`\p{IsBasicLatin}`), character class subtraction (`[a-z-[aeiou]]`), and `\S` or `\w` inside a
 * character class.
 */
import { XPathDynamicError } from './errors';

/** Multi-character escapes outside a character class. */
const ESCAPES: Readonly<Record<string, string>> = {
  D: '\\P{Nd}',
  d: '\\p{Nd}',
  S: '[^ \\t\\n\\r]',
  s: '[ \\t\\n\\r]',
  W: '[\\p{P}\\p{Z}\\p{C}]',
  w: '[^\\p{P}\\p{Z}\\p{C}]',
};

/** Multi-character escapes inside a character class, where a nested class cannot go. */
const CLASS_ESCAPES: Readonly<Record<string, string>> = {
  D: '\\P{Nd}',
  d: '\\p{Nd}',
  s: ' \\t\\n\\r',
  W: '\\p{P}\\p{Z}\\p{C}',
};

/** The control character escapes, `\n`, `\r` and `\t`, the same in JavaScript. */
const CONTROLS: ReadonlySet<string> = new Set(['n', 'r', 't']);

/** The characters a backslash escapes as themselves. */
const METACHARACTERS = '\\|.-^?*+{}()[]$';

/** The Unicode general categories XML Schema names in `\p{...}`. */
const CATEGORIES: ReadonlySet<string> = new Set([
  'C',
  'Cc',
  'Cf',
  'Cn',
  'Co',
  'L',
  'Ll',
  'Lm',
  'Lo',
  'Lt',
  'Lu',
  'M',
  'Mc',
  'Me',
  'Mn',
  'N',
  'Nd',
  'Nl',
  'No',
  'P',
  'Pc',
  'Pd',
  'Pe',
  'Pf',
  'Pi',
  'Po',
  'Ps',
  'S',
  'Sc',
  'Sk',
  'Sm',
  'So',
  'Z',
  'Zl',
  'Zp',
  'Zs',
]);

/** A quantifier in braces: `{n}`, `{n,}` or `{n,m}`. */
const QUANTIFIER = /^\{\d+(?:,\d*)?\}/u;

/** An atom of a character class, as JavaScript source: one character, or a multi-character escape. */
interface ClassAtom {
  /** `char` for one character, which can start a range. */
  readonly kind: 'char' | 'multi';
  /** The JavaScript source. */
  readonly source: string;
}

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
    const source = new Translator(pattern).translate();
    try {
      compiled = new RegExp(source, 'u');
    } catch (error) {
      // What the grammar lets through and JavaScript still rejects (an unbalanced parenthesis, a
      // quantifier with nothing to repeat, a range out of order) is invalid in XPath too.
      throw invalid(pattern, (error as SyntaxError).message, error);
    }
    cache.set(pattern, compiled);
  }
  return compiled;
}

/** Reads an XPath pattern and writes its JavaScript source. */
class Translator {
  /** The capturing groups closed so far, by number. */
  readonly #closed = new Set<number>();

  /** The groups open at the current position: a number for a capturing one. */
  readonly #open: (number | undefined)[] = [];

  /** The capturing groups opened so far. */
  #opened = 0;

  /** The XPath pattern. */
  readonly #pattern: string;

  /** The position in the pattern, in code units. */
  #position = 0;

  /**
   * Starts reading a pattern.
   *
   * @param pattern - The XPath pattern.
   */
  constructor(pattern: string) {
    this.#pattern = pattern;
  }

  /**
   * Translates the whole pattern.
   *
   * @returns The JavaScript source.
   * @throws {XPathDynamicError} `FORX0002` for what XPath's grammar does not allow.
   */
  translate(): string {
    let source = '';
    const pattern = this.#pattern;
    while (this.#position < pattern.length) {
      const char = pattern.charAt(this.#position);
      switch (char) {
        case '(': {
          source += this.#group();
          break;
        }
        case ')': {
          const group = this.#open.pop();
          if (group !== undefined) {
            this.#closed.add(group);
          }
          source += ')';
          this.#position += 1;
          break;
        }
        case '.': {
          source += '[^\\n\\r]';
          this.#position += 1;
          break;
        }
        case '[': {
          source += this.#characterClass();
          break;
        }
        case '\\': {
          source += this.#escape();
          break;
        }
        case ']':
        case '}': {
          throw this.#invalid(`an unescaped ${char} is not allowed here`);
        }
        case '{': {
          const quantifier = QUANTIFIER.exec(pattern.slice(this.#position))?.[0];
          if (quantifier === undefined) {
            throw this.#invalid('a { starts no quantifier');
          }
          source += quantifier;
          this.#position += quantifier.length;
          break;
        }
        default: {
          // Code units: the halves of a surrogate pair are copied one after the other.
          source += char;
          this.#position += 1;
        }
      }
    }
    return source;
  }

  /**
   * A back-reference, from its backslash: the most digits that name a group closed before it.
   *
   * @returns The JavaScript source.
   */
  #backReference(): string {
    let digits = '';
    while (/^\d$/u.test(this.#pattern.charAt(this.#position + 1 + digits.length))) {
      digits += this.#pattern.charAt(this.#position + 1 + digits.length);
    }
    for (let length = digits.length; length > 0; length -= 1) {
      const group = Number(digits.slice(0, length));
      if (this.#closed.has(group)) {
        this.#position += 1 + length;
        return `(?:\\${String(group)})`;
      }
    }
    throw this.#invalid(`the back-reference \\${digits} names no group closed before it`);
  }

  /**
   * A character class, from its `[`.
   *
   * @returns The JavaScript class.
   */
  #characterClass(): string {
    const pattern = this.#pattern;
    this.#position += 1;
    let source = '[';
    if (pattern.charAt(this.#position) === '^') {
      source += '^';
      this.#position += 1;
    }
    const first = this.#position;
    // What came before: a character can start a range; after a multi-character escape, a range or
    // at the start, a hyphen is a hyphen; after an unescaped hyphen, another is an error.
    let previous: 'char' | 'hyphen' | 'multi' | undefined;
    for (;;) {
      if (this.#position >= pattern.length) {
        throw this.#invalid('a character class is not closed');
      }
      const char = pattern.charAt(this.#position);
      if (char === ']') {
        if (this.#position === first) {
          throw this.#invalid('a character class is empty');
        }
        this.#position += 1;
        return `${source}]`;
      }
      if (char !== '-') {
        const atom = this.#classAtom();
        source += atom.source;
        previous = atom.kind;
        continue;
      }
      const next = pattern.charAt(this.#position + 1);
      if (next === '[') {
        throw this.#invalid('character class subtraction is outside the subset');
      }
      if (previous === 'hyphen' || (previous === 'char' && next === '-')) {
        throw this.#invalid('an unescaped hyphen cannot follow a hyphen or end a range');
      }
      this.#position += 1;
      if (previous !== 'char' || next === ']') {
        source += '\\-';
        previous = 'hyphen';
        continue;
      }
      const end = this.#classAtom();
      if (end.kind !== 'char') {
        throw this.#invalid('a range cannot end with a multi-character escape');
      }
      source += `-${end.source}`;
      previous = 'multi';
    }
  }

  /**
   * A class atom: a character, an escape, or a multi-character escape.
   *
   * @returns The atom, and the position moves past it.
   */
  #classAtom(): ClassAtom {
    const pattern = this.#pattern;
    const char = pattern.charAt(this.#position);
    if (char === '[') {
      throw this.#invalid('an unescaped [ is not allowed in a character class');
    }
    if (char !== '\\') {
      // A character above U+FFFF is a surrogate pair: both halves.
      const unit = pattern.charCodeAt(this.#position);
      const source = pattern.slice(this.#position, this.#position + (unit >> 10 === 0x36 ? 2 : 1));
      this.#position += source.length;
      return { kind: 'char', source };
    }
    const escaped = pattern.charAt(this.#position + 1);
    if (CONTROLS.has(escaped) || isMetacharacter(escaped)) {
      this.#position += 2;
      return { kind: 'char', source: `\\${escaped}` };
    }
    if (escaped === 'S' || escaped === 'w') {
      throw this.#invalid(`the escape \\${escaped} is outside the subset`);
    }
    const multi = CLASS_ESCAPES[escaped];
    if (multi !== undefined) {
      this.#position += 2;
      return { kind: 'multi', source: multi };
    }
    return { kind: 'multi', source: this.#otherEscape(escaped) };
  }

  /**
   * An escape outside a character class, from its backslash.
   *
   * @returns The JavaScript source.
   */
  #escape(): string {
    const escaped = this.#pattern.charAt(this.#position + 1);
    if (CONTROLS.has(escaped) || isMetacharacter(escaped)) {
      this.#position += 2;
      // JavaScript's Unicode mode escapes a hyphen only inside a class.
      return escaped === '-' ? '-' : `\\${escaped}`;
    }
    const multi = ESCAPES[escaped];
    if (multi !== undefined) {
      this.#position += 2;
      return multi;
    }
    if (/^[1-9]$/u.test(escaped)) {
      return this.#backReference();
    }
    return this.#otherEscape(escaped);
  }

  /**
   * A group, from its `(`: capturing, or `(?:`, the one form after `(?` XPath has.
   *
   * @returns The JavaScript source.
   */
  #group(): string {
    if (this.#pattern.startsWith('(?:', this.#position)) {
      this.#open.push(undefined);
      this.#position += 3;
      return '(?:';
    }
    if (this.#pattern.startsWith('(?', this.#position)) {
      throw this.#invalid('the only group after (? is (?:');
    }
    this.#opened += 1;
    this.#open.push(this.#opened);
    this.#position += 1;
    return '(';
  }

  /**
   * The error of an invalid pattern.
   *
   * @param reason - What is wrong with it.
   * @returns A `FORX0002` error.
   */
  #invalid(reason: string): XPathDynamicError {
    return invalid(this.#pattern, reason);
  }

  /**
   * A category escape (`\p{Lu}`, `\P{N}`) or an escape outside the subset or invalid, after its
   * backslash.
   *
   * @param escaped - The character after the backslash.
   * @returns The JavaScript source of a category escape.
   */
  #otherEscape(escaped: string): string {
    if (/^[CIci]$/u.test(escaped)) {
      throw this.#invalid(`the escape \\${escaped} is outside the subset`);
    }
    if (escaped === 'p' || escaped === 'P') {
      const name = /^\{([^}]*)\}/u.exec(this.#pattern.slice(this.#position + 2))?.[1];
      if (name?.startsWith('Is') === true) {
        throw this.#invalid('block escapes are outside the subset');
      }
      if (name === undefined || !CATEGORIES.has(name)) {
        throw this.#invalid(`\\${escaped} names no category of XML Schema`);
      }
      this.#position += name.length + 4;
      return `\\${escaped}{${name}}`;
    }
    throw this.#invalid(
      escaped === '' ? 'it ends with a backslash' : `\\${escaped} is not an escape of XPath`,
    );
  }
}

/**
 * Whether a backslash escapes a character as itself.
 *
 * @param char - The character after the backslash; empty at the end of the pattern.
 * @returns `true` for the metacharacters and the hyphen.
 */
function isMetacharacter(char: string): boolean {
  return char !== '' && METACHARACTERS.includes(char);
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
