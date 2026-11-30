/**
 * What the evaluator knows of an expression before it evaluates it, so that it evaluates no more
 * of a sequence than Saxon does: whether an expression reads its focus size, what kind of value
 * it returns, and whether the nodes a path step selects come in document order without sorting.
 * Every answer is conservative: when it cannot tell, the evaluator evaluates the whole sequence,
 * as it would without the analysis.
 */
import type { Axis } from './axes';
import type { Expr, Step } from './syntax';

import { isReverseAxis } from './axes';
import { isNumeric } from './values';

/** The kind of value an expression returns. */
export type ValueKind = 'atomic' | 'boolean' | 'nodes' | 'numeric' | 'unknown';

/**
 * What a path step selects from one node: atomic values, nodes, or either.
 *
 * Nodes are `contained` when every one is the node itself, one of its attributes or one of its
 * descendants, come at a `depth` below it when they are all at the same number of child or
 * attribute steps from it (`0` for the node itself), so that no two are nested, and are `sorted`
 * when one evaluation gives them in document order.
 *
 * @example
 * ```ts
 * const shape: StepShape = { contained: true, depth: 1, kind: 'nodes', sorted: true }; // child::cbc:ID
 * ```
 */
export type StepShape =
  | {
      readonly contained: boolean;
      readonly depth: number | undefined;
      readonly kind: 'nodes';
      readonly sorted: boolean;
    }
  | { readonly kind: 'atomic' | 'unknown' };

/** The functions that return a number. */
const NUMERIC_FUNCTIONS: ReadonlySet<string> = new Set([
  'abs',
  'ceiling',
  'count',
  'floor',
  'last',
  'number',
  'position',
  'round',
  'string-length',
  'sum',
  'xs:decimal',
  'xs:double',
  'xs:int',
]);

/** The functions that return a boolean. */
const BOOLEAN_FUNCTIONS: ReadonlySet<string> = new Set([
  'boolean',
  'contains',
  'ends-with',
  'exists',
  'false',
  'lang',
  'matches',
  'not',
  'starts-with',
  'true',
]);

/** Answers already computed, by expression. */
const sizeReads = new WeakMap<Expr, boolean>();
const positionReads = new WeakMap<Expr, boolean>();

/**
 * Whether an expression may read the size of its focus, through `last()` anywhere in it.
 *
 * @param expr - The expression.
 * @returns `true` when it calls `last()`.
 * @example
 * ```ts
 * readsSize(compileXPath('position() = last()', {})); // true
 * ```
 */
export function readsSize(expr: Expr): boolean {
  return calls(expr, sizeReads, (name) => name === 'last');
}

/**
 * Whether a predicate selects by position: it returns a number, or may (a variable, the context
 * item), or calls `position()` or `last()` anywhere in it.
 *
 * @param predicate - The predicate.
 * @returns `false` when it is a test of each item alone.
 * @example
 * ```ts
 * isPositional(compileXPath('cbc:ID = 1', { cbc: NS.cbc })); // false
 * ```
 */
export function isPositional(predicate: Expr): boolean {
  const kind = valueKind(predicate);
  return (
    kind === 'numeric' ||
    kind === 'unknown' ||
    calls(predicate, positionReads, (name) => name === 'position' || name === 'last')
  );
}

/**
 * The kind of value an expression returns.
 *
 * @param expr - The expression.
 * @returns The kind; `unknown` for a variable, the context item and what mixes kinds.
 * @example
 * ```ts
 * valueKind(compileXPath('count(cbc:Note)', { cbc: NS.cbc })); // 'numeric'
 * ```
 */
export function valueKind(expr: Expr): ValueKind {
  switch (expr.kind) {
    case 'and':
    case 'comparison':
    case 'or':
    case 'quantified':
    case 'value-comparison': {
      return 'boolean';
    }
    case 'arithmetic':
    case 'negate': {
      return 'numeric';
    }
    case 'call': {
      if (NUMERIC_FUNCTIONS.has(expr.fn.name)) {
        return 'numeric';
      }
      if (BOOLEAN_FUNCTIONS.has(expr.fn.name)) {
        return 'boolean';
      }
      return expr.fn.name === 'current' ? 'unknown' : 'atomic';
    }
    case 'context':
    case 'variable': {
      return 'unknown';
    }
    case 'filter': {
      return valueKind(expr.base);
    }
    case 'literal': {
      return isNumeric(expr.value) ? 'numeric' : 'atomic';
    }
    case 'path': {
      const last = expr.steps.at(-1);
      return last?.kind === 'expression' ? valueKind(last.expression) : 'nodes';
    }
    case 'sequence': {
      const kinds = new Set(expr.items.map(valueKind));
      const [kind = 'nodes', other] = kinds;
      return other === undefined ? kind : 'unknown';
    }
    case 'union': {
      return 'nodes';
    }
  }
}

