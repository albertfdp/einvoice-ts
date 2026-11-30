/**
 * Evaluating a compiled expression over the tree, with the semantics Saxon gives an untyped
 * document: paths in document order, positional and boolean predicates, `and` and `or` from left
 * to right, `some` and `every` over their bindings in order, and dynamic errors (`FORG0001` for a
 * cast that fails, `XPTY0004` for a type error) returned as typed results rather than thrown.
 */
import type { UblNode } from '../../../core/src/tree';
import type { Expr, Step } from './syntax';
import type { AtomicValue, Item, Sequence } from './values';

import { axisNodes, documentOrder, isReverseAxis, matchesNodeTest, rootOf } from './axes';
import { XPathDynamicError } from './errors';
import { arithmetic, generalComparison, negate, valueComparison } from './operators';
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
  return attempt(() => effectiveBooleanValue(evaluate(expr, focusOf(context))));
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
 * Evaluates an expression in a focus.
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
      const left = atomizeOne(evaluate(expr.left, focus), `Operator ${expr.operator}`);
      const right = atomizeOne(evaluate(expr.right, focus), `Operator ${expr.operator}`);
      return left === undefined || right === undefined
        ? []
        : [arithmetic(expr.operator, left, right)];
    }
    case 'call': {
      const args = expr.args.map((arg) => evaluate(arg, focus));
      return expr.fn.call(args, focus);
    }
    case 'comparison': {
      return [
        boolean(
          generalComparison(
            expr.operator,
            atomize(evaluate(expr.left, focus)),
            atomize(evaluate(expr.right, focus)),
          ),
        ),
      ];
    }
    case 'context': {
      return [focus.item];
    }
    case 'filter': {
      return expr.predicates.reduce<Sequence>(
        (items, predicate) => filter(items, predicate, focus),
        evaluate(expr.base, focus),
      );
    }
    case 'literal': {
      return [expr.value];
    }
    case 'negate': {
      const operand = atomizeOne(evaluate(expr.operand, focus), `Unary ${expr.minus ? '-' : '+'}`);
      return operand === undefined ? [] : [negate(operand, expr.minus)];
    }
    case 'path': {
      return path(expr.start, expr.steps, focus);
    }
    case 'quantified': {
      return [boolean(quantified(expr, 0, focus))];
    }
    case 'sequence': {
      return expr.items.flatMap((item) => evaluate(item, focus));
    }
    case 'union': {
      return documentOrder([
        ...nodes(evaluate(expr.left, focus), 'union'),
        ...nodes(evaluate(expr.right, focus), 'union'),
      ]);
    }
    case 'value-comparison': {
      const left = atomizeOne(evaluate(expr.left, focus), 'A value comparison');
      const right = atomizeOne(evaluate(expr.right, focus), 'A value comparison');
      return left === undefined || right === undefined
        ? []
        : [boolean(valueComparison(expr.operator, left, right))];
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
    first = effectiveBooleanValue(evaluate(left, focus));
  } catch (error) {
    if (
      error instanceof XPathDynamicError &&
      effectiveBooleanValue(evaluate(right, focus)) === decisive
    ) {
      return decisive;
    }
    throw error;
  }
  return first === decisive ? decisive : effectiveBooleanValue(evaluate(right, focus));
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
    return effectiveBooleanValue(evaluate(expr.satisfies, focus));
  }
  const decisive = expr.quantifier === 'some';
  const outer = focus.variable;
  for (const item of evaluate(binding.sequence, focus)) {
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
 * Evaluates a path: its start, then each step from every item the previous step selected.
 *
 * @param start - Where the path starts.
 * @param steps - The steps.
 * @param focus - The focus of the path expression.
 * @returns The items the last step selected: nodes in document order, or atomic values in order.
 * @throws {XPathDynamicError} `XPTY0020` when the path starts from an atomic context item,
 *   `XPTY0019` when a step follows atomic values, `XPTY0018` when the last step mixes nodes and
 *   atomic values.
 */
function path(start: 'context' | 'root' | Expr, steps: readonly Step[], focus: Focus): Sequence {
  let items: Sequence;
  if (start === 'context' || start === 'root') {
    if (!isNode(focus.item)) {
      throw new XPathDynamicError(
        'XPTY0020',
        `A path cannot start from the atomic value ${focus.item.type} as its context item.`,
      );
    }
    items = [start === 'root' ? rootOf(focus.item) : focus.item];
  } else {
    items = evaluate(start, focus);
  }
  for (const step of steps) {
    items = applyStep(step, items, focus);
  }
  return items;
}

/**
 * Applies a step to every item of a sequence.
 *
 * @param step - The step.
 * @param items - What the previous step selected.
 * @param focus - The focus of the path expression, for `current()` and the variables.
 * @returns The selected items.
 * @throws {XPathDynamicError} `XPTY0019` when an item is atomic, `XPTY0018` when the results mix
 *   nodes and atomic values.
 */
function applyStep(step: Step, items: Sequence, focus: Focus): Sequence {
  const results: Item[] = [];
  for (const [index, item] of items.entries()) {
    if (!isNode(item)) {
      throw new XPathDynamicError(
        'XPTY0019',
        `A path step cannot follow the atomic value ${item.type}.`,
      );
    }
    if (step.kind === 'axis') {
      let selected: Sequence = axisNodes(step.axis, item).filter((node) =>
        matchesNodeTest(step.test, node, step.axis),
      );
      for (const predicate of step.predicates) {
        selected = filter(selected, predicate, focus);
      }
      results.push(...selected);
    } else {
      results.push(
        ...evaluate(step.expression, { ...focus, item, position: index + 1, size: items.length }),
      );
    }
  }
  if (results.every(isNode)) {
    return step.kind === 'axis' && items.length === 1 && !isReverseAxis(step.axis)
      ? results
      : documentOrder(results);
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
 * Filters a sequence by a predicate: a number keeps the item at that position, anything else
 * keeps the items whose predicate has a true effective boolean value.
 *
 * @param items - The sequence, in the order positions count.
 * @param predicate - The predicate.
 * @param focus - The outer focus, for `current()` and the variables.
 * @returns The items kept, in order.
 */
function filter(items: Sequence, predicate: Expr, focus: Focus): Sequence {
  return items.filter((item, index) => {
    const position = index + 1;
    const value = evaluate(predicate, { ...focus, item, position, size: items.length });
    const [first] = value;
    if (value.length === 1 && first !== undefined && !isNode(first) && isNumeric(first)) {
      return toDouble(first) === position;
    }
    return effectiveBooleanValue(value);
  });
}

/**
 * The operand of a node-set operator, which must hold nodes only.
 *
 * @param items - The operand's value.
 * @param operator - The operator, for the error message.
 * @returns The nodes.
 * @throws {XPathDynamicError} `XPTY0004` when an item is atomic.
 */
function nodes(items: Sequence, operator: string): UblNode[] {
  const selected = items.filter(isNode);
  const atomic = items.find((item): item is AtomicValue => !isNode(item));
  if (atomic !== undefined) {
    throw new XPathDynamicError(
      'XPTY0004',
      `The ${operator} operator takes nodes, not ${atomic.type}.`,
    );
  }
  return selected;
}
