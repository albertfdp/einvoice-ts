/**
 * What the evaluator knows of an expression before it evaluates it, so that it evaluates as much
 * of a sequence as Saxon-HE 12 does, no less and no more: whether an expression reads its focus
 * size, what kind of value it returns, how many items it may hold, and, for a path, whether each
 * step's nodes come in document order as they are read or must be sorted, which reads them all.
 *
 * Every answer follows Saxon's own static analysis as `-explain` shows it, where the evaluator
 * models it: the ordering properties of path steps, the rewrites of `descendant::x/y`, of
 * `a | b` and of positional predicates, and the comparisons it turns into `min()` and `max()`.
 * Where Saxon knows more than the expression says (the declared types of variables), the
 * evaluator assumes less, and may then read more than Saxon does.
 */
import type { Axis, NodeTest } from './axes';
import type { Expr, Step } from './syntax';

import { isNumeric, toDouble } from './values';

/** The kind of value an expression returns. */
export type ValueKind = 'atomic' | 'boolean' | 'nodes' | 'numeric' | 'unknown';

/**
 * How the nodes an expression selects are ordered, as Saxon's static properties say: whether it
 * may select several (`many`), whether they come in document order (`ordered`), whether none
 * contains another (`peer`), whether all are in the context node's subtree (`subtree`) and
 * whether all are attributes (`attributes`). From these Saxon decides whether a path step needs
 * a sort.
 *
 * @example
 * ```ts
 * const children: NodeOrder = { attributes: false, many: true, ordered: true, peer: true, subtree: true };
 * ```
 */
export interface NodeOrder {
  readonly attributes: boolean;
  readonly many: boolean;
  readonly ordered: boolean;
  readonly peer: boolean;
  readonly subtree: boolean;
}

/**
 * What a path step selects from one node: atomic values, nodes in a known order, or either.
 *
 * @example
 * ```ts
 * const shape: StepShape = { kind: 'atomic' }; // cac:TaxSubtotal/xs:decimal(cbc:TaxAmount)
 * ```
 */
export type StepShape =
  | { readonly kind: 'atomic' | 'unknown' }
  | { readonly kind: 'nodes'; readonly order: NodeOrder };

/** The context item: one node, the root of its own subtree. */
const CONTEXT_ITEM: NodeOrder = {
  attributes: false,
  many: false,
  ordered: true,
  peer: true,
  subtree: true,
};

/** One node outside the context item's subtree, as far as Saxon knows: the root, `current()`. */
const ONE: NodeOrder = { ...CONTEXT_ITEM, subtree: false };

/** Nodes of which nothing is known. */
const UNKNOWN: NodeOrder = {
  attributes: false,
  many: true,
  ordered: false,
  peer: false,
  subtree: false,
};

/** The axes that select, from one node, nodes none of which contains another. */
const PEER: ReadonlySet<Axis> = new Set<Axis>([
  'attribute',
  'child',
  'following-sibling',
  'parent',
  'preceding-sibling',
  'self',
]);

/** The axes that select within the node's subtree. */
const SUBTREE: ReadonlySet<Axis> = new Set<Axis>([
  'attribute',
  'child',
  'descendant',
  'descendant-or-self',
  'self',
]);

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

/** The numeric functions whose result is an `xs:integer` or `xs:decimal`. */
const DECIMAL_FUNCTIONS: ReadonlySet<string> = new Set([
  'count',
  'last',
  'position',
  'string-length',
  'xs:decimal',
  'xs:int',
]);

/** The functions that return the numeric type of their argument. */
const ARGUMENT_TYPED: ReadonlySet<string> = new Set(['abs', 'ceiling', 'floor', 'round']);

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
const shapes = new WeakMap<Step, StepShape>();
const plans = new WeakMap<readonly Step[], readonly Step[]>();
const unions = new WeakMap<UnionExpr, Expr | null>();
const paths = new WeakMap<readonly Step[], PathPlan>();
const outerReads = new WeakMap<Expr, boolean>();
const siblingSides = new WeakMap<ComparisonExpr, null | SiblingComparison>();

/**
 * An analysis computed once for each expression, as the evaluator asks it again for each item.
 *
 * @param compute - The analysis.
 * @returns The analysis, remembering its answers.
 */
function memo<K extends object, V>(compute: (key: K) => V): (key: K) => V {
  const answers = new WeakMap<K, { readonly value: V }>();
  return (key) => {
    const known = answers.get(key);
    if (known !== undefined) {
      return known.value;
    }
    const value = compute(key);
    answers.set(key, { value });
    return value;
  };
}

/** A union expression. */
type UnionExpr = Extract<Expr, { kind: 'and' | 'or' | 'union' }>;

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
 * The one position a predicate keeps, as Saxon reads it: a number literal (`[2]`), or
 * `position()` compared with one (`[position() = 2]`, `[1 eq position()]`).
 *
 * @param predicate - The predicate.
 * @returns The position, which may be no integer (then nothing is kept); `undefined` for any
 *   other predicate.
 * @example
 * ```ts
 * positionAt(compileXPath('position() = 1', {})); // 1
 * ```
 */
