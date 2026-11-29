/**
 * The intermediate representation of the Peppol BIS syntax structure (`structure/syntax/*.xml`
 * in `OpenPEPPOL/peppol-bis-invoice-3`), shared by the model, schema and paths generators.
 *
 * The VEFA structure format is a tree of `<Element>`s (each with a `cac:`/`cbc:` term, an optional
 * `cardinality`, metadata, `<Attribute>`s and children) whose root documents (`ubl-invoice.xml`,
 * `ubl-creditnote.xml`) splice in the shared `part/*.xml` files through `<Include>`. Parsing is
 * strict on purpose: an element the parser does not understand fails the build, so a spec bump
 * that changes the format is reviewed rather than silently generating something else.
 *
 * Everything here is a pure function of the XML text, so it is unit-tested from inline fixtures.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

/** The namespace prefixes a structure term may carry. */
export type StructureNamespace = 'cac' | 'cbc' | 'ubl';

/**
 * The UBL representation term of a basic element, derived from its local name (`...Amount`,
 * `...ID`, `...Indicator`, ...). This is what the runtime schema records as `type`.
 */
export type LeafType =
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

/** An XML attribute of a basic element, e.g. `currencyID` on an amount. */
export interface AttributeNode {
  /** `BT-*` ids the attribute carries (e.g. `BT-130` for `unitCode`). */
  readonly businessTerms: readonly string[];
  /** Code lists the attribute value must come from (structure identifiers, e.g. `ISO4217`). */
  readonly codeLists: readonly string[];
  /** `<DataType>`, when stated. */
  readonly dataType?: string;
  /** `<Description>`, whitespace-normalized. */
  readonly description?: string;
  /** `<Name>`, the attribute's business name. */
  readonly displayName?: string;
  /** `<Value type="EXAMPLE">`s, in document order. */
  readonly examples: readonly string[];
  /** Attribute name as written in the XML, e.g. `currencyID`. */
  readonly name: string;
  /** `false` when the structure marks the attribute `usage="Optional"`. */
  readonly required: boolean;
  /** Ids of the validation rules that reference the attribute. */
  readonly rules: readonly string[];
}

/** One element of the structure: the document root, an aggregate (`cac:`) or a basic (`cbc:`). */
export interface ElementNode {
  /** Attributes of a basic element, in document order; always empty for aggregates. */
  readonly attributes: readonly AttributeNode[];
  /** `BT-*`/`BG-*` ids, in document order (`BT-18, BT-122` yields two). */
  readonly businessTerms: readonly string[];
  /**
   * Why the cardinality differs from the structure, when a codegen override changed it, e.g.
   * `UBL 2.1; the Peppol structure says 0..1 and PEPPOL-EN16931-R002 enforces it`.
   */
  readonly cardinalityNote?: string;
  /** Child elements in XSD sequence order (the structure lists them that way); empty for leaves. */
  readonly children: readonly ElementNode[];
  /** Code lists the value must come from (structure identifiers, e.g. `UNCL5305`). */
  readonly codeLists: readonly string[];
  /** `<DataType>` as the structure states it (`Amount`, `Document Reference`, ...), when present. */
  readonly dataType?: string;
  /** `<Value type="DEFAULT">`: the value the builder applies when the element is omitted. */
  readonly defaultValue?: string;
  /** `<Description>`, whitespace-normalized. */
  readonly description?: string;
  /** `<Value type="EXAMPLE">`s, in document order. */
  readonly examples: readonly string[];
  /** `<Value type="FIXED">`: the only value the element may carry. */
  readonly fixedValue?: string;
  /** Local name, e.g. `CustomizationID`. */
  readonly local: string;
  /** Maximum occurrences: `1`, `2` or `Infinity` (`n`). */
  readonly max: number;
  /** Minimum occurrences. */
  readonly min: 0 | 1;
  /** `<Name>`, the business name (`Specification identifier`, `INVOICE LINE`), when present. */
  readonly name?: string;
  /** Namespace prefix of the term. */
  readonly ns: StructureNamespace;
  /** Terms from the root's children down to this element (the root itself has `[]`). */
  readonly path: readonly string[];
  /** Ids of the validation rules that reference the element. */
  readonly rules: readonly string[];
  /** Qualified term, e.g. `cbc:CustomizationID`. */
  readonly term: string;
}

