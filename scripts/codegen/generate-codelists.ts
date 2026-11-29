/**
 * Generates `packages/core/src/codelists/*` from the 17 VEFA code-list XML files that
 * `OpenPEPPOL/peppol-bis-invoice-3` publishes under `structure/codelist/`.
 *
 * One module per list, so a consumer that needs the tax categories does not pay for the 2162 unit
 * codes: `import { isTaxCategoryCode } from '@einvoice-ts/core/codelists/tax-category'`. Only the
 * codes reach the runtime - the names and descriptions stay in the specification, where they are
 * translated and maintained. The module names are semantic (`tax-category`, not `uncl5305`)
 * because that is what callers of an invoicing library are thinking about.
 *
 * Everything below `renderCodeListModule` is a pure function of the parsed XML, so the emitted
 * code is unit-tested from inline fixtures rather than from a fetched checkout.
 */
import { parseXml, XmlElement } from '@rgrove/parse-xml';

import type { Generator } from '../lib/codegen.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { listSpecFiles, readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { CODELIST_NOTICE } from './lib/notices.ts';

/** Where the generated modules go, relative to the repository root. */
export const CODE_LIST_DIR = 'packages/core/src/codelists';

/** Which upstream file becomes which TypeScript type. */
export interface CodeListSpec {
  /** File name under `structure/codelist/` in the Peppol BIS repository. */
  readonly file: string;
  /** Name of the generated union type; every other name is derived from it. */
  readonly type: string;
}

/** A parsed VEFA code list. */
export interface ParsedCodeList {
  /** Publishing agency (`<Agency>`). */
  readonly agency: string;
  /** The codes (`<Code><Id>`), in document order. */
  readonly codes: readonly string[];
  /** The list's page on `docs.peppol.eu`. */
  readonly docsUrl: string;
  /** The list's identifier (`<Identifier>`), which is also its docs slug. */
  readonly id: string;
  /** The name of each code (`<Code><Name>`), parallel to `codes`; empty for a code without one. */
  readonly names: readonly string[];
  /** Title (`<Title>`), whitespace-normalized. */
  readonly title: string;
  /** Version (`<Version>`), absent for `eas`, `ICD` and `vatex`. */
  readonly version: string | undefined;
}

/** The names generated for one code list. */
export interface CodeListNames {
  /** Name of the `as const` array of codes, e.g. `TAX_CATEGORY_CODES`. */
  readonly constant: string;
  /** Name of the type guard, e.g. `isTaxCategoryCode`. */
  readonly guard: string;
  /** Name of the `CodeList` value, e.g. `taxCategoryCodeList`. */
  readonly list: string;
  /** Module name (and subpath export), e.g. `tax-category`. */
  readonly module: string;
  /** Name of the module-private lookup `Set`, e.g. `TAX_CATEGORY_CODE_SET`. */
  readonly set: string;
  /** Name of the union type, e.g. `TaxCategoryCode`. */
  readonly type: string;
}

/**
 * The 17 code lists of Peppol BIS Billing 3.0, mapped to the names this library exposes.
 *
 * The upstream file names are the specification's (`UNCL5305`, `UNECERec20-11e`); the type names
 * are ours and say what the list *is*, which is the only thing a caller can be expected to know.
 */
export const CODE_LIST_SPECS: readonly CodeListSpec[] = [
  { file: 'ISO3166-1_Alpha2.xml', type: 'CountryCode' },
  { file: 'ISO4217_2015.xml', type: 'CurrencyCode' },
  { file: 'MimeCode.xml', type: 'MimeCode' },
  { file: 'SEPA.xml', type: 'SepaCode' },
  { file: 'UNCL1001-cn.xml', type: 'CreditNoteTypeCode' },
  { file: 'UNCL1001-inv.xml', type: 'InvoiceTypeCode' },
  { file: 'UNCL1153.xml', type: 'InvoicedObjectSchemeCode' },
  { file: 'UNCL2005.xml', type: 'VatDateCode' },
  { file: 'UNCL4461.xml', type: 'PaymentMeansCode' },
  { file: 'UNCL5189.xml', type: 'AllowanceReasonCode' },
  { file: 'UNCL5305.xml', type: 'TaxCategoryCode' },
  { file: 'UNCL7143.xml', type: 'ItemClassificationSchemeCode' },
  { file: 'UNCL7161.xml', type: 'ChargeReasonCode' },
  { file: 'UNECERec20-11e.xml', type: 'UnitCode' },
  { file: 'VATEX.xml', type: 'VatExemptionReasonCode' },
  { file: 'eas.xml', type: 'EasCode' },
  { file: 'icd.xml', type: 'IcdCode' },
];

