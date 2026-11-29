/**
 * Generates the rule index of the two pinned Schematron files: what every rule *is*, so that no
 * identifier, severity or message in this library can drift from the specification.
 *
 * Three artefacts come out of the same parse:
 *
 * - `packages/validator/src/generated/spec-index.generated.json` - every assert of both files,
 *   including the commented-out ones (`status: 'disabled'`), with its context and test. This is
 *   the coverage gate's input: a rule that exists upstream and is not implemented here is a test
 *   failure, not a surprise in production.
 * - `packages/validator/src/generated/spec-messages.generated.ts` - the runtime table the rule
 *   engine reads severity, message, family and business terms from. A rule implementation carries
 *   logic only; its wording comes from here, verbatim. It holds only the rules the validator
 *   implements itself.
 * - `packages/validator/src/generated/structural-messages.generated.ts` - the same table for the
 *   `UBL-CR`/`UBL-SR`/`UBL-DT` rules the parser reports from its structural tables (see
 *   `generate-structural.ts`), kept apart so the validator's runtime bundle does not carry the
 *   700+ messages it never emits.
 *
 * The documentation page listing every rule, `docs/reference/generated/rules-index.md`, is
 * rendered from the same index by `generate-docs.ts`.
 */
import type { Generator } from '../lib/codegen.ts';
import type { SchDocument, SchSource, SchStatus } from './lib/sch.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import { isStructuralTableRule } from './generate-structural.ts';
import { SCHEMATRON_NOTICE } from './lib/notices.ts';
import { compareRuleIds, readSchematron, SCH_SOURCES, schSources } from './lib/sch.ts';

/** Directory holding the validator's generated tables. */
export const VALIDATOR_GENERATED_DIR = 'packages/validator/src/generated';

/** The machine-readable index of every assert of both Schematron files. */
export const SPEC_INDEX_PATH = `${VALIDATOR_GENERATED_DIR}/spec-index.generated.json`;

/** The runtime table of rule metadata for the rules the validator implements. */
export const SPEC_MESSAGES_PATH = `${VALIDATOR_GENERATED_DIR}/spec-messages.generated.ts`;

/** The table of rule metadata for the structural rules the parser reports. */
export const STRUCTURAL_MESSAGES_PATH = `${VALIDATOR_GENERATED_DIR}/structural-messages.generated.ts`;

const GENERATOR = 'scripts/codegen/generate-rule-index.ts';
const DOCS_BASE_URL = 'https://docs.peppol.eu/poacc/billing/3.0';

/** The severities a Schematron `flag` can carry. */
export type SpecSeverity = 'fatal' | 'warning';

/** What the index records for one assert. */
export interface SpecIndexEntry {
  /** `@context` of the Schematron rule the assert lives in. */
  readonly context: string;
  /** Family the identifier belongs to, e.g. `BR-CO`, `UBL-CR` or `national:DK`. */
  readonly family: string;
  /** `@flag` of the assert: the severity the specification gives it. */
  readonly flag: SpecSeverity;
  /** The message, verbatim, without its `[id]` prefix. */
  readonly message: string;
  /** Which Schematron file the assert comes from. */
  readonly source: SchSource;
  /** Whether the assert is live upstream or commented out. */
  readonly status: SchStatus;
  /** `@test`, the XPath expression that must hold. */
  readonly test: string;
}

/** The index, keyed by rule id. */
export type SpecIndex = Readonly<Record<string, SpecIndexEntry>>;

/**
 * Rule id prefixes whose documentation lives under `rules/ubl-peppol`, mirroring
 * `ruleDocsUrl` in `@einvoice-ts/core` (a test asserts the two agree).
 */
const PEPPOL_DOC_PREFIXES = [
  'DE-R-',
  'DK-R-',
  'GR-',
  'IS-R-',
  'IT-R-',
  'NL-R-',
  'NO-R-',
  'PEPPOL-',
  'SE-R-',
  'SK-R-',
];

/** Rule id prefixes documented under `rules/ubl-tc434`. */
const TC434_DOC_PREFIXES = ['BR-', 'UBL-'];

/** The country packs whose rules ship inside the Peppol Schematron. */
const NATIONAL = /^(DE|DK|GR|IS|IT|NL|NO|SE|SK)-[RS]-/;

/**
 * Classifies a rule id into the family its implementation and documentation are grouped by.
 *
 * The identifiers are irregular on purpose (`PEPPOL-COMMON-R056-1`, `GR-R-001-1`, `DE-R-T02`), so
 * the classification never assumes a numeric suffix, and an id it does not recognise is an error
 * rather than a silent `other`: a new family upstream has to be looked at.
 *
 * @param id - Rule id, e.g. `BR-CO-10`.
 * @returns The family, e.g. `BR-CO`.
 * @throws {Error} When the id belongs to no known family.
 * @example
 * ```ts
 * ruleFamily('BR-DEC-01'); // 'BR-DEC'
 * ruleFamily('GR-S-008-1'); // 'national:GR'
 * ```
 */
