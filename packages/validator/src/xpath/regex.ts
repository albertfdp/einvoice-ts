/**
 * XPath regular expressions, matched as Saxon-HE 12 matches them.
 *
 * XPath's dialect (XML Schema's, plus `^` and `$` anchors, reluctant quantifiers, back-references
 * and non-capturing groups) is read by XPath's grammar into the operations Saxon's regex engine
 * compiles a pattern to, and matched with that engine's strategy, not JavaScript's: each operation
 * offers the positions where it can end, in order, and a sequence backtracks through them. The
 * answers then are Saxon's where its strategy departs from the usual one, which the conformance
 * table pins:
 *
 * - a repeat of one character or literal followed by `^`, `$` or a character it cannot start
 *   with takes all it can and gives nothing back (`a*^` does not match `a`);
 * - a reluctant repeat of an expression of no fixed length takes one more repetition before none
 *   (`(-\d*)??-[a-z]` does not match `-b`), and of one of fixed length zero takes them until the
 *   backtracking limit, 10,000,000, which raises Saxon's error `XXXX9999`;
 * - a repeat of something of fixed length zero (`(^)*`) is that once, and a quantifier on `^`
 *   or `$` that allows none matches the empty string;
 * - a back-reference reads the last capture of its group, which backtracking does not undo
 *   (`^((a)|b)*\2$` matches `a`), and an unset group matches the empty string.
 *
 * `\d`, `\w` and the category escapes take their characters from Saxon's own tables, of about
 * Unicode 6, for the categories the pinned Schematrons reach (see `unicode.generated.ts`); any
 * other category follows the JavaScript runtime's Unicode tables, which differ from Saxon's on
 * characters assigned since. The code generator fails when a pinned Schematron reaches a category
 * without a table.
 *
 * Outside the subset, and rejected: flags, the XML name escapes `\i`, `\I`, `\c`, `\C`, and block
 * escapes (`\p{IsBasicLatin}`). What JavaScript has and XPath does not (`\b`, lookarounds,
 * `a`, named groups) is invalid, as in Saxon.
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

/** A set of characters: a test, and its ranges where they are known. */
interface CharClass {
  /** The ranges, in order and not touching; absent when the set is only tested. */
  readonly ranges?: readonly Range[];
  /** Whether a code point is in the set. */
  readonly test: (code: number) => boolean;
}

/** What Saxon compiles a pattern to. */
type Op =
  | Fixed
  | { child: Op; readonly group: number; readonly kind: 'capture' }
  | { readonly branches: [Op, ...Op[]]; readonly kind: 'choice' }
  | { readonly greedy: boolean; readonly kind: 'repeat'; readonly max: number; min: number; op: Op }
  | { readonly group: number; readonly kind: 'backref' }
  | { readonly kind: 'atom'; readonly text: readonly [number, ...number[]] }
  | { readonly kind: 'bol' | 'end' | 'eol' | 'nothing' }
  | {
      readonly kind: 'class';
      /** Whether Saxon knows the characters, so that it compares the set with another. */
      readonly known: boolean;
      readonly set: CharClass;
    }
  | { readonly kind: 'possessive'; readonly max: number; readonly min: number; op: Op }
  | { readonly kind: 'sequence'; readonly ops: [Op, Op, ...Op[]] };

/** A repeat of what has one length, greedy (`fixed`) or reluctant. */
interface Fixed {
  readonly kind: 'fixed' | 'reluctant';
  /** The length of each repetition. */
  readonly length: number;
  readonly max: number;
  readonly min: number;
  op: Op;
}

/** The repeats, which Saxon's optimizer and preconditions treat alike. */
type Repeat = Extract<Op, { kind: 'possessive' | 'repeat' }> | Fixed;

/** What Saxon writes for an unbounded repeat. */
const MANY = 2_147_483_647;

/** The pops of one sequence's backtracking Saxon allows before it gives up. */
const BACKTRACKING_LIMIT = 10_000_000;

/** How an operation matches the empty string: anywhere, at the start, at the end, or never. */
const EMPTY_ANYWHERE = 7;
const EMPTY_AT_START = 1;
const EMPTY_AT_END = 2;
const EMPTY_NEVER = 1024;

/** The four XML whitespace characters, `\s`. */
const SPACES = rangesOf([
  [9, 10],
  [13, 13],
  [32, 32],
]);

/** Everything but carriage return and line feed, `.`, which Saxon does not compare. */
const DOT: CharClass = { test: (code) => code !== 10 && code !== 13 };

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

/** The characters that end a run of literal characters. */
const SPECIALS: ReadonlySet<number> = new Set(codePoints('$()*+.?[]^{|}'));

/** Compiled patterns, by pattern. */
const cache = new Map<string, Program>();

/** Category sets, by name. */
const categories = new Map<string, CharClass>();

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
  let program = cache.get(pattern);
  if (program === undefined) {
    program = new Program(new Parser(pattern).parse());
    cache.set(pattern, program);
  }
  return program;
}

/** A parsed pattern. */
interface Parsed {
  /** Whether it has a back-reference, so that captures are recorded. */
  readonly backrefs: boolean;
  /** The number of its capturing groups plus one, as Saxon sizes its capture arrays. */
  readonly groups: number;
  /** The operation it compiles to: a sequence that ends with the end of the program. */
  readonly op: Sequence;
}

/** A sequence of operations. */
type Sequence = Extract<Op, { kind: 'sequence' }>;

/** Reads a pattern into Saxon's operations, as Saxon's regex compiler does. */
class Parser {
  /** Whether the pattern has a back-reference. */
  #backrefs = false;

  /** The capturing groups closed so far, by number. */
  readonly #closed = new Set<number>();

