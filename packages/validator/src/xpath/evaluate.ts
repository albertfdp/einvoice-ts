/**
 * Evaluating a compiled expression over the tree, with the semantics Saxon gives an untyped
 * document: paths in document order, positional and boolean predicates, `and` and `or` from left
 * to right, `some` and `every` over their bindings in order, and dynamic errors (`FORG0001` for a
 * cast that fails, `XPTY0004` for a type error) returned as typed results rather than thrown.
 *
 * Items are evaluated as Saxon pulls them: a test, `exists()`, a predicate, `[1]`, a general
 * comparison or a quantifier stops at the item that decides it, so an error in a later item is
 * never raised, where Saxon does not raise it either.
 *
 * A date without a timezone is in UTC, where Saxon takes the machine's timezone: the evaluator's
 * answer is the one Saxon gives on a machine in UTC.
 *
 * The tree is the document without its document type declaration, so a document with an internal
 * DTD subset is outside what the evaluator models: Saxon applies the subset's attribute defaults,
 * which the tree does not have.
 */
import type { UblDocumentNode, UblElement, UblNode } from '../../../core/src/tree';
import type { EqualityJoin, PathPlan, PlannedStep, SiblingComparison } from './analysis';
import type { ComparisonOperator } from './operators';
import type { Expr, Step } from './syntax';
import type { AtomicValue, Item, Sequence } from './values';

import {
  atMostOne,
  isEmptySequence,
  isNumericType,
  isOrdered,
  isPositional,
  keepsNothing,
  mergedUnion,
  pathPlan,
  positionAt,
  positionLimit,
  readsOuterFocus,
  readsSize,
  siblingComparison,
  valueKind,
} from './analysis';
import { documentOrder, isReverseAxis, matchesNodeTest, rootOf, selectNodes } from './axes';
import { XPathDynamicError } from './errors';
import {
  arithmetic,
  arithmeticOperand,
  extremeOf,
  generalComparison,
  negate,
  valueComparison,
} from './operators';
import {
  atomize,
  atomizeOne,
  boolean,
  effectiveBooleanValue,
  isNode,
  isNumeric,
  stringOf,
  toDouble,
} from './values';

/**
 * The result of an evaluation: a value, or the dynamic error it raised.
 *
 * @example
 * ```ts
 * const result: XPathResult<boolean> = evaluateBoolean(expr, { item: tree.document });
 * if (!result.ok) console.error(result.error.code);
 * ```
 */
export type XPathResult<T> =
  | { readonly error: XPathDynamicError; readonly ok: false }
  | { readonly ok: true; readonly value: T };

/**
 * What an expression is evaluated against.
 *
 * @example
 * ```ts
 * const context: XPathContext = { item: tree.root, variable: (name) => globals.get(name) };
 * ```
 */
export interface XPathContext {
  /** XSLT's current item, which `current()` returns; the context item when absent. */
  readonly current?: Item;
  /** The context item. */
  readonly item: Item;
  /**
   * Looks a variable up by name (as written, without `$`): its value, or the error evaluating it
   * raised, or `undefined` when there is no such variable (`XPST0008`).
   */
  readonly variable?: (name: string) => undefined | XPathResult<Sequence>;
}

/** The focus and environment an expression is evaluated in. */
interface Focus {
  /** XSLT's current item. */
  readonly current: Item;
  /** The context item. */
  readonly item: Item;
  /** The context position. */
  readonly position: number;
  /** The context size. */
  readonly size: number;
  /** The variable lookup. */
  readonly variable: XPathContext['variable'];
}

/**
 * Evaluates an expression to a sequence.
 *
 * @param expr - The compiled expression.
 * @param context - The context item, `current()` and the variables.
 * @returns The sequence, or the dynamic error the evaluation raised.
 * @example
 * ```ts
 * evaluateXPath(compileXPath('cbc:ID', namespaces), { item: tree.root });
 * ```
 */
export function evaluateXPath(expr: Expr, context: XPathContext): XPathResult<Sequence> {
  return attempt(() => evaluate(expr, focusOf(context)));
}

/**
 * Evaluates an expression to its effective boolean value, as `xsl:if` and `xsl:when` test it.
 *
 * @param expr - The compiled expression.
 * @param context - The context item, `current()` and the variables.
 * @returns The boolean, or the dynamic error the evaluation raised (`FORG0006` for a sequence of
 *   several atomic values).
 * @example
 * ```ts
 * evaluateBoolean(compileXPath('count(cbc:Note) = 0', namespaces), { item: tree.root });
 * ```
 */
export function evaluateBoolean(expr: Expr, context: XPathContext): XPathResult<boolean> {
  return attempt(() => booleanValue(expr, focusOf(context)));
}

/**
 * Runs an evaluation, turning a dynamic error into a result.
 *
 * @param run - The evaluation.
 * @returns Its value or its dynamic error.
 */
function attempt<T>(run: () => T): XPathResult<T> {
  try {
    return { ok: true, value: run() };
  } catch (error) {
    /* v8 ignore next 3 -- @preserve: the evaluator throws nothing else; a bug propagates. */
    if (!(error instanceof XPathDynamicError)) {
      throw error;
    }
    return { error, ok: false };
  }
}

/**
 * The focus of a top-level evaluation.
 *
 * @param context - The caller's context.
 * @returns The focus: position and size 1.
 */
function focusOf(context: XPathContext): Focus {
  return {
    current: context.current ?? context.item,
    item: context.item,
    position: 1,
    size: 1,
    variable: context.variable,
  };
}

/**
 * Evaluates an expression in a focus, to every item of its value.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @returns Its value.
 * @throws {XPathDynamicError} When the evaluation fails.
 */
