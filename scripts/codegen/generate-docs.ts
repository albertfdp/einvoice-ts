/**
 * Generates the reference pages of the documentation site, under `docs/reference/generated/`:
 *
 * - `rules-index.md` - every rule of the two pinned Schematron files, with its family, severity,
 *   message and `docs.peppol.eu` link. The conformance data (where a rule is implemented, how many
 *   official tests exercise it, whether the Schematron oracle agrees) joins it as three more
 *   columns through the `coverage` argument of {@link renderRulesIndexPage}.
 * - `codelists/index.md` and one `codelists/<module>.md` per code list, with the subpath import of
 *   the list's module.
 * - `business-terms.md` - where each EN 16931 business term (BT) and group (BG) lives in the model.
 *
 * Every page comes from the same parse as the code it documents (the Schematron files, the
 * code-list documents, the structure files), never from the committed modules, so a single
 * `pnpm codegen` run after a spec bump leaves nothing stale.
 *
 * The tables are written with minimal padding and are not run through oxfmt (the directory is in
 * the `ignorePatterns` of `.oxfmtrc.json`): aligning 1145 rows on a 988-character message would
 * pad the rule index to several megabytes.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Generator } from '../lib/codegen.ts';
import type { CodeListSpec, ParsedCodeList } from './generate-codelists.ts';
import type { ParityStatus, RuleCoverage, RuleCoverageEntry } from './generate-rule-coverage.ts';
import type { SpecIndex, SpecIndexEntry } from './generate-rule-index.ts';
import type { ElementNode, StructureDocument } from './lib/structure-ir.ts';

import { writeGenerated } from '../lib/codegen.ts';
import { DOCS_GENERATED_DIR, RULE_COVERAGE_PATH } from '../lib/generated-paths.ts';
import { readSpecFile, SPEC_VERSIONS, specProvenance } from '../lib/spec-files.ts';
import { REPO_ROOT } from '../lib/spec-lock.ts';
import { CODE_LIST_SPECS, codeListNames, parseCodeListXml } from './generate-codelists.ts';
import { buildSpecIndex, specRuleDocsUrl } from './generate-rule-index.ts';
import { CODELIST_NOTICE, MODEL_NOTICE, SCHEMATRON_NOTICE } from './lib/notices.ts';
import { readSchematron, SCH_SOURCES, schSources } from './lib/sch.ts';
import { loadStructureDocuments, STRUCTURE_FILES } from './lib/spec-sources.ts';
import { propertyName } from './lib/structure-ir.ts';

/** The page listing every rule. */
export const RULES_INDEX_DOC_PATH = `${DOCS_GENERATED_DIR}/rules-index.md`;

/** The directory of the code-list pages. */
export const CODE_LIST_DOCS_DIR = `${DOCS_GENERATED_DIR}/codelists`;

/** The page mapping business terms to model properties. */
export const BUSINESS_TERMS_DOC_PATH = `${DOCS_GENERATED_DIR}/business-terms.md`;

const GENERATOR = 'scripts/codegen/generate-docs.ts';
const DOCS_BASE_URL = 'https://docs.peppol.eu/poacc/billing/3.0';

/**
 * Conformance data (`rule-coverage.generated.json`, from `generate-rule-coverage.ts`), keyed by
 * rule id; a rule without an entry says `no coverage data`.
 */
export type RuleCoverageTable = Readonly<Record<string, RuleCoverageEntry>>;

/** How the parity column words a verdict that is not a comparison. */
const PARITY_WITHOUT_COMPARISON: Readonly<Record<Exclude<ParityStatus, 'exercised'>, string>> = {
  disabled: 'not compared: disabled upstream',
  'not-exercised': 'not reported in the corpus',
  postponed: 'not compared: postponed',
  unreachable: 'not compared: unreachable',
};

/** What each coverage cell says for a rule the data does not mention. */
const NO_COVERAGE_DATA = 'no coverage data';

/** Where a business term lives in one document. */
export interface BusinessTermUse {
  /** The element's page in the specification's syntax documentation. */
  readonly docsUrl: string;
  /** Dotted model path; `[]` marks a repeated element, a trailing attribute name an attribute. */
  readonly path: string;
}