export const positionAt: (predicate: Expr) => number | undefined = memo(
  (predicate: Expr): number | undefined => {
    if (isNumberLiteral(predicate)) {
      return toDouble(predicate.value);
    }
    return positionBound(predicate, '=');
  },
);

/**
 * The last position a predicate keeps when it keeps every position up to one, as Saxon reads
 * it and then stops reading: `[position() < 3]`, `[position() <= 2]`, `[3 > position()]`,
 * `[not(position() > 2)]`.
 *
 * @param predicate - The predicate.
 * @returns The last position kept (0 or less: none); `undefined` for any other predicate.
 * @example
 * ```ts
 * positionLimit(compileXPath('position() < 3', {})); // 2
 * ```
 */
export const positionLimit: (predicate: Expr) => number | undefined = memo(
  (predicate: Expr): number | undefined => {
    if (predicate.kind === 'call' && predicate.fn.name === 'not') {
      const [operand] = predicate.args;
      // not(position() > n) keeps up to n, not(position() >= n) up to n - 1.
      const above = positionBound(operand, '>');
      if (above !== undefined) {
        return Math.floor(above);
      }
      const from = positionBound(operand, '>=');
      return from === undefined ? undefined : Math.ceil(from) - 1;
    }
    const below = positionBound(predicate, '<');
    if (below !== undefined) {
      return Math.ceil(below) - 1;
    }
    const upTo = positionBound(predicate, '<=');
    return upTo === undefined ? undefined : Math.floor(upTo);
  },
);

/**
 * The number a predicate compares `position()` with, by an operator, either way round.
 *
 * @param predicate - The predicate.
 * @param operator - The operator with `position()` on its left.
 * @returns The number literal's value; `undefined` when the predicate is not of that form.
 */
function positionBound(
  predicate: Expr | undefined,
  operator: '<' | '<=' | '=' | '>' | '>=',
): number | undefined {
  if (predicate?.kind !== 'comparison' && predicate?.kind !== 'value-comparison') {
    return undefined;
  }
  const { left, right } = predicate;
  if (isPosition(left) && isNumberLiteral(right) && predicate.operator === operator) {
    return toDouble(right.value);
  }
  const flipped = { '<': '>', '<=': '>=', '=': '=', '>': '<', '>=': '<=' } as const;
  if (isNumberLiteral(left) && isPosition(right) && predicate.operator === flipped[operator]) {
    return toDouble(left.value);
  }
  return undefined;
}

/**
 * Whether an expression is `position()`.
 *
 * @param expr - The expression.
 * @returns `true` for a call of `position()`.
 */
