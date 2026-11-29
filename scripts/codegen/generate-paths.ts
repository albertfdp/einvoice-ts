/**
 * Generates `packages/core/src/model/paths.generated.ts`: the `DocumentPaths` map from every
 * model path pattern of the two documents (`'invoiceLine[]'`, `'taxTotal[].taxSubtotal[]'`, ...)
 * to the unchecked node type found there, which is what lets a validation rule's `at:` be typed.
 */
import type { Generator } from '../lib/codegen.ts';
import type { DocumentKind, NamingMaps } from './lib/model-naming.ts';
import type { ElementNode, StructureDocument } from './lib/structure-ir.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import { familyName, MODEL_DIR, MODEL_FILES, modelFileOf } from './generate-model.ts';
import { documentKindOf, groupInterfaces } from './lib/model-naming.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { propertyName } from './lib/structure-ir.ts';

/** Repository-relative path of the generated file. */
export const PATHS_FILE = `${MODEL_DIR}/paths.generated.ts`;

const GENERATOR = 'scripts/codegen/generate-paths.ts';

/** Which unchecked types a path pattern leads to, and where each is declared. */
interface PathEntry {
  readonly types: Map<string, keyof typeof MODEL_FILES>;
}

/**
 * Quotes a property key when TypeScript requires it.
 *
 * @param key - The path pattern.
 * @returns The key as it appears in the interface.
 */
function propertyKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key}'`;
}

/**
 * Renders the `DocumentPaths` module.
 *
 * @param documents - The parsed structures.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param naming - The naming decisions; defaults to `NAMING_MAPS`.
 * @returns The module source, before prettier.
 * @throws {Error} When the structure cannot be named unambiguously.
 * @example
 * ```ts
 * renderPaths([invoice, creditNote], specProvenance('peppol-bis'));
 * ```
 */
export function renderPaths(
  documents: readonly StructureDocument[],
  provenance: string,
  naming?: NamingMaps,
): string {
  const { groupOf } = groupInterfaces(documents, naming);
  const entries = new Map<string, PathEntry>();
  const add = (pattern: string, type: string, file: keyof typeof MODEL_FILES): void => {
    let entry = entries.get(pattern);
    if (entry === undefined) {
      entry = { types: new Map() };
      entries.set(pattern, entry);
    }
    entry.types.set(type, file);
  };

  const visit = (node: ElementNode, kind: DocumentKind, segments: readonly string[]): void => {
    for (const child of node.children) {
      if (child.ns === 'cbc') {
        continue;
      }
      const group = groupOf.get(child);
      if (group === undefined) {
        throw new Error(`\`${child.term}\` was not grouped; every aggregate must be.`);
      }
      const path = [...segments, `${propertyName(child.local)}${child.max > 1 ? '[]' : ''}`];
      add(path.join('.'), familyName(group.name, 'unchecked'), modelFileOf(group.documents));
      visit(child, kind, path);
    }
  };

  for (const document of documents) {
    const kind = documentKindOf(document);
    add('document', familyName(kind, 'unchecked'), modelFileOf(new Set([kind])));
    visit(document.root, kind, []);
  }

  const imports = new Map<keyof typeof MODEL_FILES, Set<string>>();
  for (const entry of entries.values()) {
    for (const [type, file] of entry.types) {
      let names = imports.get(file);
      if (names === undefined) {
        names = new Set();
        imports.set(file, names);
      }
      names.add(type);
    }
  }

  const members = [...entries]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([pattern, entry]) =>
        `  ${propertyKey(pattern)}: ${[...entry.types.keys()].sort().join(' | ')};`,
    );

  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    '',
    ...[...imports]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([file, names]) => {
        const module = MODEL_FILES[file].slice(MODEL_DIR.length + 1).replace(/\.ts$/, '');
        return `import type { ${[...names].sort().join(', ')} } from './${module}';`;
      }),
    '',
    '/**',
    ' * Every aggregate of the invoice and the credit note by its model path pattern, mapped to the',
    ' * unchecked node type found there. `[]` marks a repeated element; `document` is the root. A',
    ' * pattern the two documents type differently maps to the union of both.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * import type { DocumentPaths } from '@einvoice-ts/core';",
    ' *',
    " * type Line = DocumentPaths['invoiceLine[]']; // UncheckedInvoiceLine",
    ' * ```',
    ' */',
    'export interface DocumentPaths {',
    ...members,
    '}',
    '',
    '/**',
    ' * A model path pattern of {@link DocumentPaths}.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * import type { DocumentPath } from '@einvoice-ts/core';",
    ' *',
    " * const at: DocumentPath = 'taxTotal[].taxSubtotal[]';",
    ' * ```',
    ' */',
    'export type DocumentPath = keyof DocumentPaths;',
    '',
  ].join('\n');
}

/** The paths generator, as `scripts/codegen.ts` runs it. */
export const generatePaths: Generator = {
  name: 'paths',
  outputs: [PATHS_FILE],

  /** @inheritDoc */
  async run() {
    await writeGenerated(
      PATHS_FILE,
      await formatGenerated(
        PATHS_FILE,
        renderPaths(loadStructureDocuments(), specProvenance('peppol-bis')),
      ),
    );
    return [PATHS_FILE];
  },
};
