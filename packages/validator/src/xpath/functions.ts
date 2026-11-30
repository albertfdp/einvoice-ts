/**
 * The function library of the subset: XPath 1.0's core functions (all but `id()`), XSLT's
 * `current()` and `format-number()`, the XPath 2.0 functions the OIOUBL 2.1 Schematron calls
 * (`xs:decimal()`, `xs:double()`, `xs:int()`, `exists()`, `abs()`, `matches()` and
 * `ends-with()`), and those the CEN Schematron adds: `upper-case()` and `xs:date()`.
 *
 * Arguments are converted the XPath 2.0 way, without XPath 1.0 compatibility: a string parameter
 * accepts a string or an untyped value and rejects a number (`XPTY0004`), a numeric parameter
 * casts an untyped value to `xs:double` (`FORG0001` when it is not a number).
 */
import type { UblNode } from '../../../core/src/tree';
import type { AtomicValue, Item, NumericValue, Sequence } from './values';

import { XPathDynamicError } from './errors';
import { formatNumber, parsePicture } from './format-number';
import { arithmetic, numericFunction } from './operators';
import { xpathRegex } from './regex';
import {
  atomize,
  atomizeOne,
  boolean,
  effectiveBooleanValue,
  integer,
  isNode,
  isNumeric,
  isStringLike,
  nodeStringValue,
  parseDouble,
  string,
  stringOf,
  toDate,
  toDecimal,
  toDouble,
  toInteger,
} from './values';

/** The namespace of XPath's functions, the default for an unprefixed function name. */
export const FN_NAMESPACE = 'http://www.w3.org/2005/xpath-functions';

/** The namespace of XML Schema, whose type names are the constructor functions. */
export const XS_NAMESPACE = 'http://www.w3.org/2001/XMLSchema';

/** The namespace the `xml` prefix is bound to, in every expression. */
export const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';

/**
 * What a function sees of the dynamic context.
 *
 * @example
 * ```ts
 * const focus: FunctionContext = { current: tree.root, item: tree.root, position: 1, size: 1 };
 * ```
 */
export interface FunctionContext {
  /** XSLT's current item, which `current()` returns. */
  readonly current: Item;
  /** The context item. */
  readonly item: Item;
  /** The context position. */
  readonly position: number;
  /** The context size. */
  readonly size: number;
}

/**
 * A function of the library.
 *
 * @example
 * ```ts
 * FUNCTIONS.get(`Q{${FN_NAMESPACE}}count`)?.call([[tree.root]], focus); // [xs:integer 1]
 * ```
 */
export interface XPathFunction {
  /** The lowest and highest number of arguments it takes. */
  readonly arity: readonly [number, number];
  /** Calls the function with its evaluated arguments. */
  readonly call: (args: readonly Sequence[], context: FunctionContext) => Sequence;
  /** The name it is written with, for messages. */
  readonly name: string;
  /**
   * How much of its argument the function reads, when not all of it: `first`, its first item
   * (`exists()`); `boolean`, its effective boolean value (`boolean()`, `not()`). The evaluator
   * then evaluates no more, and passes that item, or that boolean as an `xs:boolean`.
   */
  readonly reads?: 'boolean' | 'first';
}

/** Parsed pictures of `format-number()`, by picture string. */
const pictures = new Map<string, ReturnType<typeof parsePicture>>();

/**
 * The library, keyed by expanded name: `Q{http://www.w3.org/2005/xpath-functions}count`.
 *
 * @example
 * ```ts
 * FUNCTIONS.has(`Q{${XS_NAMESPACE}}decimal`); // true
 * ```
 */
