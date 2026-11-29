/**
 * Generates the typed document model (`packages/core/src/model/*.types.generated.ts`) from the
 * Peppol BIS structure: three concrete families of interfaces, one per stage of a document's
 * life, with the specification's own documentation on every property.
 *
 * - `Invoice` / `CreditNote`: the canonical, validated shape. Required per cardinality, decimals as
 *   strings, small code lists as literal unions, defaultable elements present, plus the synthetic
 *   `kind` discriminant.
 * - `InvoiceInput` / `CreditNoteInput`: what the builder accepts. Decimals may be numbers;
 *   `currencyId`, defaultable elements (`customizationId`, `profileId`, `taxScheme`, ...) and the
 *   amounts the builder computes (line net amounts, document and line allowance or charge amounts,
 *   VAT totals, document totals) are optional, each documenting how it is computed when omitted;
 *   identifier-like leaves whose attributes are all optional accept a plain string; no `kind`.
 * - `UncheckedInvoice` / `UncheckedCreditNote`: what the parser produces. Everything optional,
 *   codes are plain strings, `kind` required.
 *
 * Interfaces used by both documents (almost all of them) go to `common.types.generated.ts`, the
 * rest to the document's own file. Which aggregates share an interface, and what it is called, is
 * decided in `lib/model-naming.ts`; this module only renders.
 */
import type { Generator } from '../lib/codegen.ts';
import type {
  DocumentKind,
  InterfaceGroup,
  InterfaceGroups,
  LeafShape,
  NamingMaps,
} from './lib/model-naming.ts';
import type { CodeListIndex, CodeListInfo } from './lib/spec-sources.ts';
import type { AttributeNode, ElementNode, StructureDocument } from './lib/structure-ir.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import {
  assertLeafShapeUsage,
  documentKindOf,
  groupInterfaces,
  LEAF_SHAPE_ATTRIBUTES,
  leafShapeOf,
  matchesPathSuffix,
  occurrencePathOf,
} from './lib/model-naming.ts';
import { MODEL_NOTICE } from './lib/notices.ts';
import { loadCodeListIndex, loadStructureDocuments, SMALL_LIST_MAX } from './lib/spec-sources.ts';
import { leafType, propertyName, walkElements } from './lib/structure-ir.ts';

/** Where the generated model goes, relative to the repository root. */
export const MODEL_DIR = 'packages/core/src/model';

/** The three generated files: shared interfaces, invoice-only ones and credit-note-only ones. */
export type ModelFile = 'common' | 'creditNote' | 'invoice';

/** Repository-relative path of each generated file. */
export const MODEL_FILES: Readonly<Record<ModelFile, string>> = {
  common: `${MODEL_DIR}/common.types.generated.ts`,
  creditNote: `${MODEL_DIR}/credit-note.types.generated.ts`,
  invoice: `${MODEL_DIR}/invoice.types.generated.ts`,
};

/** The three type families. */
export type Family = 'canonical' | 'input' | 'unchecked';

/** The families in the order they are emitted. */
export const FAMILIES: readonly Family[] = ['canonical', 'input', 'unchecked'];

/** Everything {@link renderModel} needs. */
export interface ModelSources {
  /** The code lists, for literal unions and `@codelist` links. */
  readonly codeLists: CodeListIndex;
  /** The parsed structures, invoice first. */
  readonly documents: readonly StructureDocument[];
  /** The naming decisions; defaults to {@link NAMING_MAPS}. */
  readonly naming?: NamingMaps;
  /** `<origin>@<revision> (<version>)` of the source. */
  readonly provenance: string;
}

/** One element of one document, for merged documentation and type checks. */
interface Occurrence {
  readonly document: DocumentKind;
  readonly node: ElementNode;
}

/** What is known about a shared datatype object once every element using it has been seen. */
interface ShapeUsage {
  /** Attributes as the object declares them (order, required-ness), with every user's code lists. */
  readonly attributes: Map<string, { codeLists: Set<string>; required: boolean }>;
  /** Whether every element using the shape carries a decimal. */
  decimal: boolean;
  /** Which documents use the shape. */
  readonly documents: Set<DocumentKind>;
}

/** Shared state of one `renderModel` run. */
interface RenderContext {
  readonly codeLists: CodeListIndex;
  readonly groups: InterfaceGroups;
  readonly shapes: ReadonlyMap<LeafShape, ShapeUsage>;
}

/** The imports one generated file accumulates while its body is rendered. */
interface FileImports {
  /** Code-list module name to the union types imported from it. */
  readonly codeLists: Map<string, Set<string>>;
  /** Other generated file to the names imported from it. */
  readonly files: Map<ModelFile, Set<string>>;
}

