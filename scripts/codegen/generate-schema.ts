/**
 * Generates the runtime schema (`packages/core/src/schema/*.schema.generated.ts`) from the
 * Peppol BIS structure: one `SchemaNode` tree per document, carrying exactly what the parser,
 * serializer, validator and builder need at runtime (names, namespaces, properties,
 * cardinalities, attributes, business terms, defaults, fixed values) and none of the prose.
 *
 * Subtrees that repeat verbatim - every `cac:TaxScheme` with the `VAT` default, for instance -
 * are emitted once as module constants and referenced from every place they occur, so they are
 * shared by identity at runtime and the file stays small.
 */
import type { Generator } from '../lib/codegen.ts';
import type { DocumentKind } from './lib/model-naming.ts';
import type { ElementNode, StructureDocument } from './lib/structure-ir.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import { documentKindOf } from './lib/model-naming.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { leafType, propertyName, walkElements } from './lib/structure-ir.ts';

/** Where the generated schema goes, relative to the repository root. */
export const SCHEMA_DIR = 'packages/core/src/schema';

/** Repository-relative path of each document's schema. */
export const SCHEMA_FILES: Readonly<Record<DocumentKind, string>> = {
  CreditNote: `${SCHEMA_DIR}/credit-note.schema.generated.ts`,
  Invoice: `${SCHEMA_DIR}/invoice.schema.generated.ts`,
};

/** Name of the exported root constant of each document's schema. */
export const SCHEMA_EXPORTS: Readonly<Record<DocumentKind, string>> = {
  CreditNote: 'creditNoteSchema',
  Invoice: 'invoiceSchema',
};

const GENERATOR = 'scripts/codegen/generate-schema.ts';

/** The sharing decisions of one render: which aggregates are hoisted, under which name. */
interface Sharing {
  /** Canonical key of every aggregate to the number of times it occurs. */
  readonly counts: ReadonlyMap<string, number>;
  /** Canonical key to constant name, for the aggregates that occur more than once. */
  readonly names: Map<string, string>;
}

/**
 * Quotes a string as a TypeScript literal.
 *
 * @param value - The string.
 * @returns A double-quoted literal; prettier normalizes the quotes afterwards.
 */
function literal(value: string): string {
  return JSON.stringify(value);
}

/**
 * The canonical key of an element's schema node: everything the node literal will contain, so
 * that equal keys mean interchangeable nodes.
 *
 * @param node - The element.
 * @returns A string that is equal exactly for identical subtrees.
 */
function keyOf(node: ElementNode): string {
  return JSON.stringify([
    node.local,
    node.ns,
    node.min,
    node.max === Infinity ? 'n' : node.max,
    node.attributes.map((attribute) => [attribute.name, attribute.required]),
    node.children.map(keyOf),
    node.businessTerms,
    node.defaultValue ?? null,
    node.fixedValue ?? null,
  ]);
}

/**
 * `UPPER_SNAKE` of a local name, for the hoisted constants.
 *
 * @param local - UBL local name, e.g. `TaxScheme`.
 * @returns E.g. `TAX_SCHEME`.
 */
function constantName(local: string): string {
  return propertyName(local)
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toUpperCase();
}

/**
 * Decides which aggregates are hoisted: those whose subtree occurs more than once.
 *
 * @param root - The document root.
 * @returns The sharing decisions.
 */