const CODE_LIST_GLOB = 'structure/codelist/*.xml';
const DOCS_BASE = 'https://docs.peppol.eu/poacc/billing/3.0/codelist';
const GENERATOR = 'scripts/codegen/generate-codelists.ts';

/**
 * Splits a PascalCase name into its words, keeping acronyms together.
 *
 * @param name - PascalCase name, e.g. `TaxCategoryCode`.
 * @returns The words, e.g. `['Tax', 'Category', 'Code']`.
 */
function words(name: string): string[] {
  return name.split(/(?=[A-Z])/).filter((word) => word !== '');
}

/**
 * Derives every generated name of a code list from its type name.
 *
 * @param type - Name of the union type, e.g. `TaxCategoryCode`.
 * @returns The constant, guard, list, module, set and type names.
 * @example
 * ```ts
 * codeListNames('TaxCategoryCode').module; // 'tax-category'
 * ```
 */
export function codeListNames(type: string): CodeListNames {
  const parts = words(type);
  const withoutCode = parts.slice(0, -1);

  return {
    constant: `${parts.map((word) => word.toUpperCase()).join('_')}S`,
    guard: `is${type}`,
    list: `${type.charAt(0).toLowerCase()}${type.slice(1)}List`,
    module: withoutCode.map((word) => word.toLowerCase()).join('-'),
    set: `${parts.map((word) => word.toUpperCase()).join('_')}_SET`,
    type,
  };
}

/**
 * Orders two repository-relative paths.
 *
 * @param a - First path.
 * @param b - Second path.
 * @returns A comparator result.
 */