/** One business term or group and its model paths in both documents. */
export interface BusinessTerm {
  /** The paths in a `CreditNote`, in document order; empty when the credit note has none. */
  readonly creditNote: readonly BusinessTermUse[];
  /** The id, e.g. `BT-1` or `BG-25`. */
  readonly id: string;
  /** The paths in an `Invoice`, in document order; empty when the invoice has none. */
  readonly invoice: readonly BusinessTermUse[];
  /** The business name of the first element that carries the id. */
  readonly name: string;
}

/**
 * Escapes text for a markdown table cell that VitePress renders: the cell separator, and the
 * characters markdown-it would read as HTML.
 *
 * @param text - The text.
 * @returns The escaped text.
 * @example
 * ```ts
 * cell('a | b <= c'); // 'a \\| b &lt;= c'
 * ```
 */
export function cell(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\|/g, '\\|');
}

/**
 * The `AUTO-GENERATED` banner, source and licence lines every page starts with.
 *
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param source - The files the page was generated from.
 * @param notice - The licence line of that material (`scripts/codegen/lib/notices.ts`).
 * @returns The three comment lines and a blank line.
 */
function banner(provenance: string, source: string, notice: string): string[] {
  return [
    `<!-- AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit. -->`,
    `<!-- Source: ${source}. -->`,
    `<!-- ${notice} -->`,
    '',
  ];
}

/**
 * Wraps table lines in a `v-pre` container, so that VitePress never reads `{{` in a message as a
 * Vue interpolation.
 *
 * @param lines - The table lines.
 * @returns The container lines.
 */
function verbatim(lines: readonly string[]): string[] {
  return ['::: v-pre', '', ...lines, '', ':::'];
}

/**
 * A markdown table header.
 *
 * @param columns - The column titles.
 * @returns The header row and the separator row.
 */
function tableHeader(columns: readonly string[]): string[] {
  return [`| ${columns.join(' | ')} |`, `|${' --- |'.repeat(columns.length)}`];
}

/**
 * Renders one row of the rule table.
 *
 * @param id - Rule id.
 * @param entry - The index entry.
 * @param coverage - The conformance data, when the table has its columns.
 * @returns The markdown table row.
 */
function ruleRow(id: string, entry: SpecIndexEntry, coverage?: RuleCoverageTable): string {
  const cells = [`[${id}](${specRuleDocsUrl(id)})`, entry.family, entry.flag, cell(entry.message)];
  if (coverage !== undefined) {
    const covered = coverage[id];
    cells.push(
      ...(covered === undefined
        ? [NO_COVERAGE_DATA, NO_COVERAGE_DATA, NO_COVERAGE_DATA]
        : [implementationCell(covered), String(covered.officialTests), parityCell(covered)]),
    );
  }
  return `| ${cells.join(' | ')} |`;
}

/**
 * The "Implemented in" cell: the packages and every file, or why there are none.
 *
 * @param coverage - The rule's coverage entry.
 * @returns The cell contents.
 */
function implementationCell(coverage: RuleCoverageEntry): string {
  if (coverage.status === 'postponed') {
    return 'not implemented yet';
  }
  if (coverage.status === 'disabled') {
    return 'disabled upstream';
  }
  const files = coverage.files.map((file) => `\`${file}\``).join('<br>');
  return `${coverage.implementedBy.join(' and ')}: ${files}`;
}

/**
 * The "Oracle parity" cell: in how many documents the oracle agrees, and the known differences, or
 * why the rule is not compared.
 *
 * @param coverage - The rule's coverage entry.
 * @returns The cell contents.
 */
function parityCell(coverage: RuleCoverageEntry): string {
  const { note, parity } = coverage;
  if (parity.status !== 'exercised') {
    // Postponed, disabled and unreachable rules carry the reason, with its issue, in `note`.
    return note === undefined || parity.status === 'not-exercised'
      ? PARITY_WITHOUT_COMPARISON[parity.status]
      : `not compared<br>${cell(note)}`;
  }
  const documents = `${String(parity.documents)} ${parity.documents === 1 ? 'document' : 'documents'}`;
  // `documents` counts where the Schematron reported the rule; the library agrees in all of them
  // only when no known difference was seen.
  return parity.knownDifferences.length === 0
    ? `agrees in ${documents}`
    : `reported in ${documents}; known differences: ${parity.knownDifferences.map(cell).join(', ')}`;
}

/**
 * Renders `docs/reference/generated/rules-index.md`.
 *
 * @param index - The rule index.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param sources - The Schematron files the index was built from.
 * @param coverage - Conformance data; when given, the tables gain the implementing file, the
 *   official test count and the oracle parity of each rule.
 * @returns The page source.
 * @example
 * ```ts
 * renderRulesIndexPage(index, specProvenance('peppol-bis'), schSources(SCH_SOURCES, documents));
 * ```
 */