  /** The number of the next capturing group (Saxon's count of open parentheses, from 1). */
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
   * Reads the whole pattern.
   *
   * @returns The parse.
   * @throws {XPathDynamicError} `FORX0002` for what XPath's grammar does not allow.
   */
  parse(): Parsed {
    const op = this.#expression(true);
    if (this.#position < this.#pattern.length) {
      throw this.#invalid('it closes a group it did not open');
    }
    return { backrefs: this.#backrefs, groups: this.#opened, op };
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
   * A run of literal characters, as Saxon collects one: up to a metacharacter, a multi-character
   * escape, or the character before a quantifier.
   *
   * @param first - The run's first character, read.
   * @returns The atom.
   */
  #atom(first: number): Op {
    const text: [number, ...number[]] = [first];
    for (let char = this.#at(); char !== -1 && !SPECIALS.has(char); char = this.#at()) {
      const start = this.#position;
      let literal = char;
      if (char === 0x5c) {
        const escape = this.#escape(false);
        if (typeof escape !== 'number') {
          this.#position = start;
          break;
        }
        literal = escape;
      } else {
        this.#position += 1;
      }
      const next = this.#at();
      if (next === 0x2a || next === 0x2b || next === 0x3f || next === 0x7b) {
        this.#position = start;
        break;
      }
      text.push(literal);
    }
    return { kind: 'atom', text };
  }
  /**
   * A back-reference, after its first digit: as many digits as name a group opened before it, and
   * that group must be closed.
   *
   * @param first - The first digit's value.
   * @returns The back-reference.
   */
  #backReference(first: number): Op {
    let group = first;
    while (isDigit(this.#at()) && group * 10 + this.#at() - 0x30 < this.#opened) {
      group = group * 10 + this.#at() - 0x30;
      this.#position += 1;
    }
    if (!this.#closed.has(group)) {
      throw this.#invalid(`the back-reference \\${String(group)} names no group closed before it`);
    }
    this.#backrefs = true;
    return { group, kind: 'backref' };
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
      throw this.#invalid('a quantifier allows fewer repetitions than it needs');
    }
    if (this.#at() !== 0x7d) {
      throw this.#invalid('a quantifier is not closed');
    }
    this.#position += 1;
    return [min, max];
  }