function evaluate(expr: Expr, focus: Focus): Sequence {
  switch (expr.kind) {
    case 'and':
    case 'or': {
      return [boolean(logical(expr.kind, expr.left, expr.right, focus))];
    }
    case 'arithmetic': {
      // As Saxon: the left operand checked and cast first, the right one only when it is needed.
      const left = arithmeticOperand(single(expr.left, focus, 4), expr.operator);
      if (left === undefined) {
        return [];
      }
      const right = arithmeticOperand(single(expr.right, focus, 4), expr.operator);
      return right === undefined ? [] : [arithmetic(expr.operator, left, right)];
    }
    case 'call': {
      return expr.fn.reads === 'all'
        ? remembered(expr, expr.args[0], focus, () => called(expr, focus))
        : called(expr, focus);
    }
    case 'comparison': {
      return [boolean(comparison(expr, focus))];
    }
    case 'context': {
      return [focus.item];
    }
    case 'filter':
    case 'sequence':
    case 'union': {
      return [...iterate(expr, focus)];
    }
    case 'literal': {
      return [expr.value];
    }
    case 'negate': {
      const operand = atomizeOne(single(expr.operand, focus, 4), `Unary ${expr.minus ? '-' : '+'}`);
      return operand === undefined ? [] : [negate(operand, expr.minus)];
    }
    case 'path': {
      // Read whole, so the nodes a step keeps from one node (see {@link axisStep}) are returned
      // as they are, not copied.
      const items = pathItems(expr.start, expr.steps, focus, false);
      return isSequence(items) ? items : [...items];
    }
    case 'quantified': {
      return [boolean(quantified(expr, 0, focus))];
    }
    case 'value-comparison': {
      // As in Saxon: `()` on either side folds to the empty sequence, and an empty left operand
      // leaves the right one unevaluated.
      if (isEmptySequence(expr.left) || isEmptySequence(expr.right)) {
        return [];
      }
      const left = atomizeOne(single(expr.left, focus, 4), 'A value comparison');
      if (left === undefined) {
        return [];
      }
      const right = atomizeOne(single(expr.right, focus, 4), 'A value comparison');
      return right === undefined ? [] : [boolean(valueComparison(expr.operator, left, right))];
    }
    case 'variable': {
      const value = focus.variable?.(expr.name);
      if (value === undefined) {
        throw new XPathDynamicError('XPST0008', `The variable $${expr.name} is not declared.`);
      }
      if (!value.ok) {
        throw value.error;
      }
      return value.value;
    }
  }
}

/**
 * Calls a function with its arguments, each read as far as the function reads it.
 *
 * @param expr - The call.
 * @param focus - The focus.
 * @returns What the function returns.
 * @throws {XPathDynamicError} When an argument or the function raises an error.
 */
function called(expr: Extract<Expr, { kind: 'call' }>, focus: Focus): Sequence {
  const { reads } = expr.fn;
  const args = expr.args.map((arg): Sequence => {
    switch (reads) {
      case 'all': {
        return evaluate(arg, focus);
      }
      case 'any': {
        return single(arg, focus, 4);
      }
      case 'boolean': {
        // Saxon tests count(X) as exists(X) for boolean(), not for not().
        return [boolean(booleanValue(arg, focus, expr.fn.name === 'boolean'))];
      }
      case 'first': {
        return firstItem(arg, focus);
      }
      default: {
        return single(arg, focus);
      }
    }
  });
  try {
    return expr.fn.call(args, focus);
  } catch (error) {
    throw retyped(error, expr);
  }
}

/** The answers of each expression, by the origin of its path and the strings it reads. */
const answers = new WeakMap<Expr, WeakMap<UblNode, Map<string, XPathResult<Sequence>>>>();

/**
 * The value of an expression of at most one item that reads its focus only through one path, kept
 * for the next evaluation the path answers alike: one from the same origin (`..`, `/`) with the
 * same strings of `current()` (see {@link PathPlan}). So `sum(../cac:Line[cbc:ID =
 * current()/cbc:ID]/cbc:Amount)` from each of a thousand siblings adds the lines of an ID once. A
 * dynamic error is kept as a value is. Any other expression is evaluated afresh.
 *
 * @param expr - The expression.
 * @param path - The path it reads, when it reads one.
 * @param focus - The focus.
 * @param compute - Evaluates the expression.
 * @returns Its value.
 * @throws {XPathDynamicError} When its evaluation fails.
 */
function remembered(
  expr: Expr,
  path: Expr | undefined,
  focus: Focus,
  compute: () => Sequence,
): Sequence {
  const plan = path?.kind === 'path' ? pathPlan(path.start, path.steps) : undefined;
  const origin = plan === undefined ? undefined : originOf(plan, focus);
  if (plan?.outer === undefined || origin === undefined) {
    return compute();
  }
  let byOrigin = answers.get(expr);
  if (byOrigin === undefined) {
    byOrigin = new WeakMap();
    answers.set(expr, byOrigin);
  }
  let byStrings = byOrigin.get(origin);
  if (byStrings === undefined) {
    byStrings = new Map();
    byOrigin.set(origin, byStrings);
  }
  const strings = JSON.stringify(plan.outer.map((outer) => atomize(evaluate(outer, focus))));
  let answer = byStrings.get(strings);
  if (answer === undefined) {
    answer = attempt(compute);
    byStrings.set(strings, answer);
  }
  if (!answer.ok) {
    throw answer.error;
  }
  return answer.value;
}

/**
 * The node a path starts from when it leaves the context node at once.
 *
 * @param plan - The path's plan.
 * @param focus - The focus of the path.
 * @returns The node; `undefined` when the path does not, when there is no such node, and when the
 *   context item or `current()` is no node.
 */
function originOf(plan: PathPlan, focus: Focus): UblNode | undefined {
  if (plan.origin === undefined || !isNode(focus.item) || !isNode(focus.current)) {
    return undefined;
  }
  if (plan.origin === 'root') {
    return rootOf(focus.item);
  }
  let node: UblNode | undefined = focus.item;
  for (let up = 0; up < plan.origin; up += 1) {
    node = node?.parent;
  }
  return node;
}