function isPosition(expr: Expr): boolean {
  return expr.kind === 'call' && expr.fn.name === 'position';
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
export const valueKind: (expr: Expr) => ValueKind = memo((expr: Expr): ValueKind => {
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
});

/**
 * Whether an expression's static type is numeric, as Saxon infers it: a number literal, a
 * numeric function, arithmetic on nodes or numbers, a path ending in one of those, and a sequence
 * of numbers that are all doubles or all decimals (`(5, 6.0)`, not `(5, 1e0)`, whose common type
 * is no numeric type). Saxon reads a `<`, `<=`, `>` or `>=` between two sequences, one of them
 * numeric, as `min()` against `max()`.
 *
 * @param expr - The expression.
 * @returns `true` when Saxon knows every item is a number.
 * @example
 * ```ts
 * isNumericType(compileXPath('cac:Line/xs:decimal(cbc:Amount)', ns)); // true
 * ```
 */
export const isNumericType: (expr: Expr) => boolean = memo((expr: Expr): boolean => {
  return numericType(expr) !== undefined;
});

/**
 * The numeric type of an expression, as far as Saxon's comparison needs it.
 *
 * @param expr - The expression.
 * @returns `decimal` for the decimals and integers, `double`, `numeric` for a number of a type
 *   only known when evaluated, `undefined` for what is not known to be numeric.
 */
function numericType(expr: Expr): 'decimal' | 'double' | 'numeric' | undefined {
  switch (expr.kind) {
    case 'arithmetic': {
      const types = [expr.left, expr.right].map(operandType);
      if (types.includes(undefined)) {
        return undefined;
      }
      if (types.includes('double')) {
        return 'double';
      }
      return types.every((type) => type === 'decimal') ? 'decimal' : 'numeric';
    }
    case 'call': {
      const { name } = expr.fn;
      if (ARGUMENT_TYPED.has(name)) {
        return expr.args.map(operandType)[0] ?? 'numeric';
      }
      if (DECIMAL_FUNCTIONS.has(name)) {
        return 'decimal';
      }
      return name === 'number' || name === 'xs:double' ? 'double' : undefined;
    }
    case 'filter':
    case 'negate': {
      return numericType(expr.kind === 'filter' ? expr.base : expr.operand);
    }
    case 'literal': {
      if (!isNumeric(expr.value)) {
        return undefined;
      }
      return expr.value.type === 'xs:double' ? 'double' : 'decimal';
    }
    case 'path': {
      const last = expr.steps.at(-1);
      return last?.kind === 'expression' ? numericType(last.expression) : undefined;
    }
    case 'sequence': {
      const types = new Set(expr.items.map(numericType));
      const [type] = types;
      return types.size === 1 ? type : undefined;
    }
    default: {
      return undefined;
    }
  }
}

/**
 * The numeric type an arithmetic operand gives: a node or untyped value is cast to a double.
 *
 * @param expr - The operand.
 * @returns Its numeric type; `undefined` when it is neither a number nor a node.
 */
function operandType(expr: Expr): 'decimal' | 'double' | 'numeric' | undefined {
  return valueKind(expr) === 'nodes' || expr.kind === 'context' ? 'double' : numericType(expr);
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
 * Whether an expression is the empty sequence as Saxon knows it before evaluating: `()`, and a
 * filter or path step that keeps no position (`E[0]`, `cbc:Note[1.5]`, `E[position() = 0]`) or
 * has `false()` for a predicate. Saxon folds a comparison with one to its result without
 * evaluating the other operand.
 *
 * @param expr - The expression.
 * @returns `true` when it is empty by its form.
 * @example
 * ```ts
 * isEmptySequence(compileXPath('cbc:Note[0]', { cbc: NS.cbc })); // true
 * ```
 */
export const isEmptySequence: (expr: Expr) => boolean = memo((expr: Expr): boolean => {
  switch (expr.kind) {
    case 'filter': {
      return isEmptySequence(expr.base) || expr.predicates.some(keepsNothing);
    }
    case 'path': {
      return expr.steps.some((step) => step.kind === 'axis' && step.predicates.some(keepsNothing));
    }
    case 'sequence': {
      return expr.items.length === 0;
    }
    default: {
      return false;
    }
  }
});

/**
 * Whether a predicate keeps no item by its form: `false()`, or a position that is no positive
 * integer.
 *
 * @param predicate - The predicate.
 * @returns `true` when nothing passes it.
 * @example
 * ```ts
 * keepsNothing(compileXPath('0', {})); // true
 * ```
 */
export const keepsNothing: (predicate: Expr) => boolean = memo((predicate: Expr): boolean => {
  if (predicate.kind === 'call' && predicate.fn.name === 'false') {
    return true;
  }
  const at = positionAt(predicate);
  return at !== undefined && !(Number.isInteger(at) && at >= 1);
});

/**
 * Whether an expression returns at most one item, as Saxon infers it before evaluating: a
 * literal, a function call, an operator, the context item, a range variable, a filter with a
 * predicate that keeps one position on nodes or on values (not on a mix of both), and a path
 * from one node whose every step selects at most one node (`self`, an attribute by name, a step
 * that keeps one position) or one value. Saxon counts `..` as a step that may select several.
 *
 * @param expr - The expression.
 * @returns `false` when it may return several items.
 * @example
 * ```ts
 * atMostOne(compileXPath('@currencyID', {})); // true
 * ```
 */
export const atMostOne: (expr: Expr) => boolean = memo((expr: Expr): boolean => {
  switch (expr.kind) {
    case 'filter': {
      // Saxon does not count a number predicate on a sequence of nodes and values as one item.
      return (
        atMostOne(expr.base) ||
        (valueKind(expr.base) !== 'unknown' &&
          expr.predicates.some((predicate) => positionAt(predicate) !== undefined))
      );
    }
    case 'path': {
      return (
        (typeof expr.start === 'string' || atMostOne(expr.start)) &&
        expr.steps.every((step) =>
          step.kind === 'expression' ? atMostOne(step.expression) : !stepOrder(step).many,
        )
      );
    }
    case 'sequence':
    case 'union': {
      return false;
    }
    case 'variable': {
      return expr.range === true;
    }
    default: {
      return true;
    }
  }
});

/**
 * Whether an expression is a number literal.
 *
 * @param expr - The expression.
 * @returns `true` for `1`, `2.5`, `1e0`.
 */
function isNumberLiteral(expr: Expr): expr is Extract<Expr, { kind: 'literal' }> {
  return expr.kind === 'literal' && isNumeric(expr.value);
}

/**
 * What a path step selects from one node.
 *
 * @param step - The step.
 * @returns Its shape.
 * @example
 * ```ts
 * stepShape({ axis: 'child', kind: 'axis', predicates: [], test: { kind: 'node' } }); // nodes
 * ```
 */
export function stepShape(step: Step): StepShape {
  let shape = shapes.get(step);
  if (shape === undefined) {
    if (step.kind === 'axis') {
      shape = { kind: 'nodes', order: stepOrder(step) };
    } else {
      const order = nodeOrder(step.expression);
      const kind = valueKind(step.expression);
      shape =
        order === undefined
          ? { kind: kind === 'nodes' || kind === 'unknown' ? 'unknown' : 'atomic' }
          : { kind: 'nodes', order };
    }
    shapes.set(step, shape);
  }
  return shape;
}

/**
 * How an axis step's nodes are ordered: forward axes (and reverse ones, which Saxon reverses)
 * in document order; `attribute`, `child`, the sibling axes, `parent` and `self`, and any test
 * that matches neither elements nor documents (`text()`), give peers; `self` and an attribute by
 * name, and a step with a predicate that keeps one position, give at most one node.
 *
 * @param step - The axis step.
 * @returns Its order.
 */
function stepOrder(step: Extract<Step, { kind: 'axis' }>): NodeOrder {
  const { axis, test } = step;
  const one =
    axis === 'self' ||
    (axis === 'attribute' &&
      test.kind === 'name' &&
      test.local !== undefined &&
      test.namespace !== undefined) ||
    step.predicates.some((predicate) => positionAt(predicate) !== undefined);
  return {
    attributes: axis === 'attribute',
    many: !one,
    ordered: true,
    peer: PEER.has(axis) || !matchesElements(test),
    subtree: SUBTREE.has(axis),
  };
}

/**
 * Whether a node test may match an element (or a document node).
 *
 * @param test - The test.
 * @returns `false` for `text()`, `comment()` and `processing-instruction()`.
 */
function matchesElements(test: NodeTest): boolean {
  switch (test.kind) {
    case 'either': {
      return matchesElements(test.left) || matchesElements(test.right);
    }
    case 'name':
    case 'node': {
      return true;
    }
    default: {
      return false;
    }
  }
}

/**
 * How the nodes of an expression are ordered when it selects nodes.
 *
 * @param expr - The expression.
 * @returns Its order; `undefined` when it is not known to select nodes.
 * @example
 * ```ts
 * nodeOrder(compileXPath('cbc:Note', { cbc: NS.cbc })); // many, ordered, peers
 * ```
 */
export const nodeOrder: (expr: Expr) => NodeOrder | undefined = memo(
  (expr: Expr): NodeOrder | undefined => {
    switch (expr.kind) {
      case 'call': {
        return expr.fn.name === 'current' ? ONE : undefined;
      }
      case 'context': {
        return CONTEXT_ITEM;
      }
      case 'filter': {
        const order = nodeOrder(expr.base);
        return order === undefined ? undefined : { ...order, many: !atMostOne(expr) };
      }
      case 'path': {
        let order = startOrder(expr.start);
        for (const step of planned(expr.start, expr.steps)) {
          const shape = stepShape(step);
          if (shape.kind !== 'nodes') {
            return undefined;
          }
          order = slash(order, shape.order);
        }
        // A path's nodes are sorted where its steps need it.
        return { ...order, ordered: true };
      }
      case 'sequence': {
        return sequenceOrder(expr.items);
      }
      case 'union': {
        const merged = mergedUnion(expr);
        if (merged !== undefined) {
          return nodeOrder(merged);
        }
        const subtree = [expr.left, expr.right].every((side) => nodeOrder(side)?.subtree === true);
        return { attributes: false, many: true, ordered: true, peer: false, subtree };
      }
      case 'variable': {
        return expr.range === true ? ONE : undefined;
      }
      default: {
        return undefined;
      }
    }
  },
);

/**
 * How the nodes of a sequence expression of several items are ordered, as Saxon says of one: for
 * steps from the context item without predicates, peers when all are child steps, within the
 * subtree when all are on subtree axes, and in order for `(@x, y)` (an attribute step then a child
 * step); nothing known otherwise.
 *
 * @param items - The sequence's items.
 * @returns Their order, or `undefined` when they are not known to be nodes.
 */
function sequenceOrder(items: readonly Expr[]): NodeOrder | undefined {
  const axes = items.map(bareAxis);
  if (axes.every((axis) => axis !== undefined)) {
    return {
      attributes: false,
      many: true,
      ordered: axes.length === 2 && axes[0] === 'attribute' && axes[1] === 'child',
      peer: axes.every((axis) => axis === 'child'),
      subtree: axes.every((axis) => SUBTREE.has(axis)),
    };
  }
  return valueKind({ items, kind: 'sequence' }) === 'nodes' ? UNKNOWN : undefined;
}

/**
 * The axis of an expression that is one step from the context item without predicates.
 *
 * @param expr - The expression.
 * @returns The axis, or `undefined` for any other expression.
 */
function bareAxis(expr: Expr): Axis | undefined {
  if (expr.kind !== 'path' || expr.start !== 'context' || expr.steps.length !== 1) {
    return undefined;
  }
  const [step] = expr.steps;
  return step?.kind === 'axis' && step.predicates.length === 0 ? step.axis : undefined;
}

/**
 * How the items a path starts from are ordered.
 *
 * @param start - The path's start.
 * @returns One node for the root and the context item; otherwise the start's order, or nothing
 *   known.
 * @example
 * ```ts
 * startOrder('root').many; // false
 * ```
 */
export function startOrder(start: 'context' | 'root' | Expr): NodeOrder {
  if (typeof start === 'string') {
    return start === 'context' ? CONTEXT_ITEM : ONE;
  }
  return nodeOrder(start) ?? UNKNOWN;
}

/**
 * Whether Saxon reads a step's nodes in document order as they come, without sorting them: the
 * step's nodes are ordered, and the path so far is one node, or its nodes are ordered and the
 * step selects attributes, or within the subtree of nodes none of which contains another.
 *
 * @param start - How the path so far is ordered.
 * @param step - How the step's nodes from one node are ordered.
 * @returns `true` when the step needs no sort.
 * @example
 * ```ts
 * naturallySorted(startOrder('root'), followingSiblings); // true
 * ```
 */
export function naturallySorted(start: NodeOrder, step: NodeOrder): boolean {
  const from = promote(start);
  const to = promote(step);
  if (!to.ordered) {
    return false;
  }
  if (!start.many) {
    return true;
  }
  return from.ordered && (to.attributes || (from.peer && to.subtree));
}

/**
 * How a path's nodes are ordered after one more step, before any sort.
 *
 * @param start - How the path so far is ordered.
 * @param step - How the step's nodes from one node are ordered.
 * @returns The order of the path with the step.
 * @example
 * ```ts
 * slash(startOrder('context'), children); // many, ordered, peers
 * ```
 */
export function slash(start: NodeOrder, step: NodeOrder): NodeOrder {
  const from = promote(start);
  const to = promote(step);
  return {
    attributes: false,
    many: start.many || step.many,
    ordered: naturallySorted(start, step),
    peer: from.peer && to.peer,
    subtree: from.subtree && to.subtree,
  };
}

/**
 * The order of at most one node: ordered and peers, whatever else is known.
 *
 * @param order - The order.
 * @returns The order, ordered and peers when it holds one node.
 */
function promote(order: NodeOrder): NodeOrder {
  return order.many ? order : { ...order, ordered: true, peer: true };
}

/** A path step as the evaluator reads it. */
export interface PlannedStep {
  /** What the step selects from one node. */
  readonly shape: StepShape;
  /** Whether Saxon sorts the step's nodes, which reads them all, for a consumer of their order. */
  readonly sorts: boolean;
  /** The step. */
  readonly step: Step;
}

/** How the evaluator reads a path. */
export interface PathPlan {
  /** Its first step with predicates as a join with `current()`, when it is one. */
  readonly join: EqualityJoin | undefined;
  /**
   * The one node the path starts from when it leaves the context node at once: how many parents
   * up, or the root. `undefined` for any other path.
   */
  readonly origin: 'root' | number | undefined;
  /**
   * The strings a path with an `origin` reads of `current()` (see {@link outerStrings}): it
   * selects the same items from the same origin and strings, whatever node it is evaluated from.
   * `undefined` when it reads anything else of its outer focus, or has no `origin`.
   */
  readonly outer: readonly Expr[] | undefined;
  /** Its steps. */
  readonly steps: readonly PlannedStep[];
}

/**
 * A path from one node through child steps without predicates to a child step whose predicate
 * compares strings of each node with strings of `current()`, as
 * `../../cac:AllowanceCharge[cbc:ID = current()/cbc:ID and ...]` does: only the nodes that share a
 * string can pass, so the predicates need testing on those alone.
 */
export interface EqualityJoin {
  /** The position, in the plan's steps, of the step after the one with the predicates. */
  readonly next: number;
  /** The comparisons that every node the first predicate keeps passes. */
  readonly on: readonly {
    /** The strings of a node, read from it. */
    readonly inner: Expr;
    /** The strings of `current()`. */
    readonly outer: Expr;
  }[];
  /** The child steps from the path's origin, the last one with the predicates. */
  readonly path: readonly AxisStep[];
  /** The predicates. */
  readonly predicates: readonly Expr[];
}

/** An axis step. */
type AxisStep = Extract<Step, { kind: 'axis' }>;

/** The nodes of a step whose nodes are known only when it is evaluated, sorted. */
const SORTED: NodeOrder = { ...UNKNOWN, ordered: true };

/**
 * How the evaluator reads a path: Saxon's steps (see {@link planned}), what each selects, and
 * whether Saxon sorts it, from the order of the path so far; and what the path reads of the focus
 * it is evaluated in. Decided once for the path.
 *
 * @param start - Where the path starts.
 * @param steps - Its steps.
 * @returns The plan.
 * @example
 * ```ts
 * pathPlan('context', compileXPath('../cbc:ID', ns).steps).steps; // the parent step, then a child step
 * ```
 */
export function pathPlan(start: 'context' | 'root' | Expr, steps: readonly Step[]): PathPlan {
  let plan = paths.get(steps);
  if (plan === undefined) {
    let order = startOrder(start);
    const read = planned(start, steps).map((step): PlannedStep => {
      const shape = stepShape(step);
      if (shape.kind !== 'nodes') {
        // Atomic values need no sort; nodes known only when evaluated are sorted.
        const sorts = shape.kind === 'unknown';
        order = sorts ? SORTED : order;
        return { shape, sorts, step };
      }
      const sorts = !naturallySorted(order, shape.order);
      const next = slash(order, shape.order);
      order = sorts ? { ...next, ordered: true } : next;
      return { shape, sorts, step };
    });
    const inner = read.findIndex(({ step }) => !isParentStep(step));
    const up = fromContext(start) ? (inner === -1 ? read.length : inner) : 0;
    const origin = start === 'root' ? start : up === 0 ? undefined : up;
    plan = {
      join: origin === undefined ? undefined : equalityJoin(read, up),
      origin,
      outer: origin === undefined ? undefined : outerStrings({ kind: 'path', start, steps }),
      steps: read,
    };
    paths.set(steps, plan);
  }
  return plan;
}

/**
 * Whether a step is `..`.
 *
 * @param step - The step.
 * @returns `true` for `parent::node()` without predicates.
 */
function isParentStep(step: Step): boolean {
  return (
    step.kind === 'axis' &&
    step.axis === 'parent' &&
    step.test.kind === 'node' &&
    step.predicates.length === 0
  );
}

/**
 * The join a path makes with `current()` at its first step with predicates (see
 * {@link EqualityJoin}). The step's predicates must not select by position, as a position counts
 * the nodes the join leaves out. A node that fails one of the first predicate's comparisons fails
 * the predicate, even when another part of the `and` raises an error: `and` is false when either
 * operand is (see `logical()` in the evaluator).
 *
 * @param steps - The path's steps, as planned.
 * @param from - The position of the first step after the path's origin.
 * @returns The join, or `undefined` when the path makes none.
 */
function equalityJoin(steps: readonly PlannedStep[], from: number): EqualityJoin | undefined {
  const path: AxisStep[] = [];
  for (const { step } of steps.slice(from)) {
    if (step.kind !== 'axis' || step.axis !== 'child') {
      return undefined;
    }
    path.push(step);
    const { predicates } = step;
    const [first] = predicates;
    if (first !== undefined) {
      const on = predicates.some(isPositional) ? [] : conjuncts(first).flatMap(joinedOn);
      return on.length === 0 ? undefined : { next: from + path.length, on, path, predicates };
    }
  }
  return undefined;
}

/**
 * The operands of an `and`, however nested.
 *
 * @param expr - The expression.
 * @returns Its operands; the expression itself when it is no `and`.
 */
function conjuncts(expr: Expr): readonly Expr[] {
  return expr.kind === 'and' ? [...conjuncts(expr.left), ...conjuncts(expr.right)] : [expr];
}

/**
 * The sides of an `=` between strings of a node and strings of `current()`, either way round.
 *
 * @param expr - The expression.
 * @returns The sides; none for any other expression.
 */
function joinedOn(expr: Expr): EqualityJoin['on'] {
  if (expr.kind !== 'comparison' || expr.operator !== '=') {
    return [];
  }
  return [
    { inner: expr.left, outer: expr.right },
    { inner: expr.right, outer: expr.left },
  ].filter(({ inner, outer }) => purePath(inner) && goesDown(inner.steps) && isOuterStrings(outer));
}

/**
 * Whether an expression is `current()`.
 *
 * @param expr - The expression.
 * @returns `true` for a call of `current()`.
 */
function isCurrent(expr: Expr | undefined): boolean {
  return expr?.kind === 'call' && expr.fn.name === 'current';
}

/**
 * Whether an expression, as an operand of a general comparison, holds strings of `current()` and
 * raises no error when that is a node: `current()`, a path from it that goes down (see
 * {@link goesDown}), or `string(current())`.
 *
 * @param expr - The expression.
 * @returns `true` for such an operand.
 */
function isOuterStrings(expr: Expr): boolean {
  return (
    isCurrent(expr) ||
    isStringOfCurrent(expr) ||
    (expr.kind === 'path' &&
      typeof expr.start !== 'string' &&
      isCurrent(expr.start) &&
      goesDown(expr.steps))
  );
}

/**
 * Whether steps are child and attribute steps without predicates. Every reader then reads their
 * nodes in document order, where along another axis a comparison reads them as they come, so that
 * equal strings in document order may still raise different errors; and they stay within one
 * node, so nodes side by side each read their own part of the document. Nested nodes still share
 * theirs, and a path within another predicate reads the strings of one `current()` again for each
 * node that predicate tests. No rule of the official stylesheets does either.
 *
 * @param steps - The steps.
 * @returns `true` for `cac:TaxCategory/cbc:ID` and `cbc:Amount/@currencyID`.
 */
function goesDown(steps: readonly Step[]): boolean {
  return steps.every(
    (step) =>
      step.kind === 'axis' &&
      (step.axis === 'child' || step.axis === 'attribute') &&
      step.predicates.length === 0,
  );
}

/**
 * Whether an expression is `string(current())`.
 *
 * @param expr - The expression.
 * @returns `true` for that call.
 */
function isStringOfCurrent(expr: Expr): boolean {
  return expr.kind === 'call' && expr.fn.name === 'string' && isCurrent(expr.args[0]);
}

/**
 * What an expression reads of `current()`, when it reads only strings of it: operands of general
 * comparisons, which atomize them, and `string(current())`. Its value is then the same wherever
 * those strings, and the item, position and size it is evaluated from, are the same.
 *
 * @param expr - The expression.
 * @returns The expressions of those strings, in order; `undefined` when it reads a variable or
 *   anything else of `current()`.
 */
function outerStrings(expr: Expr): readonly Expr[] | undefined {
  if (isStringOfCurrent(expr)) {
    return [expr];
  }
  if (isCurrent(expr) || expr.kind === 'variable') {
    return undefined;
  }
  const found: Expr[] = [];
  for (const sub of subexpressions(expr)) {
    const strings = expr.kind === 'comparison' && isOuterStrings(sub) ? [sub] : outerStrings(sub);
    if (strings === undefined) {
      return undefined;
    }
    found.push(...strings);
  }
  return found;
}

/**
 * The steps of a path as Saxon evaluates them. `//` before a child step that does not select by
 * position is one descendant step (`//cac:InvoiceLine[cbc:ID = 1]` is
 * `descendant::cac:InvoiceLine[cbc:ID = 1]`). A path from the context item whose first two steps
 * are `descendant::x/child::y`, neither selecting by position, selects the descendants `y` of its
 * child elements that have a parent `x` (`child::*\/descendant::y[parent::x]`), which come in
 * document order.
 *
 * @param start - Where the path starts.
 * @param steps - Its steps.
 * @returns The steps to evaluate.
 * @example
 * ```ts
 * planned('root', compiled.steps); // the steps, with `//x` as `descendant::x`
 * ```
 */
export function planned(start: 'context' | 'root' | Expr, steps: readonly Step[]): readonly Step[] {
  let plan = plans.get(steps);
  if (plan === undefined) {
    const merged: Step[] = [];
    let skip = false;
    for (const [index, step] of steps.entries()) {
      const next = steps[index + 1];
      if (skip) {
        skip = false;
      } else if (
        step.kind === 'axis' &&
        step.axis === 'descendant-or-self' &&
        step.test.kind === 'node' &&
        step.predicates.length === 0 &&
        next?.kind === 'axis' &&
        next.axis === 'child' &&
        !next.predicates.some(isPositional)
      ) {
        merged.push({ ...next, axis: 'descendant' });
        skip = true;
      } else {
        merged.push(step);
      }
    }
    plan = fromContext(start) ? descendantChildren(merged) : merged;
    plans.set(steps, plan);
  }
  return plan;
}

/**
 * Whether a path starts from the context item: no start, or `.`.
 *
 * @param start - Where the path starts.
 * @returns `true` for the context item.
 */
function fromContext(start: 'context' | 'root' | Expr): boolean {
  return start === 'context' || (typeof start !== 'string' && start.kind === 'context');
}

/**
 * Saxon's rewrite of `descendant::x/child::y` from the context item into
 * `child::*\/descendant::y[parent::x]`, when neither step selects by position and `x` tests
 * elements.
 *
 * @param steps - The steps.
 * @returns The steps, rewritten when they start that way.
 */
function descendantChildren(steps: readonly Step[]): readonly Step[] {
  const [first, second, ...rest] = steps;
  if (
    first?.kind !== 'axis' ||
    first.axis !== 'descendant' ||
    first.test.kind !== 'name' ||
    first.predicates.some(isPositional) ||
    second?.kind !== 'axis' ||
    second.axis !== 'child' ||
    second.predicates.some(isPositional)
  ) {
    return steps;
  }
  const parent: Expr = {
    kind: 'path',
    start: 'context',
    steps: [{ axis: 'parent', kind: 'axis', predicates: first.predicates, test: first.test }],
  };
  return [
    {
      axis: 'child',
      kind: 'axis',
      predicates: [],
      test: { kind: 'name', local: undefined, namespace: undefined },
    },
    { ...second, axis: 'descendant', predicates: [parent, ...second.predicates] },
    ...rest,
  ];
}

/**
 * A union Saxon evaluates as one path: two paths from the same place through the same steps
 * without predicates but the last, whose last steps are on the same axis and either have no
 * predicates (`a | b`, `@a | @b`, `x/a | x/b`: the step then tests either name) or test the same
 * nodes with one predicate each that does not select by position (`x[p] | x[q]` is `x[p or q]`).
 * The nodes then come in document order.
 *
 * @param expr - The union.
 * @returns The path, or `undefined` when Saxon keeps the union.
 * @example
 * ```ts
 * mergedUnion(compileXPath('cac:InvoiceLine | cac:CreditNoteLine', ns)); // one child step
 * ```
 */
export function mergedUnion(expr: UnionExpr): Expr | undefined {
  let merged = unions.get(expr);
  if (merged === undefined) {
    merged = mergeUnion(expr.left, expr.right) ?? null;
    unions.set(expr, merged);
  }
  return merged ?? undefined;
}

/**
 * Merges the operands of a union into one path when Saxon does.
 *
 * @param left - The left operand.
 * @param right - The right operand.
 * @returns The path, or `undefined`.
 */
function mergeUnion(left: Expr, right: Expr): Expr | undefined {
  if (
    left.kind !== 'path' ||
    right.kind !== 'path' ||
    typeof left.start !== 'string' ||
    left.start !== right.start ||
    left.steps.length !== right.steps.length
  ) {
    return undefined;
  }
  const a = left.steps.at(-1);
  const b = right.steps.at(-1);
  const prefix = left.steps.slice(0, -1);
  if (
    a?.kind !== 'axis' ||
    b?.kind !== 'axis' ||
    a.axis !== b.axis ||
    !prefix.every((step, index) => bare(step) && sameStep(step, right.steps[index]))
  ) {
    return undefined;
  }
  const [p, other] = a.predicates;
  const [q, more] = b.predicates;
  let last: Step | undefined;
  if (p === undefined && q === undefined) {
    last = { ...a, test: { kind: 'either', left: a.test, right: b.test } };
  } else if (
    p !== undefined &&
    q !== undefined &&
    other === undefined &&
    more === undefined &&
    !isPositional(p) &&
    !isPositional(q) &&
    sameStep({ ...a, predicates: [] }, { ...b, predicates: [] })
  ) {
    last = { ...a, predicates: [{ kind: 'or', left: p, right: q }] };
  }
  return last === undefined
    ? undefined
    : { kind: 'path', start: left.start, steps: [...prefix, last] };
}

/**
 * Whether a step is an axis step without predicates.
 *
 * @param step - The step.
 * @returns `true` for `child::cac:InvoiceLine`, `false` for `cac:InvoiceLine[1]`.
 */
function bare(step: Step): boolean {
  return step.kind === 'axis' && step.predicates.length === 0;
}

/**
 * Whether two axis steps without predicates select the same nodes.
 *
 * @param a - The first step.
 * @param b - The second step.
 * @returns `true` when their axes and node tests are the same.
 */
function sameStep(a: Step, b: Step | undefined): boolean {
  return (
    a.kind === 'axis' &&
    b?.kind === 'axis' &&
    bare(b) &&
    a.axis === b.axis &&
    JSON.stringify(a.test) === JSON.stringify(b.test)
  );
}

/**
 * Whether an expression reads anything of its focus but its context item, position and size:
 * a variable, or `current()`. An expression that does not gives the same value wherever it is
 * evaluated from the same item, position and size, so a step whose predicates do not selects the
 * same nodes from a node wherever the path is evaluated.
 *
 * @param expr - The expression.
 * @returns `true` when it refers to a variable or calls `current()`, anywhere in it.
 * @example
 * ```ts
 * readsOuterFocus(compileXPath('cbc:ID = current()/cbc:ID', ns)); // true
 * ```
 */
export function readsOuterFocus(expr: Expr): boolean {
  let answer = outerReads.get(expr);
  if (answer === undefined) {
    answer =
      expr.kind === 'variable' ||
      (expr.kind === 'call' && expr.fn.name === 'current') ||
      subexpressions(expr).some(readsOuterFocus);
    outerReads.set(expr, answer);
  }
  return answer;
}

/** A general comparison. */
type ComparisonExpr = Extract<Expr, { kind: 'comparison' }>;

/**
 * A general comparison `=` or `!=` of the context node's siblings with a value that holds strings
 * only, as `cbc:ID = following-sibling::*\/cbc:ID` compares each line with the lines after it.
 *
 * @example
 * ```ts
 * const plan: SiblingComparison = siblingComparison(compiled)!; // compiled: cbc:ID = following-sibling::*\/cbc:ID
 * plan.axis; // 'following-sibling'
 * ```
 */
export interface SiblingComparison {
  /** The sibling axis of the sibling side's first step. */
  readonly axis: 'following-sibling' | 'preceding-sibling';
  /** The other side: a string literal, or a path of axis steps without predicates. */
  readonly other: Expr;
  /** The sibling side's steps after the first, from each sibling; `undefined` for none. */
  readonly rest: Expr | undefined;
  /** The sibling side's first step's node test. */
  readonly test: NodeTest;
}

/**
 * Whether a general comparison is `=` or `!=` of a path along a sibling axis from the context
 * item with a side that holds strings only, and neither side can raise an error from a node: the
 * sibling side is a path from the context item (`following-sibling::*\/cbc:ID`,
 * `./preceding-sibling::x`) whose steps are axis steps without predicates, and the other side is
 * a string literal or such a path. Each side then holds untyped or string values only, which
 * compare as strings, so the comparison holds when some pair of values is equal (`=`) or differs
 * (`!=`), whatever the order the sides are read in.
 *
 * @param expr - The comparison.
 * @returns The sibling side's axis, test and further steps, and the other side; `undefined` for
 *   any other comparison.
 * @example
 * ```ts
 * siblingComparison(compileXPath('cbc:ID = following-sibling::*\/cbc:ID', ns))?.axis; // 'following-sibling'
 * ```
 */
export function siblingComparison(expr: ComparisonExpr): SiblingComparison | undefined {
  let answer = siblingSides.get(expr);
  if (answer === undefined) {
    answer = null;
    if (expr.operator === '=' || expr.operator === '!=') {
      for (const [side, other] of [
        [expr.left, expr.right],
        [expr.right, expr.left],
      ] as const) {
        const [first, ...rest] = side.kind === 'path' && purePath(side) ? side.steps : [];
        if (
          first?.kind === 'axis' &&
          (first.axis === 'following-sibling' || first.axis === 'preceding-sibling') &&
          (purePath(other) || (other.kind === 'literal' && other.value.type === 'xs:string'))
        ) {
          answer = {
            axis: first.axis,
            other,
            rest: rest.length === 0 ? undefined : { kind: 'path', start: 'context', steps: rest },
            test: first.test,
          };
          break;
        }
      }
    }
    siblingSides.set(expr, answer);
  }
  return answer ?? undefined;
}

/**
 * Whether an expression is a path from the context item of axis steps without predicates, which
 * selects nodes from a node without raising an error.
 *
 * @param expr - The expression.
 * @returns `true` for such a path.
 */
function purePath(expr: Expr): expr is Extract<Expr, { kind: 'path' }> {
  return (
    expr.kind === 'path' &&
    (expr.start === 'context' ||
      (typeof expr.start !== 'string' && expr.start.kind === 'context')) &&
    expr.steps.every((step) => step.kind === 'axis' && step.predicates.length === 0)
  );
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
