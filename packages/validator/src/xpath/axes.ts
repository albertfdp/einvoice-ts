/**
 * Navigating the tree along XPath's axes, testing nodes against node tests, and putting nodes in
 * document order.
 */
import type { UblElement, UblNode } from '../../../core/src/tree';

/**
 * An axis of the subset: every XPath 1.0 axis except `namespace`.
 *
 * @example
 * ```ts
 * const axis: Axis = 'preceding-sibling';
 * ```
 */
export type Axis =
  | 'ancestor'
  | 'ancestor-or-self'
  | 'attribute'
  | 'child'
  | 'descendant'
  | 'descendant-or-self'
  | 'following'
  | 'following-sibling'
  | 'parent'
  | 'preceding'
  | 'preceding-sibling'
  | 'self';

/**
 * A node test: a name test (`cbc:ID`, `*`, `cbc:*`, `*:ID`), a kind test (`node()`, `text()`,
 * `comment()`, `processing-instruction()`), or either of two, which is how Saxon evaluates a
 * union of two steps on the same axis (`cac:InvoiceLine | cac:CreditNoteLine`).
 *
 * @example
 * ```ts
 * const test: NodeTest = { kind: 'name', local: 'ID', namespace: NS.cbc };
 * ```
 */
export type NodeTest =
  | { readonly kind: 'comment' | 'node' | 'text' }
  | { readonly kind: 'either'; readonly left: NodeTest; readonly right: NodeTest }
  | {
      readonly kind: 'name';
      /** The local name; `undefined` matches any. */
      readonly local: string | undefined;
      /** The namespace URI; `undefined` matches any. */
      readonly namespace: string | undefined;
    }
  | {
      readonly kind: 'processing-instruction';
      /** The target; `undefined` matches any. */
      readonly target: string | undefined;
    };

/** The axes that run backwards in document order, along which positions count from the node. */
const REVERSE: ReadonlySet<Axis> = new Set([
  'ancestor',
  'ancestor-or-self',
  'parent',
  'preceding',
  'preceding-sibling',
]);

/**
 * Whether an axis runs backwards in document order.
 *
 * @param axis - The axis.
 * @returns `true` for `ancestor`, `ancestor-or-self`, `parent`, `preceding` and
 *   `preceding-sibling`.
 * @example
 * ```ts
 * isReverseAxis('parent'); // true
 * ```
 */
export function isReverseAxis(axis: Axis): boolean {
  return REVERSE.has(axis);
}

/**
 * The nodes on an axis from a node, in axis order: nearest first on a reverse axis, document
 * order on a forward one.
 *
 * @param axis - The axis.
 * @param node - The node to start from.
 * @returns The nodes.
 * @example
 * ```ts
 * axisNodes('child', tree.root).length; // the number of child nodes
 * ```
 */
export function axisNodes(axis: Axis, node: UblNode): UblNode[] {
  switch (axis) {
    case 'ancestor': {
      return ancestors(node);
    }
    case 'ancestor-or-self': {
      return [node, ...ancestors(node)];
    }
    case 'attribute': {
      return node.kind === 'element' ? [...node.attributes] : [];
    }
    case 'child': {
      return node.kind === 'element' || node.kind === 'document' ? [...node.children] : [];
    }
    case 'descendant': {
      return descendants(node);
    }
    case 'descendant-or-self': {
      return [node, ...descendants(node)];
    }
    case 'following': {
      return descendants(rootOf(node)).filter(
        (other) => other.order > node.order && !ancestors(other).includes(node),
      );
    }
    case 'following-sibling': {
      return siblings(node, 'following');
    }
    case 'parent': {
      return node.parent === undefined ? [] : [node.parent];
    }
    case 'preceding': {
      const above = new Set<UblNode>(ancestors(node));
      return descendants(rootOf(node))
        .filter((other) => other.order < node.order && !above.has(other))
        .reverse();
    }
    case 'preceding-sibling': {
      return siblings(node, 'preceding');
    }
    case 'self': {
      return [node];
    }
  }
}

/**
 * The nodes on an axis from a node that pass a node test, in axis order.
 *
 * The children of an element with a given name are kept once they are asked for, so that a rule
 * that reads the same children from many places (each line compared with every line after it)
 * reads each element's children once.
 *
 * @param axis - The axis.
 * @param test - The node test.
 * @param node - The node to start from.
 * @returns The nodes.
 * @example
 * ```ts
 * selectNodes('child', { kind: 'name', local: 'ID', namespace: NS.cbc }, line); // the line's cbc:ID
 * ```
 */