  /**
   * A branch: pieces up to a `|`, a `)` or the end.
   *
   * @returns The operation; nothing for an empty branch.
   */
  #branch(): Op {
    let op: Op = { kind: 'nothing' };
    let empty = true;
    while (this.#position < this.#pattern.length && this.#at() !== 0x7c && this.#at() !== 0x29) {
      const piece = this.#piece();
      op = empty ? piece : sequenceOf(op, piece);
      empty = false;
    }
    return op;
  }

  /**
   * A character class, from its `[`.
   *
   * @returns Its characters.
   */
  #characterClass(): CharClass {
    this.#position += 1;
    const negate = this.#at() === 0x5e;
    if (negate) {
      this.#position += 1;
    }
    const first = this.#position;
    const items: CharClass[] = [];
    // What came before: a character can start a range; after a multi-character escape, a range or
    // at the start, a hyphen is a hyphen; after an unescaped hyphen, another is an error.
    let previous: 'char' | 'hyphen' | 'multi' | undefined;
    let last = -1;
    for (let char = this.#at(); char !== 0x5d; char = this.#at()) {
      if (char === -1) {
        throw this.#invalid('a character class is not closed');
      }
      if (char !== 0x2d) {
        const atom = this.#classAtom();
        if (typeof atom === 'number') {
          items.push(rangesOf([[atom, atom]]));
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
          throw this.#invalid('a class subtraction must end its class');
        }
        this.#position += 1;
        return difference(negated(union(items), negate), subtracted);
      }
      if (previous === 'hyphen' || (previous === 'char' && next === 0x2d)) {
        throw this.#invalid('an unescaped hyphen cannot follow a hyphen or end a range');
      }
      this.#position += 1;
      if (previous !== 'char' || next === 0x5d) {
        items.push(rangesOf([[0x2d, 0x2d]]));
        previous = 'hyphen';
        continue;
      }
      const end = this.#classAtom();
      if (typeof end !== 'number') {
        throw this.#invalid('a range cannot end with a multi-character escape');
      }
      if (end < last) {
        throw this.#invalid('a range ends before it starts');
      }
      items.splice(-1, 1, rangesOf([[last, end]]));
      previous = 'multi';
    }
    if (this.#position === first) {
      throw this.#invalid('a character class is empty');
    }
    this.#position += 1;
    return negated(union(items), negate);
  }

  /**
   * A class atom: a character, an escaped character, or a multi-character escape.
   *
   * @returns The character's code point, or the escape's characters.
   */
  #classAtom(): CharClass | number {
    const char = this.#at();
    if (char === 0x5b) {
      throw this.#invalid('an unescaped [ is not allowed in a character class');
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
  #escape(inClass: true): CharClass | number;

  #escape(inClass: false): CharClass | number | Op;

  #escape(inClass: boolean): CharClass | number | Op {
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
          return this.#backReference(char - 0x30);
        }
        throw this.#invalid(this.#unknownEscape(char));
      }
    }
  }

  /**
   * An expression: branches separated by `|`, within a group when not the whole pattern.
   *
   * @param top - Whether it is the whole pattern, which ends the program.
   * @returns The operation.
   */
  #expression(top: true): Sequence;
  #expression(top: false): Op;
  #expression(top: boolean): Op {
    let group: number | undefined;
    if (!top) {
      if (this.#at(1) === 0x3f && this.#at(2) === 0x3a) {
        this.#position += 3;
      } else if (this.#at(1) === 0x3f) {
        throw this.#invalid('the only group after (? is (?:');
      } else {
        this.#position += 1;
        group = this.#opened;
        this.#opened += 1;
      }
    }
    const branches: [Op, ...Op[]] = [this.#branch()];
    while (this.#at() === 0x7c) {
      this.#position += 1;
      branches.push(this.#branch());
    }
    let op: Op = branches.length === 1 ? branches[0] : { branches, kind: 'choice' };
    if (top) {
      return op.kind === 'sequence'
        ? { kind: 'sequence', ops: [...op.ops, { kind: 'end' }] }
        : { kind: 'sequence', ops: [op, { kind: 'end' }] };
    }
    if (this.#at() !== 0x29) {
      throw this.#invalid('a group is not closed');
    }
    this.#position += 1;
    if (group !== undefined) {
      op = { child: op, group, kind: 'capture' };
      this.#closed.add(group);
    }
    return op;
  }

  /**
   * The error of an invalid pattern.
   *
   * @param reason - What is wrong with it.
   * @returns A `FORX0002` error.
   */
  #invalid(reason: string): XPathDynamicError {
    return new XPathDynamicError(
      'FORX0002',
      `Invalid regular expression ${JSON.stringify(this.#source)}: ${reason}.`,
    );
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
      throw this.#invalid('a quantifier needs a number Saxon can hold');
    }
    return value;
  }

  /**
   * A piece: a terminal and its quantifier, as Saxon compiles them.
   *
   * @returns The operation.
   */
  #piece(): Op {
    const terminal = this.#terminal();
    let quantifier = this.#at();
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
        return terminal;
      }
    }
    // An anchor repeated maybe never matches the empty string; repeated at least once, it is itself.
    if (terminal.kind === 'bol' || terminal.kind === 'eol') {
      if (min === 0) {
        return { kind: 'nothing' };
      }
      quantifier = 0;
      [min, max] = [1, 1];
    }
    // Something that matches the empty string anywhere: ? drops, + and {n,m} become *.
    if (quantifier !== 0 && emptiness(terminal) === EMPTY_ANYWHERE) {
      [min, max] = quantifier === 0x3f ? [1, 1] : [0, MANY];
    }
    const greedy = this.#at() !== 0x3f;
    if (!greedy) {
      this.#position += 1;
    }
    if (max === 0) {
      return { kind: 'nothing' };
    }
    if (min === 1 && max === 1) {
      return terminal;
    }
    const length = matchLength(terminal);
    if (length === -1) {
      return { greedy, kind: 'repeat', max, min, op: terminal };
    }
    return { kind: greedy ? 'fixed' : 'reluctant', length, max, min, op: terminal };
  }

  /**
   * A category escape's braces, after `\p` or `\P`: a category XML Schema names.
   *
   * @returns Its characters.
   */
  #property(): CharClass {
    const close = this.#pattern.indexOf(0x7d, this.#position);
    const name =
      this.#at() === 0x7b && close !== -1
        ? String.fromCodePoint(...this.#pattern.slice(this.#position + 1, close))
        : undefined;
    if (name?.startsWith('Is') === true) {
      throw this.#invalid('block escapes are outside the subset');
    }
    if (name === undefined || !NAMES.has(name)) {
      throw this.#invalid('\\p names no category of XML Schema');
    }
    this.#position = close + 1;
    return category(name);
  }

  /**
   * A terminal: an anchor, `.`, a class, a group, an escape or a run of literal characters.
   *
   * @returns The operation.
   */
  #terminal(): Op {
    const char = this.#at();
    switch (char) {
      case 0x24:
      case 0x5e: {
        this.#position += 1;
        return { kind: char === 0x24 ? 'eol' : 'bol' };
      }
      case 0x28: {
        return this.#expression(false);
      }
      case 0x2a:
      case 0x2b:
      case 0x3f:
      case 0x7b: {
        throw this.#invalid('a quantifier has nothing to repeat');
      }
      case 0x2e: {
        this.#position += 1;
        return { kind: 'class', known: false, set: DOT };
      }
      case 0x5b: {
        return { kind: 'class', known: true, set: this.#characterClass() };
      }
      case 0x5c: {
        const escape = this.#escape(false);
        if (typeof escape === 'number') {
          // A one-character escape is a literal, which starts a run.
          return this.#atom(escape);
        }
        return 'test' in escape ? { kind: 'class', known: true, set: escape } : escape;
      }
      case 0x5d:
      case 0x7d: {
        throw this.#invalid(`an unescaped ${String.fromCodePoint(char)} is not allowed here`);
      }
      default: {
        this.#position += 1;
        return this.#atom(char);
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
  const codes: number[] = [];
  for (const char of text) {
    codes.push(
      char.length === 2
        ? (char.charCodeAt(0) - 0xd8_00) * 0x4_00 + char.charCodeAt(1) - 0xdc_00 + 0x1_00_00
        : char.charCodeAt(0),
    );
  }
  return codes;
}

/**
 * A set, or its complement.
 *
 * @param set - The set.
 * @param negate - Whether to take the complement (`\D`, `\W`, `\P{..}`, `[^..]`).
 * @returns The set or its complement.
 */
function negated(set: CharClass, negate: boolean): CharClass {
  return negate ? complement(set) : set;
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
 * Two operations in sequence, as Saxon joins them: sequences are flattened.
 *
 * @param first - The first.
 * @param second - The second.
 * @returns The sequence.
 */
function sequenceOf(first: Op, second: Op): Op {
  if (first.kind === 'sequence') {
    first.ops.push(...(second.kind === 'sequence' ? second.ops : [second]));
    return first;
  }
  if (second.kind === 'sequence') {
    second.ops.unshift(first);
    return second;
  }
  return { kind: 'sequence', ops: [first, second] };
}

/**
 * The characters of a general category: Saxon's, from the generated tables, where a pinned
 * Schematron reaches the category; the runtime's otherwise.
 *
 * @param name - A one- or two-letter category name.
 * @returns Its characters.
 */
function category(name: string): CharClass {
  let set = categories.get(name);
  if (set === undefined) {
    const members = GROUPS.get(name);
    const table = CATEGORY_RANGES[name];
    if (members !== undefined) {
      set = union(members.map(category));
    } else if (table === undefined) {
      const runtime = new RegExp(`^\\p{${name}}$`, 'u');
      set = { test: (code) => runtime.test(String.fromCodePoint(code)) };
    } else {
      set = rangesOf(decodeRanges(table));
    }
    categories.set(name, set);
  }
  return set;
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
 * A set of known ranges.
 *
 * @param ranges - The ranges, in order and not touching.
 * @returns The set.
 */
function rangesOf(ranges: readonly Range[]): CharClass {
  return {
    ranges,
    test: (code) => ranges.some(([first, last]) => code >= first && code <= last),
  };
}

/**
 * The union of sets.
 *
 * @param sets - The sets.
 * @returns Their union: known ranges when every set's are known.
 */
function union(sets: readonly CharClass[]): CharClass {
  const ranges: Range[] = [];
  for (const set of sets) {
    if (set.ranges === undefined) {
      return { test: (code) => sets.some((each) => each.test(code)) };
    }
    ranges.push(...set.ranges);
  }
  const merged: [number, number][] = [];
  for (const [first, last] of ranges.toSorted((a, b) => a[0] - b[0])) {
    const top = merged.at(-1);
    if (top !== undefined && first <= top[1] + 1) {
      top[1] = Math.max(top[1], last);
    } else {
      merged.push([first, last]);
    }
  }
  return rangesOf(merged);
}

/**
 * The characters of one set that are not in another.
 *
 * @param set - The set.
 * @param subtracted - The characters taken out.
 * @returns The difference.
 */
function difference(set: CharClass, subtracted: CharClass): CharClass {
  return set.ranges === undefined || subtracted.ranges === undefined
    ? { test: (code) => set.test(code) && !subtracted.test(code) }
    : complement(union([complement(set), subtracted]));
}

/**
 * The complement of a set.
 *
 * @param set - The set.
 * @returns Every code point not in it.
 */
function complement(set: CharClass): CharClass {
  if (set.ranges === undefined) {
    return { test: (code) => !set.test(code) };
  }
  const ranges: Range[] = [];
  let next = 0;
  for (const [first, last] of set.ranges) {
    if (first > next) {
      ranges.push([next, first - 1]);
    }
    next = last + 1;
  }
  if (next <= 0x10_ff_ff) {
    ranges.push([next, 0x10_ff_ff]);
  }
  return rangesOf(ranges);
}

/**
 * Whether two sets have no character in common, as far as their ranges are known (Saxon's own
 * test may know less, but only where the two do share none, so that the answers are the same).
 *
 * @param a - The first set.
 * @param b - The second set.
 * @returns `true` when both are known and share no character.
 */
function disjoint(a: CharClass, b: CharClass): boolean {
  const { ranges: left } = a;
  const { ranges: right } = b;
  return (
    left !== undefined &&
    right !== undefined &&
    left.every(([first, last]) => right.every(([start, end]) => start > last || first > end))
  );
}

/**
 * The length every match of an operation has, as Saxon computes it.
 *
 * @param op - The operation.
 * @returns The length; -1 when matches differ in length.
 */
function matchLength(op: Op): number {
  if (isRepeat(op)) {
    const length = matchLength(op.op);
    return op.min === op.max && length !== -1 ? op.min * length : -1;
  }
  switch (op.kind) {
    case 'atom': {
      return op.text.length;
    }
    case 'backref': {
      return -1;
    }
    case 'capture': {
      return matchLength(op.child);
    }
    case 'choice': {
      const length = matchLength(op.branches[0]);
      return op.branches.every((branch) => matchLength(branch) === length) ? length : -1;
    }
    case 'class': {
      return 1;
    }
    case 'sequence': {
      const lengths = op.ops.map(matchLength);
      return lengths.includes(-1) ? -1 : lengths.reduce((sum, length) => sum + length, 0);
    }
    default: {
      // An anchor, nothing, the end of the program.
      return 0;
    }
  }
}

/**
 * The shortest match an operation has, as Saxon computes it.
 *
 * @param op - The operation.
 * @returns The length.
 */
function minimumLength(op: Op): number {
  if (isRepeat(op)) {
    return op.min * minimumLength(op.op);
  }
  switch (op.kind) {
    case 'capture': {
      return minimumLength(op.child);
    }
    case 'choice': {
      return Math.min(...op.branches.map(minimumLength));
    }
    case 'sequence': {
      return op.ops.reduce((sum, item) => sum + minimumLength(item), 0);
    }
    default: {
      return Math.max(matchLength(op), 0);
    }
  }
}

/** Where an operation of one of the simple kinds can match the empty string. */
const EMPTINESS: Readonly<
  Record<'atom' | 'backref' | 'bol' | 'class' | 'end' | 'eol' | 'nothing', number>
> = {
  atom: EMPTY_NEVER,
  backref: 0,
  bol: EMPTY_AT_START,
  class: EMPTY_NEVER,
  end: EMPTY_ANYWHERE,
  eol: EMPTY_AT_END,
  nothing: EMPTY_ANYWHERE,
};

/**
 * Where an operation can match the empty string, as Saxon computes it: anywhere, at the start, at
 * the end, never, or 0 when only matching tells.
 *
 * @param op - The operation.
 * @returns One of the `EMPTY_` values, or 0.
 */
function emptiness(op: Op): number {
  if (isRepeat(op)) {
    return op.min === 0 ? EMPTY_ANYWHERE : emptiness(op.op);
  }
  switch (op.kind) {
    case 'capture': {
      return emptiness(op.child);
    }
    case 'choice': {
      return op.branches
        .map(emptiness)
        .filter((empty) => empty !== EMPTY_NEVER)
        .reduce((all, empty) => all | empty, 0);
    }
    case 'sequence': {
      const empties = op.ops.map(emptiness);
      if (empties.includes(EMPTY_NEVER)) {
        return EMPTY_NEVER;
      }
      if (empties.every((empty) => empty === EMPTY_ANYWHERE)) {
        return EMPTY_ANYWHERE;
      }
      if (empties.every((empty) => (empty & EMPTY_AT_START) !== 0)) {
        return EMPTY_AT_START;
      }
      return empties.every((empty) => (empty & EMPTY_AT_END) !== 0) ? EMPTY_AT_END : 0;
    }
    default: {
      return EMPTINESS[op.kind];
    }
  }
}

/**
 * The characters a match of an operation can start with, as Saxon computes them.
 *
 * @param op - The operation.
 * @returns The characters; `undefined` where Saxon does not tell.
 */
function initial(op: Op): CharClass | undefined {
  if (isRepeat(op)) {
    return initial(op.op);
  }
  switch (op.kind) {
    case 'atom': {
      return rangesOf([[op.text[0], op.text[0]]]);
    }
    case 'choice': {
      return unionKnown(op.branches.map(initial));
    }
    case 'class': {
      return op.known ? op.set : undefined;
    }
    case 'sequence': {
      const sets: (CharClass | undefined)[] = [];
      for (const item of op.ops) {
        sets.push(initial(item));
        if (emptiness(item) === EMPTY_NEVER) {
          break;
        }
      }
      return unionKnown(sets);
    }
    default: {
      return undefined;
    }
  }
}

/**
 * The union of sets that may be unknown.
 *
 * @param sets - The sets; `undefined` for one Saxon does not tell.
 * @returns Their union, unknown when one is.
 */
function unionKnown(sets: readonly (CharClass | undefined)[]): CharClass | undefined {
  const known = sets.filter((set) => set !== undefined);
  return known.length === sets.length ? union(known) : undefined;
}

/**
 * How deeply repeats nest in an operation, which bounds how often Saxon lets a repeat end at one
 * position.
 *
 * @param op - The operation.
 * @returns The depth.
 */
function loopingDepth(op: Op): number {
  if (isRepeat(op)) {
    // A possessive repeat is as deep as what it repeats.
    return loopingDepth(op.op) + (op.kind === 'possessive' ? 0 : 1);
  }
  switch (op.kind) {
    case 'capture': {
      return loopingDepth(op.child);
    }
    case 'choice': {
      return Math.max(...op.branches.map(loopingDepth));
    }
    case 'sequence': {
      return Math.max(...op.ops.map(loopingDepth));
    }
    default: {
      return 0;
    }
  }
}

/**
 * Saxon's optimizer: a repeat whose repetition matches the empty string anywhere repeats at
 * least once; a greedy fixed-length repeat of an operation of length zero is that operation; in
 * a sequence, every operation but the last is optimized, and a repeat of one character or literal
 * that the next operation cannot follow on from (`^`, `$`, a character it cannot start with, the
 * end of the program when greedy) takes all it can.
 *
 * @param op - The operation, changed in place where Saxon changes it.
 * @returns The optimized operation.
 */
function optimize(op: Op): Op {
  switch (op.kind) {
    case 'capture': {
      op.child = optimize(op.child);
      return op;
    }
    case 'choice': {
      for (const [index, branch] of op.branches.entries()) {
        op.branches[index] = optimize(branch);
      }
      return op;
    }
    case 'fixed': {
      if (matchLength(op.op) === 0) {
        return op.op;
      }
      op.op = optimize(op.op);
      return op;
    }
    case 'reluctant': {
      op.op = optimize(op.op);
      return op;
    }
    case 'repeat': {
      op.op = optimize(op.op);
      if (op.min === 0 && emptiness(op.op) === EMPTY_ANYWHERE) {
        op.min = 1;
      }
      return op;
    }
    case 'sequence': {
      const { ops } = op;
      for (const [index, original] of ops.entries()) {
        const next = ops[index + 1];
        if (next === undefined) {
          break;
        }
        ops[index] = optimize(original);
        if (
          (original.kind === 'fixed' || original.kind === 'reluctant') &&
          (original.op.kind === 'atom' || original.op.kind === 'class') &&
          (original.min === original.max || unambiguous(original, next))
        ) {
          ops[index] = {
            kind: 'possessive',
            max: original.max,
            min: original.min,
            op: original.op,
          };
        }
      }
      return op;
    }
    default: {
      return op;
    }
  }
}

/**
 * Whether an operation is a repeat.
 *
 * @param op - The operation.
 * @returns `true` for every kind of repeat.
 */
function isRepeat(op: Op): op is Repeat {
  return (
    op.kind === 'fixed' ||
    op.kind === 'possessive' ||
    op.kind === 'reluctant' ||
    op.kind === 'repeat'
  );
}

/**
 * Whether a repeat of one character or literal followed by another operation need not give back
 * what it took, as Saxon decides it.
 *
 * @param repeat - The repeat.
 * @param next - The operation after it.
 * @returns `true` when Saxon makes the repeat take all it can.
 */
function unambiguous(repeat: Fixed, next: Op): boolean {
  switch (next.kind) {
    case 'bol':
    case 'eol': {
      return true;
    }
    case 'end': {
      return repeat.kind === 'fixed';
    }
    default: {
      if (isRepeat(next) && next.min === 0) {
        return false;
      }
      const left = initial(repeat.op);
      const right = initial(next);
      return left !== undefined && right !== undefined && disjoint(left, right);
    }
  }
}

/** The positions an operation can end at, in the order Saxon offers them. */
interface Ends {
  /** Whether there is another position; may do the work of finding it. */
  hasNext(): boolean;
  /** The next position. */
  next(): number;
}

/**
 * One position.
 *
 * @param position - The position.
 * @param done - Whether it was taken already, which leaves none.
 * @returns The positions.
 */
function only(position: number, done = false): Ends {
  let taken = done;
  return {
    hasNext: () => !taken,
    next: () => {
      taken = true;
      return position;
    },
  };
}

/** No position. */
const NOWHERE: Ends = only(-1, true);

/**
 * The last item of a stack that is not empty.
 *
 * @param stack - The stack.
 * @returns Its last item.
 */
function top<T>(stack: readonly T[]): T {
  const item = stack.at(-1);
  /* v8 ignore next 3 -- @preserve: only called on a stack known not to be empty. */
  if (item === undefined) {
    throw new RangeError('The stack is empty.');
  }
  return item;
}

/** A check that must hold somewhere for a match to exist, which Saxon makes before matching. */
interface Precondition {
  /** Where the operation must match; -1 anywhere from `from` on. */
  readonly at: number;
  /** The least position. */
  readonly from: number;
  /** The operation. */
  readonly op: Op;
}

/** A compiled pattern and how Saxon matches it. */
class Program implements XPathRegex {
  /** Whether the pattern has back-references, so that captures are recorded. */
  readonly backrefs: boolean;

  /** The number of capturing groups plus one. */
  readonly groups: number;

  /** The operation. */
  readonly op: Op;

  /** Whether the pattern starts with `^`, so that it is tried at the start only. */
  readonly #anchored: boolean;

  /** A class the first character must be in, which Saxon tries only positions of. */
  readonly #initial: CharClass | undefined;

  /** The shortest match. */
  readonly #minimum: number;

  /** Checks Saxon makes before it tries every position. */
  readonly #preconditions: Precondition[] = [];

  /** A literal the match must start with, which Saxon tries only positions of. */
  readonly #prefix: readonly number[] | undefined;

  /**
   * Prepares a parsed pattern as Saxon does.
   *
   * @param parsed - The parse.
   */
  constructor(parsed: Parsed) {
    this.backrefs = parsed.backrefs;
    this.groups = parsed.groups;
    this.op = optimize(parsed.op);
    // The optimizer changes the program's sequence in place.
    const [first] = parsed.op.ops;
    this.#anchored = first.kind === 'bol';
    this.#prefix = first.kind === 'atom' ? first.text : undefined;
    this.#initial = first.kind === 'class' ? first.set : undefined;
    this.#precondition(parsed.op, -1, 0);
    this.#minimum = minimumLength(this.op);
  }

  /**
   * Whether the pattern matches somewhere in a string, as Saxon looks for a match: at the start
   * only for a pattern starting with `^`; otherwise, when the string is long enough, at each
   * position the literal or class it starts with is at, or at every position when its
   * preconditions hold.
   *
   * @param input - The string.
   * @returns Whether it matches.
   * @throws {XPathDynamicError} `XXXX9999` when Saxon's backtracking limit is exceeded.
   */
  readonly test = (input: string): boolean => {
    const text = codePoints(input);
    const matcher = new Matcher(this, text);
    if (this.#anchored) {
      return this.#holds(matcher) && matcher.matchAt(0);
    }
    if (text.length < this.#minimum) {
      return false;
    }
    const prefix = this.#prefix;
    if (prefix !== undefined) {
      for (let position = 0; position + prefix.length <= text.length; position += 1) {
        if (
          prefix.every((code, index) => text[position + index] === code) &&
          matcher.matchAt(position)
        ) {
          return true;
        }
      }
      return false;
    }
    const initial = this.#initial;
    if (initial !== undefined) {
      return text.some((code, position) => initial.test(code) && matcher.matchAt(position));
    }
    if (!this.#holds(matcher)) {
      return false;
    }
    for (let position = 0; position <= text.length; position += 1) {
      if (matcher.matchAt(position)) {
        return true;
      }
    }
    return false;
  };

  /**
   * Whether every precondition holds.
   *
   * @param matcher - The matcher.
   * @returns Whether a match may exist.
   */
  #holds(matcher: Matcher): boolean {
    return this.#preconditions.every((check) => {
      if (check.at !== -1) {
        return matcher.ends(check.op, check.at).hasNext();
      }
      for (let position = check.from; position < matcher.text.length; position += 1) {
        if (matcher.ends(check.op, position).hasNext()) {
          return true;
        }
      }
      return false;
    });
  }

  /**
   * Notes the checks Saxon derives from an operation: a literal or class, or a repeat of one at
   * least once, must match at its position after `^`, or somewhere past the shortest match of what
   * comes before it.
   *
   * @param op - The operation.
   * @param at - Its position, when fixed by a `^` before it; -1 otherwise.
   * @param from - The shortest match of what comes before it.
   */
  #precondition(op: Op, at: number, from: number): void {
    if (op.kind === 'atom' || op.kind === 'class') {
      this.#preconditions.push({ at, from, op });
    } else if (isRepeat(op) && op.min >= 1) {
      const repeated = op.op;
      if (repeated.kind === 'atom' || repeated.kind === 'class') {
        this.#preconditions.push({
          at,
          from,
          op:
            op.min === 1
              ? op
              : { greedy: true, kind: 'repeat', max: op.min, min: op.min, op: repeated },
        });
      } else {
        this.#precondition(repeated, at, from);
      }
    } else if (op.kind === 'capture') {
      this.#precondition(op.child, at, from);
    } else if (op.kind === 'sequence') {
      let position = at;
      let least = from;
      for (const item of op.ops) {
        if (item.kind === 'bol') {
          position = 0;
        }
        this.#precondition(item, position, least);
        const length = matchLength(item);
        position = position === -1 || length === -1 ? -1 : position + length;
        least += minimumLength(item);
      }
    }
  }
}