/**
 * How a consumer reads nodes: in document order (`false`), or in any order and with repeats, as
 * a test, `exists()` and `not()` read them (`true`), or as an operand of a comparison, a
 * quantifier's binding or a predicate reads them (`operand`). Saxon drops the document sorts for
 * the last two, and for operands it does so before it merges unions (see {@link mergedUnion}), so
 * that an operand reads a union's left side first.
 */
type Reading = 'operand' | boolean;

/**
 * The items of an expression's value, each evaluated when its consumer pulls it, as Saxon pulls
 * them: a sequence, filter, path or union stops where its consumer stops, so an error in an item
 * after the one that decides is never raised. Any other expression is evaluated whole.
 *
 * A consumer that ignores the order and the repetition of nodes (see {@link Reading}) asks for
 * them `unordered`: paths and unions then give their nodes as they come, without the document
 * sort that would evaluate them all, as Saxon drops that sort.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @param unordered - How the consumer reads nodes.
 * @returns The items, in order.
 */
function iterate(expr: Expr, focus: Focus, unordered: Reading = false): Iterable<Item> {
  switch (expr.kind) {
    case 'filter': {
      // A predicate that selects by position needs the items in order.
      const base = deferred(expr.base, focus, !expr.predicates.some(isPositional) && unordered);
      return filtered(base, expr.predicates, focus);
    }
    case 'path': {
      return path(expr.start, expr.steps, focus, unordered);
    }
    case 'sequence': {
      return concatenated(expr.items, focus, unordered);
    }
    case 'union': {
      // Saxon reads `a | b` and `x/a | x/b` as one path, in document order, but for an operand.
      const merged = unordered === 'operand' ? undefined : mergedUnion(expr);
      if (merged !== undefined) {
        return iterate(merged, focus, unordered);
      }
      return unordered === false
        ? union(ordered(expr.left, focus), ordered(expr.right, focus))
        : concatenated([expr.left, expr.right], focus, unordered, nodes);
    }
    default: {
      return evaluate(expr, focus);
    }
  }
}

/**
 * Whether items are a sequence held whole, which a reader takes as it is.
 *
 * @param items - The items.
 * @returns `true` for an array.
 */
function isSequence(items: Iterable<Item>): items is Sequence {
  return Array.isArray(items);
}

/**
 * The error a function call raises, as Saxon reports it: `round()`, `floor()`, `ceiling()` and
 * `abs()` of one item Saxon knows is one (`bad[1]`, `.`) fail to cast an untyped value with
 * `XPTY0004`, not `FORG0001`.
 *
 * @param error - The error the call raised.
 * @param expr - The call.
 * @returns The error to raise.
 */
function retyped(error: unknown, expr: Extract<Expr, { kind: 'call' }>): unknown {
  const [arg] = expr.args;
  return error instanceof XPathDynamicError &&
    error.code === 'FORG0001' &&
    ROUNDING.has(expr.fn.name) &&
    arg !== undefined &&
    atMostOne(arg)
    ? new XPathDynamicError('XPTY0004', error.message)
    : error;
}

/** The numeric functions whose argument Saxon converts as one item when it knows it is one. */
const ROUNDING: ReadonlySet<string> = new Set(['abs', 'ceiling', 'floor', 'round']);

/**
 * The value of an operand that takes one item, read as far as Saxon's answers show it reads (the
 * conformance table's cases with an error in the second, third or fifth item): its first two
 * items, enough to reject a sequence of several (`XPTY0004`) before a later item raises an error.
 * An operand that may select nodes, other than a sequence constructor, reads up to four where its
 * value is atomized and cast or compared: an operator's operand, and the argument of a constructor
 * function, `concat()` or `number()`. An error in its third or fourth item then wins.
 *
 * @param expr - The operand.
 * @param focus - The focus.
 * @param most - How many items an operand that may select nodes reads: 2, or 4.
 * @returns Its first items, at most `most`.
 */
function single(expr: Expr, focus: Focus, most: 2 | 4 = 2): Sequence {
  const kind = valueKind(expr);
  const nodes = expr.kind !== 'sequence' && (kind === 'nodes' || kind === 'unknown');
  return take(iterate(expr, focus), nodes ? most : 2);
}

/**
 * The first items of a sequence.
 *
 * @param items - The items.
 * @param count - How many to read at most.
 * @returns The items read.
 */
function take(items: Iterable<Item>, count: number): Item[] {
  const taken: Item[] = [];
  for (const item of items) {
    taken.push(item);
    if (taken.length === count) {
      break;
    }
  }
  return taken;
}

/**
 * The items of an expression, evaluated only once the first is pulled.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @yields {Item} Its items, in order.
 */
function* deferred(expr: Expr, focus: Focus, unordered: Reading): Generator<Item> {
  yield* iterate(expr, focus, unordered);
}

/**
 * The items of several expressions, one after the other.
 *
 * @param items - The expressions.
 * @param focus - The focus.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @param check - Checks each expression's items (the union operator takes nodes only).
 * @yields {Item} Their items, in order.
 */
function* concatenated(
  items: readonly Expr[],
  focus: Focus,
  unordered: Reading,
  check: (items: Iterable<Item>) => Iterable<Item> = (all) => all,
): Generator<Item> {
  for (const item of items) {
    yield* check(iterate(item, focus, unordered));
  }
}

/**
 * The first item of an expression's value, which is all `exists()` reads.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @returns The first item, or the empty sequence.
 */
function firstItem(expr: Expr, focus: Focus): Sequence {
  return remembered(expr, expr, focus, () => take(iterate(expr, focus, true), 1));
}