function comparePaths(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/**
 * Collapses runs of whitespace, which the upstream XML uses freely inside `<Title>`.
 *
 * @param text - Raw element text.
 * @returns The text on one line.
 */
function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * The child elements of an element with a given name.
 *
 * @param element - Parent element.
 * @param name - Local element name.
 * @returns The matching child elements, in document order.
 */
function childrenNamed(element: XmlElement, name: string): XmlElement[] {
  return element.children.filter(
    (child): child is XmlElement => child instanceof XmlElement && child.name === name,
  );
}

/**
 * The whitespace-normalized text of the first child element with a given name.
 *
 * @param element - Parent element.
 * @param name - Local element name.
 * @returns The text, or `undefined` when there is no such child.
 */
function childText(element: XmlElement, name: string): string | undefined {
  const child = childrenNamed(element, name)[0];
  return child === undefined ? undefined : normalize(child.text);
}

/**
 * Parses one VEFA code-list document.
 *
 * The parser is strict on purpose: a spec bump that renames an element or drops a code list should
 * fail the build rather than quietly emit a shorter list.
 *
 * @param xml - Source text of the code-list document.
 * @param sourcePath - Path of the file, used in error messages.
 * @returns The list's metadata and codes.
 * @throws {Error} When the document is not a non-empty `<CodeList>` with unique code ids.
 * @example
 * ```ts
 * parseCodeListXml(readSpecFile('peppol-bis', 'structure/codelist/eas.xml'), 'eas.xml');
 * ```
 */
export function parseCodeListXml(xml: string, sourcePath: string): ParsedCodeList {
  const root = parseXml(xml).root;
  if (root?.name !== 'CodeList') {
    throw new Error(
      `${sourcePath}: expected a <CodeList> root element, found <${root?.name ?? 'nothing'}>.`,
    );
  }

  const id = childText(root, 'Identifier');
  if (id === undefined || id === '') {
    throw new Error(`${sourcePath}: <Identifier> is missing.`);
  }

  const codes: string[] = [];
  const names: string[] = [];
  for (const code of childrenNamed(root, 'Code')) {
    const value = childText(code, 'Id');
    if (value === undefined || value === '') {
      throw new Error(`${sourcePath}: a <Code> has no <Id>.`);
    }
    if (codes.includes(value)) {
      throw new Error(`${sourcePath}: duplicate code \`${value}\`.`);
    }
    codes.push(value);
    names.push(childText(code, 'Name') ?? '');
  }
  if (codes.length === 0) {
    throw new Error(`${sourcePath}: the code list is empty.`);
  }

  return {
    agency: childText(root, 'Agency') ?? '',
    codes,
    docsUrl: `${DOCS_BASE}/${id}/`,
    id,
    names,
    title: childText(root, 'Title') ?? id,
    version: childText(root, 'Version'),
  };
}

/**
 * The `AUTO-GENERATED` banner every emitted module starts with.
 *
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The comment lines.
 */
function header(provenance: string): string {
  return `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.\n// ${CODELIST_NOTICE}`;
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
 * Quotes a string the way prettier would, for the code samples inside JSDoc - which prettier does
 * not reformat.
 *
 * @param value - The string.
 * @returns A single-quoted literal.
 */
function sample(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/**
 * Wraps prose into JSDoc body lines.
 *
 * @param text - One paragraph of documentation.
 * @returns The ` * `-prefixed lines, each within the repository's print width.
 */
function doc(text: string): string[] {
  const lines: string[] = [];
  let current = '';

  for (const word of text.split(' ')) {
    if (current === '') {
      current = word;
    } else if (`${current} ${word}`.length + 3 <= 100) {
      current += ` ${word}`;
    } else {
      lines.push(` * ${current}`);
      current = word;
    }
  }
  lines.push(` * ${current}`);

  return lines;
}

/**
 * Renders the module of one code list.
 *
 * @param spec - Which list to render.
 * @param parsed - The parsed upstream document.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderCodeListModule({ file: 'eas.xml', type: 'EasCode' }, parsed, specProvenance('peppol-bis'));
 * ```
 */
export function renderCodeListModule(
  spec: CodeListSpec,
  parsed: ParsedCodeList,
  provenance: string,
): string {
  const { constant, guard, list, module, set, type } = codeListNames(spec.type);
  const count = String(parsed.codes.length);
  const first = sample(parsed.codes[0] ?? '');

  return [
    header(provenance),
    '',
    `import type { CodeList } from './code-list';`,
    '',
    '/**',
    ...doc(
      `${parsed.title}: the ${count} codes of the Peppol BIS Billing 3.0 code list \`${parsed.id}\`.`,
    ),
    ' *',
    ' * @example',
    ' * ```ts',
    ` * import { ${constant} } from '@einvoice-ts/core/codelists/${module}';`,
    ' *',
    ` * ${constant}.includes(${first}); // true`,
    ' * ```',
    ` * @see ${parsed.docsUrl}`,
    ' */',
    `export const ${constant} = [${parsed.codes.map(literal).join(', ')}] as const;`,
    '',
    '/**',
    ...doc(`One of the ${count} codes of the \`${parsed.id}\` code list.`),
    ' *',
    ' * @example',
    ' * ```ts',
    ` * const code: ${type} = ${first};`,
    ' * ```',
    ` * @see ${parsed.docsUrl}`,
    ' */',
    `export type ${type} = (typeof ${constant})[number];`,
    '',
    `const ${set}: ReadonlySet<string> = new Set(${constant});`,
    '',
    '/**',
    ...doc(`Whether a string is one of the ${count} \`${parsed.id}\` codes.`),
    ' *',
    ' * @param value - The string to check.',
    ` * @returns \`true\` when \`value\` is a code of the list, narrowing it to {@link ${type}}.`,
    ' * @example',
    ' * ```ts',
    ` * ${guard}(${first}); // true`,
    ' * ```',
    ` * @see ${parsed.docsUrl}`,
    ' */',
    `export function ${guard}(value: string): value is ${type} {`,
    `  return ${set}.has(value);`,
    '}',
    '',
    '/**',
    ...doc(
      `The \`${parsed.id}\` code list as data: identifier, version, agency, title, codes and the link to its page in the Peppol documentation.`,
    ),
    ' *',
    ' * @example',
    ' * ```ts',
    ` * ${list}.codes.length; // ${count}`,
    ' * ```',
    ` * @see ${parsed.docsUrl}`,
    ' */',
    `export const ${list}: CodeList = {`,
    `  agency: ${literal(parsed.agency)},`,
    `  codes: ${constant},`,
    `  docsUrl: ${literal(parsed.docsUrl)},`,
    `  id: ${literal(parsed.id)},`,
    `  title: ${literal(parsed.title)},`,
    ...(parsed.version === undefined ? [] : [`  version: ${literal(parsed.version)},`]),
    '};',
    '',
  ].join('\n');
}

/**
 * Renders `codelists/code-list.ts`, the shape every generated list value has.
 *
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderCodeListType(specProvenance('peppol-bis'));
 * ```
 */
export function renderCodeListType(provenance: string): string {
  return [
    header(provenance),
    '',
    '/**',
    ' * A Peppol BIS Billing 3.0 code list: the metadata the specification publishes alongside the',
    ' * codes, so that a validation message can name the list a value was checked against.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * import { taxCategoryCodeList } from '@einvoice-ts/core/codelists/tax-category';",
    ' *',
    " * taxCategoryCodeList.id; // 'UNCL5305'",
    ' * ```',
    ' */',
    'export interface CodeList {',
    '  /** Publishing agency, e.g. `UN/CEFACT`, `ISO`, `IANA`, `CEF` or `OpenPEPPOL`. */',
    '  readonly agency: string;',
    '  /** Every code of the list, in the order the specification publishes them. */',
    '  readonly codes: readonly string[];',
    "  /** The list's page in the Peppol documentation. */",
    '  readonly docsUrl: string;',
    '  /** Identifier the specification uses for the list, e.g. `UNCL5305`. */',
    '  readonly id: string;',
    '  /** Title, verbatim from the specification. */',
    '  readonly title: string;',
    '  /** Version, for the lists that state one (`eas`, `ICD` and `vatex` do not). */',
    '  readonly version?: string;',
    '}',
    '',
  ].join('\n');
}

/**
 * Renders `codelists/index.ts`, the barrel behind the `@einvoice-ts/core/codelists` export.
 *
 * @param specs - The code lists to re-export.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderCodeListIndex(CODE_LIST_SPECS, specProvenance('peppol-bis'));
 * ```
 */
export function renderCodeListIndex(specs: readonly CodeListSpec[], provenance: string): string {
  const exports = [
    { module: 'code-list', statement: `export type { CodeList } from './code-list';` },
    ...specs.map((spec) => {
      const { module } = codeListNames(spec.type);
      return { module, statement: `export * from './${module}';` };
    }),
  ].sort((a, b) => (a.module < b.module ? -1 : 1));

  return [
    header(provenance),
    '',
    '/**',
    ' * Every Peppol BIS Billing 3.0 code list. Importing one list on its own',
    ' * (`@einvoice-ts/core/codelists/tax-category`) keeps the other 16 out of the bundle.',
    ' */',
    ...exports.map((entry) => entry.statement),
    '',
  ].join('\n');
}

/**
 * The code-list generator, as `scripts/codegen.ts` runs it.
 */
export const generateCodeLists: Generator = {
  name: 'codelists',
  outputs: [CODE_LIST_DIR],

  /** @inheritDoc */
  async run() {
    const provenance = specProvenance('peppol-bis');
    const available = new Set(
      listSpecFiles('peppol-bis', CODE_LIST_GLOB).map((path) => path.split('/').pop()),
    );

    const missing = CODE_LIST_SPECS.filter((spec) => !available.has(spec.file));
    if (missing.length > 0 || available.size !== CODE_LIST_SPECS.length) {
      throw new Error(
        `The pinned spec has ${String(available.size)} code lists, this generator knows ${String(CODE_LIST_SPECS.length)}. Unmapped: ${[
          ...available,
        ]
          .filter((file) => !CODE_LIST_SPECS.some((spec) => spec.file === file))
          .join(', ')}. Update CODE_LIST_SPECS in ${GENERATOR}.`,
      );
    }

    const files = new Map<string, string>([
      [`${CODE_LIST_DIR}/code-list.ts`, renderCodeListType(provenance)],
      [`${CODE_LIST_DIR}/index.ts`, renderCodeListIndex(CODE_LIST_SPECS, provenance)],
    ]);

    for (const spec of CODE_LIST_SPECS) {
      const xml = readSpecFile('peppol-bis', `structure/codelist/${spec.file}`);
      const parsed = parseCodeListXml(xml, spec.file);
      const { module } = codeListNames(spec.type);
      files.set(`${CODE_LIST_DIR}/${module}.ts`, renderCodeListModule(spec, parsed, provenance));
    }

    const written: string[] = [];
    // Sorted by path (not by the whole `[path, source]` tuple) so the write order is stable and
    // independent of the file contents.
    const ordered = [...files].sort(([a], [b]) => comparePaths(a, b));

    for (const [path, source] of ordered) {
      await writeGenerated(path, await formatGenerated(path, source));
      written.push(path);
    }
    return written;
  },
};
