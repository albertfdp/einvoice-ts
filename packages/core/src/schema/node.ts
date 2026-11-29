/**
 * The shape of the runtime schema: one {@link SchemaNode} per element of the Peppol BIS Billing
 * 3.0 syntax, generated from the specification's structure files.
 *
 * The schema is data, not types: the parser maps XML onto the model with it, the serializer
 * writes elements in its order, the validator turns model paths into XPaths through it and the
 * builder reads defaults off it. Nothing in it is a description - those live in the JSDoc of the
 * generated model types.
 */

/** Namespace prefix of a schema node: the document root is `ubl`, aggregates `cac`, basics `cbc`. */
export type SchemaNamespace = 'cac' | 'cbc' | 'ubl';

/**
 * The UBL representation term of a text node, read off the element name (`...Amount`, `...ID`,
 * `...Indicator`, ...). Amounts, quantities, percentages and numerics carry decimals; binaries
 * carry base64.
 */
export type SchemaNodeType =
  | 'Amount'
  | 'Binary'
  | 'Boolean'
  | 'Code'
  | 'Date'
  | 'Identifier'
  | 'Numeric'
  | 'Percent'
  | 'Quantity'
  | 'Text'
  | 'Time';

/**
 * An XML attribute of a text node and the model property it maps to.
 *
 * @example
 * ```ts
 * import type { SchemaAttribute } from '@einvoice-ts/core/schema';
 *
 * const currency: SchemaAttribute = { name: 'currencyID', prop: 'currencyId', required: true };
 * ```
 */
export interface SchemaAttribute {
  /** Attribute name in the XML, e.g. `currencyID`. */
  readonly name: string;
  /** Property name in the model, e.g. `currencyId`. */
  readonly prop: string;
  /** Whether the specification requires the attribute. */
  readonly required: boolean;
}

/**
 * One element of the document structure: its XML name, its model property, its cardinality and,
 * for aggregates, its children in XSD sequence order.
 *
 * Nodes are shared by identity where the structure repeats itself (every `cac:TaxScheme` is the
 * same object), so they must be treated as immutable.
 *
 * @example
 * ```ts
 * import { invoiceSchema } from '@einvoice-ts/core/schema';
 *
 * const line = invoiceSchema.children?.find((node) => node.name === 'InvoiceLine');
 * line?.max; // Infinity
 * ```
 */
export interface SchemaNode {
  /** Attributes of a text node, in the order the specification lists them. */
  readonly attrs?: readonly SchemaAttribute[];
  /** Business terms (`BT-*`/`BG-*`) of the element, verbatim from the specification. */
  readonly bt?: readonly string[];
  /** Children of an aggregate, in XSD sequence order. */
  readonly children?: readonly SchemaNode[];
  /** Value the builder applies when the element is omitted. */
  readonly default?: string;
  /** The only value the element may carry. */
  readonly fixed?: string;
  /** Whether the element carries text (a leaf) or child elements. */
  readonly kind: 'complex' | 'text';
  /** Maximum occurrences: `1`, `2` or `Infinity`. */
  readonly max: number;
  /** Minimum occurrences. */
  readonly min: 0 | 1;
  /** Local element name, e.g. `CustomizationID`. */
  readonly name: string;
  /** Namespace prefix. */
  readonly ns: SchemaNamespace;
  /** Property name in the model, e.g. `customizationId` (`document` for the root). */
  readonly prop: string;
  /** Representation term of a text node. */
  readonly type?: SchemaNodeType;
}
