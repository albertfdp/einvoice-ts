/**
 * The serializer: a document of the model plus the runtime schema, in; deterministic UBL 2.1
 * XML, out.
 *
 * The schema decides everything about the output - which elements exist, in which order they are
 * written, which of them repeat and which attributes each leaf carries - so the shape of the
 * object being serialized never influences the shape of the XML. Properties the schema does not
 * know (the `kind` discriminant, anything a caller added) are ignored, absent properties are
 * skipped, and nothing is computed, defaulted or reformatted: `createInvoice()` and
 * `createCreditNote()` own defaults and totals, the validator owns the rules.
 *
 * @module
 */

import type { Document, DocumentKind, ModelPath, UncheckedDocument } from '@einvoice-ts/core';
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { nonXmlChar, NS } from '@einvoice-ts/core';
import { schemaFor, toXPath } from '@einvoice-ts/core/schema';

import type { XmlAttribute, XmlElement } from './writer';

import { writeDocument } from './writer';

/**
 * How the XML is laid out. Both options only affect whitespace and the prolog; the elements,
 * their order and their content are always the same.
 *
 * @example
 * ```ts
 * serialize(invoice, { declaration: false, indent: false }); // one line, no prolog
 * serialize(invoice, { indent: '\t' }); // tab-indented
 * ```
 */
export interface SerializeOptions {
  /**
   * Whether to start the output with `<?xml version="1.0" encoding="UTF-8"?>`.
   *
   * @default true
   */
  readonly declaration?: boolean;
  /**
   * One level of indentation: a number of spaces, the exact string to use, or `false` for no
   * line breaks and no indentation at all.
   *
   * @default 2
   */
  readonly indent?: false | number | string;
}

/**
 * Whether a value is absent and must not produce any XML.
 *
 * @param value - Any model value.
 * @returns `true` for `undefined` and `null`.
 */
function isAbsent(value: unknown): value is null | undefined {
  return value === undefined || value === null;
}

/**
 * Whether a value is an array, without widening it to `any[]`.
 *
 * @param value - Any model value.
 * @returns `true` for arrays.
 */
function isArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/**
 * Whether a value is a plain `{ ... }` record.
 *
 * A `Decimal`, a `Date` or any other class instance passes `typeof value === 'object'` but is
 * never a model leaf - the model holds decimals and dates as strings - so instances are rejected
 * here instead of being written as an empty element.
 *
 * @param value - Any model value.
 * @returns `true` only for object literals.
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value instanceof Object && Object.getPrototypeOf(value) === Object.prototype;
}

/**
 * Names the type of a value for an error message.
 *
 * @param value - The offending value.
 * @returns `an array`, or the `typeof` of the value.
 */
function describe(value: unknown): string {
  return isArray(value) ? 'an array' : typeof value;
}

/**
 * Names the type of a value that was found where a leaf was expected, naming the class of an
 * instance so `a Decimal` and `a Date` are recognizable.
 *
 * @param value - The offending value.
 * @returns E.g. `number`, `a Decimal`.
 */
function describeLeaf(value: unknown): string {
  return value instanceof Object ? `a ${value.constructor.name}` : describe(value);
}

/**
 * The builder that would have turned the offending value into what the serializer expects.
 *
 * @param kind - Which document is being serialized.
 * @returns The sentence appended to every "this is not a string" error.
 */
function normalizeHint(kind: DocumentKind): string {
  return kind === 'Invoice'
    ? 'use createInvoice() to normalize input.'
    : 'use createCreditNote() to normalize input.';
}

/**
 * The element name as written: the root is in the default namespace, everything else is
 * prefixed.
 *
 * @param node - The schema node.
 * @returns E.g. `Invoice` or `cbc:ID`.
 */
function qualifiedName(node: SchemaNode): string {
  return node.ns === 'ubl' ? node.name : `${node.ns}:${node.name}`;
}

/**
 * How often an element may occur, for an error message.
 *
 * @param node - The schema node.
 * @returns E.g. `1..*` or `1..2`.
 */
function occurrence(node: SchemaNode): string {
  return `${String(node.min)}..${node.max === Infinity ? '*' : String(node.max)}`;
}

/**
 * The "this leaf is not a string" error, with the XPath of the element and the builder that
 * would have normalized the value.
 *
 * @param path - Model path of the offending value.
 * @param kind - Which document is being serialized.
 * @param got - What was found instead, as it should read in the message.
 * @returns The error to throw.
 */
function leafTypeError(path: ModelPath, kind: DocumentKind, got: string): TypeError {
  return new TypeError(
    `Expected a string or an object at \`${toXPath(path, kind)}\`, got ${got}: ${normalizeHint(kind)}`,
  );
}