export const FUNCTIONS: ReadonlyMap<string, XPathFunction> = new Map(
  [
    fn('abs', 1, 1, (args) => numeric(argument(args, 0), 'abs')),
    fn('boolean', 1, 1, (args) => [boolean(effectiveBooleanValue(argument(args, 0)))], 'boolean'),
    fn('ceiling', 1, 1, (args) => numeric(argument(args, 0), 'ceiling')),
    fn('concat', 2, Infinity, (args) => [
      string(args.map((arg) => optionalString(arg, 'concat()', true)).join('')),
    ]),
    fn('contains', 2, 2, (args) => [
      boolean(
        stringArgument(args, 0, 'contains()').includes(stringArgument(args, 1, 'contains()')),
      ),
    ]),
    fn('count', 1, 1, (args) => [integer(argument(args, 0).length)]),
    fn('current', 0, 0, (_args, context) => [context.current]),
    fn('ends-with', 2, 2, (args) => [
      boolean(
        stringArgument(args, 0, 'ends-with()').endsWith(stringArgument(args, 1, 'ends-with()')),
      ),
    ]),
    fn('exists', 1, 1, (args) => [boolean(argument(args, 0).length > 0)], 'first'),
    fn('false', 0, 0, () => [boolean(false)]),
    fn('floor', 1, 1, (args) => numeric(argument(args, 0), 'floor')),
    fn('format-number', 2, 2, (args) => {
      const text = requiredString(argument(args, 1), 'format-number()');
      let parsed = pictures.get(text);
      if (parsed === undefined) {
        parsed = parsePicture(text);
        pictures.set(text, parsed);
      }
      return [string(formatNumber(numericArgument(argument(args, 0), 'format-number()'), parsed))];
    }),
    fn('lang', 1, 1, (args, context) => {
      const wanted = stringArgument(args, 0, 'lang()').toLowerCase();
      let node: UblNode | undefined = contextNode(context, 'lang()');
      while (node !== undefined) {
        const attribute =
          node.kind === 'element'
            ? node.attributes.find((a) => a.namespace === XML_NAMESPACE && a.local === 'lang')
            : undefined;
        if (attribute !== undefined) {
          const actual = attribute.value.toLowerCase();
          return [boolean(actual === wanted || actual.startsWith(`${wanted}-`))];
        }
        node = node.parent;
      }
      return [boolean(false)];
    }),
    fn('last', 0, 0, (_args, context) => [integer(context.size)]),
    fn('local-name', 0, 1, (args, context) => {
      const node = nodeArgument(args, context, 'local-name()');
      return [string(node === undefined ? '' : nodeName(node, 'local'))];
    }),
    fn('matches', 2, 2, (args) => [
      boolean(
        xpathRegex(requiredString(argument(args, 1), 'matches()')).test(
          stringArgument(args, 0, 'matches()'),
        ),
      ),
    ]),
    fn('name', 0, 1, (args, context) => {
      const node = nodeArgument(args, context, 'name()');
      return [string(node === undefined ? '' : nodeName(node, 'name'))];
    }),
    fn('namespace-uri', 0, 1, (args, context) => {
      const node = nodeArgument(args, context, 'namespace-uri()');
      return [
        {
          type: 'xs:anyURI',
          value: node?.kind === 'element' || node?.kind === 'attribute' ? node.namespace : '',
        },
      ];
    }),
    fn('normalize-space', 0, 1, (args, context) => [
      string(
        stringArgumentOrContext(args, context, 'normalize-space()')
          .replaceAll(/[\t\n\r ]+/gu, ' ')
          .replace(/^ | $/gu, ''),
      ),
    ]),
    fn('not', 1, 1, (args) => [boolean(!effectiveBooleanValue(argument(args, 0)))], 'boolean'),
    fn('number', 0, 1, (args, context) => {
      const value = atomizeOne(args.length === 0 ? [context.item] : argument(args, 0), 'number()');
      return [{ type: 'xs:double', value: value === undefined ? Number.NaN : toNumber(value) }];
    }),
    fn('position', 0, 0, (_args, context) => [integer(context.position)]),
    fn('round', 1, 1, (args) => numeric(argument(args, 0), 'round')),
    fn('starts-with', 2, 2, (args) => [
      boolean(
        stringArgument(args, 0, 'starts-with()').startsWith(
          stringArgument(args, 1, 'starts-with()'),
        ),
      ),
    ]),
    fn('string', 0, 1, (args, context) => {
      const value = args.length === 0 ? [context.item] : argument(args, 0);
      const [item, extra] = value;
      if (extra !== undefined) {
        throw tooMany('string()', value.length);
      }
      return [string(item === undefined ? '' : itemString(item))];
    }),
    fn('string-length', 0, 1, (args, context) => [
      integer(Array.from(stringArgumentOrContext(args, context, 'string-length()')).length),
    ]),
    fn('substring', 2, 3, (args) => {
      const chars = Array.from(stringArgument(args, 0, 'substring()'));
      const from = Math.round(requiredDouble(argument(args, 1), 'substring()'));
      const to =
        args.length === 2
          ? Infinity
          : from + Math.round(requiredDouble(argument(args, 2), 'substring()'));
      return [string(chars.filter((_char, index) => index + 1 >= from && index + 1 < to).join(''))];
    }),
    fn('substring-after', 2, 2, (args) => {
      const text = stringArgument(args, 0, 'substring-after()');
      const separator = stringArgument(args, 1, 'substring-after()');
      const index = text.indexOf(separator);
      return [string(index === -1 ? '' : text.slice(index + separator.length))];
    }),
    fn('substring-before', 2, 2, (args) => {
      const text = stringArgument(args, 0, 'substring-before()');
      const index = text.indexOf(stringArgument(args, 1, 'substring-before()'));
      return [string(index === -1 ? '' : text.slice(0, index))];
    }),
    fn('sum', 1, 1, (args) => {
      const values = atomize(argument(args, 0));
      let total: AtomicValue = integer(0);
      for (const [index, item] of values.entries()) {
        if (!isNumeric(item) && item.type !== 'xs:untypedAtomic') {
          throw new XPathDynamicError(
            'FORG0006',
            `sum() cannot add ${item.type} ${JSON.stringify(stringOf(item))}.`,
          );
        }
        const addend: AtomicValue =
          item.type === 'xs:untypedAtomic' ? { type: 'xs:double', value: toDouble(item) } : item;
        total = index === 0 ? addend : arithmetic('+', total, addend);
      }
      return [total];
    }),
    fn('translate', 3, 3, (args) => {
      const map = Array.from(stringArgument(args, 1, 'translate()'));
      const replacements = Array.from(stringArgument(args, 2, 'translate()'));
      return [
        string(
          Array.from(stringArgument(args, 0, 'translate()'))
            .map((char) => {
              const index = map.indexOf(char);
              return index === -1 ? char : (replacements[index] ?? '');
            })
            .join(''),
        ),
      ];
    }),
    fn('true', 0, 0, () => [boolean(true)]),
    // Unicode's full case mapping, as Java's toUpperCase() applies it: 'ß' becomes 'SS'.
    fn('upper-case', 1, 1, (args) => [
      string(stringArgument(args, 0, 'upper-case()').toUpperCase()),
    ]),
    constructor('date', (value) => ({ type: 'xs:date', value: toDate(value) })),
    constructor('decimal', (value) => ({ type: 'xs:decimal', value: toDecimal(value) })),
    constructor('double', (value) => ({ type: 'xs:double', value: toDouble(value) })),
    constructor('int', (value) => ({ type: 'xs:int', value: toInteger(value, 'xs:int') })),
  ].map((entry) => [entry.key, entry.fn]),
);