/**
 * The effective boolean value of an expression, reading as few items as Saxon does: none past a
 * first node, and a second only to reject a sequence that starts with an atomic value. `count(X)`
 * is tested as `exists(X)`, as Saxon rewrites it, but as the argument of `not()`.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @param counts - Whether `count(X)` is tested as `exists(X)`.
 * @returns The boolean.
 * @throws {XPathDynamicError} `FORG0006` for several items starting with an atomic value.
 */
function booleanValue(expr: Expr, focus: Focus, counts = true): boolean {
  if (counts && expr.kind === 'call' && expr.fn.name === 'count') {
    // Saxon tests count(X) as exists(X).
    return expr.args.some((arg) => firstItem(arg, focus).length > 0);
  }
  if (expr.kind === 'path' && valueKind(expr) === 'nodes') {
    return firstItem(expr, focus).length > 0;
  }
  const items = iterate(expr, focus, true)[Symbol.iterator]();
  const first = items.next();
  if (first.done === true) {
    return false;
  }
  if (isNode(first.value)) {
    return true;
  }
  const second = items.next();
  return effectiveBooleanValue(second.done === true ? [first.value] : [first.value, second.value]);
}

/**
 * Evaluates `and` or `or` the way Saxon does: the left operand first, and the right only when the
 * left does not decide. When the left operand raises an error, the right is evaluated anyway, and
 * decides the result if it can (true for `or`, false for `and`), as XPath allows; otherwise the
 * left operand's error stands (or the right operand's, when it raises one too).
 *
 * @param operator - `and` or `or`.
 * @param left - The left operand.
 * @param right - The right operand.
 * @param focus - The focus.
 * @returns The boolean.
 * @throws {XPathDynamicError} When neither operand decides the result and one raises an error.
 */
function logical(operator: 'and' | 'or', left: Expr, right: Expr, focus: Focus): boolean {
  const decisive = operator === 'or';
  let first: boolean;
  try {
    first = booleanValue(left, focus);
  } catch (error) {
    if (error instanceof XPathDynamicError && booleanValue(right, focus) === decisive) {
      return decisive;
    }
    throw error;
  }
  return first === decisive ? decisive : booleanValue(right, focus);
}

/**
 * Evaluates a general comparison the way Saxon does, which decides what is evaluated at all:
 *
 * - `()` on either side folds the comparison to false (see {@link isEmptySequence});
 * - `<`, `<=`, `>` or `>=` between two operands that may hold several items, one of them numeric
 *   (see {@link isNumericType}), compares `min()` of one with `max()` of the other, which reads
 *   both whole (see {@link extremes});
 * - an operand known to hold at most one item (see {@link atMostOne}) is evaluated first, the
 *   left one when both are, and an empty one makes the comparison false;
 * - the other operand's values are then read one by one against it;
 * - two operands that may hold several items are read in turn, a value of each, every new value
 *   compared with the other side's values read so far.
 *
 * The first pair that compares true decides, so nothing after it is evaluated.
 *
 * @param expr - The comparison.
 * @param focus - The focus.
 * @returns Whether some pair compares true.
 * @throws {XPathDynamicError} When an operand raises an error, or a pair cannot be compared,
 *   before a pair compares true.
 */
function comparison(expr: Extract<Expr, { kind: 'comparison' }>, focus: Focus): boolean {
  const { left, operator, right } = expr;
  if (isEmptySequence(left) || isEmptySequence(right)) {
    return false;
  }
  const siblings = siblingComparison(expr);
  if (siblings !== undefined && isNode(focus.item)) {
    return siblingsCompare(siblings, operator === '=', focus.item, focus);
  }
  const holds = (a: AtomicValue, b: AtomicValue): boolean => generalComparison(operator, [a], [b]);
  if (
    operator !== '=' &&
    operator !== '!=' &&
    !atMostOne(left) &&
    !atMostOne(right) &&
    (isNumericType(left) || isNumericType(right))
  ) {
    return extremes(operator, left, right, focus);
  }
  if (atMostOne(left) || atMostOne(right)) {
    const single = atMostOne(left) ? left : right;
    const [value] = atomize(evaluate(single, focus));
    if (value === undefined) {
      return false;
    }
    const others = iterate(single === left ? right : left, focus, 'operand');
    for (const other of atomized(others)) {
      if (single === left ? holds(value, other) : holds(other, value)) {
        return true;
      }
    }
    return false;
  }
  const sides = [
    atomized(iterate(left, focus, 'operand')),
    atomized(iterate(right, focus, 'operand')),
  ] as const;
  const seen: [AtomicValue[], AtomicValue[]] = [[], []];
  const done = [false, false];
  for (;;) {
    for (const side of [0, 1] as const) {
      if (done[side] === true) {
        continue;
      }
      const next = sides[side].next();
      if (next.done === true) {
        if (done[1 - side] === true) {
          return false;
        }
        done[side] = true;
        continue;
      }
      const other = seen[side === 0 ? 1 : 0];
      if (
        other.some((value) => (side === 0 ? holds(next.value, value) : holds(value, next.value)))
      ) {
        return true;
      }
      seen[side].push(next.value);
    }
  }
}

/**
 * The values of one parent's children along a sibling side, for every child at once: where each
 * value is last (along `following-sibling`) or first (along `preceding-sibling`), and the first
 * two distinct values beyond each child.
 */
interface SiblingIndex {
  /** The position of each child among its parent's children. */
  readonly at: ReadonlyMap<UblNode, number>;
  /** Each value, by the position of its child furthest along the axis. */
  readonly furthest: ReadonlyMap<string, number>;
  /** By a child's position, a value of the children beyond it along the axis. */
  readonly one: readonly (string | undefined)[];
  /** By a child's position, a second value of the children beyond it, distinct from `one`. */
  readonly two: readonly (string | undefined)[];
}

/** The index of each sibling side, by the parent of the nodes it was evaluated from. */
const siblingIndexes = new WeakMap<SiblingComparison, WeakMap<UblNode, SiblingIndex>>();