/** A parsed root document (`ubl-invoice.xml` or `ubl-creditnote.xml`) with its includes resolved. */
export interface StructureDocument {
  /** `<Name>` of the structure, e.g. `PEPPOL BIS Invoice 3.0`. */
  readonly name: string;
  /** The document element (`ubl:Invoice` / `ubl:CreditNote`) and, below it, the whole tree. */
  readonly root: ElementNode;
  /** `<Term>` of the structure, e.g. `ubl-invoice`. */
  readonly term: string;
}

/** How {@link parseStructure} reaches the included part files and names the source in errors. */
export interface ParseStructureOptions {
  /** Returns the XML text of an `<Include>` href as written (e.g. `part/item.xml`). */
  readonly include: (href: string) => string;
  /** Path of the document being parsed, used in error messages. */
  readonly sourcePath: string;
}

type ReferenceType = 'BUSINESS_TERM' | 'CODE_LIST' | 'RULE';

const NAMESPACES: readonly StructureNamespace[] = ['cac', 'cbc', 'ubl'];
const CARDINALITY = /^([01])\.\.(\d+|n)$/;
const TERM = /^([a-z]+):([A-Za-z]+)$/;

/** Ordered suffix rules mapping a UBL local name to its representation term. */
const LEAF_TYPES: readonly (readonly [RegExp, LeafType])[] = [
  [/Amount$/, 'Amount'],
  [/Quantity$/, 'Quantity'],
  [/Code$/, 'Code'],
  [/Date$/, 'Date'],
  [/Time$/, 'Time'],
  [/(?:ID|URI)$/, 'Identifier'],
  [/Indicator$/, 'Boolean'],
  [/Numeric$/, 'Numeric'],
  [/Percent$/, 'Percent'],
  [/BinaryObject$/, 'Binary'],
];

/** Mutable accumulator for the references and values read off an element or attribute. */
interface Metadata {
  businessTerms: string[];
  codeLists: string[];
  dataType?: string;
  description?: string;
  examples: string[];
  name?: string;
  rules: string[];
  single: Partial<Record<'DEFAULT' | 'FIXED', string>>;
}

/**
 * Collapses runs of whitespace, which the structure uses freely inside descriptions.
 *
 * @param text - Raw element text.
 * @returns The text on one line, trimmed.
 */
function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * The child elements of an element (text and comments skipped).
 *
 * @param element - Parent element.
 * @returns The children, in document order.
 */
function childElements(element: XmlElement): XmlElement[] {
  return element.children.filter((child): child is XmlElement => child instanceof XmlElement);
}

/**
 * The normalized text of the first child element with a given name.
 *
 * @param element - Parent element.
 * @param name - Child element name.
 * @returns The text, or `undefined` when there is no such child.
 */
function childText(element: XmlElement, name: string): string | undefined {
  const child = childElements(element).find((candidate) => candidate.name === name);
  return child === undefined ? undefined : normalize(child.text);
}

/**
 * Whether a string is one of the three namespace prefixes.
 *
 * @param prefix - The prefix to check.
 * @returns `true` for `cac`, `cbc` and `ubl`.
 */
function isNamespace(prefix: string): prefix is StructureNamespace {
  return (NAMESPACES as readonly string[]).includes(prefix);
}

/**
 * Splits a `prefix:Local` term.
 *
 * @param term - The qualified term.
 * @returns The prefix and local name, or `undefined` when the term is not in that form.
 */
function splitTerm(term: string): undefined | { local: string; ns: StructureNamespace } {
  const match = TERM.exec(term);
  const prefix = match?.[1];
  const local = match?.[2];
  if (prefix === undefined || local === undefined || !isNamespace(prefix)) {
    return undefined;
  }
  return { local, ns: prefix };
}

/** The parser state that every recursive call shares. */
class StructureParser {
  private readonly include: (href: string) => string;

  private readonly sourcePath: string;

  constructor(options: ParseStructureOptions) {
    this.include = options.include;
    this.sourcePath = options.sourcePath;
  }

  /**
   * Parses the `<Structure>` document.
   *
   * @param xml - Source text.
   * @returns The document.
   */
  parseDocument(xml: string): StructureDocument {
    const root = parseXml(xml).root;
    if (root?.name !== 'Structure') {
      throw this.error(`expected a <Structure> root element, found <${root?.name ?? 'nothing'}>.`);
    }

    const document = childElements(root).find((child) => child.name === 'Document');
    if (document === undefined) {
      throw this.error('<Document> is missing.');
    }

    const term = childText(document, 'Term') ?? '';
    if (!term.startsWith('ubl:')) {
      throw this.error(`the document root must be a \`ubl:\` element, found \`${term}\`.`);
    }

    const structureTerm = childText(root, 'Term') ?? '';
    return {
      name: childText(root, 'Name') ?? structureTerm,
      root: this.parseElement(document, structureTerm, []),
      term: structureTerm,
    };
  }