export function ruleFamily(id: string): string {
  const national = NATIONAL.exec(id);
  if (national !== null) {
    return `national:${String(national[1])}`;
  }
  if (id.startsWith('PEPPOL-COMMON-')) {
    return 'PEPPOL-COMMON';
  }

  const peppol = /^PEPPOL-EN16931-(CL|F|P|R)/.exec(id);
  if (peppol !== null) {
    return `PEPPOL-EN16931-${String(peppol[1])}`;
  }

  const ubl = /^UBL-(CR|DT|SR)-/.exec(id);
  if (ubl !== null) {
    return `UBL-${String(ubl[1])}`;
  }
  if (/^BR-\d/.test(id)) {
    return 'BR';
  }

  const br = /^BR-(CL|CO|DEC|[A-Z]{1,2})-/.exec(id);
  if (br !== null) {
    return `BR-${String(br[1])}`;
  }

  throw new Error(
    `Rule \`${id}\` belongs to no known family. Add it to \`ruleFamily\` in ${GENERATOR}.`,
  );
}

/**
 * Removes the `[id]` prefix every Schematron message repeats.
 *
 * Most messages spell it `[BR-01]-`, twelve of the national ones `[NL-R-001] `; both are dropped,
 * and everything after them is kept exactly as the specification wrote it - typos included
 * (`IT-R-004` really does start with `">`).
 *
 * @param id - The rule id.
 * @param message - The assert's message, whitespace-normalized.
 * @returns The message without its prefix.
 * @example
 * ```ts
 * stripRuleIdPrefix('BR-01', '[BR-01]-An Invoice shall have a Specification identifier (BT-24).');
 * // 'An Invoice shall have a Specification identifier (BT-24).'
 * ```
 */
export function stripRuleIdPrefix(id: string, message: string): string {
  const prefix = `[${id}]`;
  if (!message.startsWith(prefix)) {
    return message;
  }
  return message.slice(prefix.length).replace(/^[\s-]+/, '');
}

/**
 * The business terms a message names, in the order they appear.
 *
 * Most messages cite them in parentheses (`(BT-106)`), the Italian rules inline (`BT-32 (Seller
 * tax registration identifier)`); both are picked up, so the list answers "which business terms
 * does this rule talk about" whichever way the sentence is phrased.
 *
 * @param message - The assert's message.
 * @returns The business term ids, de-duplicated, in document order.
 * @example
 * ```ts
 * businessTerms('Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131).');
 * // ['BT-106', 'BT-131']
 * ```
 */
export function businessTerms(message: string): string[] {
  return [...new Set(message.match(/BT-\d+(?:-\d+)?/g) ?? [])];
}

/**
 * The documentation URL of a rule on `docs.peppol.eu`.
 *
 * @param id - Rule id.
 * @returns The URL, with a trailing slash.
 * @throws {Error} When the id has no documented prefix.
 * @example
 * ```ts
 * specRuleDocsUrl('BR-01'); // 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-01/'
 * ```
 */
export function specRuleDocsUrl(id: string): string {
  if (PEPPOL_DOC_PREFIXES.some((prefix) => id.startsWith(prefix))) {
    return `${DOCS_BASE_URL}/rules/ubl-peppol/${id}/`;
  }
  if (TC434_DOC_PREFIXES.some((prefix) => id.startsWith(prefix))) {
    return `${DOCS_BASE_URL}/rules/ubl-tc434/${id}/`;
  }
  throw new Error(`Rule \`${id}\` has no documentation URL. Update ${GENERATOR}.`);
}

/**
 * Builds the rule index from the parsed Schematron documents.
 *
 * @param documents - The parsed files, each with the source name it is indexed under.
 * @returns The index, keyed by rule id, ordered naturally by id.
 * @throws {Error} When two asserts share an id, or an id belongs to no known family.
 * @example
 * ```ts
 * buildSpecIndex([{ document: readSchematron('cen'), source: 'cen' }]);
 * ```
 */
