/**
 * The XML writer: a tiny element tree and the one function that turns it into text.
 *
 * The writer knows nothing about UBL. It decides how an element is spelled (empty element,
 * one-line leaf or an indented block), where the line breaks go and how values are escaped;
 * which elements exist and in which order is decided by `serialize.ts` from the runtime schema.
 * Keeping the two apart is what makes the output deterministic: the same tree always produces
 * byte-identical text.
 *
 * @module
 */

import { escapeAttribute, escapeText } from './escape';

/** An XML attribute, already namespace-prefixed and in the order it must be written. */
export interface XmlAttribute {
  /** Attribute name as written, e.g. `currencyID` or `xmlns:cac`. */
  readonly name: string;
  /** Unescaped attribute value. */
  readonly value: string;
}

/**
 * An element of the output tree: a name, its attributes and either children or text.
 *
 * An element with children is written as an indented block; an element with a non-empty `text`
 * is written on one line; anything else becomes an empty element (`<cac:X/>`). `text` is ignored
 * when `children` is not empty - UBL has no mixed content.
 *
 * @example
 * ```ts
 * const amount: XmlElement = {
 *   attributes: [{ name: 'currencyID', value: 'EUR' }],
 *   children: [],
 *   name: 'cbc:PayableAmount',
 *   text: '100.00',
 * };
 * ```
 */
export interface XmlElement {
  /** Attributes, in the order they are written. */
  readonly attributes: readonly XmlAttribute[];
  /** Child elements, in the order they are written. */
  readonly children: readonly XmlElement[];
  /** Qualified element name, e.g. `cbc:ID`. */
  readonly name: string;
  /** Text content of a leaf, unescaped. */
  readonly text?: string;
}

/** How the document is laid out: whether it is declared, and what one indentation level is. */
export interface XmlWriteOptions {
  /** Whether to prepend the XML declaration. */
  readonly declaration: boolean;
  /** One level of indentation, or `false` for no formatting whitespace at all. */
  readonly indent: false | string;
}

/** The XML declaration this library writes; UBL documents are always UTF-8. */
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';

/**
 * Writes an element and its descendants as lines into `lines`.
 *
 * @param element - The element to write.
 * @param depth - How many indentation levels to prefix.
 * @param indent - One level of indentation, or `false` for no formatting whitespace.
 * @param lines - Accumulator the caller joins.
 */
function writeElement(
  element: XmlElement,
  depth: number,
  indent: false | string,
  lines: string[],
): void {
  const pad = indent === false ? '' : indent.repeat(depth);
  const attributes = element.attributes
    .map((attribute) => ` ${attribute.name}="${escapeAttribute(attribute.value)}"`)
    .join('');
  const open = `${pad}<${element.name}${attributes}`;
  if (element.children.length > 0) {
    lines.push(`${open}>`);
    for (const child of element.children) {
      writeElement(child, depth + 1, indent, lines);
    }
    lines.push(`${pad}</${element.name}>`);
  } else if (element.text === undefined || element.text === '') {
    lines.push(`${open}/>`);
  } else {
    lines.push(`${open}>${escapeText(element.text)}</${element.name}>`);
  }
}

/**
 * Renders a document: the optional declaration followed by the root element.
 *
 * @param root - The root element.
 * @param options - Declaration and indentation.
 * @returns The XML document as a string, without a trailing newline.
 * @example
 * ```ts
 * writeDocument({ attributes: [], children: [], name: 'a', text: 'x' }, {
 *   declaration: false,
 *   indent: '  ',
 * }); // '<a>x</a>'
 * ```
 */
export function writeDocument(root: XmlElement, options: XmlWriteOptions): string {
  const lines: string[] = options.declaration ? [XML_DECLARATION] : [];
  writeElement(root, 0, options.indent, lines);
  return lines.join(options.indent === false ? '' : '\n');
}
