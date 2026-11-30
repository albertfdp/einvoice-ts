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
 * The tree is the document without its document type declaration, so a document with an internal
 * DTD subset is outside what the evaluator models: Saxon applies the subset's attribute defaults,
 * which the tree does not have.
 */
import type { UblNode } from '../../../core/src/tree';
import type { Expr, Step } from './syntax';
import type { AtomicValue, Item, Sequence } from './values';

import {
  atMostOne,
  isEmptySequence,
  isOrdered,
  isPositional,
  readsSize,
  stepShape,
} from './analysis';
import { axisNodes, documentOrder, matchesNodeTest, rootOf } from './axes';
import { XPathDynamicError } from './errors';
import {
  arithmetic,
  arithmeticOperand,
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
      const left = arithmeticOperand(evaluate(expr.left, focus), expr.operator);
      if (left === undefined) {
        return [];
      }
      const right = arithmeticOperand(evaluate(expr.right, focus), expr.operator);
      return right === undefined ? [] : [arithmetic(expr.operator, left, right)];
    }
    case 'call': {
      const { reads } = expr.fn;
      const args = expr.args.map((arg): Sequence => {
        if (reads === 'boolean') {
          return [boolean(booleanValue(arg, focus))];
        }
        return reads === 'first' ? firstItem(arg, focus) : evaluate(arg, focus);
      });
      return expr.fn.call(args, focus);
    }
    case 'comparison': {
      return [boolean(comparison(expr, focus))];
    }
    case 'context': {
      return [focus.item];
    }
    case 'filter':
    case 'path':
    case 'sequence':
    case 'union': {
      return [...iterate(expr, focus)];
    }
    case 'literal': {
      return [expr.value];
    }
    case 'negate': {
      const operand = atomizeOne(evaluate(expr.operand, focus), `Unary ${expr.minus ? '-' : '+'}`);
      return operand === undefined ? [] : [negate(operand, expr.minus)];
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
      const left = atomizeOne(evaluate(expr.left, focus), 'A value comparison');
      if (left === undefined) {
        return [];
      }
      const right = atomizeOne(evaluate(expr.right, focus), 'A value comparison');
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
 * The items of an expression's value, each evaluated when its consumer pulls it, as Saxon pulls
 * them: a sequence, filter, path or union stops where its consumer stops, so an error in an item
 * after the one that decides is never raised. Any other expression is evaluated whole.
 *
 * A consumer that ignores the order and the repetition of nodes (a test, `exists()`, a
 * comparison, a quantifier) asks for them `unordered`: paths and unions then give their nodes as
 * they come, without the document sort that would evaluate them all, as Saxon drops that sort.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @param unordered - Whether the consumer ignores the order and repetition of nodes.
 * @returns The items, in order.
 */
function iterate(expr: Expr, focus: Focus, unordered = false): Iterable<Item> {
  switch (expr.kind) {
    case 'filter': {
      // A predicate that selects by position needs the items in order.
      const base = deferred(expr.base, focus, unordered && !expr.predicates.some(isPositional));
      return filtered(base, expr.predicates, focus);
    }
    case 'path': {
      return path(expr.start, expr.steps, focus, unordered);
    }
    case 'sequence': {
      return concatenated(expr.items, focus, unordered);
    }
    case 'union': {
      return unordered
        ? concatenated([expr.left, expr.right], focus, true, nodes)
        : union(ordered(expr.left, focus), ordered(expr.right, focus));
    }
    default: {
      return evaluate(expr, focus);
    }
  }
}

/**
 * The items of an expression, evaluated only once the first is pulled.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @yields {Item} Its items, in order.
 */
function* deferred(expr: Expr, focus: Focus, unordered: boolean): Generator<Item> {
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
  unordered: boolean,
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
  for (const item of iterate(expr, focus, true)) {
    return [item];
  }
  return [];
}

/**
 * The effective boolean value of an expression, reading as few items as Saxon does: none past a
 * first node, and a second only to reject a sequence that starts with an atomic value.
 *
 * @param expr - The expression.
 * @param focus - The focus.
 * @returns The boolean.
 * @throws {XPathDynamicError} `FORG0006` for several items starting with an atomic value.
 */
function booleanValue(expr: Expr, focus: Focus): boolean {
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
 * - `()` on either side folds the comparison to false;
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
  const holds = (a: AtomicValue, b: AtomicValue): boolean => generalComparison(operator, [a], [b]);
  if (atMostOne(left) || atMostOne(right)) {
    const single = atMostOne(left) ? left : right;
    const [value] = atomize(evaluate(single, focus));
    if (value === undefined) {
      return false;
    }
    const others = iterate(single === left ? right : left, focus, true);
    for (const other of atomized(others)) {
      if (single === left ? holds(value, other) : holds(other, value)) {
        return true;
      }
    }
    return false;
  }
  const sides = [
    atomized(iterate(left, focus, true)),
    atomized(iterate(right, focus, true)),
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
  for (const item of iterate(binding.sequence, focus, true)) {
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
 * How the items a path step reads are known to be ordered: one node, nodes in document order of
 * which none contains another, nodes in document order, or nothing known.
 */
type Order = 'any' | 'ordered' | 'peers' | 'single';

/**
 * Evaluates a path: its start, then each step from every item the previous step selected. A step
 * is read lazily wherever what it selects is known to come in document order (the steps from one
 * node, the child and descendant steps from nodes none of which contains another, the attribute
 * and self steps from nodes in document order, any step that selects atomic values); any other
 * step is evaluated for every node and sorted, as Saxon sorts it. `//` before a child step whose
 * predicates do not select by position is a descendant step, as Saxon reads it.
 *
 * @param start - Where the path starts.
 * @param steps - The steps.
 * @param focus - The focus of the path expression.
 * @param unordered - Whether the consumer ignores the order of nodes: then every step whose items
 *   are known to be nodes or atomic values is read lazily, the nodes left unsorted.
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
  unordered: boolean,
): Generator<Item> {
  let items: Iterable<Item>;
  let order: Order;
  if (start === 'context' || start === 'root') {
    if (!isNode(focus.item)) {
      throw new XPathDynamicError(
        'XPTY0020',
        `A path cannot start from the atomic value ${focus.item.type} as its context item.`,
      );
    }
    items = [start === 'root' ? rootOf(focus.item) : focus.item];
    order = 'single';
  } else {
    items = iterate(start, focus, unordered);
    order = atMostOne(start) ? 'single' : 'any';
  }
  for (const step of planned(steps)) {
    [items, order] = applyStep(step, items, order, focus, unordered);
  }
  yield* items;
}

/** The steps of each path as they are evaluated, by path. */
const plans = new WeakMap<readonly Step[], readonly Step[]>();

/**
 * The steps of a path with `//` before a child step that does not select by position read as one
 * descendant step: `//cac:InvoiceLine[cbc:ID = 1]` is `descendant::cac:InvoiceLine[cbc:ID = 1]`.
 *
 * @param steps - The steps.
 * @returns The steps to evaluate.
 */
function planned(steps: readonly Step[]): readonly Step[] {
  let plan = plans.get(steps);
  if (plan === undefined) {
    const evaluated: Step[] = [];
    let merged = false;
    for (const [index, step] of steps.entries()) {
      const next = steps[index + 1];
      if (merged) {
        merged = false;
      } else if (
        step.kind === 'axis' &&
        step.axis === 'descendant-or-self' &&
        step.test.kind === 'node' &&
        step.predicates.length === 0 &&
        next?.kind === 'axis' &&
        next.axis === 'child' &&
        !next.predicates.some(isPositional)
      ) {
        evaluated.push({ ...next, axis: 'descendant' });
        merged = true;
      } else {
        evaluated.push(step);
      }
    }
    plan = evaluated;
    plans.set(steps, plan);
  }
  return plan;
}

/**
 * Applies a step to the items the previous step selected: lazily when what it selects comes in
 * document order, otherwise to every item at once, with the nodes sorted.
 *
 * @param step - The step.
 * @param items - What the previous step selected.
 * @param order - How those items are ordered.
 * @param focus - The focus of the path expression, for `current()` and the variables.
 * @param unordered - Whether the consumer ignores the order of nodes.
 * @returns What the step selects, and how it is ordered.
 * @throws {XPathDynamicError} `XPTY0019` when an item is atomic, `XPTY0018` when the results mix
 *   nodes and atomic values.
 */
function applyStep(
  step: Step,
  items: Iterable<Item>,
  order: Order,
  focus: Focus,
  unordered: boolean,
): [Iterable<Item>, Order] {
  const shape = stepShape(step);
  // A step that reads last() reads every item first, to know their number.
  const input = step.kind === 'expression' && readsSize(step.expression) ? [...items] : items;
  const size = Array.isArray(input) ? input.length : Number.NaN;
  if (shape.kind === 'atomic') {
    return [stepItems(step, input, size, focus, unordered), 'any'];
  }
  if (shape.kind === 'nodes') {
    if (unordered) {
      return [stepItems(step, input, size, focus, true), 'any'];
    }
    const streams =
      shape.sorted &&
      (order === 'single' ||
        (order === 'peers' && shape.contained) ||
        (order === 'ordered' &&
          step.kind === 'axis' &&
          (step.axis === 'attribute' || step.axis === 'self')));
    if (streams) {
      const peers =
        shape.depth !== undefined && (order === 'single' || order === 'peers' || shape.depth > 0);
      return [stepItems(step, input, size, focus, false), peers ? 'peers' : 'ordered'];
    }
  }
  const all = [...input];
  const results = [...stepItems(step, all, all.length, focus, false)];
  if (results.every(isNode)) {
    // One node or none: the next step reads from a single node.
    const sorted = documentOrder(results);
    return [sorted, sorted.length <= 1 ? 'single' : 'ordered'];
  }
  if (results.some(isNode)) {
    throw new XPathDynamicError(
      'XPTY0018',
      'The last step of a path selects both nodes and atomic values.',
    );
  }
  return [results, 'any'];
}

/**
 * What a step selects from each item in turn.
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
  unordered: boolean,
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
      const selected = axisNodes(step.axis, item).filter((node) =>
        matchesNodeTest(step.test, node, step.axis),
      );
      yield* filtered(selected, step.predicates, focus);
    } else {
      yield* iterate(step.expression, { ...focus, item, position, size }, unordered);
    }
  }
}

/**
 * Filters items by predicates, one predicate after the other and each item when it is pulled. A
 * predicate that reads `last()` reads every item first. A number literal keeps the item at that
 * position and reads no further; `false()` keeps nothing and reads nothing, as Saxon folds it.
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
  if (predicates.some((predicate) => predicate.kind === 'call' && predicate.fn.name === 'false')) {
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
  const literal =
    predicate.kind === 'literal' && isNumeric(predicate.value)
      ? toDouble(predicate.value)
      : undefined;
  if (literal !== undefined && !(Number.isInteger(literal) && literal >= 1)) {
    return;
  }
  const all = readsSize(predicate) ? [...items] : undefined;
  const size = all?.length ?? Number.NaN;
  let position = 0;
  for (const item of all ?? items) {
    position += 1;
    if (literal === undefined) {
      if (holds(predicate, { ...focus, item, position, size })) {
        yield item;
      }
    } else if (position === literal) {
      yield item;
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
  const items = iterate(predicate, focus, true)[Symbol.iterator]();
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
 * Merges two node sequences in document order, each node once, reading each as far as needed.
 *
 * @param left - The first operand's nodes, in document order.
 * @param right - The second operand's nodes, in document order.
 * @yields {UblNode} The nodes of either, in document order.
 */
function* union(left: Iterator<UblNode>, right: Iterator<UblNode>): Generator<UblNode> {
  let a = left.next();
  let b = right.next();
  for (;;) {
    if (a.done === true) {
      if (b.done === true) {
        return;
      }
      yield b.value;
      b = right.next();
    } else if (b.done === true || a.value.order < b.value.order) {
      yield a.value;
      a = left.next();
    } else {
      yield b.value;
      // The same node on both sides is yielded once.
      a = b.value === a.value ? left.next() : a;
      b = right.next();
    }
  }
}
