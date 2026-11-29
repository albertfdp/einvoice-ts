import type { Document, DocumentKind } from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { schemaFor, walk } from '@einvoice-ts/core/schema';
import { describe, expect, it } from 'vitest';

import { serialize } from '../src/index.ts';
import { fullCreditNote, fullInvoice } from './fixtures.ts';

// Every node of a schema tree; shared subtrees are the same object and are visited once.
const everyNode = (root: SchemaNode): Set<SchemaNode> => {
  const nodes = new Set<SchemaNode>();
  const visit = (node: SchemaNode): void => {
    if (nodes.has(node)) {
      return;
    }
    nodes.add(node);
    for (const child of node.children ?? []) {
      visit(child);
    }
  };
  visit(root);
  return nodes;
};

// `cbc:PayableAmount@currencyID` style labels of every attribute of a schema tree.
const everyAttribute = (root: SchemaNode): Set<string> => {
  const labels = new Set<string>();
  for (const node of everyNode(root)) {
    for (const attribute of node.attrs ?? []) {
      labels.add(`${node.ns}:${node.name}@${attribute.name}`);
    }
  }
  return labels;
};

// The nodes and attributes a fixture actually populates.
const populated = (document: Document): { attributes: Set<string>; nodes: Set<SchemaNode> } => {
  const nodes = new Set<SchemaNode>();
  const attributes = new Set<string>();
  walk(document, document.kind, (node, value) => {
    nodes.add(node);
    if (typeof value !== 'object' || value === null) {
      return;
    }
    for (const attribute of node.attrs ?? []) {
      if (attribute.prop in value) {
        attributes.add(`${node.ns}:${node.name}@${attribute.name}`);
      }
    }
  });
  return { attributes, nodes };
};

const names = (nodes: Iterable<SchemaNode>): string[] =>
  [...nodes].map((node) => `${node.ns}:${node.name}`).sort();

describe.each<[DocumentKind, Document]>([
  ['Invoice', fullInvoice],
  ['CreditNote', fullCreditNote],
])('the %s fixture', (kind, document) => {
  const schema = schemaFor(kind);
  const { attributes, nodes } = populated(document);

  it('populates every element of the schema', () => {
    expect(names([...everyNode(schema)].filter((node) => !nodes.has(node)))).toStrictEqual([]);
  });

  it('populates every attribute of the schema', () => {
    expect([...everyAttribute(schema)].filter((label) => !attributes.has(label))).toStrictEqual([]);
  });

  it('serializes every element of the schema', () => {
    const xml = serialize(document);
    const missing = [...everyNode(schema)].filter(
      (node) => node.ns !== 'ubl' && !xml.includes(`<${node.ns}:${node.name}`),
    );
    expect(names(missing)).toStrictEqual([]);
  });
});