const GENERATOR = 'scripts/codegen/generate-model.ts';
const DOCS_BASE = 'https://docs.peppol.eu/poacc/billing/3.0';
const PRINT_WIDTH = 100;

/** Attributes the builder fills in, hence optional in the input family. */
const INPUT_DEFAULTED_ATTRIBUTES: ReadonlySet<string> = new Set(['currencyID']);

/**
 * The note documenting an allowance or charge amount the builder computes from its percentage and
 * base amount.
 *
 * @param allowance - The formula for an allowance, e.g. `BT-93 × BT-94 / 100`.
 * @param charge - The formula for a charge, e.g. `BT-100 × BT-101 / 100`.
 * @returns The paragraph.
 */
function allowanceNote(allowance: string, charge: string): string {
  return `Optional in the builder input: when omitted, \`createInvoice\` and \`createCreditNote\` compute it as the base amount times the percentage / 100, rounded to two decimals (${allowance} for an allowance, ${charge} for a charge), and throw a \`TypeError\` when neither the amount nor both \`baseAmount\` and \`multiplierFactorNumeric\` are given.`;
}

const LINE_NET_NOTE =
  'Optional in the builder input: when omitted, the builder computes it as the quantity times the price per unit (BT-129 × BT-146 / BT-149), rounded to two decimals, plus the line charges and minus the line allowances (BT-141, BT-136); a price base quantity of zero throws a `RangeError`.';

/**
 * Elements the builder computes when the input omits them - line net amounts, document and line
 * allowance or charge amounts (from their percentage and base amount), VAT totals and document
 * totals - matched by path suffix like the naming overrides, each with the paragraph that says on
 * the input property how it is computed. Optional in the input family only; callers may still pass
 * them explicitly.
 *
 * The allowance amounts are anchored on their parent (`Invoice/AllowanceCharge/Amount`, not
 * `AllowanceCharge/Amount`) so the price discount (`Price/AllowanceCharge/Amount`, BT-147), which
 * the builder never computes, stays required.
 */
const COMPUTED_ELEMENTS: Readonly<Record<string, string>> = {
  'CreditNote/AllowanceCharge/Amount': allowanceNote(
    'BT-93 × BT-94 / 100',
    'BT-100 × BT-101 / 100',
  ),
  'CreditNoteLine/AllowanceCharge/Amount': allowanceNote(
    'BT-137 × BT-138 / 100',
    'BT-142 × BT-143 / 100',
  ),
  'CreditNoteLine/LineExtensionAmount': LINE_NET_NOTE,
  'Invoice/AllowanceCharge/Amount': allowanceNote('BT-93 × BT-94 / 100', 'BT-100 × BT-101 / 100'),
  'InvoiceLine/AllowanceCharge/Amount': allowanceNote(
    'BT-137 × BT-138 / 100',
    'BT-142 × BT-143 / 100',
  ),
  'InvoiceLine/LineExtensionAmount': LINE_NET_NOTE,
  LegalMonetaryTotal:
    'Optional in the builder input: when omitted, the builder computes the document totals from the lines, the document level allowances and charges and the VAT total (BR-CO-10 to BR-CO-16), stating BT-107 only when there are document level allowances, BT-108 only when there are document level charges.',
  'LegalMonetaryTotal/LineExtensionAmount':
    'Optional in the builder input: when omitted, the builder computes it as the sum of the line net amounts (BT-131, BR-CO-10).',
  'LegalMonetaryTotal/PayableAmount':
    'Optional in the builder input: when omitted, the builder computes it as BT-112 - BT-113 + BT-114 (BR-CO-16).',
  'LegalMonetaryTotal/TaxExclusiveAmount':
    'Optional in the builder input: when omitted, the builder computes it as BT-106 - BT-107 + BT-108 (BR-CO-13).',
  'LegalMonetaryTotal/TaxInclusiveAmount':
    'Optional in the builder input: when omitted, the builder computes it as BT-109 + BT-110 (BR-CO-15).',
  'TaxSubtotal/TaxableAmount':
    'Optional in the builder input: when omitted from a VAT breakdown line of the first tax total, the builder computes it (BT-116) as the line net amounts plus the document level charges minus the document level allowances of that VAT category and rate. A later tax total is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when one of its VAT breakdown lines omits it.',
  'TaxSubtotal/TaxAmount':
    'Optional in the builder input: when omitted from a VAT breakdown line of the first tax total, the builder computes it as the taxable amount times the VAT rate (BT-116 × BT-119 / 100), rounded to two decimals; zero for a category without a rate. A later tax total is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when one of its VAT breakdown lines omits it.',
  TaxTotal:
    'Optional in the builder input: when omitted or empty, the builder adds the VAT total (BT-110) with a VAT breakdown line (BG-23) for every VAT category and rate the lines and the document level allowances and charges use. A later tax total, such as the one stating the VAT total in the tax currency (BT-111), is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when it omits its tax amount or one of its VAT breakdown lines omits its taxable or tax amount.',
  'TaxTotal/TaxAmount':
    'Optional in the builder input: when omitted from the first tax total, the builder computes the VAT total (BT-110) as the sum of the VAT category tax amounts (BR-CO-14). A later tax total, such as the one stating the VAT total in the tax currency (BT-111), is never computed: `createInvoice` and `createCreditNote` throw a `TypeError` when it omits the tax amount.',
};

