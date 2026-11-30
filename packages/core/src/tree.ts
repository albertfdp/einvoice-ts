/**
 * The XML tree the official Schematron reads: a namespace-resolved node tree with every name as
 * the document writes it, every node's parent and document order, and the source offsets of what
 * the text holds.
 *
 * Internal. Nothing here is exported from the package index. The parser builds the tree from
 * text and the validator's XPath evaluator reads it, so both see the document the way an XSLT
 * processor does: the document node, elements, attributes, text, comments and processing
 * instructions, with namespace declarations kept out of the attributes.
 *
 * A document type declaration is not part of the tree: the XML reader drops it, and never
 * expands an entity it defines, for safety. A document with an internal DTD subset is therefore
 * outside what the tree models: an XSLT processor applies the subset's attribute defaults and
 * normalizes its tokenized attribute values, and the tree has neither.
 */

/**
 * The document node, the root of the tree: the parent of the document element and of any comment
 * or processing instruction outside it.
 *
 * @example
 * ```ts
 * const tree = parseTree('<a/>');
 * tree.document.children[0] === tree.root; // true
 * ```
 */
export interface UblDocument {
  /** The document element, and the comments and processing instructions around it, in order. */
  readonly children: readonly UblChild[];
  /** Node kind. */
  readonly kind: 'document';
  /** Position in document order; the document node is first. */
  readonly order: number;
  /** A document node has no parent. */
  readonly parent: undefined;
}

/**
 * An element, with its name as written and as resolved.
 *
 * @example
 * ```ts
 * const { root } = parseTree('<Invoice xmlns="urn:x"><n:ID xmlns:n="urn:y">1</n:ID></Invoice>');
 * const id = root.children[0]; // { kind: 'element', local: 'ID', name: 'n:ID', namespace: 'urn:y', prefix: 'n', ... }
 * ```
 */
export interface UblElement {
  /** The attributes, in document order, without the namespace declarations. */
  readonly attributes: readonly UblAttribute[];
  /** The child nodes, in document order. */
  readonly children: readonly UblChild[];
  /** Offset just past the element's end tag (or past `/>`) in the source text. */
  readonly end: number;
  /** Node kind. */
  readonly kind: 'element';
  /** Local name, without the prefix. */
  readonly local: string;
  /** The qualified name as written, which is what XPath's `name()` returns. */
  readonly name: string;
  /** Namespace URI; the empty string when the element is in no namespace. */
  readonly namespace: string;
  /** Position in document order. */
  readonly order: number;
  /** The parent: the document node for the document element. */
  readonly parent: UblDocument | UblElement;
  /** The prefix as written; the empty string when the name has none. */
  readonly prefix: string;
  /** Offset of the start tag's `<` in the source text. */
  readonly start: number;
}

/**
 * An attribute. Namespace declarations (`xmlns`, `xmlns:*`) are not attributes.
 *
 * @example
 * ```ts
 * const { root } = parseTree('<a currencyID="DKK"/>');
 * root.attributes[0]?.value; // 'DKK'
 * ```
 */
export interface UblAttribute {
  /** Node kind. */
  readonly kind: 'attribute';
  /** Local name, without the prefix. */
  readonly local: string;
  /** The qualified name as written. */
  readonly name: string;
  /** Namespace URI; an unprefixed attribute is in no namespace. */
  readonly namespace: string;
  /** Position in document order: after its element, before the element's children. */
  readonly order: number;
  /** The element that carries the attribute. */
  readonly parent: UblElement;
  /** The prefix as written; the empty string when the name has none. */
  readonly prefix: string;
  /** The value, with references resolved. */
  readonly value: string;
}

/**
 * A text node: character data, CDATA sections included, with references resolved. Whitespace
 * between elements is kept, as an XSLT processor keeps it.
 *
 * @example
 * ```ts
 * const { root } = parseTree('<a>x &amp; <![CDATA[y]]></a>');
 * root.children[0]; // { kind: 'text', value: 'x & y', ... }
 * ```
 */
export interface UblText {
  /** Offset just past the text in the source. */
  readonly end: number;
  /** Node kind. */
  readonly kind: 'text';
  /** Position in document order. */
  readonly order: number;
  /** The element or document holding the text. */
  readonly parent: UblDocument | UblElement;
  /** Offset of the text's first character in the source. */
  readonly start: number;
  /** The characters. */
  readonly value: string;
}

/**
 * A comment.
 *
 * @example
 * ```ts
 * parseTree('<a><!-- note --></a>').root.children[0]; // { kind: 'comment', value: ' note ', ... }
 * ```
 */
export interface UblComment {
  /** Offset just past `-->` in the source. */
  readonly end: number;
  /** Node kind. */
  readonly kind: 'comment';
  /** Position in document order. */
  readonly order: number;
  /** The element or document holding the comment. */
  readonly parent: UblDocument | UblElement;
  /** Offset of `<!--` in the source. */
  readonly start: number;
  /** The comment's text, between `<!--` and `-->`. */
  readonly value: string;
}

/**
 * A processing instruction.
 *
 * @example
 * ```ts
 * parseTree('<a><?pi data?></a>').root.children[0]; // { kind: 'processing-instruction', name: 'pi', value: 'data', ... }
 * ```
 */
export interface UblProcessingInstruction {
  /** Offset just past `?>` in the source. */
  readonly end: number;
  /** Node kind. */
  readonly kind: 'processing-instruction';
  /** The target, which is the node's name. */
  readonly name: string;
  /** Position in document order. */
  readonly order: number;
  /** The element or document holding the instruction. */
  readonly parent: UblDocument | UblElement;
  /** Offset of `<?` in the source. */
  readonly start: number;
  /** The content after the target. */
  readonly value: string;
}

/**
 * A node that can be the child of an element or of the document node.
 *
 * @example
 * ```ts
 * const child: UblChild = tree.root.children[0];
 * ```
 */
export type UblChild = UblComment | UblElement | UblProcessingInstruction | UblText;

/**
 * Any node of the tree.
 *
 * @example
 * ```ts
 * const node: UblNode = tree.document;
 * ```
 */
export type UblNode = UblAttribute | UblChild | UblDocument;

/**
 * A parsed document: its document node and its document element.
 *
 * @example
 * ```ts
 * const tree: UblTree = parseTree(xml);
 * tree.root.local; // 'Invoice'
 * ```
 */
export interface UblTree {
  /** The document node, the root of the tree. */
  readonly document: UblDocument;
  /** The document element. */
  readonly root: UblElement;
}