/** One search of a string: the captures back-references read, and the repeats' history. */
class Matcher {
  /** The string, by code point. */
  readonly text: readonly number[];

  /** The positions where each repeat has matched the empty string. */
  readonly #empties = new Map<Op, Set<number>>();

  /** The end of each group's last capture. */
  #end: number[] = [];

  /** The program. */
  readonly #program: Program;

  /** The start of each group's last capture. */
  #start: number[] = [];

  /**
   * Starts a search.
   *
   * @param program - The program.
   * @param text - The string, by code point.
   */
  constructor(program: Program, text: readonly number[]) {
    this.#program = program;
    this.text = text;
  }

  /**
   * Makes the captures that start at or after a position empty, as Saxon does after each match of
   * an operation of a sequence.
   *
   * @param position - The position.
   */
  clear(position: number): void {
    for (const [group, start] of this.#start.entries()) {
      if (start >= position) {
        this.#end[group] = start;
      }
    }
  }

  /**
   * The positions an operation can end at from a position.
   *
   * @param op - The operation.
   * @param position - Where it starts.
   * @returns Its ends, in Saxon's order.
   */
  ends(op: Op, position: number): Ends {
    switch (op.kind) {
      case 'atom': {
        return position + op.text.length <= this.text.length &&
          op.text.every((code, index) => this.text[position + index] === code)
          ? only(position + op.text.length)
          : NOWHERE;
      }
      case 'backref': {
        return this.#backref(op.group, position);
      }
      case 'bol': {
        return position === 0 ? only(position) : NOWHERE;
      }
      case 'capture': {
        return this.#capture(op, position);
      }
      case 'choice': {
        return this.#choice(op.branches, position);
      }
      case 'class': {
        const code = this.text[position];
        return code !== undefined && op.set.test(code) ? only(position + 1) : NOWHERE;
      }
      case 'end':
      case 'nothing': {
        return only(position);
      }
      case 'eol': {
        return position >= this.text.length ? only(position) : NOWHERE;
      }
      case 'fixed': {
        return this.#fixed(op, position);
      }
      case 'possessive': {
        return this.#possessive(op, position);
      }
      case 'reluctant': {
        return this.#reluctant(op, position);
      }
      case 'repeat': {
        return op.greedy ? this.#greedy(op, position) : this.#lazy(op, position);
      }
      case 'sequence': {
        return this.#sequence(op.ops, position);
      }
    }
  }