export function buildSpecIndex(
  documents: readonly { document: SchDocument; source: SchSource }[],
): SpecIndex {
  const entries = new Map<string, SpecIndexEntry>();

  for (const { document, source } of documents) {
    for (const assert of document.asserts) {
      if (entries.has(assert.id)) {
        throw new Error(`Rule \`${assert.id}\` is declared twice in the pinned Schematron files.`);
      }
      if (assert.flag !== 'fatal' && assert.flag !== 'warning') {
        throw new Error(
          `Rule \`${assert.id}\` has flag \`${assert.flag}\`, which is neither fatal nor warning.`,
        );
      }
      entries.set(assert.id, {
        context: assert.context,
        family: ruleFamily(assert.id),
        flag: assert.flag,
        message: stripRuleIdPrefix(assert.id, assert.message),
        source,
        status: assert.status,
        test: assert.test,
      });
    }
  }

  return Object.fromEntries([...entries].sort(([a], [b]) => compareRuleIds(a, b)));
}

/**
 * The active entries of an index, in id order.
 *
 * @param index - The rule index.
 * @returns The `[id, entry]` pairs whose rule is not commented out upstream.
 */
function activeEntries(index: SpecIndex): [string, SpecIndexEntry][] {
  return Object.entries(index).filter(([, entry]) => entry.status === 'active');
}

/**
 * The disabled entries of an index, in id order.
 *
 * @param index - The rule index.
 * @returns The `[id, entry]` pairs whose rule is commented out upstream.
 */
function disabledEntries(index: SpecIndex): [string, SpecIndexEntry][] {
  return Object.entries(index).filter(([, entry]) => entry.status === 'disabled');
}

/**
 * Quotes a string as a TypeScript literal; prettier normalizes the quotes afterwards.
 *
 * @param value - The string.
 * @returns A double-quoted literal.
 */
function literal(value: string): string {
  return JSON.stringify(value);
}

/**
 * Renders the entries of a rule table, one object literal per rule.
 *
 * @param entries - The `[id, entry]` pairs to render.
 * @returns The lines of the object body.
 */
function renderRuleEntries(entries: readonly (readonly [string, SpecIndexEntry])[]): string[] {
  return entries.flatMap(([id, entry]) => [
    `  ${literal(id)}: {`,
    `    bt: [${businessTerms(entry.message).map(literal).join(', ')}],`,
    `    docsUrl: ${literal(specRuleDocsUrl(id))},`,
    `    family: ${literal(entry.family)},`,
    `    message: ${literal(entry.message)},`,
    `    severity: ${literal(entry.flag)},`,
    '  },',
  ]);
}

/**
 * Renders `spec-messages.generated.ts`, the runtime rule table of the rules the validator
 * implements: every active rule except the table-driven `UBL-CR`/`UBL-SR`/`UBL-DT` ones, which
 * {@link renderStructuralMessages} writes to their own module.
 *
 * @param index - The rule index.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param sources - The Schematron files the index was built from.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderSpecMessages(index, specProvenance('peppol-bis'), schSources(SCH_SOURCES, documents));
 * ```
 */
export function renderSpecMessages(index: SpecIndex, provenance: string, sources: string): string {
  const active = activeEntries(index);
  const engine = active.filter(([id]) => !isStructuralTableRule(id));
  const disabled = disabledEntries(index);
  const families = [...new Set(active.map(([, entry]) => entry.family))].sort();

  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${sources}.`,
    `// ${SCHEMATRON_NOTICE}`,
    '',
    "import type { Severity } from '@einvoice-ts/core';",
    '',
    '/**',
    ' * The families the rule identifiers of Peppol BIS Billing 3.0 fall into: EN 16931 business',
    ' * rules, the UBL syntax rules, the Peppol rules and the national rules of the country packs.',
    ' */',
    `export type SpecRuleFamily =`,
    ...families.map((family) => `  | ${literal(family)}`),
    ';',
    '',
    '/**',
    ' * Every rule id of the pinned Schematron files that is in force and that the validator',
    ' * implements. The `UBL-CR`/`UBL-SR`/`UBL-DT` ids the parser reports from its structural tables',
    ' * are `StructuralRuleId` in `structural-messages.generated.ts`; the ids that are commented out',
    ' * upstream are in `SPEC_DISABLED_RULE_IDS`.',
    ' */',
    'export type SpecRuleId =',
    ...engine.map(([id]) => `  | ${literal(id)}`),
    ';',
    '',
    '/** What the specification says about one rule. */',
    'export interface SpecRule {',
    '  /** Business terms the message names, e.g. `["BT-106", "BT-131"]`. */',
    '  readonly bt: readonly string[];',
    "  /** The rule's page on `docs.peppol.eu`. */",
    '  readonly docsUrl: string;',
    '  /** Family the id belongs to. */',
    '  readonly family: SpecRuleFamily;',
    '  /** The message, verbatim from the Schematron, without its `[id]` prefix. */',
    '  readonly message: string;',
    '  /** Severity, from the Schematron `flag` attribute. */',
    '  readonly severity: Severity;',
    '}',
    '',
    '/**',
    ` * The ${String(engine.length)} rules of EN 16931 and Peppol BIS Billing 3.0 the validator implements,`,
    ` * keyed by id (${String(active.length - engine.length)} more are structural rules the parser reports; see`,
    ' * `STRUCTURAL_RULES`).',
    ' *',
    ' * A rule implementation carries logic only: its severity and wording are read from here, so a',
    ' * message can never disagree with the Schematron the conformance oracle runs.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * SPEC_RULES['BR-CO-10'].severity; // 'fatal'",
    ' * ```',
    ' */',
    'export const SPEC_RULES: Readonly<Record<SpecRuleId, SpecRule>> = {',
    ...renderRuleEntries(engine),
    '};',
    '',
    '/**',
    ' * Rules that are commented out in the pinned Schematron and therefore never evaluated.',
    ' *',
    ' * They keep their official test files upstream, so they are recorded rather than dropped: a',
    ' * release that brings one back turns into a visible diff here.',
    ' *',
    ' * @example',
    ' * ```ts',
    ` * SPEC_DISABLED_RULE_IDS; // [${disabled.map(([id]) => literal(id)).join(', ')}]`,
    ' * ```',
    ' */',
    `export const SPEC_DISABLED_RULE_IDS: readonly string[] = [${disabled
      .map(([id]) => literal(id))
      .join(', ')}];`,
    '',
  ].join('\n');
}