/** Representation terms whose values are decimals. */
const DECIMAL_TYPES: ReadonlySet<string> = new Set(['Amount', 'Numeric', 'Percent', 'Quantity']);

const FILE_ORDER: readonly ModelFile[] = ['common', 'invoice', 'creditNote'];

const FILE_TITLES: Readonly<Record<ModelFile, string>> = {
  common: 'Interfaces shared by the invoice and the credit note, and the datatype objects.',
  creditNote: 'The credit note document and the interfaces only it uses.',
  invoice: 'The invoice document and the interfaces only it uses.',
};

const FAMILY_TITLES: Readonly<Record<Family, string>> = {
  canonical: 'Canonical model (validated documents)',
  input: 'Builder input',
  unchecked: 'Unchecked model (parser output)',
};

const SHAPE_DOCS: Readonly<
  Record<LeafShape, { readonly summary: string; readonly value: string }>
> = {
  Amount: {
    summary: 'An amount: a decimal with the currency it is expressed in (`currencyID`).',
    value: 'The amount, as a decimal string such as `100.00`.',
  },
  BaseQuantity: {
    summary:
      'A quantity whose unit of measure (`unitCode`) is optional, such as the base quantity of a price.',
    value: 'The quantity, as a decimal string such as `1` or `2.5`.',
  },
  BinaryObject: {
    summary: 'An embedded document: base64 content with its MIME type and file name.',
    value: 'The content, base64-encoded.',
  },
  ClassificationCode: {
    summary: 'A classification code with the list (and optionally the list version) it comes from.',
    value: 'The code.',
  },
  Identifier: {
    summary: 'An identifier with an optional identification scheme (`schemeID`).',
    value: 'The identifier.',
  },
  PaymentMeansCode: {
    summary: 'A payment means code with an optional free-text description (`name`).',
    value: 'The code.',
  },
  Quantity: {
    summary: 'A quantity: a decimal with its unit of measure (`unitCode`).',
    value: 'The quantity, as a decimal string such as `1` or `2.5`.',
  },
};

/**
 * The name of a family's variant of an interface.
 *
 * @param base - Canonical name, e.g. `Invoice`.
 * @param family - The family.
 * @returns `Invoice`, `InvoiceInput` or `UncheckedInvoice`.
 * @example
 * ```ts
 * familyName('Address', 'unchecked'); // 'UncheckedAddress'
 * ```
 */
export function familyName(base: string, family: Family): string {
  switch (family) {
    case 'canonical':
      return base;
    case 'input':
      return `${base}Input`;
    case 'unchecked':
      return `Unchecked${base}`;
  }
}

/**
 * Which generated file an interface used by the given documents lives in.
 *
 * @param documents - The documents using the interface.
 * @returns `common` when both do, else the document's file.
 * @example
 * ```ts
 * modelFileOf(new Set(['Invoice'])); // 'invoice'
 * ```
 */
export function modelFileOf(documents: ReadonlySet<DocumentKind>): ModelFile {
  if (documents.size > 1) {
    return 'common';
  }
  return documents.has('Invoice') ? 'invoice' : 'creditNote';
}

/**
 * The docs.peppol.eu page of an element.
 *
 * @param occurrence - The element and its document.
 * @returns The URL, with a trailing slash.
 */
function elementDocsUrl(occurrence: Occurrence): string {
  const tree = occurrence.document === 'Invoice' ? 'ubl-invoice' : 'ubl-creditnote';
  const path = occurrence.node.path.map((term) => term.replace(':', '-')).join('/');
  return path === '' ? `${DOCS_BASE}/syntax/${tree}/` : `${DOCS_BASE}/syntax/${tree}/${path}/`;
}

/**
 * Deduplicates while keeping first-seen order.
 *
 * @param values - The values.
 * @returns The distinct values.
 */
function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

/**
 * Wraps prose to a width, greedily.
 *
 * @param text - One paragraph.
 * @param width - Maximum line length.
 * @returns The lines.
 */