/**
 * A text or an attribute value, checked to hold only characters XML 1.0 allows. Escaping cannot
 * help with the others: XML has no way at all to write them, not even a character reference, so
 * the output would not be well-formed.
 *
 * @param text - The text or the attribute value.
 * @param path - Model path of the element, or of the attribute.
 * @param kind - Which document is being serialized.
 * @returns The text.
 * @throws {RangeError} When the text holds a character XML 1.0 does not allow.
 */
function xmlText(text: string, path: ModelPath, kind: DocumentKind): string {
  const offending = nonXmlChar(text);
  if (offending !== undefined) {
    throw new RangeError(
      `Cannot write U+${offending.toString(16).toUpperCase().padStart(4, '0')} at \`${toXPath(path, kind)}\`: XML 1.0 does not allow the character, not even as a character reference.`,
    );
  }
  return text;
}

/**
 * Builds a text element: its attributes in schema order, then its content.
 *
 * A leaf is either a plain string or a plain object carrying a `value` property and one property
 * per attribute of the element. Anything else is a value the builder should have normalized: a
 * number or a boolean, a class instance such as a `Decimal` or a `Date`, or an object whose
 * properties the schema does not know at all (a typo like `{ amount: '1.00' }` would otherwise
 * be written as an empty element and lose the amount silently). An object with no properties is
 * not an error - it is how the unchecked model spells an element that was present but empty.
 *
 * @param node - The schema node of the leaf.
 * @param value - The model value at `path`.
 * @param path - Model path of `value`.
 * @param kind - Which document is being serialized.
 * @returns The element to write.
 * @throws {TypeError} When the value is not a string or a recognizable leaf object, or when one
 *   of its attributes or its `value` is not a string.
 * @throws {RangeError} When its text or an attribute value holds a character XML 1.0 does not
 *   allow.
 */
function buildLeaf(
  node: SchemaNode,
  value: unknown,
  path: ModelPath,
  kind: DocumentKind,
): XmlElement {
  const name = qualifiedName(node);
  if (typeof value === 'string') {
    return { attributes: [], children: [], name, text: xmlText(value, path, kind) };
  }
  if (!isPlainObject(value)) {
    throw leafTypeError(path, kind, describeLeaf(value));
  }

  const record = value;
  const known = new Set(['value', ...(node.attrs ?? []).map((attribute) => attribute.prop)]);
  const keys = Object.keys(record);
  if (keys.length > 0 && !keys.some((key) => known.has(key))) {
    throw leafTypeError(path, kind, 'an object with no `value` and no known attribute');
  }

  const attributes: XmlAttribute[] = [];
  for (const attribute of node.attrs ?? []) {
    const raw = record[attribute.prop];
    if (isAbsent(raw)) {
      continue;
    }
    if (typeof raw !== 'string') {
      throw new TypeError(
        `Expected a string at \`${toXPath([...path, attribute.prop], kind)}\`, got ${describe(raw)}: ${normalizeHint(kind)}`,
      );
    }
    attributes.push({ name: attribute.name, value: xmlText(raw, [...path, attribute.prop], kind) });
  }

  const text = record['value'];
  if (isAbsent(text)) {
    return { attributes, children: [], name };
  }
  if (typeof text !== 'string') {
    throw new TypeError(
      `Expected a string at \`${toXPath(path, kind)}\`, got ${describe(text)}: ${normalizeHint(kind)}`,
    );
  }

  return { attributes, children: [], name, text: xmlText(text, path, kind) };
}

/**
 * Builds an element and everything below it, walking the schema rather than the value.
 *
 * @param node - The schema node of `value`.
 * @param value - The model value at `path`.
 * @param path - Model path of `value`.
 * @param kind - Which document is being serialized.
 * @returns The element to write.
 * @throws {TypeError} When the value does not have the shape the schema node describes.
 * @throws {RangeError} When a text or an attribute value holds a character XML 1.0 does not
 *   allow.
 */