export function renderRulesIndexPage(
  index: SpecIndex,
  provenance: string,
  sources: string,
  coverage?: RuleCoverageTable,
): string {
  const entries = Object.entries(index);
  const active = entries.filter(([, entry]) => entry.status === 'active');
  const disabled = entries.filter(([, entry]) => entry.status === 'disabled');
  const header = tableHeader([
    'Rule',
    'Family',
    'Severity',
    'Message',
    ...(coverage === undefined ? [] : ['Implemented in', 'Official tests', 'Oracle parity']),
  ]);

  return [
    ...banner(provenance, sources, SCHEMATRON_NOTICE),
    '# Rule index',
    '',
    `Every rule of the two Schematron files shipped with Peppol BIS Billing ${SPEC_VERSIONS['peppol-bis'].version}:`,
    'the EN 16931 business and syntax rules (CEN TC 434), the Peppol rules, and the national rules',
    `of the eight country packs. ${String(active.length)} are in force and ${String(disabled.length)} is commented out upstream.`,
    '',
    'This is what the specification defines. Of the national rules, only the Danish ones (`DK-R-*`,',
    'in `dkRuleset`) are implemented; see the [FAQ](../faq.md). The CIUS-ES-FACE rules (`ES-FACE-R*`,',
    'in `esFaceRuleset`) come from a CIUS document, not a Schematron, so they are not listed here; see',
    '[Non-Peppol EN 16931 invoices](../../recipes/other-cius.md).',
    ...(coverage === undefined
      ? [
          '',
          'Implementation coverage and Schematron oracle parity join this table in a later release.',
        ]
      : [
          '',
          '**Implemented in** names the package that reports the rule (the parser, from its structural',
          'tables, or the validator) and its files. **Official tests** counts the official `<test>`s',
          'that assert on it. **Oracle parity** compares what this library reports with what the official',
          'Schematron reports over the conformance corpus: "agrees in N documents" when the Schematron',
          'reported the rule in N documents and no difference was seen, "reported in N documents" with the',
          'categories of the known differences otherwise, and why a rule is not compared.',
        ]),
    '',
    ...verbatim([...header, ...active.map(([id, entry]) => ruleRow(id, entry, coverage))]),
    '',
    '## Disabled upstream',
    '',
    'Commented out in the pinned Schematron, so never evaluated - listed here because the official',
    'test files still exist and a future release may bring them back.',
    '',
    ...verbatim([...header, ...disabled.map(([id, entry]) => ruleRow(id, entry, coverage))]),
    '',
  ].join('\n');
}

/**
 * The names a code-list module exports, in the order an import sorts them.
 *
 * @param type - The union type name of the list.
 * @returns The guard, the codes constant and the list value, sorted case-insensitively.
 */
function importedNames(type: string): string[] {
  const names = codeListNames(type);
  return [names.guard, names.constant, names.list].sort((a, b) =>
    a.toLowerCase() < b.toLowerCase() ? -1 : 1,
  );
}

/**
 * Renders the page of one code list.
 *
 * @param spec - Which list.
 * @param parsed - The parsed upstream document.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The page source.
 * @example
 * ```ts
 * renderCodeListPage({ file: 'eas.xml', type: 'EasCode' }, parsed, specProvenance('peppol-bis'));
 * ```
 */
export function renderCodeListPage(
  spec: CodeListSpec,
  parsed: ParsedCodeList,
  provenance: string,
): string {
  const names = codeListNames(spec.type);
  const count = parsed.codes.length;
  const version = parsed.version === undefined ? '' : `, version ${parsed.version}`;
  const agency = parsed.agency === '' ? '' : `, published by ${parsed.agency}`;

  return [
    ...banner(provenance, `structure/codelist/${spec.file}`, CODELIST_NOTICE),
    `# ${cell(parsed.title)}`,
    '',
    `\`${parsed.id}\`${version}${agency}: ${String(count)} ${count === 1 ? 'code' : 'codes'}. [Specification page](${parsed.docsUrl}).`,
    '',
    '```ts',
    `import { ${importedNames(spec.type).join(', ')} } from '@einvoice-ts/core/codelists/${names.module}';`,
    '```',
    '',
    `\`${names.constant}\` holds the codes, \`${names.type}\` is their union type, \`${names.guard}()\``,
    `narrows a string to it and \`${names.list}\` is the list as data. \`@einvoice-ts/core/codelists\` and`,
    `\`einvoice-ts/codelists\` re-export them together with every other list.`,
    '',
    ...verbatim([
      ...tableHeader(['Code', 'Name']),
      ...parsed.codes.map((code, index) => `| \`${code}\` | ${cell(parsed.names[index] ?? '')} |`),
    ]),
    '',
  ].join('\n');
}