function planSharing(root: ElementNode): Sharing {
  const counts = new Map<string, number>();
  walkElements(root, (node, parent) => {
    if (parent === undefined || node.ns === 'cbc') {
      return;
    }
    const key = keyOf(node);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return { counts, names: new Map() };
}

/**
 * Renders the literal of a node, referencing hoisted constants for shared aggregates.
 *
 * @param node - The element.
 * @param sharing - The sharing decisions (constant names are taken from it).
 * @returns The TypeScript expression.
 */
function renderNode(node: ElementNode, sharing: Sharing): string {
  const shared = sharing.names.get(keyOf(node));
  if (shared !== undefined) {
    return shared;
  }
  return renderLiteral(node, sharing);
}

/**
 * Renders the object literal of a node.
 *
 * @param node - The element.
 * @param sharing - The sharing decisions.
 * @returns The TypeScript object literal.
 */
function renderLiteral(node: ElementNode, sharing: Sharing): string {
  const fields = [
    `name: ${literal(node.local)}`,
    `ns: ${literal(node.ns)}`,
    `prop: ${literal(node.path.length === 0 ? 'document' : propertyName(node.local))}`,
    `min: ${String(node.min)}`,
    `max: ${node.max === Infinity ? 'Infinity' : String(node.max)}`,
    `kind: ${literal(node.ns === 'cbc' ? 'text' : 'complex')}`,
  ];
  if (node.ns === 'cbc') {
    fields.push(`type: ${literal(leafType(node.local))}`);
    if (node.attributes.length > 0) {
      const attrs = node.attributes.map(
        (attribute) =>
          `{ name: ${literal(attribute.name)}, prop: ${literal(propertyName(attribute.name))}, required: ${String(attribute.required)} }`,
      );
      fields.push(`attrs: [${attrs.join(', ')}]`);
    }
  } else {
    fields.push(
      `children: [${node.children.map((child) => renderNode(child, sharing)).join(', ')}]`,
    );
  }
  if (node.businessTerms.length > 0) {
    fields.push(`bt: [${node.businessTerms.map(literal).join(', ')}]`);
  }
  if (node.defaultValue !== undefined) {
    fields.push(`default: ${literal(node.defaultValue)}`);
  }
  if (node.fixedValue !== undefined) {
    fields.push(`fixed: ${literal(node.fixedValue)}`);
  }
  return `{ ${fields.join(', ')} }`;
}

/**
 * Emits the hoisted constants below a node, children first so every reference is declared
 * before use, and records their names.
 *
 * @param node - The element.
 * @param sharing - The sharing decisions, extended with the names.
 * @param output - The constant declarations, appended in dependency order.
 * @param used - Constant names already taken.
 */
function hoist(node: ElementNode, sharing: Sharing, output: string[], used: Set<string>): void {
  for (const child of node.children) {
    hoist(child, sharing, output, used);
  }
  if (node.ns === 'cbc' || node.path.length === 0) {
    return;
  }
  const key = keyOf(node);
  if ((sharing.counts.get(key) ?? 0) < 2 || sharing.names.has(key)) {
    return;
  }
  const base = constantName(node.local);
  let name = base;
  for (let suffix = 2; used.has(name); suffix += 1) {
    name = `${base}_${String(suffix)}`;
  }
  used.add(name);
  output.push(`const ${name}: SchemaNode = ${renderLiteral(node, sharing)};`, '');
  sharing.names.set(key, name);
}

/**
 * Renders the schema module of one document.
 *
 * @param document - The parsed structure.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderSchema(invoice, specProvenance('peppol-bis'));
 * ```
 */
export function renderSchema(document: StructureDocument, provenance: string): string {
  const kind = documentKindOf(document);
  const sharing = planSharing(document.root);
  const constants: string[] = [];
  hoist(document.root, sharing, constants, new Set());
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '',
    "import type { SchemaNode } from './node';",
    '',
    ...constants,
    '/**',
    ` * The runtime schema of ${document.name}: the \`${document.root.term}\` element and, below it,`,
    ' * every element of the syntax in XSD sequence order, with cardinalities, attributes, business',
    ' * terms and default values. Repeated subtrees are the same object.',
    ' *',
    ' * @example',
    ' * ```ts',
    ` * import { ${SCHEMA_EXPORTS[kind]} } from '@einvoice-ts/core/schema';`,
    ' *',
    ` * ${SCHEMA_EXPORTS[kind]}.children?.[0]?.name; // 'CustomizationID'`,
    ' * ```',
    ' */',
    `export const ${SCHEMA_EXPORTS[kind]}: SchemaNode = ${renderLiteral(document.root, sharing)};`,
    '',
  ].join('\n');
}

/** The schema generator, as `scripts/codegen.ts` runs it. */
export const generateSchema: Generator = {
  name: 'schema',
  outputs: Object.values(SCHEMA_FILES),

  /** @inheritDoc */
  async run() {
    const provenance = specProvenance('peppol-bis');
    const written: string[] = [];
    for (const document of loadStructureDocuments()) {
      const path = SCHEMA_FILES[documentKindOf(document)];
      await writeGenerated(path, await formatGenerated(path, renderSchema(document, provenance)));
      written.push(path);
    }
    return written.sort();
  },
};