/**
 * An argument of a call. The compiler checks the number of arguments, so it is there.
 *
 * @param args - The arguments.
 * @param index - Its position, from 0.
 * @returns The argument's value.
 */
function argument(args: readonly Sequence[], index: number): Sequence {
  const value = args[index];
  /* v8 ignore next 3 -- @preserve: compileXPath rejects a call with too few arguments. */
  if (value === undefined) {
    throw new RangeError(`Missing argument ${String(index + 1)}.`);
  }
  return value;
}

/**
 * An `xs:string?` argument of a call.
 *
 * @param args - The arguments.
 * @param index - Its position, from 0.
 * @param what - The function, for error messages.
 * @returns The string; the empty string for the empty sequence.
 */
function stringArgument(args: readonly Sequence[], index: number, what: string): string {
  return optionalString(argument(args, index), what);
}

/**
 * A function of the `fn` namespace.
 *
 * @param name - Its local name.
 * @param min - The fewest arguments it takes.
 * @param max - The most arguments it takes.
 * @param call - Its implementation.
 * @param reads - How much of its argument it reads, when not all of it.
 * @returns The library entry.
 */
function fn(
  name: string,
  min: number,
  max: number,
  call: XPathFunction['call'],
  reads?: XPathFunction['reads'],
): { fn: XPathFunction; key: string } {
  return {
    fn:
      reads === undefined
        ? { arity: [min, max], call, name }
        : { arity: [min, max], call, name, reads },
    key: `Q{${FN_NAMESPACE}}${name}`,
  };
}