/**
 * Whether an expression's nodes come in document order when it is evaluated once: a path, a
 * union, the context item, or a filter of one of those.
 *
 * @param expr - The expression.
 * @returns `true` when its nodes need no sorting.
 * @example
 * ```ts
 * isOrdered(compileXPath('(cbc:Note, cbc:ID)', { cbc: NS.cbc })); // false
 * ```
 */
export function isOrdered(expr: Expr): boolean {
  switch (expr.kind) {
    case 'context':
    case 'path':
    case 'union': {
      return true;
    }
    case 'filter': {
      return isOrdered(expr.base);
    }
    default: {
      return false;
    }
  }
}

/**
 * Whether an expression is the empty sequence, written `()`, which Saxon folds a comparison with
 * to its result without evaluating the other operand.
 *
 * @param expr - The expression.
 * @returns `true` for `()`.
 * @example
 * ```ts
 * isEmptySequence(compileXPath('()', {})); // true
 * ```
 */
export function isEmptySequence(expr: Expr): boolean {
  return expr.kind === 'sequence' && expr.items.length === 0;
}

/**
 * Whether an expression returns at most one item, as Saxon infers it before evaluating: a
 * literal, a function call, an operator, the context item, a filter with a number literal
 * predicate on nodes or on values (not on a mix of both), and a path from one node whose every
 * step selects at most one node (`self`, `parent`, an attribute by name, a step with a number
 * literal predicate) or one value.
 *
 * @param expr - The expression.
 * @returns `false` when it may return several items.
 * @example
 * ```ts
 * atMostOne(compileXPath('@currencyID', {})); // true
 * ```
 */
export function atMostOne(expr: Expr): boolean {
  switch (expr.kind) {
    case 'filter': {
      // Saxon does not count a number predicate on a sequence of nodes and values as one item.
      return (
        atMostOne(expr.base) ||
        (valueKind(expr.base) !== 'unknown' && expr.predicates.some(isNumberLiteral))
      );
    }
    case 'path': {
      return (
        (typeof expr.start === 'string' || atMostOne(expr.start)) &&
        expr.steps.every((step) =>
          step.kind === 'expression'
            ? atMostOne(step.expression)
            : step.axis === 'parent' ||
              step.axis === 'self' ||
              (step.axis === 'attribute' &&
                step.test.kind === 'name' &&
                step.test.local !== undefined &&
                step.test.namespace !== undefined) ||
              step.predicates.some(isNumberLiteral),
        )
      );
    }
    case 'sequence':
    case 'union':
    case 'variable': {
      return false;
    }
    default: {
      return true;
    }
  }
}

/**
 * Whether an expression is a number literal.
 *
 * @param expr - The expression.
 * @returns `true` for `1`, `2.5`, `1e0`.
 */
function isNumberLiteral(expr: Expr): boolean {
  return expr.kind === 'literal' && isNumeric(expr.value);
}

/** Step shapes already computed, by step. */
const shapes = new WeakMap<Step, StepShape>();

/**
 * What a path step selects from one node.
 *
 * @param step - The step.
 * @returns Its shape.
 * @example
 * ```ts
 * stepShape({ axis: 'child', kind: 'axis', predicates: [], test: { kind: 'node' } }); // nodes at depth 1
 * ```
 */
export function stepShape(step: Step): StepShape {
  let shape = shapes.get(step);
  if (shape === undefined) {
    shape = step.kind === 'axis' ? axisShape(step.axis) : expressionShape(step.expression);
    shapes.set(step, shape);
  }
  return shape;
}

/**
 * The shape of an axis step.
 *
 * @param axis - The axis.
 * @returns Contained nodes at depth 0 or 1 for `self`, `child` and `attribute`, contained nodes
 *   at any depth for the descendant axes, and nodes outside the subtree for the others, unsorted
 *   for the reverse axes.
 */
function axisShape(axis: Axis): StepShape {
  switch (axis) {
    case 'attribute':
    case 'child': {
      return { contained: true, depth: 1, kind: 'nodes', sorted: true };
    }
    case 'descendant':
    case 'descendant-or-self': {
      return { contained: true, depth: undefined, kind: 'nodes', sorted: true };
    }
    case 'self': {
      return { contained: true, depth: 0, kind: 'nodes', sorted: true };
    }
    default: {
      // A reverse axis gives its nodes nearest first.
      return { contained: false, depth: undefined, kind: 'nodes', sorted: !isReverseAxis(axis) };
    }
  }
}

