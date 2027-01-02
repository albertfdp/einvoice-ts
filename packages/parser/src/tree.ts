/**
 * Building the `UblTree` the XPath evaluator reads: the document as an XSLT processor sees it,
 * with names resolved against the namespace declarations in scope and every node numbered in
 * document order.
 *
 * Internal, next to what `parse()` builds: nothing here is exported from the package index.
 */
import type { XmlNode } from '@rgrove/parse-xml';

import { XmlSyntaxError } from '@einvoice-ts/core';
import {
  XmlCdata,
  XmlComment,
  XmlElement,
  XmlProcessingInstruction,
  XmlText,
} from '@rgrove/parse-xml';

import type {
  UblChildNode,
  UblDocumentNode,
  UblElement,
  UblText,
  UblTree,
} from '../../core/src/tree';

import { createLocator } from './locations';
import { isNamespaceDeclaration, XML_NAMESPACE } from './namespaces';
import { readXml, withoutBom } from './xml';

/** Namespace URI the `xmlns` prefix stands for, which no declaration may bind. */
const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';

/**
 * The namespace declarations in scope on an element: its own, over those of its ancestors. The
 * tree keeps each declaration once, with when in the walk it came into scope and went out of it,
 * so a document whose many elements each declare a prefix, under many declarations of its
 * document element, takes memory in proportion to its declarations, not to their product, and a
 * lookup takes time that does not grow with how many ancestors declare something.
 *
 * @example
 * ```ts
 * parseTree(xml).scopes.get(element)?.get('cbc'); // the URI cbc is bound to there
 * ```
 */
export interface Scope {
  /**
   * The namespace URI a prefix is bound to.
   *
   * @param prefix - The prefix; `''` for the default namespace.
   * @returns The URI (`''` where `xmlns=""` undeclares the default namespace), or `undefined` when
   *   the prefix is not declared.
   */
  readonly get: (prefix: string) => string | undefined;
}

/** A node under construction: the tree's readonly shapes, writable while the walk fills them. */
type Writable<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[] ? U[] : T[K] };

/**
 * A parsed document with what the XPath data model leaves out and the UBL 2.1 structure step
 * reads: the elements that hold a CDATA section, and the namespace declarations in scope on each
 * element.
 *
 * @example
 * ```ts
 * const { cdata, root, scopes } = parseTree(xml);
 * scopes.get(root)?.get('cbc'); // 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2'
 * ```
 */
export interface ParsedTree extends UblTree {
  /**
   * The elements that hold a CDATA section among their children, even an empty one: XML Schema
   * counts it as text where only elements may be, which the text nodes no longer show.
   */
  readonly cdata: ReadonlySet<UblElement>;
  /** The namespace declarations in scope on each element, which resolve a QName in a value. */
  readonly scopes: ReadonlyMap<UblElement, Scope>;
}

/**
 * Parses XML text into the tree the XPath evaluator reads.
 *
 * Every element and attribute keeps its name as written (`name()` returns it, and the official
 * Schematron's locations use it) next to its namespace URI and local name. Namespace declarations
 * are not attributes. Text nodes keep whitespace and merge CDATA sections, and none is empty;
 * comments and processing instructions are nodes. Offsets count UTF-16 code units of the text after
 * its byte order mark, as the parser's locations do. A document type declaration is dropped, so a
 * document with an internal DTD subset is outside what the tree models: its attribute defaults are
 * not applied.
 *
 * The document must be namespace-well-formed, as the official pipeline's parsers require (xmllint
 * reports a namespace error, Saxon refuses to read it): every name a qualified name, every prefix
 * declared, no prefix declared with an empty namespace, `xml` and `xmlns` and their namespaces
 * bound only as XML Namespaces allows, and no two attributes of an element with one expanded name.
 *
 * @param xml - The document, as text.
 * @returns The document node, the document element, and what the structure step reads besides.
 * @throws {XmlSyntaxError} When the text is not well-formed XML, not namespace-well-formed, has no
 *   document element, or its elements nest deeper than 1,000 levels.
 * @example
 * ```ts
 * const { root } = parseTree('<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>');
 * root.local; // 'Invoice'
 * ```
 */