/**
 * Evaluates `=` or `!=` of a sibling side and a side of strings (see {@link siblingComparison}),
 * whose values compare as strings without error, so that it holds when some pair is equal (`=`)
 * or differs (`!=`), whatever the order they are read in. The sibling side's values from every
 * child of the context node's parent are read once, into an index that answers for each child, so
 * comparing each of n siblings with the siblings after it reads n values, not n² / 2.
 *
 * @param plan - The comparison's sides.
 * @param equal - `true` for `=`, `false` for `!=`.
 * @param node - The context node.
 * @param focus - The focus.
 * @returns Whether the comparison holds.
 */
function siblingsCompare(
  plan: SiblingComparison,
  equal: boolean,
  node: UblNode,
  focus: Focus,
): boolean {
  const index = node.kind === 'attribute' ? undefined : siblingIndex(plan, node.parent, focus);
  const position = index?.at.get(node);
  if (index === undefined || position === undefined) {
    // An attribute or a document node has no siblings.
    return false;
  }
  const values = new Set(atomize(evaluate(plan.other, focus)).map(stringOf));
  const beyond = plan.axis === 'following-sibling' ? 1 : -1;
  if (equal) {
    return [...values].some((value) => {
      const furthest = index.furthest.get(value);
      return furthest !== undefined && (furthest - position) * beyond > 0;
    });
  }
  const one = index.one[position];
  if (one === undefined || values.size === 0) {
    return false;
  }
  return values.size > 1 || index.two[position] !== undefined || !values.has(one);
}

/**
 * The index of a sibling side over one parent's children, built on first use.
 *
 * @param plan - The sibling side.
 * @param parent - The parent; `undefined` for a document node, which has no siblings.
 * @param focus - A focus to evaluate the sibling side in, which reads only its context item.
 * @returns The index; `undefined` without a parent.
 */
function siblingIndex(
  plan: SiblingComparison,
  parent: UblDocumentNode | UblElement | undefined,
  focus: Focus,
): SiblingIndex | undefined {
  if (parent === undefined) {
    return undefined;
  }
  let byParent = siblingIndexes.get(plan);
  if (byParent === undefined) {
    byParent = new WeakMap();
    siblingIndexes.set(plan, byParent);
  }
  let index = byParent.get(parent);
  if (index !== undefined) {
    return index;
  }
  const { children } = parent;
  const following = plan.axis === 'following-sibling';
  const at = new Map<UblNode, number>();
  const furthest = new Map<string, number>();
  const one: (string | undefined)[] = [];
  const two: (string | undefined)[] = [];
  let first: string | undefined;
  let second: string | undefined;
  for (let step = 0; step < children.length; step += 1) {
    // Along following-sibling the children are read last first, so each child's entry sees the
    // children after it.
    const position = following ? children.length - 1 - step : step;
    const child = children[position] as UblNode;
    at.set(child, position);
    one[position] = first;
    two[position] = second;
    if (!matchesNodeTest(plan.test, child, plan.axis)) {
      continue;
    }
    const items =
      plan.rest === undefined ? [child] : evaluate(plan.rest, { ...focus, item: child });
    for (const value of atomize(items).map(stringOf)) {
      if (!furthest.has(value)) {
        furthest.set(value, position);
      }
      if (first === undefined) {
        first = value;
      } else if (second === undefined && value !== first) {
        second = value;
      }
    }
  }
  index = { at, furthest, one, two };
  byParent.set(parent, index);
  return index;
}

/**
 * Compares two sequences as Saxon rewrites `A < B` when it knows one of them is numeric:
 * `min(A) lt max(B)` (`max(A) gt min(B)` for `>` and `>=`). Each side is read whole, its untyped
 * values cast to doubles and its NaNs left out; an empty left side (or one of NaNs only) makes the
 * comparison false without reading the right one. The two values then compare as a value
 * comparison does, so a negative zero equals zero.
 *
 * @param operator - `<`, `<=`, `>` or `>=`.
 * @param left - The left operand.
 * @param right - The right operand.
 * @param focus - The focus.
 * @returns Whether the comparison holds.
 * @throws {XPathDynamicError} `FORG0001` when an untyped value is not a number, `FORG0006` when a
 *   side mixes values that do not compare, `XPTY0004` when the two values do not compare.
 */
function extremes(operator: ComparisonOperator, left: Expr, right: Expr, focus: Focus): boolean {
  const below = operator === '<' || operator === '<=';
  const a = extremeOf(atomized(iterate(left, focus, 'operand')), below ? 'min' : 'max');
  if (a === undefined) {
    return false;
  }
  const b = extremeOf(atomized(iterate(right, focus, 'operand')), below ? 'max' : 'min');
  return b !== undefined && valueComparison(operator, a, b);
}

/**
 * The atomic values of items, each atomized when it is pulled.
 *
 * @param items - The items.
 * @yields {AtomicValue} Their values, in order.
 */
function* atomized(items: Iterable<Item>): Generator<AtomicValue> {
  for (const item of items) {
    yield* atomize([item]);
  }
}

/**
 * Evaluates a quantified expression from one of its bindings on, the way Saxon does: each
 * binding's items in order, and the first item that decides the result (true for `some`, false
 * for `every`) stops the evaluation, so an error after it is never raised.
 *
 * @param expr - The expression.
 * @param index - The binding to iterate; past the last, the `satisfies` test is evaluated.
 * @param focus - The focus, with the earlier bindings' variables.
 * @returns Whether the quantifier holds.
 * @throws {XPathDynamicError} When a binding or the test raises an error before the result is
 *   decided.
 */
