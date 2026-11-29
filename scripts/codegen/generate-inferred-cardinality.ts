/**
 * Generates `packages/validator/src/generated/inferred-cardinality.generated.ts`: the table of the
 * Peppol Schematron's `inferred-mandatory-cardinality` pattern (`PEPPOL-EN16931-R140`..`R276`),
 * which the validator's `r-cardinality.ts` evaluates.
 *
 * Every assert of that pattern has one shape: the context is a path from the document element
 * (`ubl-invoice:Invoice/cac:AccountingCustomerParty/cac:Party`) and the test is
 * `count(child) = 1` for one child element. Each row resolves both against the pinned structure
 * files, so it carries the model selector of its context and the model property of its child.
 * An assert of any other shape, or a path the structure does not have, makes this generator
 * throw with the id, so that a specification bump is reviewed rather than half-implemented.
 */
import type { Generator } from '../lib/codegen.ts';
import type { SchAssert, SchDocument } from './lib/sch.ts';
import type { ElementNode, StructureDocument } from './lib/structure-ir.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { specProvenance } from '../lib/spec-files.ts';
import { VALIDATOR_GENERATED_DIR } from './generate-rule-index.ts';
import { SCHEMATRON_NOTICE } from './lib/notices.ts';
import { compareRuleIds, readSchematron, schSources } from './lib/sch.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { propertyName } from './lib/structure-ir.ts';

/** The generated table. */
export const INFERRED_CARDINALITY_PATH = `${VALIDATOR_GENERATED_DIR}/inferred-cardinality.generated.ts`;

const GENERATOR = 'scripts/codegen/generate-inferred-cardinality.ts';

/** `@id` of the pattern the rules live in. */
export const INFERRED_PATTERN = 'inferred-mandatory-cardinality';

/** The document a context starts from, by the Schematron's root step. */
const ROOTS: Readonly<Record<string, InferredDocument>> = {
  'ubl-creditnote:CreditNote': 'CreditNote',
  'ubl-invoice:Invoice': 'Invoice',
};

/** The document each structure file describes, by its `<Term>`. */
const STRUCTURES: Readonly<Record<string, InferredDocument>> = {
  'ubl-creditnote': 'CreditNote',
  'ubl-invoice': 'Invoice',
};

/** `count(cac:Name) = 1`. */
const EXACTLY_ONE = /^count\((c[ab]c:\w+)\) = 1$/;

/** A qualified UBL element name. */
const QNAME = /^c[ab]c:\w+$/;

/** Which document a row applies to. */
export type InferredDocument = 'CreditNote' | 'Invoice';

/** One `count(child) = 1` assert, resolved against the structure. */
export interface InferredCardinalityRow {
  /** The model selector of the context element, `document` for the document element. */
  readonly context: string;
  /** Which document the context starts from. */
  readonly document: InferredDocument;
  /** Qualified name of the counted child, e.g. `cac:PartyLegalEntity`. */
  readonly element: string;
  /** Rule id. */
  readonly id: string;
  /** Model property of the counted child, e.g. `partyLegalEntity`. */
  readonly prop: string;
}

/**
 * The error for an assert this generator cannot place.
 *
 * @param assert - The assert.
 * @param why - What is wrong with it.
 * @returns The message.
 */
function unclassified(assert: SchAssert, why: string): string {
  return `${assert.id}: ${why}. Context \`${assert.context}\`, test \`${assert.test}\`. Classify it in ${GENERATOR}.`;
}

/**
 * The child of a structure element with a qualified name.
 *
 * @param parent - The element.
 * @param term - The qualified name, e.g. `cac:Party`.
 * @returns The child, or `undefined` when the structure has none.
 */
function childOf(parent: ElementNode, term: string): ElementNode | undefined {
  return parent.children.find((child) => child.term === term);
}

/**
 * Turns one assert of the pattern into a table row.
 *
 * @param assert - The assert.
 * @param structures - The structures, by document.
 * @returns The row.
 * @throws {Error} When the context is not a path from the document element, the test is not
 *   `count(child) = 1`, or the structure has no element at the path.
 */