export function parseTree(xml: string): ParsedTree {
  const source = withoutBom(xml);
  const parsed = readXml(source, { preserveCdata: true, preserveComments: true });
  const cdata = new Set<UblElement>();
  const scopes = new Map<UblElement, Scope>();
  const bindings = createBindings();
  let order = 0;
  const document: Writable<UblDocumentNode> = {
    children: [],
    kind: 'document',
    order: order++,
    parent: undefined,
  };

  /**
   * The error for a namespace constraint a node breaks.
   *
   * @param problem - What is wrong.
   * @param offset - Where the node starts.
   * @returns The error, placed as the parser places a syntax error.
   */
  const namespaceError = (problem: string, offset: number): XmlSyntaxError => {
    const { column, line } = createLocator(source)(offset);
    const start = source.lastIndexOf('\n', offset - 1) + 1;
    const end = source.indexOf('\n', offset);
    const excerpt = source.slice(Math.max(start, offset - 60), end === -1 ? undefined : end);
    return new XmlSyntaxError(`${problem} (line ${String(line)}, column ${String(column)})`, {
      column,
      excerpt: excerpt.slice(0, 120),
      line,
    });
  };

  // The children are added to the parent's list one by one: spreading them into the arguments of
  // a call overflows the stack once an element holds about 120,000 nodes.
  const children = (
    nodes: readonly XmlNode[],
    parent: UblDocumentNode | UblElement,
    scope: Scope,
    result: UblChildNode[],
  ): void => {
    let text: undefined | Writable<UblText>;
    for (const node of nodes) {
      if (node instanceof XmlText) {
        if (node instanceof XmlCdata && parent.kind === 'element') {
          cdata.add(parent);
        }
        // Text and CDATA sections next to each other are one text node, as XPath sees them.
        text ??= { end: node.end, kind: 'text', order, parent, start: node.start, value: '' };
        text.value += node.text;
        text.end = node.end;
        continue;
      }
      if (text !== undefined && text.value !== '') {
        order += 1;
        result.push(text);
      }
      text = undefined;
      result.push(child(node, parent, scope));
    }
    if (text !== undefined && text.value !== '') {
      order += 1;
      result.push(text);
    }
  };

  const child = (
    node: XmlNode,
    parent: UblDocumentNode | UblElement,
    scope: Scope,
  ): UblChildNode => {
    if (node instanceof XmlElement) {
      return element(node, parent, scope);
    }
    const base = { end: node.end, order: order++, parent, start: node.start };
    if (node instanceof XmlComment) {
      return { ...base, kind: 'comment', value: node.content };
    }
    // Without the document type and the XML declaration, parse-xml yields nothing else.
    /* v8 ignore next 3 -- @preserve */
    if (!(node instanceof XmlProcessingInstruction)) {
      throw new TypeError(`Unexpected ${node.type} node.`);
    }
    if (node.name.includes(':')) {
      throw namespaceError(
        `The processing instruction target ${node.name} holds a colon, which XML Namespaces forbids.`,
        node.start,
      );
    }
    return { ...base, kind: 'processing-instruction', name: node.name, value: node.content };
  };

  const element = (
    node: XmlElement,
    parent: UblDocumentNode | UblElement,
    outer: Scope,
  ): UblElement => {
    const problem = declarationProblem(node.attributes);
    if (problem !== undefined) {
      throw namespaceError(problem, node.start);
    }
    const declared = declarationsOf(node.attributes);
    const opened = declared === undefined ? undefined : bindings.open(declared);
    const scope = opened?.scope ?? outer;
    // A name resolved in the element's scope; an unprefixed attribute is in no namespace, not in
    // the default one.
    const resolve = (
      name: string,
      attribute: boolean,
    ): { local: string; namespace: string; prefix: string } => {
      if (!isQName(name)) {
        throw namespaceError(`${name} is not a qualified name.`, node.start);
      }
      const prefix = prefixOf(name);
      const bound = bindings.get(prefix);
      if (prefix !== '' && bound === undefined) {
        throw namespaceError(`The prefix ${prefix} of ${name} is not declared.`, node.start);
      }
      return {
        local: prefix === '' ? name : name.slice(prefix.length + 1),
        namespace: attribute && prefix === '' ? '' : (bound ?? ''),
        prefix,
      };
    };
    const { local, namespace, prefix } = resolve(node.name, false);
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
      prefix,
      start: node.start,
    };
    scopes.set(result, scope);
    const expanded = new Set<string>();
    for (const [name, value] of Object.entries(node.attributes)) {
      if (isNamespaceDeclaration(name)) {
        continue;
      }
      const resolved = resolve(name, true);
      const key = `{${resolved.namespace}}${resolved.local}`;
      if (expanded.has(key)) {
        throw namespaceError(`${name} is a second attribute ${key} of ${node.name}.`, node.start);
      }
      expanded.add(key);
      result.attributes.push({
        kind: 'attribute',
        ...resolved,
        name,
        order: order++,
        parent: result,
        value,
      });
    }
    children(node.children, result, scope, result.children);
    opened?.close();
    return result;
  };

  children(parsed.children, document, bindings.root, document.children);
  const root = document.children.find((node): node is UblElement => node.kind === 'element');
  /* v8 ignore next 3 -- @preserve: parse-xml rejects a document without a document element. */
  if (root === undefined) {
    throw new XmlSyntaxError('No document element.', { column: 1, excerpt: '', line: 1 });
  }
  return { cdata, document, root, scopes };
}