/**
 * Renders `structural-messages.generated.ts`: the rule table of the `UBL-CR`/`UBL-SR`/`UBL-DT`
 * rules the parser reports from its structural tables, in the same shape as `SPEC_RULES`.
 *
 * @param index - The rule index.
 * @param provenance - `<origin>@<revision> (<version>)` of the source.
 * @param sources - The Schematron files the index was built from.
 * @returns The module source, before prettier.
 * @example
 * ```ts
 * renderStructuralMessages(index, specProvenance('peppol-bis'), schSources(SCH_SOURCES, documents));
 * ```
 */
export function renderStructuralMessages(
  index: SpecIndex,
  provenance: string,
  sources: string,
): string {
  const structural = activeEntries(index).filter(([id]) => isStructuralTableRule(id));

  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${sources}.`,
    `// ${SCHEMATRON_NOTICE}`,
    '',
    "import type { SpecRule } from './spec-messages.generated';",
    '',
    '/**',
    ' * Every `UBL-CR`, `UBL-SR` and `UBL-DT` rule id the parser reports from its structural tables',
    ' * (see `@einvoice-ts/parser`); the bespoke ones the validator implements are `SpecRuleId`.',
    ' */',
    'export type StructuralRuleId =',
    ...structural.map(([id]) => `  | ${literal(id)}`),
    ';',
    '',
    '/**',
    ` * The ${String(structural.length)} structural rules of EN 16931, keyed by id: the elements, attributes and`,
    ' * cardinalities the UBL subset does not allow, which only the XML can show. The validator never',
    ' * emits these, so they are kept out of its runtime table (`SPEC_RULES`) and bundle; the parser',
    ' * and the coverage gate read them from here.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * STRUCTURAL_RULES['UBL-CR-001'].severity; // 'warning'",
    ' * ```',
    ' */',
    'export const STRUCTURAL_RULES: Readonly<Record<StructuralRuleId, SpecRule>> = {',
    ...renderRuleEntries(structural),
    '};',
    '',
  ].join('\n');
}

/**
 * The rule-index generator, as `scripts/codegen.ts` runs it.
 */
export const generateRuleIndex: Generator = {
  name: 'rule-index',
  outputs: [VALIDATOR_GENERATED_DIR],

  /** @inheritDoc */
  async run() {
    const provenance = specProvenance('peppol-bis');
    const parsed = SCH_SOURCES.map((source) => ({ document: readSchematron(source), source }));
    const sources = schSources(
      SCH_SOURCES,
      parsed.map((entry) => entry.document),
    );
    const index = buildSpecIndex(parsed);

    await writeGenerated(
      SPEC_INDEX_PATH,
      await formatGenerated(SPEC_INDEX_PATH, JSON.stringify(index, undefined, 2)),
    );
    await writeGenerated(
      SPEC_MESSAGES_PATH,
      await formatGenerated(SPEC_MESSAGES_PATH, renderSpecMessages(index, provenance, sources)),
    );
    await writeGenerated(
      STRUCTURAL_MESSAGES_PATH,
      await formatGenerated(
        STRUCTURAL_MESSAGES_PATH,
        renderStructuralMessages(index, provenance, sources),
      ),
    );

    return [SPEC_INDEX_PATH, SPEC_MESSAGES_PATH, STRUCTURAL_MESSAGES_PATH];
  },
};