  /**
   * A fresh metadata accumulator.
   *
   * @returns Empty metadata.
   */
  private emptyMetadata(): Metadata {
    return { businessTerms: [], codeLists: [], examples: [], rules: [], single: {} };
  }

  /**
   * Builds an error prefixed with the source path.
   *
   * @param message - What went wrong.
   * @returns The error to throw.
   */
  private error(message: string): Error {
    return new Error(`${this.sourcePath}: ${message}`);
  }

  /**
   * Parses one `<Attribute>` of a basic element.
   *
   * @param xml - The attribute element.
   * @param elementTerm - Term of the element carrying the attribute.
   * @returns The attribute node.
   */
  private parseAttribute(xml: XmlElement, elementTerm: string): AttributeNode {
    const name = childText(xml, 'Term');
    if (name === undefined || name === '') {
      throw this.error(`an <Attribute> of \`${elementTerm}\` has no <Term>.`);
    }
    const usage = xml.attributes['usage'];
    if (usage !== undefined && usage !== 'Optional') {
      throw this.error(
        `attribute \`${name}\` of \`${elementTerm}\` has an unknown usage \`${usage}\`.`,
      );
    }

    const metadata = this.emptyMetadata();
    for (const child of childElements(xml)) {
      this.readMetadata(
        child,
        metadata,
        elementTerm,
        `attribute \`${name}\` of \`${elementTerm}\``,
      );
    }

    return {
      businessTerms: metadata.businessTerms,
      codeLists: metadata.codeLists,
      ...(metadata.dataType === undefined ? {} : { dataType: metadata.dataType }),
      ...(metadata.description === undefined ? {} : { description: metadata.description }),
      ...(metadata.name === undefined ? {} : { displayName: metadata.name }),
      examples: metadata.examples,
      name,
      required: usage === undefined,
      rules: metadata.rules,
    };
  }

  /**
   * Parses the `cardinality` attribute of an element.
   *
   * @param xml - The element.
   * @param term - Its term, for error messages.
   * @returns The bounds; `1..1` when the attribute is absent.
   */
  private parseCardinality(xml: XmlElement, term: string): { max: number; min: 0 | 1 } {
    const cardinality = xml.attributes['cardinality'];
    if (cardinality === undefined) {
      return { max: 1, min: 1 };
    }
    const match = CARDINALITY.exec(cardinality);
    const min = match?.[1] === '0' ? 0 : 1;
    const max = match?.[2] === 'n' ? Infinity : Number(match?.[2]);
    if (match === null || max < 1 || max < min) {
      throw this.error(`\`${term}\` has an unsupported cardinality \`${cardinality}\`.`);
    }
    return { max, min };
  }

  /**
   * Parses one `<Element>` (or the `<Document>`), resolving its includes.
   *
   * @param xml - The element.
   * @param parentTerm - Term of the enclosing element, for error messages.
   * @param parentPath - Terms from the root down to the enclosing element.
   * @returns The node.
   */
  private parseElement(
    xml: XmlElement,
    parentTerm: string,
    parentPath: readonly string[],
  ): ElementNode {
    const term = childText(xml, 'Term');
    if (term === undefined || term === '') {
      throw this.error(`an <${xml.name}> under \`${parentTerm}\` has no <Term>.`);
    }
    const split = splitTerm(term);
    if (split === undefined) {
      throw this.error(`\`${term}\` (under \`${parentTerm}\`) is not a cac:, cbc: or ubl: term.`);
    }

    const { max, min } = this.parseCardinality(xml, term);
    const path = parentPath.length === 0 && xml.name === 'Document' ? [] : [...parentPath, term];
    const metadata = this.emptyMetadata();
    const attributes: AttributeNode[] = [];
    const children: ElementNode[] = [];

    for (const child of childElements(xml)) {
      switch (child.name) {
        case 'Attribute':
          attributes.push(this.parseAttribute(child, term));
          break;
        case 'Element':
          children.push(this.parseElement(child, term, path));
          break;
        case 'Include':
          children.push(this.parseInclude(child, term, path));
          break;
        default:
          this.readMetadata(child, metadata, term, `\`${term}\``);
      }
    }

    const seen = new Set<string>();
    for (const child of children) {
      if (seen.has(child.term)) {
        throw this.error(`\`${term}\` has two \`${child.term}\` children.`);
      }
      seen.add(child.term);
    }
    if (split.ns === 'cbc' && children.length > 0) {
      throw this.error(`\`${term}\` is a basic element but has child elements.`);
    }
    if (split.ns !== 'cbc' && children.length === 0) {
      throw this.error(`\`${term}\` is an aggregate element but has no child elements.`);
    }

    return {
      attributes,
      businessTerms: metadata.businessTerms,
      children,
      codeLists: metadata.codeLists,
      ...(metadata.dataType === undefined ? {} : { dataType: metadata.dataType }),
      ...(metadata.single.DEFAULT === undefined ? {} : { defaultValue: metadata.single.DEFAULT }),
      ...(metadata.description === undefined ? {} : { description: metadata.description }),
      examples: metadata.examples,
      ...(metadata.single.FIXED === undefined ? {} : { fixedValue: metadata.single.FIXED }),
      local: split.local,
      max,
      min,
      ...(metadata.name === undefined ? {} : { name: metadata.name }),
      ns: split.ns,
      path,
      rules: metadata.rules,
      term,
    };
  }