/**
 * The namespace declarations an element makes.
 *
 * @param attributes - The element's attributes, declarations included.
 * @returns The URI each prefix is bound to (`''` for the default namespace), or `undefined` when
 *   the element declares nothing.
 */
function declarationsOf(
  attributes: Readonly<Record<string, string>>,
): ReadonlyMap<string, string> | undefined {
  let own: Map<string, string> | undefined;
  for (const [name, value] of Object.entries(attributes)) {
    if (isNamespaceDeclaration(name)) {
      own ??= new Map();
      own.set(name === 'xmlns' ? '' : name.slice('xmlns:'.length), value);
    }
  }
  return own;
}

/** The namespace declarations in scope as the walk goes, and on each element once it is over. */
interface Bindings {
  /**
   * The URI a prefix is bound to where the walk is.
   *
   * @param prefix - The prefix; `''` for the default namespace.
   * @returns The URI, or `undefined` when the prefix is not declared.
   */
  readonly get: (prefix: string) => string | undefined;
  /**
   * Opens the scope of an element the walk enters, with the declarations it makes.
   *
   * @param declared - What the element declares.
   * @returns Its scope, which answers as it does now after the walk has left the element, and
   *   what closes it as the walk leaves the element, binding each prefix it declared as it was
   *   outside it.
   */
  readonly open: (declared: ReadonlyMap<string, string>) => {
    readonly close: () => void;
    readonly scope: Scope;
  };
  /** The scope outside the document element: the `xml` prefix only. */
  readonly root: Scope;
}

/**
 * The bindings of a walk. Each prefix has the URI it is bound to now, for the walk's lookups, and
 * the history of its bindings: the moment each began, by a clock that ticks as an element that
 * declares something is entered or left, and its URI. An element's scope is the moment it was
 * entered, and a lookup there finds the binding that held then by a binary search of the prefix's
 * history, so that neither the scope nor the lookup grows with the declarations above it.
 *
 * @returns The bindings, with only `xml` bound.
 */
