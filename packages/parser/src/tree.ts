/**
 * Building the `UblTree` the XPath evaluator reads: the document as an XSLT processor sees it,
 * with names resolved against the namespace declarations in scope and every node numbered in
 * document order.
 *
 * Internal, next to what `parse()` builds: nothing here is exported from the package index.
 */
import type {
  UblAttribute,
  UblChildNode,
  UblDocumentNode,
  UblElement,
  UblTree,
} from '@einvoice-ts/core/ubl';
import type { XmlNode } from '@rgrove/parse-xml';

import { XmlSyntaxError } from '@einvoice-ts/core';
import { XmlComment, XmlElement, XmlProcessingInstruction, XmlText } from '@rgrove/parse-xml';

import type { NamespaceScope } from './namespaces';

import {
  childScope,
  isNamespaceDeclaration,
  resolveAttribute,
  resolveElement,
  ROOT_SCOPE,
} from './namespaces';
import { readXml, withoutBom } from './xml';

/** A node under construction: the tree's readonly shapes, writable while the walk fills them. */
type Writable<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[] ? U[] : T[K] };

/**
 * Parses XML text into the tree the XPath evaluator reads.
 *
 * Every element and attribute keeps its name as written (`name()` returns it, and the official
 * Schematron's locations use it) next to its namespace URI and local name. An unbound prefix
 * leaves its element in no namespace, as `parse()` reads it. Namespace declarations are not
 * attributes. Text nodes keep whitespace and merge CDATA sections; comments and processing
 * instructions are nodes. Offsets count UTF-16 code units of the text after its byte order mark,
 * as the parser's locations do. A document type declaration is dropped, so a document with an
 * internal DTD subset is outside what the tree models: its attribute defaults are not applied.
 *
 * @param xml - The document, as text.
 * @returns The document node and the document element.
 * @throws {XmlSyntaxError} When the text is not well-formed XML, has no document element, or its
 *   elements nest deeper than 1,000 levels.
 * @example
 * ```ts
 * const { root } = parseTree('<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>');
 * root.local; // 'Invoice'
 * ```
 */
export function parseTree(xml: string): UblTree {
  const parsed = readXml(withoutBom(xml), { preserveComments: true });
  let order = 0;
  const document: Writable<UblDocumentNode> = {
    children: [],
    kind: 'document',
    order: order++,
    parent: undefined,
  };

  const child = (
    node: XmlNode,
    parent: UblDocumentNode | UblElement,
    scope: NamespaceScope,
  ): UblChildNode => {
    if (node instanceof XmlElement) {
      return element(node, parent, scope);
    }
    const base = { end: node.end, order: order++, parent, start: node.start };
    if (node instanceof XmlText) {
      return { ...base, kind: 'text', value: node.text };
    }
    if (node instanceof XmlComment) {
      return { ...base, kind: 'comment', value: node.content };
    }
    // Without the document type and the XML declaration, parse-xml yields nothing else.
    /* v8 ignore next 3 -- @preserve */
    if (!(node instanceof XmlProcessingInstruction)) {
      throw new TypeError(`Unexpected ${node.type} node.`);
    }
    return { ...base, kind: 'processing-instruction', name: node.name, value: node.content };
  };

  const element = (
    node: XmlElement,
    parent: UblDocumentNode | UblElement,
    outer: NamespaceScope,
  ): UblElement => {
    const scope = childScope(outer, node.attributes);
    const { local, namespace } = resolveElement(scope, node.name);
    const result: Writable<UblElement> = {
      attributes: [],
      children: [],
      end: node.end,
      kind: 'element',
      local,
      name: node.name,
      namespace,
      order: order++,
      parent,
      prefix: prefixOf(node.name),
      start: node.start,
    };
    for (const [name, value] of Object.entries(node.attributes)) {
      if (!isNamespaceDeclaration(name)) {
        const attribute: UblAttribute = {
          kind: 'attribute',
          ...resolveAttribute(scope, name),
          name,
          order: order++,
          parent: result,
          prefix: prefixOf(name),
          value,
        };
        result.attributes.push(attribute);
      }
    }
    result.children.push(...node.children.map((inner) => child(inner, result, scope)));
    return result;
  };

  document.children.push(...parsed.children.map((node) => child(node, document, ROOT_SCOPE)));
  const root = document.children.find((node): node is UblElement => node.kind === 'element');
  /* v8 ignore next 3 -- @preserve: parse-xml rejects a document without a document element. */
  if (root === undefined) {
    throw new XmlSyntaxError('No document element.', { column: 1, excerpt: '', line: 1 });
  }
  return { document, root };
}

/**
 * The prefix of a qualified name.
 *
 * @param name - The name as written.
 * @returns Everything before the first colon, or the empty string.
 */
function prefixOf(name: string): string {
  const colon = name.indexOf(':');
  return colon === -1 ? '' : name.slice(0, colon);
}