  /**
   * Resolves an `<Include>` and parses the part file it names in place.
   *
   * @param xml - The include element.
   * @param parentTerm - Term of the enclosing element.
   * @param parentPath - Terms from the root down to the enclosing element.
   * @returns The included element's node.
   */
  private parseInclude(
    xml: XmlElement,
    parentTerm: string,
    parentPath: readonly string[],
  ): ElementNode {
    const href = normalize(xml.text);
    if (href === '') {
      throw this.error(`an <Include> under \`${parentTerm}\` is empty.`);
    }
    const root = parseXml(this.include(href)).root;
    if (root?.name !== 'Element') {
      throw this.error(
        `include \`${href}\` is not an <Element> document (found <${root?.name ?? 'nothing'}>).`,
      );
    }
    return this.parseElement(root, parentTerm, parentPath);
  }

  /**
   * Reads one metadata child (`<Name>`, `<Description>`, `<DataType>`, `<Reference>`, `<Value>`)
   * into the accumulator; `<Term>` is skipped because the caller already read it.
   *
   * @param child - The metadata element.
   * @param metadata - The accumulator to fill.
   * @param term - Term of the owning element, for error messages.
   * @param owner - Description of the owner (element or attribute), for error messages.
   */
  private readMetadata(child: XmlElement, metadata: Metadata, term: string, owner: string): void {
    const text = normalize(child.text);
    switch (child.name) {
      case 'DataType':
        metadata.dataType = text;
        break;
      case 'Description':
        metadata.description = text;
        break;
      case 'Name':
        metadata.name = text;
        break;
      case 'Reference':
        this.readReference(child.attributes['type'] ?? '', text, metadata, term);
        break;
      case 'Term':
        break;
      case 'Value':
        this.readValue(child.attributes['type'] ?? '', text, metadata, term);
        break;
      default:
        throw this.error(`${owner} has an unexpected <${child.name}> child.`);
    }
  }

  /**
   * Records a `<Reference>`.
   *
   * @param type - The `type` attribute.
   * @param text - The reference text.
   * @param metadata - The accumulator to fill.
   * @param term - Term of the owning element, for error messages.
   */
  private readReference(type: string, text: string, metadata: Metadata, term: string): void {
    const target: Record<ReferenceType, string[]> = {
      BUSINESS_TERM: metadata.businessTerms,
      CODE_LIST: metadata.codeLists,
      RULE: metadata.rules,
    };
    if (!Object.hasOwn(target, type)) {
      throw this.error(`\`${term}\` has a <Reference> of unknown type \`${type}\`.`);
    }
    const list = target[type as ReferenceType];
    if (type === 'BUSINESS_TERM') {
      list.push(...text.split(/\s*,\s*/));
    } else {
      list.push(text);
    }
  }

  /**
   * Records a `<Value>`.
   *
   * @param type - The `type` attribute.
   * @param text - The value text.
   * @param metadata - The accumulator to fill.
   * @param term - Term of the owning element, for error messages.
   */
  private readValue(type: string, text: string, metadata: Metadata, term: string): void {
    if (type === 'EXAMPLE') {
      metadata.examples.push(text);
      return;
    }
    if (type !== 'DEFAULT' && type !== 'FIXED') {
      throw this.error(`\`${term}\` has a <Value> of unknown type \`${type}\`.`);
    }
    if (metadata.single[type] !== undefined) {
      throw this.error(`\`${term}\` has more than one ${type} value.`);
    }
    metadata.single[type] = text;
  }
}