function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    if (current === '') {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Renders a JSDoc block: wrapped paragraphs separated by blank lines, then the tags (never
 * wrapped, since most carry URLs).
 *
 * @param paragraphs - Prose paragraphs.
 * @param tags - Complete tag lines, e.g. `@cardinality 0..1`.
 * @param indent - Indentation the block will be placed at (affects the wrap width).
 * @returns The block's lines, without indentation.
 */
function docBlock(
  paragraphs: readonly string[],
  tags: readonly string[],
  indent: number,
): string[] {
  const width = PRINT_WIDTH - indent - 3;
  const escape = (text: string): string => text.replace(/\*\//g, '*\\/');
  const body: string[] = [];
  for (const paragraph of paragraphs) {
    if (body.length > 0) {
      body.push('');
    }
    body.push(...wrap(escape(paragraph), width));
  }
  if (tags.length > 0 && body.length > 0) {
    body.push('');
  }
  body.push(...tags.map(escape));
  return ['/**', ...body.map((line) => (line === '' ? ' *' : ` * ${line}`)), ' */'];
}

/**
 * Prefixes lines with two spaces (interface members).
 *
 * @param lines - The lines.
 * @returns The indented lines.
 */
function indent(lines: readonly string[]): string[] {
  return lines.map((line) => `  ${line}`);
}

/**
 * The code list an element or attribute references.
 *
 * @param context - The render context.
 * @param id - Structure identifier, e.g. `UNCL5305`.
 * @param owner - Term of the referencing element, for the error message.
 * @returns The list.
 */
function codeListInfo(context: RenderContext, id: string, owner: string): CodeListInfo {
  const info = context.codeLists.get(id);
  if (info === undefined) {
    throw new Error(
      `\`${owner}\` references the code list \`${id}\`, which is not one of the generated lists (${[...context.codeLists.keys()].join(', ')}).`,
    );
  }
  return info;
}

/**
 * Whether a basic element carries a decimal.
 *
 * @param node - The element.
 * @returns `true` for amounts, quantities, percentages and numerics.
 */
function isDecimal(node: ElementNode): boolean {
  return DECIMAL_TYPES.has(leafType(node.local));
}

/**
 * Whether the builder can produce an element entirely from defaults: a leaf with a default or a
 * fixed value, or an aggregate whose required children are all defaultable.
 *
 * @param node - The element.
 * @returns `true` when the element may be omitted from the builder input.
 */
function isDefaultable(node: ElementNode): boolean {
  if (node.ns === 'cbc') {
    return node.defaultValue !== undefined || node.fixedValue !== undefined;
  }
  return node.children.every((child) => child.min === 0 || isDefaultable(child));
}

/**
 * The note documenting how the builder computes an element when the input omits it.
 *
 * @param occurrence - The element in one document.
 * @returns The note from {@link COMPUTED_ELEMENTS}, or `undefined` when the builder does not
 * compute the element.
 */
function computedNote(occurrence: Occurrence): string | undefined {
  const path = occurrencePathOf(occurrence.document, occurrence.node);
  const suffix = Object.keys(COMPUTED_ELEMENTS).find((key) => matchesPathSuffix(path, key));
  return suffix === undefined ? undefined : COMPUTED_ELEMENTS[suffix];
}

/**
 * Whether the builder computes an element when the input omits it.
 *
 * @param occurrence - The element in one document.
 * @returns `true` when the element is in {@link COMPUTED_ELEMENTS}.
 */
function isComputed(occurrence: Occurrence): boolean {
  return computedNote(occurrence) !== undefined;
}

/**
 * Records a type as imported into the file being rendered when it lives elsewhere.
 *
 * @param name - Type name.
 * @param home - File the type is declared in.
 * @param file - File being rendered.
 * @param imports - The file's imports.
 * @returns `name`, for chaining.
 */
function reference(name: string, home: ModelFile, file: ModelFile, imports: FileImports): string {
  if (home !== file) {
    let names = imports.files.get(home);
    if (names === undefined) {
      names = new Set();
      imports.files.set(home, names);
    }
    names.add(name);
  }
  return name;
}

/**
 * The literal union type of a set of code lists, when they are all small enough for one.
 *
 * @param lists - The lists.
 * @param imports - The file's imports, extended with the union types.
 * @returns The union, or `undefined` when any list is too large (or there is none).
 */
function literalUnion(lists: readonly CodeListInfo[], imports: FileImports): string | undefined {
  if (lists.length === 0 || lists.some((list) => list.count > SMALL_LIST_MAX)) {
    return undefined;
  }
  for (const list of lists) {
    let types = imports.codeLists.get(list.module);
    if (types === undefined) {
      types = new Set();
      imports.codeLists.set(list.module, types);
    }
    types.add(list.type);
  }
  return unique(lists.map((list) => list.type))
    .sort()
    .join(' | ');
}

/**
 * The type of the text value of a basic element.
 *
 * @param node - The element.
 * @param family - The family.
 * @param context - The render context.
 * @param imports - The file's imports.
 * @returns A TypeScript type.
 */
function valueType(
  node: ElementNode,
  family: Family,
  context: RenderContext,
  imports: FileImports,
): string {
  const lists = node.codeLists.map((id) => codeListInfo(context, id, node.term));
  if (family !== 'unchecked') {
    const union = literalUnion(lists, imports);
    if (union !== undefined) {
      return union;
    }
  }
  return family === 'input' && isDecimal(node) ? 'string | number' : 'string';
}

/**
 * The type of the model property of a basic element: its value, or the shared datatype object
 * when it has attributes (which the input family may also skip when every attribute is optional).
 *
 * @param node - The element.
 * @param family - The family.
 * @param context - The render context.
 * @param file - File being rendered.
 * @param imports - The file's imports.
 * @returns A TypeScript type.
 */
function leafPropertyType(
  node: ElementNode,
  family: Family,
  context: RenderContext,
  file: ModelFile,
  imports: FileImports,
): string {
  const shape = leafShapeOf(node);
  if (shape === undefined) {
    return valueType(node, family, context, imports);
  }
  const usage = context.shapes.get(shape);
  const home = modelFileOf(usage?.documents ?? new Set());
  const object = reference(familyName(shape, family), home, file, imports);
  const plainAccepted = node.attributes.every(
    (attribute) => !attribute.required || INPUT_DEFAULTED_ATTRIBUTES.has(attribute.name),
  );
  if (family === 'input' && plainAccepted) {
    return `${valueType(node, family, context, imports)} | ${object}`;
  }
  return object;
}

/**
 * The group of an aggregate element.
 *
 * @param node - The element.
 * @param context - The render context.
 * @returns Its group.
 */
function groupOf(node: ElementNode, context: RenderContext): InterfaceGroup {
  const group = context.groups.groupOf.get(node);
  if (group === undefined) {
    throw new Error(`\`${node.term}\` was not grouped; every aggregate must be.`);
  }
  return group;
}

/**
 * `BT-24 Specification identifier`-style headline of an element, merged over its occurrences.
 *
 * @param occurrences - The element in every place it occurs.
 * @returns One sentence.
 */
function headline(occurrences: readonly Occurrence[]): string {
  const parts = unique(
    occurrences.map(({ node }) =>
      [node.businessTerms.join(', '), node.name ?? ''].filter((part) => part !== '').join(' '),
    ),
  ).filter((part) => part !== '');
  const first = occurrences[0];
  return parts.length === 0 ? `\`${first?.node.term ?? ''}\`.` : `${parts.join('; ')}.`;
}

/**
 * The first description found among the occurrences.
 *
 * @param nodes - The occurrences' nodes (or attributes).
 * @returns The description, if any.
 */
function firstDescription(nodes: readonly { readonly description?: string }[]): string | undefined {
  return nodes.map((node) => node.description).find((description) => description !== undefined);
}

/**
 * One paragraph documenting an attribute, merged over the occurrences.
 *
 * @param attributes - The attribute in every element it occurs on.
 * @returns The paragraph.
 */
function attributeParagraph(attributes: readonly AttributeNode[]): string {
  const name = attributes[0]?.name ?? '';
  const heads = unique(
    attributes.map((attribute) =>
      [attribute.businessTerms.join(', '), attribute.displayName ?? '']
        .filter((part) => part !== '')
        .join(' '),
    ),
  ).filter((part) => part !== '');
  const description = firstDescription(attributes);
  const head = `Attribute \`${name}\`${heads.length === 0 ? '' : ` (${heads.join('; ')})`}`;
  return description === undefined ? `${head}.` : `${head}: ${description}`;
}

/**
 * `@codelist` and `@rules` tags of an element or attribute.
 *
 * @param items - The element (or attribute) in every place it occurs.
 * @param prefix - `''` for the element itself, `unitCode: ` for an attribute.
 * @param context - The render context.
 * @param owner - Term of the element, for error messages.
 * @returns The tag lines.
 */
function referenceTags(
  items: readonly { readonly codeLists: readonly string[]; readonly rules: readonly string[] }[],
  prefix: string,
  context: RenderContext,
  owner: string,
): string[] {
  const lists = unique(items.flatMap((item) => item.codeLists)).map((id) =>
    codeListInfo(context, id, owner),
  );
  const rules = unique(items.flatMap((item) => item.rules));
  return [
    ...lists.map((list) => `@codelist ${prefix}${list.id} ${list.docsUrl}`),
    ...(rules.length === 0 ? [] : [`@rules ${prefix}${rules.join(', ')}`]),
  ];
}

/**
 * The JSDoc of a property, merged over every occurrence of the element. In the input family, an
 * element the builder computes also says how it is computed when omitted.
 *
 * @param occurrences - The element in every place it occurs.
 * @param family - The family.
 * @param context - The render context.
 * @returns The block's lines.
 */
function propertyDoc(
  occurrences: readonly Occurrence[],
  family: Family,
  context: RenderContext,
): string[] {
  const nodes = occurrences.map((occurrence) => occurrence.node);
  const first = nodes[0];
  if (first === undefined) {
    throw new Error('A property needs at least one occurrence.');
  }
  const paragraphs = [headline(occurrences), firstDescription(nodes)].filter(
    (paragraph): paragraph is string => paragraph !== undefined,
  );
  if (family === 'input') {
    paragraphs.push(
      ...unique(occurrences.map(computedNote)).filter((note): note is string => note !== undefined),
    );
  }
  const tags = [
    `@cardinality ${String(first.min)}..${first.max === Infinity ? 'n' : String(first.max)}${first.cardinalityNote === undefined ? '' : ` (${first.cardinalityNote})`}`,
    ...unique(nodes.map((node) => node.defaultValue))
      .filter((value): value is string => value !== undefined)
      .map((value) => `@default ${value}`),
    ...unique(nodes.map((node) => node.fixedValue))
      .filter((value): value is string => value !== undefined)
      .map((value) => `@fixed ${value}`),
    ...referenceTags(nodes, '', context, first.term),
  ];
  first.attributes.forEach((attribute, index) => {
    const attributes = nodes.map((node) => node.attributes[index] ?? attribute);
    paragraphs.push(attributeParagraph(attributes));
    tags.push(...referenceTags(attributes, `${attribute.name}: `, context, first.term));
  });
  tags.push(...unique(occurrences.map(elementDocsUrl)).map((url) => `@see ${url}`));
  return docBlock(paragraphs, tags, 2);
}

/**
 * Renders one property (JSDoc and declaration) of an interface.
 *
 * @param occurrences - The child element in every occurrence of the interface.
 * @param family - The family.
 * @param context - The render context.
 * @param file - File being rendered.
 * @param imports - The file's imports.
 * @returns The lines, unindented.
 */
function renderProperty(
  occurrences: readonly Occurrence[],
  family: Family,
  context: RenderContext,
  file: ModelFile,
  imports: FileImports,
): string[] {
  const first = occurrences[0]?.node;
  if (first === undefined) {
    throw new Error('A property needs at least one occurrence.');
  }
  let type: string;
  if (first.ns === 'cbc') {
    const types = unique(
      occurrences.map(({ node }) => leafPropertyType(node, family, context, file, imports)),
    );
    if (types.length > 1) {
      throw new Error(
        `\`${first.term}\` at ${occurrences.map(elementDocsUrl).join(', ')} shares one structure but not one type (${types.join(' vs ')}); add an override to NAMING_MAPS in scripts/codegen/lib/model-naming.ts.`,
      );
    }
    type = types[0] ?? 'string';
  } else {
    const group = groupOf(first, context);
    type = reference(familyName(group.name, family), modelFileOf(group.documents), file, imports);
  }
  if (first.max > 1) {
    type = type.includes('|') ? `(${type})[]` : `${type}[]`;
  }
  const optional =
    family === 'unchecked' ||
    first.min === 0 ||
    (family === 'input' &&
      occurrences.some((occurrence) => isDefaultable(occurrence.node) || isComputed(occurrence)));
  return [
    ...propertyDoc(occurrences, family, context),
    `${propertyName(first.local)}${optional ? '?' : ''}: ${type};`,
  ];
}

/**
 * The paragraph explaining how a family's variant differs from the canonical interface.
 *
 * @param family - The family.
 * @param canonical - Name of the canonical interface.
 * @param computed - Whether the interface has properties the builder computes, which then say so
 * themselves.
 * @returns The paragraph, or `undefined` for the canonical family.
 */
function familyNote(family: Family, canonical: string, computed: boolean): string | undefined {
  switch (family) {
    case 'canonical':
      return undefined;
    case 'input':
      return `Builder input for {@link ${canonical}}: decimals may be numbers; \`currencyId\` and defaultable elements (those with a default or fixed value) are optional; leaves whose attributes are all optional accept a plain string.${computed ? ' The amounts the builder computes are optional as well; each one says how it is computed when omitted.' : ''}`;
    case 'unchecked':
      return `Parser output for {@link ${canonical}}: every property is optional and codes are plain strings, because nothing has been validated yet.`;
  }
}

/**
 * Renders the interface of a group in one family.
 *
 * @param group - The group.
 * @param family - The family.
 * @param context - The render context.
 * @param file - File being rendered.
 * @param imports - The file's imports.
 * @returns The lines.
 */
function renderGroup(
  group: InterfaceGroup,
  family: Family,
  context: RenderContext,
  file: ModelFile,
  imports: FileImports,
): string[] {
  const occurrences: Occurrence[] = group.occurrences.map((occurrence) => ({
    document: occurrence.document,
    node: occurrence.node,
  }));
  const nodes = occurrences.map((occurrence) => occurrence.node);
  const computed = occurrences.some(({ document, node }) =>
    node.children.some((child) => isComputed({ document, node: child })),
  );
  const paragraphs = [
    headline(occurrences),
    firstDescription(nodes),
    familyNote(family, group.name, computed),
  ];
  const tags = [
    ...referenceTags(nodes, '', context, nodes[0]?.term ?? ''),
    ...unique(occurrences.map(elementDocsUrl)).map((url) => `@see ${url}`),
  ];
  const lines = [
    ...docBlock(
      paragraphs.filter((paragraph): paragraph is string => paragraph !== undefined),
      tags,
      0,
    ),
    `export interface ${familyName(group.name, family)} {`,
  ];
  const childCount = nodes[0]?.children.length ?? 0;
  for (let index = 0; index < childCount; index += 1) {
    const children = occurrences.flatMap(({ document, node }) => {
      const child = node.children[index];
      return child === undefined ? [] : [{ document, node: child }];
    });
    lines.push(...indent(renderProperty(children, family, context, file, imports)));
  }
  lines.push('}', '');
  return lines;
}

/**
 * Renders the document interface (`Invoice`, `InvoiceInput`, `UncheckedInvoice`, ...).
 *
 * @param document - The parsed structure.
 * @param family - The family.
 * @param context - The render context.
 * @param file - File being rendered.
 * @param imports - The file's imports.
 * @returns The lines.
 */
function renderRoot(
  document: StructureDocument,
  family: Family,
  context: RenderContext,
  file: ModelFile,
  imports: FileImports,
): string[] {
  const kind = documentKindOf(document);
  const root: Occurrence = { document: kind, node: document.root };
  const paragraphs = [
    `${document.name} (\`${document.root.term}\`).`,
    document.root.description,
    familyNote(
      family,
      kind,
      document.root.children.some((child) => isComputed({ document: kind, node: child })),
    ),
  ].filter((paragraph): paragraph is string => paragraph !== undefined);
  const lines = [
    ...docBlock(paragraphs, [`@see ${elementDocsUrl(root)}`], 0),
    `export interface ${familyName(kind, family)} {`,
  ];
  if (family !== 'input') {
    lines.push(
      ...indent([
        `/** Discriminant of the document union: always \`${kind}\`. */`,
        `kind: '${kind}';`,
      ]),
    );
  }
  for (const child of document.root.children) {
    lines.push(
      ...indent(renderProperty([{ document: kind, node: child }], family, context, file, imports)),
    );
  }
  lines.push('}', '');
  return lines;
}

/**
 * Renders a shared datatype object (`Amount`, `AmountInput`, `UncheckedAmount`, ...).
 *
 * @param shape - The shape.
 * @param usage - What the elements using it establish about its attributes.
 * @param family - The family.
 * @param context - The render context.
 * @param imports - The file's imports.
 * @returns The lines.
 */
function renderShape(
  shape: LeafShape,
  usage: ShapeUsage,
  family: Family,
  context: RenderContext,
  imports: FileImports,
): string[] {
  const docs = SHAPE_DOCS[shape];
  const lines = [
    ...docBlock(
      [docs.summary, familyNote(family, shape, false)].filter(
        (paragraph): paragraph is string => paragraph !== undefined,
      ),
      [],
      0,
    ),
    `export interface ${familyName(shape, family)} {`,
  ];
  const valueDecimal = usage.decimal && family === 'input' ? 'string | number' : 'string';
  lines.push(
    ...indent([
      ...docBlock([docs.value], [], 2),
      `value${family === 'unchecked' ? '?' : ''}: ${valueDecimal};`,
    ]),
  );
  for (const [name, attribute] of usage.attributes) {
    const lists = [...attribute.codeLists].map((id) => codeListInfo(context, id, shape));
    const type = (family === 'unchecked' ? undefined : literalUnion(lists, imports)) ?? 'string';
    const optional =
      family === 'unchecked' ||
      !attribute.required ||
      (family === 'input' && INPUT_DEFAULTED_ATTRIBUTES.has(name));
    lines.push(
      ...indent([
        ...docBlock(
          [`Attribute \`${name}\`.`],
          lists.map((list) => `@codelist ${list.id} ${list.docsUrl}`),
          2,
        ),
        `${propertyName(name)}${optional ? '?' : ''}: ${type};`,
      ]),
    );
  }
  lines.push('}', '');
  return lines;
}

/**
 * Collects, over both documents, which datatype objects are used and how.
 *
 * @param documents - The parsed structures.
 * @returns The shapes in first-seen order.
 */
function collectShapes(documents: readonly StructureDocument[]): Map<LeafShape, ShapeUsage> {
  const shapes = new Map<LeafShape, ShapeUsage>();
  for (const document of documents) {
    const kind = documentKindOf(document);
    walkElements(document.root, (node) => {
      if (node.ns !== 'cbc') {
        return;
      }
      const shape = leafShapeOf(node);
      if (shape === undefined) {
        return;
      }
      assertLeafShapeUsage(shape, node);
      let usage = shapes.get(shape);
      if (usage === undefined) {
        usage = {
          attributes: new Map(
            LEAF_SHAPE_ATTRIBUTES[shape].map((attribute) => [
              attribute.name,
              { codeLists: new Set<string>(), required: attribute.required },
            ]),
          ),
          decimal: true,
          documents: new Set(),
        };
        shapes.set(shape, usage);
      }
      usage.documents.add(kind);
      usage.decimal &&= isDecimal(node);
      for (const attribute of node.attributes) {
        for (const list of attribute.codeLists) {
          usage.attributes.get(attribute.name)?.codeLists.add(list);
        }
      }
    });
  }
  return shapes;
}

/**
 * Renders the import lines of a file.
 *
 * @param imports - The accumulated imports.
 * @returns The lines, followed by a blank line when there are any.
 */
function renderImports(imports: FileImports): string[] {
  const lines = [...imports.codeLists]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([module, types]) =>
        `import type { ${[...types].sort().join(', ')} } from '../codelists/${module}';`,
    );
  for (const [home, names] of [...imports.files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const module = MODEL_FILES[home].slice(MODEL_DIR.length + 1).replace(/\.ts$/, '');
    lines.push(`import type { ${[...names].sort().join(', ')} } from './${module}';`);
  }
  return lines.length === 0 ? [] : [...lines, ''];
}

/**
 * Renders one of the three files.
 *
 * @param file - Which file.
 * @param sources - The inputs.
 * @param context - The render context.
 * @returns The source, before prettier.
 */
function renderFile(file: ModelFile, sources: ModelSources, context: RenderContext): string {
  const imports: FileImports = { codeLists: new Map(), files: new Map() };
  const body: string[] = [];
  for (const family of FAMILIES) {
    body.push(`// ---- ${FAMILY_TITLES[family]} ----`, '');
    for (const [shape, usage] of context.shapes) {
      if (modelFileOf(usage.documents) === file) {
        body.push(...renderShape(shape, usage, family, context, imports));
      }
    }
    for (const document of sources.documents) {
      if (modelFileOf(new Set([documentKindOf(document)])) === file) {
        body.push(...renderRoot(document, family, context, file, imports));
      }
    }
    for (const group of context.groups.groups) {
      if (modelFileOf(group.documents) === file) {
        body.push(...renderGroup(group, family, context, file, imports));
      }
    }
  }
  if (imports.files.has(file) || [...imports.files.keys()].some((home) => home !== 'common')) {
    throw new Error(`${MODEL_FILES[file]} would import from a document-specific file.`);
  }
  return [
    `// AUTO-GENERATED from ${sources.provenance} by ${GENERATOR} — do not edit.`,
    `// ${FILE_TITLES[file]}`,
    `// ${MODEL_NOTICE}`,
    '',
    ...renderImports(imports),
    ...body,
  ].join('\n');
}

/**
 * Renders the three model files.
 *
 * @param sources - The parsed structures, the code lists and the provenance.
 * @returns Repository-relative path to source (before prettier), sorted by path.
 * @throws {Error} When the structure cannot be named unambiguously or references an unknown
 *   code list.
 * @example
 * ```ts
 * const files = renderModel({ codeLists, documents: [invoice, creditNote], provenance });
 * files.get('packages/core/src/model/common.types.generated.ts');
 * ```
 */
export function renderModel(sources: ModelSources): ReadonlyMap<string, string> {
  const context: RenderContext = {
    codeLists: sources.codeLists,
    groups: groupInterfaces(sources.documents, sources.naming),
    shapes: collectShapes(sources.documents),
  };
  const files = new Map<string, string>();
  for (const file of FILE_ORDER) {
    files.set(MODEL_FILES[file], renderFile(file, sources, context));
  }
  return new Map([...files].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** The model generator, as `scripts/codegen.ts` runs it. */
export const generateModel: Generator = {
  name: 'model',
  outputs: Object.values(MODEL_FILES),

  /** @inheritDoc */
  async run() {
    const files = renderModel({
      codeLists: loadCodeListIndex(),
      documents: loadStructureDocuments(),
      provenance: specProvenance('peppol-bis'),
    });
    const written: string[] = [];
    for (const [path, source] of files) {
      await writeGenerated(path, await formatGenerated(path, source));
      written.push(path);
    }
    return written;
  },
};