/**
 * A constructor function of an XML Schema type, which casts its argument (the empty sequence to
 * the empty sequence).
 *
 * @param type - The local name of the type.
 * @param cast - The cast.
 * @returns The library entry.
 */
function constructor(
  type: string,
  cast: (value: AtomicValue) => AtomicValue,
): { fn: XPathFunction; key: string } {
  const name = `xs:${type}`;
  return {
    fn: {
      arity: [1, 1],
      call: (args) => {
        const atomic = atomizeOne(argument(args, 0), `${name}()`);
        return atomic === undefined ? [] : [cast(atomic)];
      },
      name,
    },
    key: `Q{${XS_NAMESPACE}}${type}`,
  };
}

/**
 * Applies `abs()`, `ceiling()`, `floor()` or `round()`.
 *
 * @param value - The argument.
 * @param name - The function.
 * @returns The result, or the empty sequence for the empty sequence.
 */
function numeric(value: Sequence, name: 'abs' | 'ceiling' | 'floor' | 'round'): Sequence {
  const number = numericArgument(value, `${name}()`);
  return number === undefined ? [] : [numericFunction(name, number)];
}

/**
 * A numeric argument: an untyped value is cast to `xs:double`.
 *
 * @param value - The argument.
 * @param what - The function, for error messages.
 * @returns The number, or `undefined` for the empty sequence.
 * @throws {XPathDynamicError} `FORG0001` when an untyped value is not a number, `XPTY0004` for a
 *   string, a boolean or several items.
 */
function numericArgument(value: Sequence, what: string): NumericValue | undefined {
  const atomic = atomizeOne(value, what);
  if (atomic === undefined || isNumeric(atomic)) {
    return atomic;
  }
  if (atomic.type === 'xs:untypedAtomic') {
    return { type: 'xs:double', value: toDouble(atomic) };
  }
  throw new XPathDynamicError(
    'XPTY0004',
    `${what} takes a number, not ${atomic.type} ${JSON.stringify(atomic.value)}.`,
  );
}

/**
 * A required `xs:double` argument, as `substring()` takes its positions.
 *
 * @param value - The argument.
 * @param what - The function, for error messages.
 * @returns The double.
 * @throws {XPathDynamicError} `XPTY0004` for the empty sequence, a string, a boolean or several
 *   items; `FORG0001` when an untyped value is not a number.
 */
function requiredDouble(value: Sequence, what: string): number {
  const number = numericArgument(value, what);
  if (number === undefined) {
    throw new XPathDynamicError('XPTY0004', `${what} takes a number, not the empty sequence.`);
  }
  return toDouble(number);
}

/**
 * An `xs:string?` argument: the empty sequence is the empty string.
 *
 * @param value - The argument.
 * @param what - The function, for error messages.
 * @param anyAtomic - Whether any atomic value is accepted and converted, as `concat()` does.
 * @returns The string.
 * @throws {XPathDynamicError} `XPTY0004` for several items, or a number or boolean where only a
 *   string is accepted.
 */
function optionalString(value: Sequence, what: string, anyAtomic = false): string {
  const atomic = atomizeOne(value, what);
  if (atomic === undefined) {
    return '';
  }
  if (anyAtomic || isStringLike(atomic) || atomic.type === 'xs:untypedAtomic') {
    return stringOf(atomic);
  }
  throw new XPathDynamicError(
    'XPTY0004',
    `${what} takes a string, not ${atomic.type} ${JSON.stringify(stringOf(atomic))}.`,
  );
}