/**
 * The shape of an expression step.
 *
 * @param expr - The step's expression.
 * @returns Its shape.
 */
function expressionShape(expr: Expr): StepShape {
  switch (expr.kind) {
    case 'context': {
      return { contained: true, depth: 0, kind: 'nodes', sorted: true };
    }
    case 'filter': {
      return expressionShape(expr.base);
    }
    case 'path': {
      const shapes = expr.steps.map(stepShape);
      const last = shapes.at(-1);
      if (last?.kind !== 'nodes') {
        return last ?? { kind: 'unknown' };
      }
      let depth: number | undefined = 0;
      for (const shape of shapes) {
        depth =
          shape.kind === 'nodes' && depth !== undefined ? addDepth(depth, shape.depth) : undefined;
      }
      return {
        contained:
          expr.start === 'context' &&
          shapes.every((shape) => shape.kind === 'nodes' && shape.contained),
        depth: expr.start === 'context' ? depth : undefined,
        kind: 'nodes',
        sorted: true,
      };
    }
    case 'sequence': {
      // Nodes in the order written, not sorted.
      const shape = merge(expr.items.map(expressionShape));
      return shape.kind === 'nodes' ? { ...shape, sorted: false } : shape;
    }
    case 'union': {
      const shape = merge([expressionShape(expr.left), expressionShape(expr.right)]);
      return shape.kind === 'nodes' ? { ...shape, sorted: true } : shape;
    }
    default: {
      const kind = valueKind(expr);
      return kind === 'nodes' || kind === 'unknown' ? { kind: 'unknown' } : { kind: 'atomic' };
    }
  }
}

/**
 * The shape of several operands' nodes together.
 *
 * @param shapes - The operands' shapes.
 * @returns Nodes when every operand gives nodes (contained when all are, at a depth when all are
 *   at the same), atomic values when every operand gives them, unknown otherwise.
 */
function merge(shapes: readonly StepShape[]): StepShape {
  const nodes = shapes.filter((shape) => shape.kind === 'nodes');
  if (nodes.length < shapes.length) {
    return shapes.every((shape) => shape.kind === 'atomic')
      ? { kind: 'atomic' }
      : { kind: 'unknown' };
  }
  const depths = new Set(nodes.map((shape) => shape.depth));
  return {
    contained: nodes.every((shape) => shape.contained),
    depth: depths.size === 1 ? [...depths][0] : undefined,
    kind: 'nodes',
    sorted: nodes.every((shape) => shape.sorted),
  };
}

/**
 * The depth of a step after another.
 *
 * @param depth - The depth so far.
 * @param step - The step's depth; `undefined` when its nodes are at any depth.
 * @returns The sum, or `undefined`.
 */
function addDepth(depth: number, step: number | undefined): number | undefined {
  return step === undefined ? undefined : depth + step;
}

/**
 * Whether an expression calls a function whose name passes a test, anywhere in it.
 *
 * @param expr - The expression.
 * @param cache - Answers already computed for this test.
 * @param test - The test of a function's name.
 * @returns Whether it does.
 */
function calls(
  expr: Expr,
  cache: WeakMap<Expr, boolean>,
  test: (name: string) => boolean,
): boolean {
  let answer = cache.get(expr);
  if (answer === undefined) {
    answer =
      (expr.kind === 'call' && test(expr.fn.name)) ||
      subexpressions(expr).some((sub) => calls(sub, cache, test));
    cache.set(expr, answer);
  }
  return answer;
}

/**
 * The expressions an expression is made of.
 *
 * @param expr - The expression.
 * @returns Its operands, arguments, predicates and steps' expressions.
 */
function subexpressions(expr: Expr): readonly Expr[] {
  switch (expr.kind) {
    case 'and':
    case 'arithmetic':
    case 'comparison':
    case 'or':
    case 'union':
    case 'value-comparison': {
      return [expr.left, expr.right];
    }
    case 'call': {
      return expr.args;
    }
    case 'context':
    case 'literal':
    case 'variable': {
      return [];
    }
    case 'filter': {
      return [expr.base, ...expr.predicates];
    }
    case 'negate': {
      return [expr.operand];
    }
    case 'path': {
      return [
        ...(typeof expr.start === 'string' ? [] : [expr.start]),
        ...expr.steps.flatMap((step) =>
          step.kind === 'axis' ? step.predicates : [step.expression],
        ),
      ];
    }
    case 'quantified': {
      return [...expr.bindings.map((binding) => binding.sequence), expr.satisfies];
    }
    case 'sequence': {
      return expr.items;
    }
  }
}
