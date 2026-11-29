/**
 * The exceptions of the coverage gate (`coverage-gate.test.ts`), each with its reason: rule ids of
 * the pinned Schematron that are deliberately not implemented, that cannot fire, or that are
 * postponed to a later issue. The gate fails on any active id that is neither implemented nor
 * listed here, and on any entry here that no longer describes the index.
 *
 * Plain data, so `scripts/codegen/generate-rule-coverage.ts` reads the same lists for the
 * generated coverage reference.
 */

const ISSUES = 'https://github.com/albertfdp/einvoice-ts/issues';

/**
 * Ids the index knows that are deliberately not implemented, with the reason.
 */
export const INTENTIONAL_DIFFERENCES: Readonly<Record<string, string>> = {
  'PEPPOL-COMMON-R048':
    'disabled upstream: the assert (partita IVA on a 9906 endpoint) is commented out in the pinned Peppol Schematron, so the official validator never evaluates it; the index records it as `disabled`',
};

/**
 * Structural ids of the pinned Schematron that no schema-valid document can trigger, with the
 * reason. Each one sits in the parser table as a row no schema path can match; the reason is
 * recorded, and checked by the gate, so that a specification bump that makes one reachable is
 * reviewed.
 */
export const UNREACHABLE_UPSTREAM: Readonly<Record<string, string>> = {
  'UBL-CR-674':
    'forbids //cbc:PrimaryAccountNumber/@schemeID, but UBL 2.1 has no PrimaryAccountNumber element (the card number is cbc:PrimaryAccountNumberID), so the assert never fires on a schema-valid document; the row is kept as written (SEGMENT_QUIRKS)',
  'UBL-SR-23':
    'counts cac:TaxRepresentativeParty/cac:Party/cac:PartyTaxScheme/cbc:CompanyID, but UBL has no cac:Party under cac:TaxRepresentativeParty (it is a party itself), so the assert never fires on a schema-valid document',
};

/** A national rule pack still to be implemented. */
export interface PostponedPack {
  /** Every active id of the pack in the pinned Schematron. */
  readonly ids: readonly string[];
  /** The issue that implements it. */
  readonly issue: string;
}

/**
 * The national rule packs postponed to #1 (DE, GR, IT, NL) and #2 (IS, NO, SE), with every active
 * id each one has in the pinned Peppol Schematron. The Danish pack is implemented (`dkRuleset`).
 * Implementing a pack means deleting its entry here.
 */
export const POSTPONED: Readonly<Record<string, PostponedPack>> = {
  DE: {
    ids: [
      'DE-R-001',
      'DE-R-002',
      'DE-R-003',
      'DE-R-004',
      'DE-R-005',
      'DE-R-006',
      'DE-R-007',
      'DE-R-008',
      'DE-R-009',
      'DE-R-010',
      'DE-R-011',
      'DE-R-014',
      'DE-R-015',
      'DE-R-016',
      'DE-R-017',
      'DE-R-018',
      'DE-R-019',
      'DE-R-020',
      'DE-R-022',
      'DE-R-023-1',
      'DE-R-023-2',
      'DE-R-024-1',
      'DE-R-024-2',
      'DE-R-025-1',
      'DE-R-025-2',
      'DE-R-026',
      'DE-R-027',
      'DE-R-028',
      'DE-R-030',
      'DE-R-031',
      'DE-R-T02',
    ],
    issue: `${ISSUES}/1`,
  },
  GR: {
    ids: [
      'GR-R-001-1',
      'GR-R-001-2',
      'GR-R-001-3',
      'GR-R-001-4',
      'GR-R-001-5',
      'GR-R-001-6',
      'GR-R-001-7',
      'GR-R-002',
      'GR-R-003',
      'GR-R-004-1',
      'GR-R-004-2',
      'GR-R-005',
      'GR-R-006',
      'GR-R-008-2',
      'GR-R-008-3',
      'GR-R-009',
      'GR-R-010',
      'GR-S-008-1',
      'GR-S-011',
    ],
    issue: `${ISSUES}/1`,
  },
  IS: {
    ids: [
      'IS-R-001',
      'IS-R-002',
      'IS-R-003',
      'IS-R-004',
      'IS-R-005',
      'IS-R-006',
      'IS-R-007',
      'IS-R-008',
      'IS-R-009',
      'IS-R-010',
    ],
    issue: `${ISSUES}/2`,
  },
  IT: {
    ids: ['IT-R-001', 'IT-R-002', 'IT-R-003', 'IT-R-004'],
    issue: `${ISSUES}/1`,
  },
  NL: {
    ids: [
      'NL-R-001',
      'NL-R-002',
      'NL-R-003',
      'NL-R-004',
      'NL-R-005',
      'NL-R-006',
      'NL-R-007',
      'NL-R-008',
      'NL-R-009',
    ],
    issue: `${ISSUES}/1`,
  },
  NO: {
    ids: ['NO-R-001', 'NO-R-002'],
    issue: `${ISSUES}/2`,
  },
  SE: {
    ids: [
      'SE-R-001',
      'SE-R-002',
      'SE-R-003',
      'SE-R-004',
      'SE-R-005',
      'SE-R-006',
      'SE-R-007',
      'SE-R-008',
      'SE-R-009',
      'SE-R-010',
      'SE-R-011',
      'SE-R-012',
      'SE-R-013',
    ],
    issue: `${ISSUES}/2`,
  },
};