/**
 * Renders the index page of the code lists.
 *
 * @param lists - Every list with its parsed document.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The page source.
 * @example
 * ```ts
 * renderCodeListIndexPage([{ parsed, spec }], specProvenance('peppol-bis'));
 * ```
 */
export function renderCodeListIndexPage(
  lists: readonly { readonly parsed: ParsedCodeList; readonly spec: CodeListSpec }[],
  provenance: string,
): string {
  const rows = lists
    .map(({ parsed, spec }) => ({ module: codeListNames(spec.type).module, parsed }))
    .sort((a, b) => (a.module < b.module ? -1 : 1))
    .map(
      ({ module, parsed }) =>
        `| [${cell(parsed.title)}](./${module}.md) | \`${parsed.id}\` | ${String(parsed.codes.length)} | \`@einvoice-ts/core/codelists/${module}\` |`,
    );

  return [
    ...banner(provenance, 'structure/codelist/*.xml', CODELIST_NOTICE),
    '# Code lists',
    '',
    `The ${String(lists.length)} code lists of Peppol BIS Billing ${SPEC_VERSIONS['peppol-bis'].version}, generated from the specification. Each list`,
    'is its own module, so importing one keeps the others out of your bundle;',
    '`@einvoice-ts/core/codelists` and `einvoice-ts/codelists` re-export all of them.',
    '',
    ...verbatim([...tableHeader(['List', 'Identifier', 'Codes', 'Import']), ...rows]),
    '',
  ].join('\n');
}

/**
 * Orders business term ids: groups before terms, then by number, then by any suffix.
 *
 * @param a - One id.
 * @param b - The other id.
 * @returns A negative number when `a` comes first.
 */
function compareTermIds(a: string, b: string): number {
  const parse = (id: string) => {
    const match = /^B([GT])-(\d+)(.*)$/.exec(id);
    return match === null
      ? { kind: id, number: 0, suffix: '' }
      : { kind: String(match[1]), number: Number(match[2]), suffix: String(match[3]) };
  };
  const left = parse(a);
  const right = parse(b);
  if (left.kind !== right.kind) {
    return left.kind < right.kind ? -1 : 1;
  }
  if (left.number !== right.number) {
    return left.number - right.number;
  }
  return left.suffix < right.suffix ? -1 : left.suffix > right.suffix ? 1 : 0;
}

/**
 * Maps every business term and group of the structure files to the model paths that carry it.
 *
 * Property names follow the model (`propertyName`), and a repeated element gets `[]`, as in
 * `DocumentPaths`; a term on an attribute (`unitCode`, BT-130) gets the attribute's property as
 * the last segment.
 *
 * @param documents - The parsed structure files (invoice and credit note).
 * @returns The terms, groups first, in numeric order.
 * @example
 * ```ts
 * buildBusinessTermMap(loadStructureDocuments()).find((term) => term.id === 'BT-1');
 * ```
 */
export function buildBusinessTermMap(documents: readonly StructureDocument[]): BusinessTerm[] {
  const terms = new Map<
    string,
    { creditNote: BusinessTermUse[]; id: string; invoice: BusinessTermUse[]; name: string }
  >();

  const record = (
    ids: readonly string[],
    name: string | undefined,
    kind: 'creditNote' | 'invoice',
    use: BusinessTermUse,
  ): void => {
    for (const id of ids) {
      const term = terms.get(id) ?? { creditNote: [], id, invoice: [], name: '' };
      if (term.name === '' && name !== undefined) {
        term.name = name;
      }
      term[kind].push(use);
      terms.set(id, term);
    }
  };

  for (const document of documents) {
    const kind = document.root.local === 'CreditNote' ? 'creditNote' : 'invoice';
    const visit = (node: ElementNode, path: string): void => {
      if (path !== '') {
        const docsUrl = `${DOCS_BASE_URL}/syntax/${document.term}/${node.path
          .map((term) => term.replace(':', '-'))
          .join('/')}/`;
        record(node.businessTerms, node.name, kind, { docsUrl, path });
        for (const attribute of node.attributes) {
          record(attribute.businessTerms, attribute.displayName, kind, {
            docsUrl,
            path: `${path}.${propertyName(attribute.name)}`,
          });
        }
      }
      for (const child of node.children) {
        const property = `${propertyName(child.local)}${child.max > 1 ? '[]' : ''}`;
        visit(child, path === '' ? property : `${path}.${property}`);
      }
    };
    visit(document.root, '');
  }

  return [...terms.values()].sort((a, b) => compareTermIds(a.id, b.id));
}

