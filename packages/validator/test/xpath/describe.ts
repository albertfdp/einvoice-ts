/**
 * Writes the evaluator's results the way the conformance table writes Saxon's: an atomic value as
 * its type and canonical string, a node as its kind and the official Schematron's location of it.
 */
import type { UblNode } from '../../../core/src/tree.ts';
import type { XPathResult } from '../../src/xpath/evaluate.ts';
import type { Item, Sequence } from '../../src/xpath/values.ts';

import { isNode, stringOf } from '../../src/xpath/values.ts';

/**
 * A result as the table writes it.
 *
 * @param result - The evaluator's result.
 * @returns One string per item, or `error CODE`.
 */
export function describeResult(result: XPathResult<Sequence>): string[] {
  return result.ok ? result.value.map(describeItem) : [`error ${result.error.code}`];
}

/**
 * An item as the table writes it.
 *
 * @param item - The item.
 * @returns `type value` or `kind location`.
 */
export function describeItem(item: Item): string {
  return isNode(item) ? `${item.kind} ${location(item)}` : `${item.type} ${stringOf(item)}`;
}

/**
 * The location of a node, in the form of the official Schematron's `<Xpath>`: every step named as
 * written with its position among the siblings of that name.
 *
 * @param node - The node.
 * @returns The location; `/` for the document node.
 */
export function location(node: UblNode): string {
  if (node.kind === 'document') {
    return '/';
  }
  const parent = node.parent.kind === 'document' ? '' : location(node.parent);
  if (node.kind === 'attribute') {
    return `${parent}/@${node.name}`;
  }
  const siblings = node.parent.children.filter(
    (sibling) => sibling.kind === node.kind && stepName(sibling) === stepName(node),
  );
  const position = String(siblings.indexOf(node) + 1);
  return `${parent}/${stepName(node)}[${position}]`;
}

/**
 * The name a step of a location gives a node.
 *
 * @param node - A child node.
 * @returns `name` for an element, `text()`, `comment()` or `processing-instruction(target)`.
 */
function stepName(node: Exclude<UblNode, { kind: 'attribute' | 'document' }>): string {
  switch (node.kind) {
    case 'comment':
    case 'text': {
      return `${node.kind}()`;
    }
    case 'element': {
      return node.name;
    }
    case 'processing-instruction': {
      return `processing-instruction(${node.name})`;
    }
  }
}