function quantified(
  expr: Extract<Expr, { kind: 'quantified' }>,
  index: number,
  focus: Focus,
): boolean {
  const binding = expr.bindings[index];
  if (binding === undefined) {
    return booleanValue(expr.satisfies, focus);
  }
  const decisive = expr.quantifier === 'some';
  const outer = focus.variable;
  for (const item of iterate(binding.sequence, focus, 'operand')) {
    const value = { ok: true, value: [item] } as const;
    const variable = (name: string): ReturnType<NonNullable<Focus['variable']>> =>
      name === binding.name ? value : outer?.(name);
    if (quantified(expr, index + 1, { ...focus, variable }) === decisive) {
      return decisive;
    }
  }
  return !decisive;
}

/**
 * Evaluates a path: its start, then each step from every item the previous step selected. A step
 * is read lazily wherever Saxon knows its nodes come in document order as they are read (see
 * {@link naturallySorted}: from one node, the steps that select atomic values, the attribute
 * steps from nodes in order, the steps within the subtree of nodes none of which contains
 * another); any other step is evaluated for every node and sorted, which reads it whole, as
 * Saxon sorts it. The steps are Saxon's (see {@link planned}).
 *
 * @param start - Where the path starts.
 * @param steps - The steps.
 * @param focus - The focus of the path expression.
 * @param unordered - Whether the consumer ignores the order of nodes: then every step whose items
 *   are known to be nodes or atomic values is read lazily, the nodes left unsorted, as Saxon drops
 *   the sorts and reversals it would otherwise make.
 * @yields {Item} The items the last step selected: nodes in document order, or atomic values in
 *   order.
 * @throws {XPathDynamicError} `XPTY0020` when the path starts from an atomic context item,
 *   `XPTY0019` when a step follows atomic values, `XPTY0018` when the last step mixes nodes and
 *   atomic values.
 */
function* path(
  start: 'context' | 'root' | Expr,
  steps: readonly Step[],
  focus: Focus,
  unordered: Reading,
): Generator<Item> {
  yield* pathItems(start, steps, focus, unordered);
}

/**
 * The items of a path, as {@link path} gives them, set up at once: an error of its start, or of a
 * step that is read whole, is raised by the call.
 *
 * @param start - Where the path starts.
 * @param steps - The steps.
 * @param focus - The focus of the path expression.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @returns The items the last step selects, as {@link path} gives them.
 * @throws {XPathDynamicError} `XPTY0020` when the path starts from an atomic context item, and
 *   the errors of a step read whole.
 */
function pathItems(
  start: 'context' | 'root' | Expr,
  steps: readonly Step[],
  focus: Focus,
  unordered: Reading,
): Iterable<Item> {
  let items: Iterable<Item>;
  if (start === 'context' || start === 'root') {
    if (!isNode(focus.item)) {
      throw new XPathDynamicError(
        'XPTY0020',
        `A path cannot start from the atomic value ${focus.item.type} as its context item.`,
      );
    }
    items = [start === 'root' ? rootOf(focus.item) : focus.item];
  } else {
    items = iterate(start, focus, unordered);
  }
  const plan = pathPlan(start, steps);
  const origin = plan.join === undefined ? undefined : originOf(plan, focus);
  let left = plan.steps;
  if (plan.join !== undefined && origin !== undefined) {
    items = joined(plan.join, origin, focus);
    left = left.slice(plan.join.next);
  }
  for (const step of left) {
    items = applyStep(step, items, focus, unordered);
  }
  return items;
}

/** The nodes a join tests from one origin, and those of each string, by the join's comparisons. */
interface JoinIndex {
  /** For each comparison, the nodes that hold each string, in document order. */
  readonly holding: readonly ReadonlyMap<string, readonly UblNode[]>[];
  /** Every node, in document order. */
  readonly nodes: readonly UblNode[];
}

/** The index of each join, by the origin of its path. */
const joinIndexes = new WeakMap<EqualityJoin, WeakMap<UblNode, JoinIndex>>();

/**
 * What a path selects up to and with the step of its join: the predicates are tested, as any
 * other step's are, on the nodes of the join's comparison that leaves the fewest, instead of on
 * every node. The nodes left out fail the first predicate whatever else it holds, so the nodes
 * kept, their order and the errors raised stay the same.
 *
 * @param join - The path's join.
 * @param origin - The node the path starts from.
 * @param focus - The focus of the path.
 * @returns The nodes selected, in document order, each tested when it is pulled: child steps from
 *   one node need no sort.
 */
function joined(join: EqualityJoin, origin: UblNode, focus: Focus): Iterable<Item> {
  const { holding, nodes } = joinIndex(join, origin, focus);
  let fewest = nodes;
  for (const [at, { outer }] of join.on.entries()) {
    const strings = new Set(atomize(evaluate(outer, focus)).map(stringOf));
    const lists = [...strings].map((value) => holding[at]?.get(value) ?? []);
    const [only = []] = lists;
    if (lists.reduce((total, list) => total + list.length, 0) < fewest.length) {
      fewest = lists.length > 1 ? documentOrder(lists.flat()) : only;
    }
  }
  return filtered(fewest, join.predicates, focus);
}

/**
 * The index of a join from one origin, built on first use.
 *
 * @param join - The path's join.
 * @param origin - The node the path starts from.
 * @param focus - A focus to evaluate the strings of each node in, which read only that node.
 * @returns The index.
 */
function joinIndex(join: EqualityJoin, origin: UblNode, focus: Focus): JoinIndex {
  let byOrigin = joinIndexes.get(join);
  if (byOrigin === undefined) {
    byOrigin = new WeakMap();
    joinIndexes.set(join, byOrigin);
  }
  let index = byOrigin.get(origin);
  if (index === undefined) {
    let nodes: readonly UblNode[] = [origin];
    for (const { axis, test } of join.path) {
      nodes = nodes.flatMap((node) => selectNodes(axis, test, node));
    }
    const holding = join.on.map(({ inner }) => {
      const byString = new Map<string, UblNode[]>();
      for (const node of nodes) {
        for (const value of new Set(
          atomize(evaluate(inner, { ...focus, item: node })).map(stringOf),
        )) {
          const same = byString.get(value);
          if (same === undefined) {
            byString.set(value, [node]);
          } else {
            same.push(node);
          }
        }
      }
      return byString;
    });
    index = { holding, nodes };
    byOrigin.set(origin, index);
  }
  return index;
}