/**
 * Renders the model paths of one document as linked code spans.
 *
 * @param uses - The paths.
 * @returns The cell contents; `-` when there are none.
 */
function pathLinks(uses: readonly BusinessTermUse[]): string {
  return uses.length === 0
    ? '-'
    : uses.map((use) => `[\`${use.path}\`](${use.docsUrl})`).join('<br>');
}

/**
 * Renders `docs/reference/generated/business-terms.md`.
 *
 * @param terms - The business term map.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @returns The page source.
 * @example
 * ```ts
 * renderBusinessTermPage(buildBusinessTermMap(loadStructureDocuments()), specProvenance('peppol-bis'));
 * ```
 */
export function renderBusinessTermPage(terms: readonly BusinessTerm[], provenance: string): string {
  return [
    ...banner(provenance, STRUCTURE_FILES.join(', '), MODEL_NOTICE),
    '# Business terms',
    '',
    'Where each business term (BT) and business group (BG) of EN 16931, as Peppol BIS Billing',
    `${SPEC_VERSIONS['peppol-bis'].version} binds it to UBL, lives in the model of \`@einvoice-ts/core\`: the property path in an`,
    '`Invoice` (and `InvoiceInput`) and in a `CreditNote` (and `CreditNoteInput`). `[]` marks a',
    'repeated element, whose property is an array; a path that ends in an attribute (`unitCode`,',
    "`currencyId`) names that attribute of the element before it. Each path links to the element's",
    `page in the specification. ${String(terms.length)} terms and groups.`,
    '',
    ...verbatim([
      ...tableHeader(['Term', 'Name', 'Invoice', 'Credit note']),
      ...terms.map(
        (term) =>
          `| ${term.id} | ${cell(term.name)} | ${pathLinks(term.invoice)} | ${pathLinks(term.creditNote)} |`,
      ),
    ]),
    '',
  ].join('\n');
}

/**
 * The documentation generator, as `scripts/codegen.ts` runs it.
 */
export const generateDocs: Generator = {
  name: 'docs',
  outputs: [DOCS_GENERATED_DIR],
  reads: [RULE_COVERAGE_PATH],

  /** @inheritDoc */
  async run() {
    const provenance = specProvenance('peppol-bis');
    const coverage = JSON.parse(
      readFileSync(join(REPO_ROOT, RULE_COVERAGE_PATH), 'utf8'),
    ) as RuleCoverage;
    const schematron = SCH_SOURCES.map((source) => ({ document: readSchematron(source), source }));
    const sources = schSources(
      SCH_SOURCES,
      schematron.map((entry) => entry.document),
    );
    const lists = CODE_LIST_SPECS.map((spec) => ({
      parsed: parseCodeListXml(
        readSpecFile('peppol-bis', `structure/codelist/${spec.file}`),
        spec.file,
      ),
      spec,
    }));

    const pages = new Map<string, string>([
      [`${CODE_LIST_DOCS_DIR}/index.md`, renderCodeListIndexPage(lists, provenance)],
      [
        RULES_INDEX_DOC_PATH,
        renderRulesIndexPage(buildSpecIndex(schematron), provenance, sources, coverage.rules),
      ],
      ...lists.map(
        ({ parsed, spec }) =>
          [
            `${CODE_LIST_DOCS_DIR}/${codeListNames(spec.type).module}.md`,
            renderCodeListPage(spec, parsed, provenance),
          ] as const,
      ),
      [
        BUSINESS_TERMS_DOC_PATH,
        renderBusinessTermPage(buildBusinessTermMap(loadStructureDocuments()), provenance),
      ],
    ]);

    for (const [path, contents] of pages) {
      await writeGenerated(path, contents);
    }
    return [...pages.keys()];
  },
};