function buildElement(
  node: SchemaNode,
  value: unknown,
  path: ModelPath,
  kind: DocumentKind,
): XmlElement {
  // A node without children is exactly a `kind: 'text'` node: it carries text and attributes.
  const schemaChildren = node.children;
  if (schemaChildren === undefined) {
    return buildLeaf(node, value, path, kind);
  }
  if (typeof value !== 'object' || isArray(value)) {
    throw new TypeError(
      `Expected an object at \`${toXPath(path, kind)}\`, got ${describe(value)}.`,
    );
  }

  const record = value as Record<string, unknown>;
  const children: XmlElement[] = [];
  for (const child of schemaChildren) {
    const raw = record[child.prop];
    if (isAbsent(raw)) {
      continue;
    }
    const childPath: ModelPath = [...path, child.prop];
    if (child.max > 1) {
      if (!isArray(raw)) {
        throw new TypeError(
          `Expected an array at \`${toXPath(childPath, kind)}\`, which occurs ${occurrence(child)} times, got ${describe(raw)}.`,
        );
      }
      raw.forEach((item, index) => {
        if (!isAbsent(item)) {
          children.push(buildElement(child, item, [...childPath, index], kind));
        }
      });
    } else {
      if (isArray(raw)) {
        throw new TypeError(
          `Expected a single value at \`${toXPath(childPath, kind)}\`, which occurs at most once, got an array.`,
        );
      }
      children.push(buildElement(child, raw, childPath, kind));
    }
  }
  return { attributes: [], children, name: qualifiedName(node) };
}

/**
 * The kind of a document, checked at runtime so a JavaScript caller - or a `JSON.parse()` result
 * that TypeScript was told to trust - gets a message instead of a crash deep in the walk.
 *
 * @param document - The document to serialize.
 * @returns `Invoice` or `CreditNote`.
 * @throws {TypeError} When the argument is not an object, or when its `kind` is neither of the
 *   two document kinds.
 */
function documentKind(document: Document | UncheckedDocument): DocumentKind {
  const candidate: unknown = document;
  if (typeof candidate !== 'object' || candidate === null) {
    throw new TypeError(
      `serialize() expects an Invoice or CreditNote document, got ${candidate === null ? 'null' : typeof candidate}.`,
    );
  }
  const { kind } = candidate as { kind?: string };
  if (kind !== 'Invoice' && kind !== 'CreditNote') {
    throw new TypeError(
      `serialize() expects an Invoice or CreditNote document, got \`kind\` ${JSON.stringify(kind)}.`,
    );
  }
  return kind;
}

/**
 * Serializes an invoice or a credit note to UBL 2.1 XML.
 *
 * The output is deterministic: elements and attributes come out in the order of the Peppol BIS
 * Billing 3.0 syntax, never in the order of the object's keys, so two equal documents always
 * produce byte-identical XML. The root carries exactly three namespace declarations (the
 * document's own as the default namespace, `cac` and `cbc`); `UBLVersionID`, `UBLExtensions` and
 * the model's `kind` discriminant are never written.
 *
 * Nothing is defaulted, computed or reformatted here - run the document through `createInvoice()`
 * or `createCreditNote()` first if it needs that.
 *
 * @param document - A canonical (`Invoice`, `CreditNote`) or unchecked document.
 * @param options - Declaration and indentation; see {@link SerializeOptions}.
 * @returns The XML document, without a trailing newline.
 * @throws {TypeError} When the argument is not an invoice or credit note document; when a leaf
 *   holds something other than a string or a leaf object (an object with a `value` and/or a known
 *   attribute) - a number, a `Decimal`, a `Date` and a typo such as `{ amount: '1.00' }` are all
 *   errors rather than silently empty elements; when an aggregate holds something other than an
 *   object; or when an array is used for an element that does not repeat (or the other way round).
 * @throws {RangeError} When a text or an attribute value holds a character XML 1.0 does not allow
 *   (a control character other than tab, line feed and carriage return, `U+FFFE`, `U+FFFF`, or
 *   half of a surrogate pair), which no escape can write. The message names the XPath and the
 *   code point; `validate()` reports the same value as `EINV-XSD-LEXICAL`.
 * @example
 * ```ts
 * import { serialize } from '@einvoice-ts/serializer';
 *
 * serialize(invoice);
 * // <?xml version="1.0" encoding="UTF-8"?>
 * // <Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" ...>
 * //   <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#...</cbc:CustomizationID>
 * //   ...
 * // </Invoice>
 *
 * serialize(invoice, { declaration: false, indent: false }); // one line, no prolog
 * ```
 */
export function serialize(
  document: Document | UncheckedDocument,
  options: SerializeOptions = {},
): string {
  const { declaration = true, indent = 2 } = options;
  const kind = documentKind(document);
  const root = buildElement(schemaFor(kind), document, [], kind);
  return writeDocument(
    {
      attributes: [
        { name: 'xmlns', value: kind === 'Invoice' ? NS.invoice : NS.creditNote },
        { name: 'xmlns:cac', value: NS.cac },
        { name: 'xmlns:cbc', value: NS.cbc },
      ],
      children: root.children,
      name: root.name,
    },
    { declaration, indent: typeof indent === 'number' ? ' '.repeat(indent) : indent },
  );
}