/**
 * Applies a step to the items the previous step selected: lazily when Saxon reads it in order
 * (or the consumer ignores the order), otherwise to every item at once, with the nodes sorted.
 *
 * @param planned - The step, as the path's plan reads it.
 * @param items - What the previous step selected.
 * @param focus - The focus of the path expression, for `current()` and the variables.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @returns What the step selects.
 * @throws {XPathDynamicError} `XPTY0019` when an item is atomic, `XPTY0018` when the results mix
 *   nodes and atomic values.
 */
function applyStep(
  planned: PlannedStep,
  items: Iterable<Item>,
  focus: Focus,
  unordered: Reading,
): Iterable<Item> {
  const { shape, sorts, step } = planned;
  const lazy = !sorts || (shape.kind === 'nodes' && unordered !== false);
  const [one, more] = isSequence(items) ? items : [];
  if (step.kind === 'axis' && one !== undefined && more === undefined && isNode(one)) {
    // From one node an axis step's nodes come in axis order, each once: a sort only reads them
    // all, as Saxon does.
    const kept = axisStep(step, one, focus);
    if (unordered === false && isReverseAxis(step.axis)) {
      return [...kept].reverse();
    }
    return lazy || isSequence(kept) ? kept : [...kept];
  }
  // A step that reads last() reads every item first, to know their number.
  const input = step.kind === 'expression' && readsSize(step.expression) ? [...items] : items;
  const size = Array.isArray(input) ? input.length : Number.NaN;
  if (lazy) {
    return stepItems(step, input, size, focus, unordered);
  }
  const all = [...input];
  const results = [...stepItems(step, all, all.length, focus, false)];
  if (results.every(isNode)) {
    return documentOrder(results);
  }
  if (results.some(isNode)) {
    throw new XPathDynamicError(
      'XPTY0018',
      'The last step of a path selects both nodes and atomic values.',
    );
  }
  return results;
}

/**
 * What a step selects from each item in turn. A reverse axis gives its nodes from each item in
 * document order, as Saxon reverses them, unless the consumer ignores the order.
 *
 * @param step - The step.
 * @param items - What the previous step selected.
 * @param size - How many items there are, for `last()` in an expression step; NaN when the step
 *   does not read it.
 * @param focus - The focus of the path expression.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @yields {Item} The items the step selects from each item, in order.
 * @throws {XPathDynamicError} `XPTY0019` when an item is atomic.
 */
function* stepItems(
  step: Step,
  items: Iterable<Item>,
  size: number,
  focus: Focus,
  unordered: Reading,
): Generator<Item> {
  let position = 0;
  for (const item of items) {
    position += 1;
    if (!isNode(item)) {
      throw new XPathDynamicError(
        'XPTY0019',
        `A path step cannot follow the atomic value ${item.type}.`,
      );
    }
    if (step.kind === 'axis') {
      const kept = axisStep(step, item, focus);
      yield* !unordered && isReverseAxis(step.axis) ? [...kept].reverse() : kept;
    } else {
      yield* iterate(step.expression, { ...focus, item, position, size }, unordered);
    }
  }
}

/** An axis step. */
type AxisStep = Extract<Step, { kind: 'axis' }>;

/**
 * The items of a sequence read so far, and what reads the rest: each item is evaluated once, and
 * read again from here.
 */
interface Replay {
  /** Whether every item is read. */
  done: boolean;
  /** The error reading the next item raised, which every later reader raises again. */
  failure?: { readonly error: unknown };
  /** The items read so far, in order. */
  readonly read: Item[];
  /** What reads the next item; once it is done, it says so again to every reader. */
  readonly source: Iterator<Item>;
}

/** The nodes each axis step with predicates keeps from each node, as far as they were read. */
const replays = new WeakMap<AxisStep, WeakMap<UblNode, Replay>>();

/**
 * The nodes an axis step keeps from one node, in axis order. A step whose predicates read nothing
 * of the focus but the item they test, its position and the size (see {@link readsOuterFocus})
 * keeps the same nodes from a node wherever it is evaluated: those are kept as they are read, and
 * read again from there, so that `../cac:TaxTotal[...]` from each of a thousand siblings tests each
 * sibling once. They are still read as far as a consumer reads them, no further, so an error in a
 * later node is raised only where a consumer reads it, as it would be evaluated afresh.
 *
 * @param step - The step.
 * @param node - The node it starts from.
 * @param focus - The focus of the path, for `current()` and the variables.
 * @returns The nodes kept: the nodes themselves once every one is read.
 */
function axisStep(step: AxisStep, node: UblNode, focus: Focus): Iterable<Item> {
  if (step.predicates.length === 0) {
    return selectNodes(step.axis, step.test, node);
  }
  if (step.predicates.some(readsOuterFocus)) {
    return filtered(selectNodes(step.axis, step.test, node), step.predicates, focus);
  }
  let byNode = replays.get(step);
  if (byNode === undefined) {
    byNode = new WeakMap();
    replays.set(step, byNode);
  }
  let replay = byNode.get(node);
  if (replay === undefined) {
    const kept = filtered(selectNodes(step.axis, step.test, node), step.predicates, focus);
    replay = { done: false, read: [], source: kept[Symbol.iterator]() };
    byNode.set(node, replay);
  }
  return replay.done ? replay.read : replayed(replay);
}