/**
 * An `xs:string` argument, which may not be the empty sequence.
 *
 * @param value - The argument.
 * @param what - The function, for error messages.
 * @returns The string.
 * @throws {XPathDynamicError} `XPTY0004` for the empty sequence, several items, or a number or
 *   boolean.
 */
function requiredString(value: Sequence, what: string): string {
  if (value.length === 0) {
    throw new XPathDynamicError('XPTY0004', `${what} takes a string, not the empty sequence.`);
  }
  return optionalString(value, what);
}

/**
 * The string a one-argument string function reads: its argument, or the string value of the
 * context item when it has none.
 *
 * @param args - The arguments.
 * @param context - The dynamic context.
 * @param what - The function, for error messages.
 * @returns The string.
 */
function stringArgumentOrContext(
  args: readonly Sequence[],
  context: FunctionContext,
  what: string,
): string {
  return args.length === 0 ? itemString(context.item) : optionalString(argument(args, 0), what);
}

/**
 * The node a name function reads: its argument, or the context item when it has none.
 *
 * @param args - The arguments.
 * @param context - The dynamic context.
 * @param what - The function, for error messages.
 * @returns The node, or `undefined` for the empty sequence.
 * @throws {XPathDynamicError} `XPTY0004` for an atomic value or several nodes.
 */
function nodeArgument(
  args: readonly Sequence[],
  context: FunctionContext,
  what: string,
): UblNode | undefined {
  if (args.length === 0) {
    return contextNode(context, what);
  }
  const value = argument(args, 0);
  const [item, extra] = value;
  if (extra !== undefined) {
    throw tooMany(what, value.length);
  }
  if (item !== undefined && !isNode(item)) {
    throw new XPathDynamicError('XPTY0004', `${what} takes a node, not ${item.type}.`);
  }
  return item;
}

/**
 * The context item as a node.
 *
 * @param context - The dynamic context.
 * @param what - The function, for error messages.
 * @returns The context node.
 * @throws {XPathDynamicError} `XPTY0004` when the context item is atomic.
 */
function contextNode(context: FunctionContext, what: string): UblNode {
  if (!isNode(context.item)) {
    throw new XPathDynamicError(
      'XPTY0004',
      `${what} needs a context node, not ${context.item.type}.`,
    );
  }
  return context.item;
}

/**
 * The name or local name of a node, as `name()` and `local-name()` return it.
 *
 * @param node - The node.
 * @param part - Which name.
 * @returns The name; a processing instruction's target; the empty string for other nodes.
 */
function nodeName(node: UblNode, part: 'local' | 'name'): string {
  if (node.kind === 'element' || node.kind === 'attribute') {
    return node[part];
  }
  return node.kind === 'processing-instruction' ? node.name : '';
}

/**
 * The string of an item: a node's string value, an atomic value's canonical string.
 *
 * @param item - The item.
 * @returns The string.
 */
function itemString(item: Item): string {
  return isNode(item) ? nodeStringValue(item) : stringOf(item);
}

/**
 * The number `number()` reads from an atomic value: NaN when a string is not a number, and for a
 * date, which does not cast to a number.
 *
 * @param value - The value.
 * @returns The double.
 */
function toNumber(value: AtomicValue): number {
  if (isStringLike(value) || value.type === 'xs:untypedAtomic') {
    return parseDouble(value.value) ?? Number.NaN;
  }
  return value.type === 'xs:date' ? Number.NaN : toDouble(value);
}

/**
 * The error of a function given several items where it takes one.
 *
 * @param what - The function.
 * @param count - How many items it got.
 * @returns An `XPTY0004` error.
 */
function tooMany(what: string, count: number): XPathDynamicError {
  return new XPathDynamicError(
    'XPTY0004',
    `${what} takes at most one item, not a sequence of ${String(count)}.`,
  );
}