export function selectNodes(axis: Axis, test: NodeTest, node: UblNode): readonly UblNode[] {
  if (
    axis === 'child' &&
    node.kind === 'element' &&
    test.kind === 'name' &&
    test.local !== undefined &&
    test.namespace !== undefined
  ) {
    return childrenNamed(node, test.namespace, test.local);
  }
  return axisNodes(axis, node).filter((candidate) => matchesNodeTest(test, candidate, axis));
}

/** The element children of each element, by namespace and local name, once asked for. */
const named = new WeakMap<UblElement, Map<string, Map<string, UblElement[]>>>();

/**
 * The element children of an element with a name.
 *
 * @param element - The element.
 * @param namespace - The namespace URI of the name.
 * @param local - The local name.
 * @returns The children, in document order.
 */
function childrenNamed(element: UblElement, namespace: string, local: string): UblElement[] {
  let byNamespace = named.get(element);
  if (byNamespace === undefined) {
    byNamespace = new Map();
    for (const child of element.children) {
      if (child.kind === 'element') {
        const byLocal = byNamespace.get(child.namespace) ?? new Map<string, UblElement[]>();
        byNamespace.set(child.namespace, byLocal);
        const same = byLocal.get(child.local);
        if (same === undefined) {
          byLocal.set(child.local, [child]);
        } else {
          same.push(child);
        }
      }
    }
    named.set(element, byNamespace);
  }
  return byNamespace.get(namespace)?.get(local) ?? [];
}

/**
 * Whether a node passes a node test on an axis. A name test selects the axis's principal node
 * kind: attributes on the attribute axis, elements on every other.
 *
 * @param test - The node test.
 * @param node - The node.
 * @param axis - The axis the node was reached on.
 * @returns Whether it passes.
 * @example
 * ```ts
 * matchesNodeTest({ kind: 'node' }, tree.root, 'self'); // true
 * ```
 */
export function matchesNodeTest(test: NodeTest, node: UblNode, axis: Axis): boolean {
  switch (test.kind) {
    case 'comment':
    case 'text': {
      return node.kind === test.kind;
    }
    case 'either': {
      return matchesNodeTest(test.left, node, axis) || matchesNodeTest(test.right, node, axis);
    }
    case 'name': {
      return (
        node.kind === (axis === 'attribute' ? 'attribute' : 'element') &&
        (test.namespace === undefined || node.namespace === test.namespace) &&
        (test.local === undefined || node.local === test.local)
      );
    }
    case 'node': {
      return true;
    }
    case 'processing-instruction': {
      return (
        node.kind === 'processing-instruction' &&
        (test.target === undefined || node.name === test.target)
      );
    }
  }
}

/**
 * Puts nodes in document order, without duplicates.
 *
 * @param nodes - The nodes, in any order, of one tree.
 * @returns The distinct nodes, in document order.
 * @example
 * ```ts
 * documentOrder([b, a, b]); // [a, b]
 * ```
 */
export function documentOrder(nodes: Iterable<UblNode>): UblNode[] {
  return [...new Set(nodes)].sort((a, b) => a.order - b.order);
}

/**
 * The root of the tree a node is in.
 *
 * @param node - The node.
 * @returns The document node, or the topmost ancestor of a tree without one.
 * @example
 * ```ts
 * rootOf(tree.root) === tree.document; // true
 * ```
 */
export function rootOf(node: UblNode): UblNode {
  let top = node;
  while (top.parent !== undefined) {
    top = top.parent;
  }
  return top;
}

/**
 * The ancestors of a node, nearest first.
 *
 * @param node - The node.
 * @returns Its parent, the parent's parent and so on up to the root.
 */
function ancestors(node: UblNode): UblNode[] {
  const result: UblNode[] = [];
  for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
    result.push(parent);
  }
  return result;
}

/**
 * The descendants of a node, in document order: children and their children, never attributes.
 *
 * @param node - The node.
 * @returns The descendants.
 */
function descendants(node: UblNode): UblNode[] {
  const result: UblNode[] = [];
  const walk = (parent: UblNode): void => {
    if (parent.kind === 'element' || parent.kind === 'document') {
      for (const child of parent.children) {
        result.push(child);
        walk(child);
      }
    }
  };
  walk(node);
  return result;
}

/**
 * The siblings of a node on one side, nearest first. Attributes and document nodes have none.
 *
 * @param node - The node.
 * @param side - Which side.
 * @returns The siblings.
 */
function siblings(node: UblNode, side: 'following' | 'preceding'): UblNode[] {
  if (node.kind === 'attribute' || node.kind === 'document') {
    return [];
  }
  const children: readonly UblNode[] = node.parent.children;
  const index = children.indexOf(node);
  return side === 'following' ? children.slice(index + 1) : children.slice(0, index).reverse();
}
