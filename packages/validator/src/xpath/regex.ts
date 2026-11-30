/**
 * XPath regular expressions, compiled to JavaScript ones.
 *
 * A pattern is read by XPath's grammar (XML Schema's dialect, plus `^` and `$` anchors, reluctant
 * quantifiers, back-references and non-capturing groups) into a tree, checked, and written out as
 * the source of a JavaScript `RegExp` in Unicode mode, whose engine matches it. Every character
 * class is written out as the code point ranges the reader computes: `.` is everything but
 * carriage return and line feed, `\s` the four XML whitespace characters, and `\d`, `\w` and the
 * category escapes take Saxon-HE's own characters (of about Unicode 6) from `unicode.generated.ts`
 * for the categories the pinned Schematrons reach, and the runtime's for any other, which differ
 * from Saxon's on characters assigned since. The code generator fails when a pinned Schematron
 * reaches a category without a table.
 *
 * `matches()` asks only whether a pattern matches somewhere, so a pattern without back-references
 * is first shortened where that cannot change the answer: what can match the empty string anywhere
 * is dropped from either end (`.*x.*` is `x`), and a repeat at either end keeps its least count
 * (`(\d.*){3,}` is `(\d.*){3}`). The engine then does not try every start against every end.
 *
 * The subset leaves out what JavaScript's engine answers differently from Saxon-HE 12, as the two
 * compared on many patterns and strings show, and what can make either take exponential time. Each
 * is rejected when the pattern is compiled, with `FORX0002`, naming it:
 *
 * - a quantifier on `^` or `$`;
 * - a quantifier on what can match the empty string (`(a|)*`, `(a*)+`, `(^)?`);
 * - `^` where a character can have been matched before it (`a*^`);
 * - a reluctant quantifier on what has no fixed length (`(-\d*)??`);
 * - a back-reference to a group inside a repeat (`((a)|b)*\2`);
 * - a repeat whose repetitions can divide one text in more than one way (`(\d+\.?)+`, `(a|a)*`),
 *   on which Saxon gives up with `XXXX9999` and JavaScript takes exponential time.
 *
 * Where Saxon gives up (`XXXX9999`, after 10,000,000 steps back), the evaluator can answer: it
 * runs `(a+)+$` as `a+$`. Where JavaScript's engine runs out of its stack (a group repeated
 * millions of times on one value), the evaluator raises `XXXX9999` too.
 *
 * Also outside the subset: flags, the XML name escapes `\i`, `\I`, `\c`, `\C`, and block escapes
 * (`\p{IsBasicLatin}`). What JavaScript has and XPath does not (`\b`, lookarounds, named groups) is
 * invalid, as in Saxon.
 */
import { XPathDynamicError } from './errors';
import { CATEGORY_RANGES } from './unicode.generated';

/** A compiled pattern. */
export interface XPathRegex {
  /** Whether the pattern matches somewhere in a string, as `matches()` asks. */
  readonly test: (input: string) => boolean;
}

/** A range of code points, first and last. */
type Range = readonly [number, number];

/** A set of characters: its ranges, in order, neither overlapping nor touching. */
type CharSet = readonly Range[];

/** A part of a pattern, and where it is in the pattern (code point offsets, for messages). */
type Node = (
  | {
      readonly body: Node;
      readonly greedy: boolean;
      readonly kind: 'repeat';
      readonly max: number;
      readonly min: number;
    }
  | { readonly body: Node; readonly group: number; readonly kind: 'backref' }
  | { readonly body: Node; readonly group: number; readonly kind: 'capture' }
  | { readonly branches: readonly Node[]; readonly kind: 'choice' }
  | { readonly items: readonly Node[]; readonly kind: 'sequence' }
  | { readonly kind: 'bol' | 'eol' }
  | { readonly kind: 'chars'; readonly set: CharSet }
) & { readonly end: number; readonly start: number };

/** A repeat. */
type Repeat = Extract<Node, { kind: 'repeat' }>;

/** The most repetitions a quantifier can ask for; an unbounded one asks for these. */
const MANY = 2_147_483_647;

/** The last code point. */
const LAST = 0x10_ff_ff;

/** The four XML whitespace characters, `\s`. */
const SPACES: CharSet = [
  [9, 10],
  [13, 13],
  [32, 32],
];

/** Everything but carriage return and line feed, `.`. */
const DOT: CharSet = [
  [0, 9],
  [11, 12],
  [14, LAST],
];

/** The general categories XML Schema names in `\p{...}`, by their one-letter group. */
const GROUPS: ReadonlyMap<string, readonly string[]> = new Map([
  ['C', ['Cc', 'Cf', 'Cn', 'Co']],
  ['L', ['Ll', 'Lm', 'Lo', 'Lt', 'Lu']],
  ['M', ['Mc', 'Me', 'Mn']],
  ['N', ['Nd', 'Nl', 'No']],
  ['P', ['Pc', 'Pd', 'Pe', 'Pf', 'Pi', 'Po', 'Ps']],
  ['S', ['Sc', 'Sk', 'Sm', 'So']],
  ['Z', ['Zl', 'Zp', 'Zs']],
]);

/** Every category name XML Schema has. */
const NAMES: ReadonlySet<string> = new Set([...GROUPS.keys(), ...[...GROUPS.values()].flat()]);

/** The characters a backslash escapes as themselves. */
const METACHARACTERS: ReadonlySet<number> = new Set(codePoints('\\|.-^?*+{}()[]$'));

/** The most compiled patterns kept; a pattern taken from a document could otherwise fill memory. */
const CACHE_SIZE = 1000;

/** The most character positions the ambiguity analysis unrolls counted repeats to. */
const POSITIONS = 500;

/** Compiled patterns, by pattern. */
const cache = new Map<string, XPathRegex>();