function createBindings(): Bindings {
  const current = new Map<string, string>([['xml', XML_NAMESPACE]]);
  const history = new Map<string, { clocks: number[]; uris: (string | undefined)[] }>([
    ['xml', { clocks: [0], uris: [XML_NAMESPACE] }],
  ]);
  let clock = 0;
  const bind = (prefix: string, uri: string | undefined): void => {
    const past = history.get(prefix) ?? { clocks: [], uris: [] };
    history.set(prefix, past);
    past.clocks.push(clock);
    past.uris.push(uri);
    if (uri === undefined) {
      current.delete(prefix);
    } else {
      current.set(prefix, uri);
    }
  };
  const at = (moment: number): Scope => ({
    get: (prefix) => {
      const past = history.get(prefix);
      if (past === undefined) {
        return undefined;
      }
      // The last binding that began at the moment or before it.
      let low = 0;
      let high = past.clocks.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (Number(past.clocks[middle]) <= moment) {
          low = middle + 1;
        } else {
          high = middle;
        }
      }
      return past.uris[low - 1];
    },
  });
  return {
    get: (prefix) => current.get(prefix),
    open: (declared) => {
      clock += 1;
      const before: (string | undefined)[] = [];
      for (const [prefix, uri] of declared) {
        before.push(current.get(prefix));
        bind(prefix, uri);
      }
      const scope = at(clock);
      return {
        close: () => {
          clock += 1;
          let index = 0;
          for (const prefix of declared.keys()) {
            bind(prefix, before[index]);
            index += 1;
          }
        },
        scope,
      };
    },
    root: at(0),
  };
}

/**
 * What is wrong with the namespace declarations of an element, as XML Namespaces 1.0 constrains
 * them: a declaration's name must be a qualified name; `xmlns` and its namespace cannot be bound;
 * `xml` can be bound only to its own namespace, and that namespace to no other prefix; and a
 * prefix cannot be declared with an empty namespace.
 *
 * @param attributes - The element's attributes, declarations included.
 * @returns The first problem, or `undefined` when there is none.
 */
function declarationProblem(attributes: Readonly<Record<string, string>>): string | undefined {
  for (const [name, value] of Object.entries(attributes)) {
    if (!isNamespaceDeclaration(name)) {
      continue;
    }
    const prefix = name === 'xmlns' ? '' : name.slice('xmlns:'.length);
    if (!isQName(name)) {
      return `${name} is not a qualified name.`;
    }
    if (prefix === 'xmlns') {
      return `${name} declares the prefix xmlns, which is reserved.`;
    }
    if (value === XMLNS_NAMESPACE) {
      return `${name} binds the namespace reserved for xmlns.`;
    }
    if (prefix === 'xml' ? value !== XML_NAMESPACE : value === XML_NAMESPACE) {
      return prefix === 'xml'
        ? `${name} binds the prefix xml to another namespace than its own.`
        : `${name} binds the namespace of the prefix xml to another prefix.`;
    }
    if (prefix !== '' && value === '') {
      return `${name} declares the prefix ${prefix} with no namespace.`;
    }
  }
  return undefined;
}

/**
 * Whether a name that XML takes is also a qualified name: no colon, or one colon between a prefix
 * and a local part that starts as a name starts (not with a digit, `-`, `.`, `·` or a combining
 * character, which a name may hold only after its first character).
 *
 * @param name - The name, as written.
 * @returns `true` for a qualified name.
 */
function isQName(name: string): boolean {
  const colon = name.indexOf(':');
  if (colon === -1) {
    return true;
  }
  const first = name.charCodeAt(colon + 1);
  // The characters a name may hold, but not start with: `-`, `.`, digits, `·`, combining marks.
  const nameOnly =
    first === 0x2d ||
    first === 0x2e ||
    (first >= 0x30 && first <= 0x39) ||
    first === 0xb7 ||
    (first >= 0x300 && first <= 0x36f) ||
    first === 0x203f ||
    first === 0x2040;
  return colon > 0 && colon < name.length - 1 && !name.includes(':', colon + 1) && !nameOnly;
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