/**
 * The items of a replay: those read so far, then each next one as it is pulled, kept for the
 * next reader.
 *
 * @param replay - The replay.
 * @yields {Item} The items, in order.
 * @throws {XPathDynamicError} The error reading an item raised, at that item, for every reader.
 */
function* replayed(replay: Replay): Generator<Item> {
  for (let at = 0; ; at += 1) {
    const known = replay.read[at];
    if (known !== undefined) {
      yield known;
      continue;
    }
    if (replay.failure !== undefined) {
      throw replay.failure.error;
    }
    let next: IteratorResult<Item>;
    try {
      next = replay.source.next();
    } catch (error) {
      replay.failure = { error };
      throw error;
    }
    if (next.done === true) {
      replay.done = true;
      return;
    }
    replay.read.push(next.value);
    yield next.value;
  }
}

/**
 * Filters items by predicates, one predicate after the other and each item when it is pulled. A
 * predicate that reads `last()` reads every item first. A predicate that keeps one position (a
 * number, `position() = 2`) keeps that item and reads no further, one that keeps the positions up
 * to one (`position() < 3`) reads no further than that, and one that keeps nothing by its form
 * (`false()`, `0`) reads nothing, as Saxon rewrites them.
 *
 * @param items - The items, in the order positions count.
 * @param predicates - The predicates.
 * @param focus - The outer focus, for `current()` and the variables.
 * @returns The items kept, in order.
 */
function filtered(
  items: Iterable<Item>,
  predicates: readonly Expr[],
  focus: Focus,
): Iterable<Item> {
  if (predicates.some(keepsNothing)) {
    return [];
  }
  return predicates.reduce((kept, predicate) => filter(kept, predicate, focus), items);
}

/**
 * Filters items by one predicate: a number keeps the item at that position, anything else keeps
 * the items whose predicate has a true effective boolean value.
 *
 * @param items - The items, in the order positions count.
 * @param predicate - The predicate.
 * @param focus - The outer focus, for `current()` and the variables.
 * @yields {Item} The items kept, in order.
 */
function* filter(items: Iterable<Item>, predicate: Expr, focus: Focus): Generator<Item> {
  const at = positionAt(predicate);
  const last = at ?? positionLimit(predicate);
  if (last !== undefined && last < 1) {
    return;
  }
  const all = readsSize(predicate) ? [...items] : undefined;
  const size = all?.length ?? Number.NaN;
  let position = 0;
  for (const item of all ?? items) {
    position += 1;
    if (at === undefined ? holds(predicate, { ...focus, item, position, size }) : position === at) {
      yield item;
    }
    if (position === last) {
      return;
    }
  }
}

/**
 * Whether a predicate keeps its context item: a single number when it equals the position, any
 * other value by its effective boolean value, reading as few items as Saxon does.
 *
 * @param predicate - The predicate.
 * @param focus - The focus of the item it tests.
 * @returns Whether the item is kept.
 * @throws {XPathDynamicError} `FORG0006` for several items starting with an atomic value.
 */
function holds(predicate: Expr, focus: Focus): boolean {
  const items = iterate(predicate, focus, 'operand')[Symbol.iterator]();
  const first = items.next();
  if (first.done === true) {
    return false;
  }
  if (isNode(first.value)) {
    return true;
  }
  const second = items.next();
  if (second.done !== true) {
    return effectiveBooleanValue([first.value, second.value]);
  }
  return isNumeric(first.value)
    ? toDouble(first.value) === focus.position
    : effectiveBooleanValue([first.value]);
}

/**
 * The nodes of a union operand in document order: read lazily when the operand gives them in
 * that order, sorted otherwise.
 *
 * @param expr - The operand.
 * @param focus - The focus.
 * @returns The nodes.
 * @throws {XPathDynamicError} `XPTY0004` when an item is atomic.
 */
function ordered(expr: Expr, focus: Focus): Iterator<UblNode> {
  if (isOrdered(expr)) {
    return nodes(iterate(expr, focus));
  }
  return documentOrder(nodes(evaluate(expr, focus)))[Symbol.iterator]();
}

/**
 * The items of a node-set operand, which must be nodes.
 *
 * @param items - The operand's items.
 * @yields {UblNode} The nodes, in order.
 * @throws {XPathDynamicError} `XPTY0004` when an item is atomic.
 */
function* nodes(items: Iterable<Item>): Generator<UblNode> {
  for (const item of items) {
    if (!isNode(item)) {
      throw new XPathDynamicError('XPTY0004', `The union operator takes nodes, not ${item.type}.`);
    }
    yield item;
  }
}

/**
 * Merges two node sequences in document order, each node once, reading them as far as Saxon's
 * answers show (the conformance table's unions read by position): each side's first node is read
 * at the start, the left side's first; a side that reads the node the other side holds reads on
 * past it at once; and the side a node comes from reads its next node before the node is given.
 *
 * @param left - The first operand's nodes, in document order.
 * @param right - The second operand's nodes, in document order.
 * @yields {UblNode} The nodes of either, in document order.
 */
function* union(left: Iterator<UblNode>, right: Iterator<UblNode>): Generator<UblNode> {
  let a = nextNode(left);
  let b = nextNode(right, a);
  for (;;) {
    if (a !== undefined && (b === undefined || a.order < b.order)) {
      const taken = a;
      a = nextNode(left, b);
      yield taken;
    } else if (b === undefined) {
      return;
    } else {
      const taken = b;
      b = nextNode(right, a);
      yield taken;
    }
  }
}

/**
 * The next node of one side of a union.
 *
 * @param side - The side's nodes.
 * @param held - The node the other side holds, which this side reads past.
 * @returns The node, or `undefined` when the side has no more.
 */
function nextNode(side: Iterator<UblNode>, held?: UblNode): UblNode | undefined {
  for (let next = side.next(); next.done !== true; next = side.next()) {
    if (next.value !== held) {
      return next.value;
    }
  }
  return undefined;
}