/** Category sets, by name. */
const categories = new Map<string, CharSet>();

/**
 * Compiles an XPath regular expression.
 *
 * @param pattern - The XPath pattern.
 * @returns The compiled pattern, which matches as Saxon does, unanchored as `matches()` is.
 * @throws {XPathDynamicError} `FORX0002` when the pattern is invalid or outside the subset.
 * @example
 * ```ts
 * xpathRegex('[^\\d]+').test('abc'); // true
 * ```
 */
export function xpathRegex(pattern: string): XPathRegex {
  let compiled = cache.get(pattern);
  if (compiled === undefined) {
    compiled = compile(pattern);
    if (cache.size === CACHE_SIZE) {
      cache.clear();
    }
    cache.set(pattern, compiled);
  }
  return compiled;
}

/**
 * Compiles a pattern: reads it, checks it, shortens it and writes its JavaScript source.
 *
 * @param pattern - The XPath pattern.
 * @returns The compiled pattern.
 */
function compile(pattern: string): XPathRegex {
  const parser = new Parser(pattern);
  const parsed = parser.parse();
  const repeated = new Set<number>();
  collectRepeated(parsed, false, repeated);
  const context: Checks = {
    quote: (node) => `"${parser.text(node)}"`,
    reject: (reason) => {
      throw parser.invalid(`${reason}, is outside the subset`);
    },
    repeated,
  };
  check(parsed, undefined, context);
  const backrefs = hasBackref(parsed);
  const run = backrefs ? parsed : shortened(parsed);
  const ambiguous = ambiguousRepeat(run);
  if (ambiguous !== undefined) {
    context.reject(
      `a repeat whose repetitions can divide one text in more than one way, ${context.quote(ambiguous)}`,
    );
  }
  const regexp = new RegExp(source(run, backrefs), 'u');
  return {
    test: (input) => {
      try {
        return regexp.test(input);
      } catch {
        // The engine's backtracking stack runs out: millions of repetitions of a group on one value.
        throw new XPathDynamicError(
          'XXXX9999',
          `The regular expression ${JSON.stringify(pattern)} runs out of the engine's stack on a value of ${String(input.length)} characters.`,
        );
      }
    },
  };
}

/** Reads a pattern by XPath's grammar. */
class Parser {
  /** The bodies of the capturing groups closed so far, by number. */
  readonly #closed = new Map<number, Node>();

  /** The number of the next capturing group (the count of capturing groups opened, plus one). */
  #opened = 1;

  /** The pattern, by code point. */
  readonly #pattern: readonly number[];

  /** The position in the pattern. */
  #position = 0;

  /** The pattern as written, for messages. */
  readonly #source: string;

  /**
   * Starts reading a pattern.
   *
   * @param pattern - The XPath pattern.
   */
  constructor(pattern: string) {
    this.#source = pattern;
    this.#pattern = codePoints(pattern);
  }

  /**
   * The error of an invalid pattern.
   *
   * @param reason - What is wrong with it.
   * @returns A `FORX0002` error.
   */
  invalid(reason: string): XPathDynamicError {
    return new XPathDynamicError(
      'FORX0002',
      `Invalid regular expression ${JSON.stringify(this.#source)}: ${reason}.`,
    );
  }

  /**
   * Reads the whole pattern.
   *
   * @returns Its tree.
   * @throws {XPathDynamicError} `FORX0002` for what XPath's grammar does not allow.
   */
  parse(): Node {
    const node = this.#choice();
    if (this.#position < this.#pattern.length) {
      throw this.invalid('it closes a group it did not open');
    }
    return node;
  }

  /**
   * The text of a part of the pattern.
   *
   * @param node - The part.
   * @returns Its text, as written.
   */
  text(node: Node): string {
    return String.fromCodePoint(...this.#pattern.slice(node.start, node.end));
  }

  /**
   * The character at the position, or one past it.
   *
   * @param ahead - How far past the position.
   * @returns The code point; -1 past the end.
   */
  #at(ahead = 0): number {
    return this.#pattern[this.#position + ahead] ?? -1;
  }

  /**
   * A back-reference, after its first digit: as many digits as name a group opened before it, and
   * that group must be closed.
   *
   * @param first - The first digit's value.
   * @param start - Where its backslash is.
   * @returns The back-reference.
   */
  #backReference(first: number, start: number): Node {
    let group = first;
    while (isDigit(this.#at()) && group * 10 + this.#at() - 0x30 < this.#opened) {
      group = group * 10 + this.#at() - 0x30;
      this.#position += 1;
    }
    const body = this.#closed.get(group);
    if (body === undefined) {
      throw this.invalid(`the back-reference \\${String(group)} names no group closed before it`);
    }
    return { body, end: this.#position, group, kind: 'backref', start };
  }

  /**
   * A quantifier in braces, from its `{`: `{n}`, `{n,}` or `{n,m}`.
   *
   * @returns The least and most repetitions.
   */
  #bracket(): [number, number] {
    this.#position += 1;
    const min = this.#number();
    let max = min;
    if (this.#at() === 0x2c) {
      this.#position += 1;
      max = this.#at() === 0x7d ? MANY : this.#number();
    }
    if (max < min) {
      throw this.invalid('a quantifier allows fewer repetitions than it needs');
    }
    if (this.#at() !== 0x7d) {
      throw this.invalid('a quantifier is not closed');
    }
    this.#position += 1;
    return [min, max];
  }

