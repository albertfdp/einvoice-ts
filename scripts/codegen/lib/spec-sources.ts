/**
 * Loads the pinned Peppol BIS inputs the model, schema and paths generators share: the two
 * parsed structure documents and an index of the 17 code lists.
 *
 * This is the only I/O of those generators; everything downstream is a pure function of what is
 * returned here, which is what makes the emitters testable from inline fixtures.
 */
import type { CardinalityOverride, StructureDocument } from './structure-ir.ts';

import { readSpecFile } from '../../lib/spec-files.ts';
import { CODE_LIST_SPECS, codeListNames, parseCodeListXml } from '../generate-codelists.ts';
import { applyCardinalityOverrides, parseStructure } from './structure-ir.ts';

/** What the generators need to know about one code list. */
export interface CodeListInfo {
  /** Number of codes; lists of at most {@link SMALL_LIST_MAX} become literal unions. */
  readonly count: number;
  /** The list's page on `docs.peppol.eu`. */
  readonly docsUrl: string;
  /** The identifier the structure references it by (`UNCL5305`, `ISO4217`, `eas`, ...). */
  readonly id: string;
  /** Module name under `packages/core/src/codelists/`, e.g. `tax-category`. */
  readonly module: string;
  /** Name of the generated union type, e.g. `TaxCategoryCode`. */
  readonly type: string;
}

/** The code lists by the identifier the structure references them by. */
export type CodeListIndex = ReadonlyMap<string, CodeListInfo>;

/** Largest code list that is typed as a literal union rather than `string`. */
export const SMALL_LIST_MAX = 30;

/** The two root structure documents, invoice first. */
export const STRUCTURE_FILES: readonly string[] = [
  'structure/syntax/ubl-invoice.xml',
  'structure/syntax/ubl-creditnote.xml',
];

/** Why document-level `cbc:Note` (BT-22) follows UBL 2.1 rather than the structure. */
const DOCUMENT_NOTE_REASON =
  'UBL 2.1 allows any number of document-level cbc:Note (BT-22). The structure caps it at 0..1, but PEPPOL-EN16931-R002 allows more than one note when both the seller and the buyer are German by address. With the cap, the parser would report and drop the extra notes, so that exception could never be reached. The model follows UBL 2.1 and R002 enforces the Peppol limit. The line-level cbc:Note (BT-127) keeps its 0..1.';

/**
 * Where the generators deliberately deviate from the cardinality the pinned structure states.
 * Every entry is checked against the structure (see `applyCardinalityOverrides`), so a spec bump
 * that changes one of these elements fails the build until the entry is reviewed.
 */
export const CARDINALITY_OVERRIDES: readonly CardinalityOverride[] = [
  {
    basis: 'UBL 2.1',
    document: 'ubl-creditnote',
    enforcedBy: 'PEPPOL-EN16931-R002',
    from: '0..1',
    path: ['cbc:Note'],
    reason: DOCUMENT_NOTE_REASON,
    to: '0..n',
  },
  {
    basis: 'UBL 2.1',
    document: 'ubl-invoice',
    enforcedBy: 'PEPPOL-EN16931-R002',
    from: '0..1',
    path: ['cbc:Note'],
    reason: DOCUMENT_NOTE_REASON,
    to: '0..n',
  },
];

/**
 * Parses the pinned `ubl-invoice.xml` and `ubl-creditnote.xml`, resolving their includes, and
 * applies {@link CARDINALITY_OVERRIDES}.
 *
 * @returns The invoice and the credit note structures, in that order.
 * @throws {Error} When the artefacts are not fetched or do not parse, or an override no longer
 *   matches the structure.
 * @example
 * ```ts
 * const [invoice, creditNote] = loadStructureDocuments();
 * ```
 */
export function loadStructureDocuments(): StructureDocument[] {
  return applyCardinalityOverrides(
    STRUCTURE_FILES.map((path) =>
      parseStructure(readSpecFile('peppol-bis', path), {
        include: (href) => readSpecFile('peppol-bis', `structure/syntax/${href}`),
        sourcePath: path,
      }),
    ),
    CARDINALITY_OVERRIDES,
  );
}

/**
 * Indexes the pinned code lists by the identifier the structure references them by.
 *
 * @returns One entry per list of {@link CODE_LIST_SPECS}.
 * @throws {Error} When the artefacts are not fetched or do not parse.
 * @example
 * ```ts
 * loadCodeListIndex().get('UNCL5305')?.type; // 'TaxCategoryCode'
 * ```
 */
export function loadCodeListIndex(): CodeListIndex {
  const index = new Map<string, CodeListInfo>();
  for (const spec of CODE_LIST_SPECS) {
    const parsed = parseCodeListXml(
      readSpecFile('peppol-bis', `structure/codelist/${spec.file}`),
      spec.file,
    );
    const names = codeListNames(spec.type);
    index.set(parsed.id, {
      count: parsed.codes.length,
      docsUrl: parsed.docsUrl,
      id: parsed.id,
      module: names.module,
      type: names.type,
    });
  }
  return index;
}