/**
 * Parses a root structure document (`ubl-invoice.xml` / `ubl-creditnote.xml`), resolving every
 * `<Include>` through `options.include`.
 *
 * @param xml - Source text of the root document.
 * @param options - Include resolver and source path.
 * @returns The document with its element tree.
 * @throws {Error} When the document deviates from the VEFA structure format this parser knows.
 * @example
 * ```ts
 * const invoice = parseStructure(readSpecFile('peppol-bis', 'structure/syntax/ubl-invoice.xml'), {
 *   include: (href) => readSpecFile('peppol-bis', `structure/syntax/${href}`),
 *   sourcePath: 'structure/syntax/ubl-invoice.xml',
 * });
 * ```
 */
export function parseStructure(xml: string, options: ParseStructureOptions): StructureDocument {
  return new StructureParser(options).parseDocument(xml);
}

/**
 * Visits an element and all of its descendants depth-first, in document order.
 *
 * @param node - The element to start from.
 * @param visit - Called with each element and its parent (`undefined` for `node`).
 * @param parent - The parent of `node`, when known.
 * @example
 * ```ts
 * walkElements(invoice.root, (node) => count++);
 * ```
 */
export function walkElements(
  node: ElementNode,
  visit: (node: ElementNode, parent: ElementNode | undefined) => void,
  parent?: ElementNode,
): void {
  visit(node, parent);
  for (const child of node.children) {
    walkElements(child, visit, node);
  }
}

/**
 * A deliberate deviation from the cardinality the Peppol BIS structure states for one element,
 * e.g. following the UBL 2.1 syntax where the structure is stricter and a Schematron rule
 * enforces the business limit instead.
 */
export interface CardinalityOverride {
  /** What the overriding cardinality follows, e.g. `UBL 2.1`; shown in the generated JSDoc. */
  readonly basis: string;
  /** `<Term>` of the structure document the element is in, e.g. `ubl-invoice`. */
  readonly document: string;
  /** The rule that enforces the structure's limit instead, e.g. `PEPPOL-EN16931-R002`. */
  readonly enforcedBy: string;
  /** The cardinality the structure states, e.g. `0..1`; checked so a spec bump is reviewed. */
  readonly from: string;
  /** Terms from the root's children down to the element, e.g. `['cbc:Note']`. */
  readonly path: readonly string[];
  /** Why the override exists, for whoever reviews it. */
  readonly reason: string;
  /** The cardinality the generators use instead, e.g. `0..n`. */
  readonly to: string;
}

/**
 * Renders the bounds of an element as the structure writes them.
 *
 * @param node - The element.
 * @returns E.g. `0..1` or `1..n`.
 */
function cardinalityOf(node: ElementNode): string {
  return `${String(node.min)}..${node.max === Infinity ? 'n' : String(node.max)}`;
}

/**
 * Replaces the node at a path, rebuilding its ancestors and sharing every other subtree.
 *
 * @param node - The element to start from.
 * @param path - Terms of the remaining descendants down to the target.
 * @param replace - Builds the replacement from the target.
 * @returns The new element, or `undefined` when the path does not exist.
 */
function replaceAt(
  node: ElementNode,
  path: readonly string[],
  replace: (target: ElementNode) => ElementNode,
): ElementNode | undefined {
  const [head, ...rest] = path;
  if (head === undefined) {
    return replace(node);
  }
  const index = node.children.findIndex((candidate) => candidate.term === head);
  const target = node.children[index];
  const replaced = target === undefined ? undefined : replaceAt(target, rest, replace);
  if (replaced === undefined) {
    return undefined;
  }
  return { ...node, children: node.children.with(index, replaced) };
}

/**
 * Applies cardinality overrides to parsed structure documents. Strict on purpose: an override
 * whose document or path is missing, or whose `from` no longer matches the structure, fails the
 * build so a spec bump that changes the element is reviewed rather than silently overridden.
 *
 * @param documents - The parsed documents.
 * @param overrides - The overrides to apply.
 * @returns The documents in the same order; one without overrides is returned as is.
 * @throws {Error} When an override names a document that is not loaded or a path that does not
 *   exist, expects a different cardinality than the structure states, or has an unsupported `to`.
 * @example
 * ```ts
 * const [invoice] = applyCardinalityOverrides([parsed], [
 *   { document: 'ubl-invoice', from: '0..1', path: ['cbc:Note'], reason: 'UBL 2.1', to: '0..n' },
 * ]);
 * ```
 */