  /**
   * A character class, from its `[`.
   *
   * @returns Its characters.
   */
  #characterClass(): CharSet {
    this.#position += 1;
    const negate = this.#at() === 0x5e;
    if (negate) {
      this.#position += 1;
    }
    const first = this.#position;
    const items: CharSet[] = [];
    // What came before: a character can start a range; after a multi-character escape, a range or
    // at the start, a hyphen is a hyphen; after an unescaped hyphen, another is an error.
    let previous: 'char' | 'hyphen' | 'multi' | undefined;
    let last = -1;
    for (let char = this.#at(); char !== 0x5d; char = this.#at()) {
      if (char === -1) {
        throw this.invalid('a character class is not closed');
      }
      if (char !== 0x2d) {
        const atom = this.#classAtom();
        if (typeof atom === 'number') {
          items.push([[atom, atom]]);
          [previous, last] = ['char', atom];
        } else {
          items.push(atom);
          previous = 'multi';
        }
        continue;
      }
      const next = this.#at(1);
      if (next === 0x5b && this.#position > first) {
        // Subtraction: the rest of the class is a class whose characters are taken out.
        this.#position += 1;
        const subtracted = this.#characterClass();
        if (this.#at() !== 0x5d) {
          throw this.invalid('a class subtraction must end its class');
        }
        this.#position += 1;
        return difference(negated(union(items), negate), subtracted);
      }
      // A hyphen after a character and before a subtraction (`[a--[a]]`) is a hyphen.
      const beforeSubtraction = next === 0x2d && this.#at(2) === 0x5b;
      if (previous === 'hyphen' || (previous === 'char' && next === 0x2d && !beforeSubtraction)) {
        throw this.invalid('an unescaped hyphen cannot follow a hyphen or end a range');
      }
      this.#position += 1;
      if (previous !== 'char' || next === 0x5d || beforeSubtraction) {
        items.push([[0x2d, 0x2d]]);
        previous = 'hyphen';
        continue;
      }
      const end = this.#classAtom();
      if (typeof end !== 'number') {
        throw this.invalid('a range cannot end with a multi-character escape');
      }
      if (end < last) {
        throw this.invalid('a range ends before it starts');
      }
      items.splice(-1, 1, [[last, end]]);
      previous = 'multi';
    }
    if (this.#position === first) {
      throw this.invalid('a character class is empty');
    }
    this.#position += 1;
    return negated(union(items), negate);
  }

  /**
   * Branches separated by `|`, up to a `)` or the end.
   *
   * @returns The choice, or its one branch.
   */
  #choice(): Node {
    const start = this.#position;
    const branches = [this.#sequence()];
    while (this.#at() === 0x7c) {
      this.#position += 1;
      branches.push(this.#sequence());
    }
    const [only] = branches;
    return branches.length === 1 && only !== undefined
      ? only
      : { branches, end: this.#position, kind: 'choice', start };
  }

  /**
   * A class atom: a character, an escaped character, or a multi-character escape.
   *
   * @returns The character's code point, or the escape's characters.
   */
  #classAtom(): CharSet | number {
    const char = this.#at();
    if (char === 0x5b) {
      throw this.invalid('an unescaped [ is not allowed in a character class');
    }
    if (char !== 0x5c) {
      this.#position += 1;
      return char;
    }
    return this.#escape(true);
  }

  /**
   * An escape, from its backslash: one character, a class, or (outside a class) a
   * back-reference.
   *
   * @param inClass - Whether it is inside a character class.
   * @returns The character's code point, its characters, or the back-reference.
   */
  #escape(inClass: true): CharSet | number;

  #escape(inClass: false): CharSet | Node | number;

  #escape(inClass: boolean): CharSet | Node | number {
    const start = this.#position;
    const char = this.#at(1);
    this.#position += 2;
    switch (char) {
      case 0x44:
      case 0x64: {
        return negated(category('Nd'), char === 0x44);
      }
      case 0x50:
      case 0x70: {
        return negated(this.#property(), char === 0x50);
      }
      case 0x53:
      case 0x73: {
        return negated(SPACES, char === 0x53);
      }
      case 0x57:
      case 0x77: {
        return negated(union(['P', 'Z', 'C'].map(category)), char === 0x77);
      }
      case 0x6e: {
        return 10;
      }
      case 0x72: {
        return 13;
      }
      case 0x74: {
        return 9;
      }
      default: {
        if (METACHARACTERS.has(char)) {
          return char;
        }
        if (char >= 0x31 && char <= 0x39 && !inClass) {
          return this.#backReference(char - 0x30, start);
        }
        throw this.invalid(this.#unknownEscape(char));
      }
    }
  }

  /**
   * A group, from its `(`: capturing, or `(?:`, the one form after `(?` XPath has.
   *
   * @returns The group: its branches, captured or not.
   */
  #group(): Node {
    const start = this.#position;
    let group: number | undefined;
    if (this.#at(1) === 0x3f && this.#at(2) === 0x3a) {
      this.#position += 3;
    } else if (this.#at(1) === 0x3f) {
      throw this.invalid('the only group after (? is (?:');
    } else {
      this.#position += 1;
      group = this.#opened;
      this.#opened += 1;
    }
    const body = this.#choice();
    if (this.#at() !== 0x29) {
      throw this.invalid('a group is not closed');
    }
    this.#position += 1;
    if (group === undefined) {
      return { ...body, end: this.#position, start };
    }
    this.#closed.set(group, body);
    return { body, end: this.#position, group, kind: 'capture', start };
  }

  /**
   * The digits of a quantifier.
   *
   * @returns Their value.
   */
  #number(): number {
    let digits = '';
    while (isDigit(this.#at())) {
      digits += String.fromCodePoint(this.#at());
      this.#position += 1;
    }
    const value = Number(digits);
    if (digits === '' || value > MANY) {
      throw this.invalid('a quantifier needs a number up to 2147483647');
    }
    return value;
  }

  /**
   * A piece: a terminal and its quantifier.
   *
   * @returns The terminal, or its repeat.
   */
  #piece(): Node {
    const start = this.#position;
    const body = this.#terminal();
    const quantifier = this.#at();
    let min: number;
    let max: number;
    switch (quantifier) {
      case 0x2a:
      case 0x2b:
      case 0x3f: {
        this.#position += 1;
        [min, max] = quantifier === 0x3f ? [0, 1] : [quantifier === 0x2b ? 1 : 0, MANY];
        break;
      }
      case 0x7b: {
        [min, max] = this.#bracket();
        break;
      }
      default: {
        return body;
      }
    }
    const greedy = this.#at() !== 0x3f;
    if (!greedy) {
      this.#position += 1;
    }
    return { body, end: this.#position, greedy, kind: 'repeat', max, min, start };
  }

  /**
   * A category escape's braces, after `\p` or `\P`: a category XML Schema names.
   *
   * @returns Its characters.
   */
  #property(): CharSet {
    const close = this.#pattern.indexOf(0x7d, this.#position);
    const name =
      this.#at() === 0x7b && close !== -1
        ? String.fromCodePoint(...this.#pattern.slice(this.#position + 1, close))
        : undefined;
    if (name?.startsWith('Is') === true) {
      throw this.invalid('block escapes are outside the subset');
    }
    if (name === undefined || !NAMES.has(name)) {
      throw this.invalid('\\p names no category of XML Schema');
    }
    this.#position = close + 1;
    return category(name);
  }

  /**
   * A branch: pieces up to a `|`, a `)` or the end.
   *
   * @returns The sequence of pieces, or its one piece.
   */
  #sequence(): Node {
    const start = this.#position;
    const items: Node[] = [];
    while (this.#position < this.#pattern.length && this.#at() !== 0x7c && this.#at() !== 0x29) {
      items.push(this.#piece());
    }
    const [only] = items;
    return items.length === 1 && only !== undefined
      ? only
      : { end: this.#position, items, kind: 'sequence', start };
  }

  /**
   * A terminal: an anchor, `.`, a class, a group, an escape or a character.
   *
   * @returns The terminal.
   */
  #terminal(): Node {
    const start = this.#position;
    const char = this.#at();
    switch (char) {
      case 0x24:
      case 0x5e: {
        this.#position += 1;
        return { end: this.#position, kind: char === 0x24 ? 'eol' : 'bol', start };
      }
      case 0x28: {
        return this.#group();
      }
      case 0x2a:
      case 0x2b:
      case 0x3f:
      case 0x7b: {
        throw this.invalid('a quantifier has nothing to repeat');
      }
      case 0x2e: {
        this.#position += 1;
        return { end: this.#position, kind: 'chars', set: DOT, start };
      }
      case 0x5b: {
        const set = this.#characterClass();
        return { end: this.#position, kind: 'chars', set, start };
      }
      case 0x5c: {
        const escape = this.#escape(false);
        if (typeof escape === 'number') {
          return { end: this.#position, kind: 'chars', set: [[escape, escape]], start };
        }
        return 'kind' in escape
          ? escape
          : { end: this.#position, kind: 'chars', set: escape, start };
      }
      case 0x5d:
      case 0x7d: {
        throw this.invalid(`an unescaped ${String.fromCodePoint(char)} is not allowed here`);
      }
      default: {
        this.#position += 1;
        return { end: this.#position, kind: 'chars', set: [[char, char]], start };
      }
    }
  }

  /**
   * Why an escape is not one of XPath's.
   *
   * @param char - The character after the backslash; -1 at the end of the pattern.
   * @returns The reason.
   */
  #unknownEscape(char: number): string {
    if (char === -1) {
      return 'it ends with a backslash';
    }
    const escape = String.fromCodePoint(char);
    return /^[CIci]$/u.test(escape)
      ? `the escape \\${escape} is outside the subset`
      : `\\${escape} is not an escape of XPath here`;
  }
}

/**
 * The code points of a string.
 *
 * @param text - The string.
 * @returns Its code points, a surrogate pair as one.
 */
function codePoints(text: string): number[] {
  return Array.from(text, (char) => Number(char.codePointAt(0)));
}

/**
 * Whether a code point is an ASCII digit.
 *
 * @param code - The code point.
 * @returns `true` for 0 to 9.
 */
function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

/**
 * A set, or its complement.
 *
 * @param set - The set.
 * @param negate - Whether to take the complement (`\D`, `\W`, `\P{..}`, `[^..]`).
 * @returns The set or its complement.
 */
function negated(set: CharSet, negate: boolean): CharSet {
  return negate ? complement(set) : set;
}

/**
 * The characters of a general category: Saxon's, from the generated tables, where a pinned
 * Schematron reaches the category; the runtime's otherwise.
 *
 * @param name - A one- or two-letter category name.
 * @returns Its characters.
 */
function category(name: string): CharSet {
  let set = categories.get(name);
  if (set === undefined) {
    const members = GROUPS.get(name);
    const table = CATEGORY_RANGES[name];
    if (members !== undefined) {
      set = union(members.map(category));
    } else if (table === undefined) {
      set = runtimeCategory(name);
    } else {
      set = decodeRanges(table);
    }
    categories.set(name, set);
  }
  return set;
}

/**
 * The characters of a general category as the runtime's Unicode tables have them, found by running
 * the runtime's own category escape over every character once.
 *
 * @param name - A two-letter category name.
 * @returns Its characters.
 */
function runtimeCategory(name: string): CharSet {
  const ranges: [number, number][] = [];
  const runs = new RegExp(`\\p{${name}}+`, 'gu');
  for (const run of everyCharacter().matchAll(runs)) {
    const next = codeAt(run.index + run[0].length);
    // The character before the next one: the surrogates are not in the string.
    ranges.push([codeAt(run.index), next === 0xe0_00 ? 0xd7_ff : next - 1]);
  }
  return ranges;
}

/** Every character but the surrogates, in order, once built. */
let characters: string | undefined;

/**
 * Every character but the surrogates, in order, as one string.
 *
 * @returns The string.
 */
function everyCharacter(): string {
  if (characters === undefined) {
    const chunks: string[] = [];
    for (let first = 0; first <= LAST; first += 0x10_00) {
      const codes: number[] = [];
      for (let code = first; code < first + 0x10_00; code += 1) {
        if (code < 0xd8_00 || code > 0xdf_ff) {
          codes.push(code);
        }
      }
      chunks.push(String.fromCodePoint(...codes));
    }
    characters = chunks.join('');
  }
  return characters;
}

/**
 * The code point at an index of {@link everyCharacter}'s string; past the end, one past the last.
 *
 * @param index - The index, in UTF-16 code units.
 * @returns The code point.
 */
function codeAt(index: number): number {
  if (index < 0xd8_00) {
    return index;
  }
  // The surrogates are left out, and each character from U+10000 is two code units.
  return index < 0xf8_00 ? index + 0x8_00 : 0x1_00_00 + (index - 0xf8_00) / 2;
}

/**
 * Reads a generated table of ranges: for each range, the gap after the previous one and its
 * length less one, in base 36, the two parts joined by `.`, the ranges by `,`.
 *
 * @param table - The table.
 * @returns The ranges.
 * @example
 * ```ts
 * decodeRanges('1c.9,17q.9'); // [[48, 57], [1632, 1641]]
 * ```
 */
export function decodeRanges(table: string): Range[] {
  const ranges: Range[] = [];
  let next = 0;
  for (const range of table.split(',')) {
    const [gap = '', size = ''] = range.split('.');
    const first = next + Number.parseInt(gap, 36);
    const last = first + Number.parseInt(size, 36);
    ranges.push([first, last]);
    next = last + 1;
  }
  return ranges;
}

/**
 * The union of sets.
 *
 * @param sets - The sets.
 * @returns Their union.
 */
function union(sets: readonly CharSet[]): CharSet {
  const merged: [number, number][] = [];
  for (const [first, last] of sets.flat().toSorted((a, b) => a[0] - b[0])) {
    const top = merged.at(-1);
    if (top !== undefined && first <= top[1] + 1) {
      top[1] = Math.max(top[1], last);
    } else {
      merged.push([first, last]);
    }
  }
  return merged;
}

/**
 * The characters of one set that are not in another.
 *
 * @param set - The set.
 * @param subtracted - The characters taken out.
 * @returns The difference.
 */
function difference(set: CharSet, subtracted: CharSet): CharSet {
  return complement(union([complement(set), subtracted]));
}

/**
 * The complement of a set.
 *
 * @param set - The set.
 * @returns Every code point not in it.
 */
function complement(set: CharSet): CharSet {
  const ranges: Range[] = [];
  let next = 0;
  for (const [first, last] of set) {
    if (first > next) {
      ranges.push([next, first - 1]);
    }
    next = last + 1;
  }
  if (next <= LAST) {
    ranges.push([next, LAST]);
  }
  return ranges;
}

/** What the checks of the subset need. */
interface Checks {
  /** A part of the pattern, quoted as written. */
  readonly quote: (node: Node) => string;
  /** Rejects the pattern. */
  readonly reject: (reason: string) => never;
  /** The capturing groups inside a repeat that can match more than once. */
  readonly repeated: ReadonlySet<number>;
}

/**
 * Records the capturing groups inside a repeat that can match more than once, whose captures a
 * later repetition or a step back can replace.
 *
 * @param node - A part of the pattern.
 * @param inside - Whether the part is inside such a repeat.
 * @param repeated - The groups found.
 */
function collectRepeated(node: Node, inside: boolean, repeated: Set<number>): void {
  if (node.kind === 'capture' && inside) {
    repeated.add(node.group);
  }
  for (const child of children(node)) {
    collectRepeated(child, inside || (node.kind === 'repeat' && node.max > 1), repeated);
  }
}

/**
 * The parts directly inside a part (not the group a back-reference repeats).
 *
 * @param node - The part.
 * @returns Its children.
 */
function children(node: Node): readonly Node[] {
  switch (node.kind) {
    case 'capture':
    case 'repeat': {
      return [node.body];
    }
    case 'choice': {
      return node.branches;
    }
    case 'sequence': {
      return node.items;
    }
    default: {
      return [];
    }
  }
}

/**
 * Checks a part of a pattern against the subset.
 *
 * @param node - The part.
 * @param before - The last part before it that can have matched a character, if any.
 * @param checks - What the checks need.
 * @returns The last part before what follows that can have matched a character: this one, or
 *   one before it.
 */
function check(node: Node, before: Node | undefined, checks: Checks): Node | undefined {
  switch (node.kind) {
    case 'backref': {
      if (checks.repeated.has(node.group)) {
        checks.reject(`a back-reference to a group inside a repeat, ${checks.quote(node)}`);
      }
      return lengths(node.body)[1] > 0 ? node : before;
    }
    case 'bol': {
      if (before !== undefined) {
        checks.reject(`^ after ${checks.quote(before)}, which can match a character`);
      }
      return before;
    }
    case 'capture': {
      return check(node.body, before, checks) === before ? before : node;
    }
    case 'chars': {
      return node;
    }
    case 'choice': {
      const after = node.branches.map((branch) => check(branch, before, checks));
      return after.some((each) => each !== before) ? node : before;
    }
    case 'eol': {
      return before;
    }
    case 'repeat': {
      return checkRepeat(node, before, checks);
    }
    case 'sequence': {
      const after = node.items.reduce((last, item) => check(item, last, checks), before);
      return after === before ? before : node;
    }
  }
}

/**
 * Checks a repeat against the subset.
 *
 * @param node - The repeat.
 * @param before - The last part before it that can have matched a character, if any.
 * @param checks - What the checks need.
 * @returns The last part, the repeat or one before it, that can have matched a character.
 */
function checkRepeat(node: Repeat, before: Node | undefined, checks: Checks): Node | undefined {
  const { body } = node;
  if (body.kind === 'bol' || body.kind === 'eol') {
    checks.reject(`a quantifier on ^ or $, ${checks.quote(node)}`);
  }
  const [shortest, longest] = lengths(body);
  if (shortest === 0) {
    checks.reject(`a quantifier on what can match the empty string, ${checks.quote(node)}`);
  }
  if (!node.greedy && shortest !== longest) {
    checks.reject(`a reluctant quantifier on what has no fixed length, ${checks.quote(node)}`);
  }
  check(body, before, checks);
  if (node.max > 1) {
    // A second repetition comes after what the first matched.
    check(body, node, checks);
  }
  return node.max === 0 ? before : node;
}

/**
 * The shortest and longest lengths of a part's matches.
 *
 * @param node - The part.
 * @returns The two lengths; `Infinity` for no longest.
 */
function lengths(node: Node): readonly [number, number] {
  switch (node.kind) {
    case 'backref':
    case 'capture': {
      return lengths(node.body);
    }
    case 'bol':
    case 'eol': {
      return [0, 0];
    }
    case 'chars': {
      return [1, 1];
    }
    case 'choice': {
      const all = node.branches.map(lengths);
      return [Math.min(...all.map(([least]) => least)), Math.max(...all.map(([, most]) => most))];
    }
    case 'repeat': {
      const [least, most] = lengths(node.body);
      if (node.max === 0 || most === 0) {
        return [0, 0];
      }
      return [node.min * least, node.max === MANY ? Infinity : node.max * most];
    }
    case 'sequence': {
      return node.items.map(lengths).reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
    }
  }
}

/**
 * Whether a pattern has a back-reference, so that what its groups capture matters.
 *
 * @param node - A part of the pattern.
 * @returns `true` when the part holds a back-reference.
 */
function hasBackref(node: Node): boolean {
  return node.kind === 'backref' || children(node).some(hasBackref);
}

/**
 * Whether a part can match the empty string at any position: it needs no anchor or character.
 *
 * @param node - The part.
 * @returns `true` when it can match nothing anywhere.
 */
function emptyAnywhere(node: Node): boolean {
  switch (node.kind) {
    case 'capture': {
      return emptyAnywhere(node.body);
    }
    case 'choice': {
      return node.branches.some(emptyAnywhere);
    }
    case 'repeat': {
      return node.min === 0;
    }
    case 'sequence': {
      return node.items.every(emptyAnywhere);
    }
    default: {
      return false;
    }
  }
}

/**
 * A pattern without back-references, shortened where that cannot change whether it matches
 * somewhere: each branch of a choice on its own, and in a sequence, what can match the empty
 * string anywhere dropped from either end, and a repeat left at an end cut to its least count. A
 * match of the whole holds a match of the shortened pattern, and the shortened pattern's matches
 * are matches of the whole.
 *
 * @param node - The pattern.
 * @returns The shortened pattern.
 */
function shortened(node: Node): Node {
  if (node.kind === 'choice') {
    return { ...node, branches: node.branches.map(shortened) };
  }
  const items = node.kind === 'sequence' ? [...node.items] : [node];
  for (let first = items[0]; first !== undefined && emptyAnywhere(first); first = items[0]) {
    items.shift();
  }
  for (let last = items.at(-1); last !== undefined && emptyAnywhere(last); last = items.at(-1)) {
    items.pop();
  }
  for (const index of new Set([0, items.length - 1])) {
    const item = items[index];
    if (item?.kind === 'repeat') {
      items[index] = { ...item, max: item.min };
    }
  }
  return { end: node.end, items, kind: 'sequence', start: node.start };
}

/** A position of a pattern's automaton: a character class a match can go through. */
interface Position {
  /** The transitions to the next positions, and in how many ways each (1, or 2: many). */
  readonly follow: Map<Position, number>;
  /** Its number, in the order the positions are made. */
  readonly index: number;
  /** The outermost unbounded repeat it repeats in, if any. */
  readonly loop: Repeat | undefined;
  /** Its characters. */
  readonly set: CharSet;
}

/** How a part of a pattern enters and leaves its positions. */
interface Fragment {
  /** In how many ways (1, or 2: many) it can match the empty string. */
  readonly empty: number;
  /** The positions a match of it can start at, with the ways to reach each. */
  readonly first: ReadonlyMap<Position, number>;
  /** The positions a match of it can end at, with the ways to leave each. */
  readonly last: ReadonlyMap<Position, number>;
}

/** Two positions that read the same text, in the walk of such pairs. */
interface Pair {
  /** The next pairs, and whether the step allows two ways while both stay one position. */
  readonly edges: { readonly many: boolean; readonly to: Pair }[];
  /** The first position. */
  readonly p: Position;
  /** The second position. */
  readonly q: Position;
}

/**
 * A repeat of a pattern whose repetitions can divide one text in more than one way, with a third
 * way and more after them: the number of ways to try then grows exponentially with the text.
 *
 * The pattern is made into a position automaton, one position for each character class a match
 * goes through, counted repeats unrolled; a transition counts the ways the pattern allows it. A
 * position that reaches itself by two different paths that read the same text is such a repeat.
 * Pairs of positions that read the same text are walked from each position paired with itself;
 * such a position lies on a cycle of pairs through a pair of two different positions, or through
 * a transition the pattern allows in two ways.
 *
 * @param node - The pattern, as it is run.
 * @returns The outermost unbounded repeat of such a position, or `undefined` when there is none.
 */
function ambiguousRepeat(node: Node): Repeat | undefined {
  const positions: Position[] = [];
  fragment(node, positions, undefined);
  const size = positions.length;
  const pairs = new Map<number, Pair>();
  const pending: Pair[] = [];
  const pairOf = (p: Position, q: Position): Pair => {
    let pair = pairs.get(p.index * size + q.index);
    if (pair === undefined) {
      pair = { edges: [], p, q };
      pairs.set(p.index * size + q.index, pair);
      pending.push(pair);
    }
    return pair;
  };
  const meets = new Map<number, boolean>();
  for (const position of positions) {
    pairOf(position, position);
  }
  for (let pair = pending.pop(); pair !== undefined; pair = pending.pop()) {
    for (const [a, ways] of pair.p.follow) {
      for (const [b] of pair.q.follow) {
        let met = meets.get(a.index * size + b.index);
        if (met === undefined) {
          met = meet(a.set, b.set);
          meets.set(a.index * size + b.index, met);
        }
        if (met) {
          pair.edges.push({ many: pair.p === pair.q && a === b && ways > 1, to: pairOf(a, b) });
        }
      }
    }
  }
  for (const component of components([...pairs.values()])) {
    const members = new Set(component);
    const diagonal = component.find(({ p, q }) => p === q);
    const split = component.some(
      ({ edges, p, q }) => p !== q || edges.some((edge) => edge.many && members.has(edge.to)),
    );
    if (diagonal !== undefined && split) {
      return diagonal.p.loop;
    }
  }
  return undefined;
}

/**
 * Whether two sets share a character.
 *
 * @param a - The first set.
 * @param b - The second set.
 * @returns `true` when some character is in both.
 */
function meet(a: CharSet, b: CharSet): boolean {
  return complement(union([complement(a), complement(b)])).length > 0;
}

/** A pair's place in the search for strongly connected components. */
interface Visit {
  /** The order it was reached in. */
  readonly index: number;
  /** The least order reachable from it on the stack. */
  low: number;
  /** The next of its edges to follow. */
  next: number;
  /** Whether it is on the stack. */
  onStack: boolean;
  /** The pair. */
  readonly pair: Pair;
}

/**
 * The strongly connected components of the walk of pairs that hold a cycle (Tarjan's algorithm,
 * kept iterative): each component of more than one pair, or of one pair with an edge to itself.
 *
 * @param pairs - The pairs.
 * @returns The components.
 */
function components(pairs: readonly Pair[]): Pair[][] {
  const visits = new Map<Pair, Visit>();
  const stack: Visit[] = [];
  const found: Pair[][] = [];
  const visit = (pair: Pair): Visit => {
    const reached: Visit = { index: visits.size, low: visits.size, next: 0, onStack: true, pair };
    visits.set(pair, reached);
    stack.push(reached);
    return reached;
  };
  for (const root of pairs) {
    if (visits.has(root)) {
      continue;
    }
    const work = [visit(root)];
    for (let frame = work.at(-1); frame !== undefined; frame = work.at(-1)) {
      const edge = frame.pair.edges[frame.next];
      if (edge !== undefined) {
        frame.next += 1;
        const seen = visits.get(edge.to);
        if (seen === undefined) {
          work.push(visit(edge.to));
        } else if (seen.onStack) {
          frame.low = Math.min(frame.low, seen.index);
        }
        continue;
      }
      work.pop();
      const parent = work.at(-1);
      if (parent !== undefined) {
        parent.low = Math.min(parent.low, frame.low);
      }
      if (frame.low === frame.index) {
        const component: Pair[] = [];
        for (let member = stack.pop(); member !== undefined; member = stack.pop()) {
          member.onStack = false;
          component.push(member.pair);
          if (member === frame) {
            break;
          }
        }
        const { pair } = frame;
        if (component.length > 1 || pair.edges.some((each) => each.to === pair)) {
          found.push(component);
        }
      }
    }
  }
  return found;
}

/**
 * Adds a part of a pattern to the position automaton.
 *
 * @param node - The part.
 * @param positions - The automaton's positions so far.
 * @param loop - The outermost unbounded repeat the part repeats in, if any.
 * @returns How the part enters and leaves its positions.
 */
function fragment(node: Node, positions: Position[], loop: Repeat | undefined): Fragment {
  switch (node.kind) {
    case 'backref':
    case 'capture': {
      // A back-reference matches what its group matched: a match of the group's body.
      return fragment(node.body, positions, loop);
    }
    case 'bol':
    case 'eol': {
      return EMPTY;
    }
    case 'chars': {
      const position: Position = {
        follow: new Map(),
        index: positions.length,
        loop,
        set: node.set,
      };
      positions.push(position);
      const only = new Map([[position, 1]]);
      return { empty: 0, first: only, last: only };
    }
    case 'choice': {
      return node.branches.map((branch) => fragment(branch, positions, loop)).reduce(either);
    }
    case 'repeat': {
      return repeated(node, positions, loop);
    }
    case 'sequence': {
      return node.items.map((item) => fragment(item, positions, loop)).reduce(joined, EMPTY);
    }
  }
}

/** What matches the empty string in one way and has no positions. */
const EMPTY: Fragment = { empty: 1, first: new Map(), last: new Map() };

/**
 * Adds a repeat to the position automaton: a copy of its body for each repetition it needs, and
 * for each more it allows, one nested in the other, up to the automaton's size; an unbounded
 * repeat, or one too large, ends with a copy that repeats.
 *
 * @param node - The repeat.
 * @param positions - The automaton's positions so far.
 * @param loop - The outermost unbounded repeat the repeat is in, if any.
 * @returns How the repeat enters and leaves its positions.
 */
function repeated(node: Repeat, positions: Position[], loop: Repeat | undefined): Fragment {
  const room = Math.floor((POSITIONS - positions.length) / Math.max(positionCount(node.body), 1));
  const unrolled = node.max !== MANY && node.max <= room;
  const needed = unrolled ? node.min : Math.max(node.min - 1, 0);
  let result = EMPTY;
  for (let copy = 0; copy < Math.min(needed, room); copy += 1) {
    result = joined(result, fragment(node.body, positions, loop));
  }
  if (unrolled) {
    // The repetitions it allows beyond those it needs, each only after the one before.
    const optional: Fragment[] = [];
    for (let copy = node.min; copy < node.max; copy += 1) {
      optional.push(fragment(node.body, positions, loop));
    }
    const tail = optional.reduceRight<Fragment>(
      (rest, each) => either(EMPTY, joined(each, rest)),
      EMPTY,
    );
    return joined(result, tail);
  }
  // The last copy repeats.
  const repeating = fragment(node.body, positions, loop ?? node);
  link(repeating.last, repeating.first);
  return joined(result, node.min === 0 ? either(EMPTY, repeating) : repeating);
}

/**
 * The number of positions a part adds to the automaton, counted repeats once.
 *
 * @param node - The part.
 * @returns The count.
 */
function positionCount(node: Node): number {
  if (node.kind === 'chars') {
    return 1;
  }
  return (node.kind === 'backref' ? [node.body] : children(node)).reduce(
    (sum, child) => sum + positionCount(child),
    0,
  );
}

/**
 * Either of two parts.
 *
 * @param a - The first part.
 * @param b - The second part, whose positions are not the first's.
 * @returns How their choice enters and leaves its positions.
 */
function either(a: Fragment, b: Fragment): Fragment {
  return {
    empty: ways(a.empty + b.empty),
    first: new Map([...a.first, ...b.first]),
    last: new Map([...a.last, ...b.last]),
  };
}

/**
 * One part after another: each end of the first goes to each start of the second.
 *
 * @param a - The first part.
 * @param b - The second part, whose positions are not the first's.
 * @returns How the sequence enters and leaves its positions.
 */
function joined(a: Fragment, b: Fragment): Fragment {
  link(a.last, b.first);
  return {
    empty: ways(a.empty * b.empty),
    first: new Map([...a.first, ...scaled(b.first, a.empty)]),
    last: new Map([...b.last, ...scaled(a.last, b.empty)]),
  };
}

/**
 * Adds the transitions from some positions to others, in the ways of both ends.
 *
 * @param from - The positions left, with the ways to leave each.
 * @param to - The positions entered, with the ways to reach each.
 */
function link(from: ReadonlyMap<Position, number>, to: ReadonlyMap<Position, number>): void {
  for (const [source, out] of from) {
    for (const [target, into] of to) {
      source.follow.set(target, ways((source.follow.get(target) ?? 0) + out * into));
    }
  }
}

/**
 * The positions of a map, each reached in as many more ways as a factor says.
 *
 * @param map - The map.
 * @param factor - The factor: 0 drops them.
 * @returns The scaled entries.
 */
function scaled(map: ReadonlyMap<Position, number>, factor: number): [Position, number][] {
  return factor === 0 ? [] : [...map].map(([position, count]) => [position, ways(count * factor)]);
}

/**
 * A number of ways, where two stands for any number more than one.
 *
 * @param count - The ways.
 * @returns 0, 1 or 2.
 */
function ways(count: number): number {
  return Math.min(count, 2);
}

/**
 * A pattern as the source of a JavaScript `RegExp` in Unicode mode.
 *
 * @param node - The pattern.
 * @param captures - Whether groups capture (only where a back-reference reads them).
 * @returns The source.
 */
function source(node: Node, captures: boolean): string {
  switch (node.kind) {
    case 'backref': {
      return `(?:\\${String(node.group)})`;
    }
    case 'bol': {
      return '^';
    }
    case 'capture': {
      return `(${captures ? '' : '?:'}${source(node.body, captures)})`;
    }
    case 'chars': {
      return charsSource(node.set);
    }
    case 'choice': {
      return `(?:${node.branches.map((branch) => source(branch, captures)).join('|')})`;
    }
    case 'eol': {
      return '$';
    }
    case 'repeat': {
      const { max, min } = node;
      const count =
        max === MANY
          ? `{${String(min)},}`
          : `{${String(min)}${min === max ? '' : `,${String(max)}`}}`;
      return `(?:${source(node.body, captures)})${count}${node.greedy ? '' : '?'}`;
    }
    case 'sequence': {
      return node.items.map((item) => source(item, captures)).join('');
    }
  }
}

/**
 * A set of characters as a JavaScript class: its ranges, or those of its complement when fewer.
 *
 * @param set - The set.
 * @returns The class.
 */
function charsSource(set: CharSet): string {
  const [only] = set;
  if (set.length === 1 && only !== undefined && only[0] === only[1]) {
    return escaped(only[0]);
  }
  const outside = complement(set);
  const negate = outside.length < set.length;
  const ranges = (negate ? outside : set)
    .map(([first, last]) =>
      first === last ? escaped(first) : `${escaped(first)}-${escaped(last)}`,
    )
    .join('');
  return `[${negate ? '^' : ''}${ranges}]`;
}

/**
 * A code point as an escape of JavaScript's Unicode mode.
 *
 * @param code - The code point.
 * @returns The escape.
 */
function escaped(code: number): string {
  return `\\u{${code.toString(16)}}`;
}