function classify(
  assert: SchAssert,
  structures: Readonly<Record<InferredDocument, StructureDocument>>,
): InferredCardinalityRow {
  const [root = '', ...steps] = assert.context.split('/');
  const document = ROOTS[root];
  if (document === undefined || !steps.every((step) => QNAME.test(step))) {
    throw new Error(unclassified(assert, 'the context is not a path from the document element'));
  }
  const counted = EXACTLY_ONE.exec(assert.test)?.[1];
  if (counted === undefined) {
    throw new Error(unclassified(assert, 'the test is not `count(child) = 1`'));
  }

  let node = structures[document].root;
  const props: string[] = [];
  for (const term of [...steps, counted]) {
    const child = childOf(node, term);
    if (child === undefined) {
      throw new Error(unclassified(assert, `the structure has no \`${term}\` there`));
    }
    node = child;
    props.push(propertyName(child.local));
  }
  const prop = String(props.pop());
  return {
    context: props.length === 0 ? 'document' : props.join('.'),
    document,
    element: counted,
    id: assert.id,
    prop,
  };
}

/**
 * Builds the table from the Peppol Schematron and the structures.
 *
 * @param schematron - The parsed Peppol file.
 * @param structures - The invoice and the credit note structures.
 * @returns One row per active assert of the pattern, by rule id.
 * @throws {Error} When an assert cannot be classified (see {@link classify}).
 * @example
 * ```ts
 * buildInferredCardinality(readSchematron('peppol'), loadStructureDocuments()).length; // 137
 * ```
 */
export function buildInferredCardinality(
  schematron: SchDocument,
  structures: readonly StructureDocument[],
): InferredCardinalityRow[] {
  const byDocument = Object.fromEntries(
    structures.map((structure) => [STRUCTURES[structure.term], structure]),
  ) as Record<InferredDocument, StructureDocument>;
  return schematron.asserts
    .filter((assert) => assert.pattern === INFERRED_PATTERN && assert.status === 'active')
    .map((assert) => classify(assert, byDocument))
    .sort((a, b) => compareRuleIds(a.id, b.id));
}

/**
 * Renders the generated module.
 *
 * @param rows - The table.
 * @param provenance - The pinned release, for the header.
 * @param sources - The files read, for the header.
 * @returns The module source.
 */
export function renderInferredCardinality(
  rows: readonly InferredCardinalityRow[],
  provenance: string,
  sources: string,
): string {
  return [
    `// AUTO-GENERATED from ${provenance} by ${GENERATOR} — do not edit.`,
    `// Source: ${sources}, structure/syntax/ubl-invoice.xml, structure/syntax/ubl-creditnote.xml.`,
    `// ${SCHEMATRON_NOTICE}`,
    '',
    "import type { SpecRuleId } from './spec-messages.generated';",
    '',
    '/** One `count(child) = 1` assert of the `inferred-mandatory-cardinality` pattern. */',
    'export interface InferredCardinalityRule {',
    '  /** The model selector of the context element, `document` for the document element. */',
    '  readonly context: string;',
    '  /** Which document the context starts from. */',
    "  readonly document: 'CreditNote' | 'Invoice';",
    '  /** Qualified name of the counted child, e.g. `cac:PartyLegalEntity`. */',
    '  readonly element: string;',
    '  /** Rule id. */',
    '  readonly id: SpecRuleId;',
    '  /** Model property of the counted child, e.g. `partyLegalEntity`. */',
    '  readonly prop: string;',
    '}',
    '',
    '/**',
    ` * The ${String(rows.length)} asserts of the pattern, by rule id: each context element must have`,
    ' * exactly one of the counted child.',
    ' *',
    ' * @example',
    ' * ```ts',
    " * INFERRED_CARDINALITY.find((row) => row.id === 'PEPPOL-EN16931-R140')?.element;",
    " * // 'cac:AccountingCustomerParty'",
    ' * ```',
    ' */',
    'export const INFERRED_CARDINALITY: readonly InferredCardinalityRule[] = [',
    ...rows.map(
      (row) =>
        `  { context: ${JSON.stringify(row.context)}, document: ${JSON.stringify(row.document)}, element: ${JSON.stringify(row.element)}, id: ${JSON.stringify(row.id)}, prop: ${JSON.stringify(row.prop)} },`,
    ),
    '];',
    '',
  ].join('\n');
}

/** The generator, as `scripts/codegen.ts` runs it. */
export const generateInferredCardinality: Generator = {
  name: 'inferred-cardinality',
  outputs: [INFERRED_CARDINALITY_PATH],

  /** @inheritDoc */
  async run() {
    const schematron = readSchematron('peppol');
    const rows = buildInferredCardinality(schematron, loadStructureDocuments());
    const source = renderInferredCardinality(
      rows,
      specProvenance('peppol-bis'),
      schSources(['peppol'], [schematron]),
    );
    await writeGenerated(
      INFERRED_CARDINALITY_PATH,
      await formatGenerated(INFERRED_CARDINALITY_PATH, source),
    );
    return [INFERRED_CARDINALITY_PATH];
  },
};