export function applyCardinalityOverrides(
  documents: readonly StructureDocument[],
  overrides: readonly CardinalityOverride[],
): StructureDocument[] {
  for (const override of overrides) {
    if (override.from === override.to) {
      throw new Error(
        `The cardinality override of \`${override.path.join('/')}\` changes nothing: from and to are both \`${override.to}\`. Remove it.`,
      );
    }
    if (!documents.some((document) => document.term === override.document)) {
      throw new Error(
        `The cardinality override of \`${override.path.join('/')}\` names ${override.document}, which is not loaded.`,
      );
    }
  }
  return documents.map((document) =>
    overrides
      .filter((override) => override.document === document.term)
      .reduce((current, override) => {
        const where = `\`${override.path.join('/')}\``;
        const match = CARDINALITY.exec(override.to);
        const max = match?.[2] === 'n' ? Infinity : Number(match?.[2]);
        const min = match?.[1] === '0' ? 0 : 1;
        if (match === null || max < 1 || max < min) {
          throw new Error(
            `The cardinality override of ${where} has an unsupported cardinality \`${override.to}\`.`,
          );
        }
        const root = replaceAt(current.root, override.path, (target) => {
          if (cardinalityOf(target) !== override.from) {
            throw new Error(
              `The cardinality override of ${where} in ${document.term} expects ${override.from}, but the structure says ${cardinalityOf(target)}; review the override.`,
            );
          }
          return {
            ...target,
            cardinalityNote: `${override.basis}; the Peppol structure says ${override.from} and ${override.enforcedBy} enforces it`,
            max,
            min,
          };
        });
        if (root === undefined) {
          throw new Error(
            `The cardinality override path ${where} does not exist in ${document.term}.`,
          );
        }
        return { ...current, root };
      }, document),
  );
}

/**
 * The structural signature of an element: its ordered children with their terms, cardinalities
 * and (recursively) structure, or for a basic element its attributes and their required-ness.
 *
 * Two aggregates with equal signatures are the same structure and can share one TypeScript
 * interface; the element's own name, metadata and defaults are deliberately not part of it.
 *
 * @param node - The element.
 * @returns A string that is equal exactly for structurally identical elements.
 * @example
 * ```ts
 * structuralSignature(supplierCountry) === structuralSignature(customerCountry); // true
 * ```
 */
export function structuralSignature(node: ElementNode): string {
  if (node.ns === 'cbc') {
    return [...node.attributes]
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .map((attribute) => `@${attribute.name}${attribute.required ? '!' : '?'}`)
      .join('');
  }
  const children = node.children.map(
    (child) =>
      `${child.term}[${String(child.min)}..${child.max === Infinity ? 'n' : String(child.max)}]${structuralSignature(child)}`,
  );
  return `{${children.join(',')}}`;
}

/**
 * The model property name of a UBL local name: lowerCamel with acronym normalization.
 *
 * @param local - UBL local name of an element or attribute, e.g. `CustomizationID`.
 * @returns The property name, e.g. `customizationId`.
 * @example
 * ```ts
 * propertyName('EndpointID'); // 'endpointId'
 * propertyName('currencyID'); // 'currencyId'
 * propertyName('URI'); // 'uri'
 * ```
 */
export function propertyName(local: string): string {
  const words = local.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g) ?? [local];
  return words
    .map((word, index) =>
      index === 0
        ? word.toLowerCase()
        : `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`,
    )
    .join('');
}

/**
 * The representation term of a basic element, read off the suffix of its UBL local name
 * (`...Amount`, `...Code`, `...ID`, `...Indicator`, ...); anything else is text.
 *
 * The structure's own `<DataType>` is not used for this: it is prose that is missing on some
 * elements and inconsistent on others (`cbc:LineExtensionAmount` is an `Identifier` in the credit
 * note file), while UBL's naming rules make the suffix reliable.
 *
 * @param local - UBL local name, e.g. `LineExtensionAmount`.
 * @returns The representation term, e.g. `Amount`.
 * @example
 * ```ts
 * leafType('ChargeIndicator'); // 'Boolean'
 * leafType('Note'); // 'Text'
 * ```
 */
export function leafType(local: string): LeafType {
  return LEAF_TYPES.find(([suffix]) => suffix.test(local))?.[1] ?? 'Text';
}