  /**
   * Whether the pattern matches from a position, with the captures cleared.
   *
   * @param position - The position.
   * @returns Whether it matches.
   */
  matchAt(position: number): boolean {
    if (this.#program.backrefs) {
      this.#start = Array.from({ length: this.#program.groups }, () => 0);
      this.#end = Array.from({ length: this.#program.groups }, () => 0);
    }
    return this.ends(this.#program.op, position).hasNext();
  }

  /**
   * A back-reference: the text of its group's last capture, again.
   *
   * @param group - The group.
   * @param position - Where it starts.
   * @returns The end, if the text is there.
   */
  #backref(group: number, position: number): Ends {
    const start = this.#start[group];
    const end = this.#end[group];
    /* v8 ignore next 3 -- @preserve: matchAt sizes both arrays for every group of the pattern. */
    if (start === undefined || end === undefined) {
      return NOWHERE;
    }
    const length = end - start;
    if (position + length > this.text.length) {
      return NOWHERE;
    }
    for (let index = 0; index < length; index += 1) {
      if (this.text[start + index] !== this.text[position + index]) {
        return NOWHERE;
      }
    }
    return only(position + length);
  }

  /**
   * A capturing group, which records each match of its content for back-references.
   *
   * @param op - The group.
   * @param position - Where it starts.
   * @returns Its content's ends.
   */
  #capture(op: Extract<Op, { kind: 'capture' }>, position: number): Ends {
    const record = this.#program.backrefs;
    if (record) {
      this.#start[op.group] = position;
    }
    const base = this.ends(op.child, position);
    return {
      hasNext: () => base.hasNext(),
      next: () => {
        const end = base.next();
        if (record) {
          this.#start[op.group] = position;
          this.#end[op.group] = end;
        }
        return end;
      },
    };
  }

  /**
   * A choice: each branch's ends in turn, the captures past the position cleared before each.
   *
   * @param branches - The branches.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #choice(branches: readonly Op[], position: number): Ends {
    let index = 0;
    let current = NOWHERE;
    return {
      hasNext: () => {
        for (;;) {
          if (current.hasNext()) {
            return true;
          }
          current = NOWHERE;
          const branch = branches[index];
          if (branch === undefined) {
            return false;
          }
          index += 1;
          this.clear(position);
          current = this.ends(branch, position);
        }
      },
      next: () => current.next(),
    };
  }

  /**
   * Whether a repeat has matched the empty string at a position before in this search, which it
   * then notes.
   *
   * @param op - The repeat.
   * @param position - The position.
   * @returns `true` when it has.
   */
  #duplicate(op: Op, position: number): boolean {
    let seen = this.#empties.get(op);
    if (seen === undefined) {
      seen = new Set();
      this.#empties.set(op, seen);
    }
    const duplicate = seen.has(position);
    seen.add(position);
    return duplicate;
  }

  /**
   * A greedy repeat of one length: as many as it can, then one fewer each time back to the
   * least. Of length zero, the one position, offered again and again, as Saxon offers it.
   *
   * @param op - The repeat.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #fixed(op: Fixed, position: number): Ends {
    const { length, max, min } = op;
    let guard = this.text.length;
    if (max < MANY) {
      guard = Math.min(guard, (position + Math.imul(length, max)) | 0);
    }
    if (position >= guard && min > 0) {
      return NOWHERE;
    }
    let reached = position;
    let count = 0;
    while (reached <= guard) {
      const ends = this.ends(op.op, reached);
      if (!ends.hasNext()) {
        break;
      }
      ends.next();
      count += 1;
      reached += length;
      // Saxon repeats a match of length zero until it reaches the most allowed.
      if (count === max || length === 0) {
        count = length === 0 ? max : count;
        break;
      }
    }
    if (count < min) {
      return NOWHERE;
    }
    const least = (position + Math.imul(length, min)) | 0;
    return {
      hasNext: () => reached >= least,
      next: () => {
        const end = reached;
        reached -= length;
        return end;
      },
    };
  }

  /**
   * A greedy repeat of what has no one length: each repetition's first match as often as it can,
   * then backtracking from the last, as Saxon does; none first noted, where the repeat allows
   * none and has not matched the empty string at the position before.
   *
   * @param op - The repeat.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #greedy(op: Extract<Op, { kind: 'repeat' }>, position: number): Ends {
    const stack: { ends: Ends; reached: number }[] = [];
    const bound = Math.min(op.max, this.text.length - position + 1);
    if (op.min === 0 && !this.#duplicate(op, position)) {
      stack.push({ ends: only(position), reached: position });
    }
    let reached = position;
    for (let index = 0; index < bound; index += 1) {
      const ends = this.ends(op.op, reached);
      if (ends.hasNext()) {
        reached = ends.next();
        stack.push({ ends, reached });
      } else if (stack.length === 0) {
        return NOWHERE;
      } else {
        break;
      }
    }
    const advance = (): void => {
      const last = top(stack);
      if (last.ends.hasNext()) {
        last.reached = last.ends.next();
        let end = last.reached;
        while (stack.length < bound) {
          const ends = this.ends(op.op, end);
          if (!ends.hasNext()) {
            break;
          }
          end = ends.next();
          stack.push({ ends, reached: end });
        }
      } else {
        stack.pop();
      }
    };
    let primed = true;
    return progressing(
      {
        hasNext: () => {
          if (!primed || stack.length < op.min) {
            while (stack.length > 0) {
              advance();
              if (stack.length >= op.min) {
                break;
              }
            }
          }
          return stack.length > 0;
        },
        next: () => {
          primed = false;
          return top(stack).reached;
        },
      },
      loopingDepth(op),
    );
  }

  /**
   * A reluctant repeat of what has no one length, as Saxon has it: one more repetition, its first
   * match, each time, and none only when a first repetition cannot be had.
   *
   * @param op - The repeat.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #lazy(op: Extract<Op, { kind: 'repeat' }>, position: number): Ends {
    let reached = position;
    let count = 0;
    const advance = (): void => {
      const ends = this.ends(op.op, reached);
      if (ends.hasNext()) {
        reached = ends.next();
        count += 1;
        if (count > op.max) {
          reached = -1;
        }
      } else if (op.min === 0 && count === 0) {
        count += 1;
      } else {
        reached = -1;
      }
    };
    return progressing(
      {
        hasNext: () => {
          do {
            advance();
          } while (count < op.min && reached >= 0);
          return reached >= 0;
        },
        next: () => reached,
      },
      loopingDepth(op),
    );
  }

  /**
   * A repeat that takes all it can and gives nothing back.
   *
   * @param op - The repeat.
   * @param position - Where it starts.
   * @returns The one end, if it repeats often enough.
   */
  #possessive(op: Extract<Op, { kind: 'possessive' }>, position: number): Ends {
    let reached = position;
    let count = 0;
    while (count < op.max && reached <= this.text.length) {
      const ends = this.ends(op.op, reached);
      if (!ends.hasNext()) {
        break;
      }
      count += 1;
      reached = ends.next();
    }
    return count < op.min ? NOWHERE : only(reached);
  }

  /**
   * A reluctant repeat of one length: the least, then one more each time.
   *
   * @param op - The repeat.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #reluctant(op: Fixed, position: number): Ends {
    let reached = position;
    let count = 0;
    let started = false;
    return {
      hasNext: () => {
        if (!started) {
          started = true;
          while (count < op.min) {
            const ends = this.ends(op.op, reached);
            if (!ends.hasNext()) {
              return false;
            }
            reached = ends.next();
            count += 1;
          }
          return true;
        }
        if (count < op.max) {
          this.clear(reached);
          const ends = this.ends(op.op, reached);
          if (ends.hasNext()) {
            reached = ends.next();
            count += 1;
            return true;
          }
        }
        return false;
      },
      next: () => reached,
    };
  }

  /**
   * A sequence, backtracking through its operations' ends as Saxon does, up to Saxon's
   * backtracking limit.
   *
   * @param ops - The operations.
   * @param position - Where it starts.
   * @returns The ends.
   */
  #sequence(ops: readonly [Op, ...Op[]], position: number): Ends {
    const stack: Ends[] = [];
    let end = -1;
    const advance = (): number => {
      let pops = 0;
      while (stack.length > 0) {
        let last = top(stack);
        while (last.hasNext()) {
          const reached = last.next();
          this.clear(reached);
          const next = ops[stack.length];
          if (next === undefined) {
            return reached;
          }
          last = this.ends(next, reached);
          stack.push(last);
        }
        stack.pop();
        if (pops > BACKTRACKING_LIMIT) {
          throw new XPathDynamicError('XXXX9999', 'Regex backtracking limit exceeded.');
        }
        pops += 1;
      }
      return -1;
    };
    let primed = false;
    return {
      hasNext: () => {
        if (!primed) {
          stack.push(this.ends(ops[0], position));
          primed = true;
        }
        end = advance();
        return end >= 0;
      },
      next: () => end,
    };
  }
}

/**
 * A repeat's ends, stopped as Saxon stops them when they stay at one position too often: more
 * often than half of (position + 2) to the power of how deeply repeats nest.
 *
 * @param base - The ends.
 * @param depth - How deeply repeats nest in the repeat.
 * @returns The ends.
 */
function progressing(base: Ends, depth: number): Ends {
  let repeats = 0;
  let current = -1;
  let tries = 10;
  return {
    hasNext: () => repeats <= tries && base.hasNext(),
    next: () => {
      const end = base.next();
      if (end === current) {
        repeats += 1;
      } else {
        repeats = 0;
        current = end;
        tries = Math.trunc(Math.min(MANY, (current + 2) ** Math.max(depth, 1) / 2));
      }
      return end;
    },
  };
}
