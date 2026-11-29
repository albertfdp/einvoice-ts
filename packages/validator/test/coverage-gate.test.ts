/**
 * The coverage gate: every active rule id of the pinned Schematron files is implemented, by the
 * validator's rulesets or by the parser's structural tables, unless `intentional-differences.ts`
 * lists it with a reason: a national pack postponed to a later issue (`POSTPONED`), an id that
 * cannot fire (`UNREACHABLE_UPSTREAM`) or one deliberately left out (`INTENTIONAL_DIFFERENCES`).
 *
 * The gate also fails the other way: every implemented spec-family id must exist in the index, so
 * that a typo in a rule id (or an id that disappeared upstream) is caught; the structural families
 * (`UBL-CR`, `UBL-SR`, `UBL-DT`) must be covered in full, each id by the parser tables or the
 * validator and by both only for the shared ids listed below; and every exception must still
 * describe the index, so the lists cannot outlive what they excuse.
 *
 * Whether what is implemented agrees with the Schematron is the oracle's job (`tools/oracle`).
 */
import type { SchemaNode } from '@einvoice-ts/core/schema';

import { schemaFor } from '@einvoice-ts/core/schema';
import {
  UBL_CR_ATTRIBUTE_TABLE,
  UBL_CR_TABLE,
  UBL_RULE_TABLE,
  UBL_SR_TABLE,
} from '@einvoice-ts/parser';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  BESPOKE_DT,
  BESPOKE_SR,
  LOWER_BOUND_SR,
  MODEL_CHECKED_SR,
  PARSER_WORDED_BESPOKE,
  SPLIT_SR,
} from '../../../scripts/codegen/generate-structural.ts';
import { SPEC_RULES } from '../src/generated/spec-messages.generated.ts';
import { STRUCTURAL_RULES } from '../src/generated/structural-messages.generated.ts';
import { compileRulesets } from '../src/index.ts';
import { PEPPOL_NATIONAL } from './fixtures/rulesets.ts';
import {
  INTENTIONAL_DIFFERENCES,
  POSTPONED,
  UNREACHABLE_UPSTREAM,
} from './intentional-differences.ts';

const specIndex = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../src/generated/spec-index.generated.json', import.meta.url)),
    'utf8',
  ),
) as Record<string, { readonly family: string; readonly status: string }>;

const active = Object.entries(specIndex)
  .filter(([, entry]) => entry.status === 'active')
  .map(([id]) => id);
const validatorIds = compileRulesets(PEPPOL_NATIONAL).rules.map((entry) => entry.rule.id);
const parserIds = Object.keys(STRUCTURAL_RULES);
const implemented = new Set([...validatorIds, ...parserIds]);
const unimplemented = active.filter((id) => !implemented.has(id));
const postponed = new Set(Object.values(POSTPONED).flatMap((pack) => pack.ids));

/** The structural families: the UBL syntax binding's own rules. */
const STRUCTURAL_ID = /^UBL-(CR|SR|DT)-/;

/**
 * Structural ids that both the parser and the validator report. A caller that merges parser
 * diagnostics with validation issues gets these ids from both sources, each context once:
 * `validateXml()`, the official testSet runner, and the Schematron oracle, which
 * compares their union.
 *
 * - `UBL-SR-12` and `13` (`MODEL_CHECKED_SR`) are caps the parser tables in full. The validator
 *   counts them on the model as well, since a document built in code can hold two supplier tax
 *   schemes of a kind. The parser owns a parsed document, and counts on the XML, dropped schemes
 *   included. The validator's rule is skipped when the parser reported the id. The model holds a
 *   subset of what the parser counts, except that the parser matches a tax scheme's `ID` and
 *   `TaxScheme` children by local name, so for wrong-namespace children the validator can report
 *   what the parser did not (#6; such a document is already fatal through
 *   `EINV-XML-UNKNOWN-ELEMENT`).
 * - `UBL-SR-19`, `20` and `21` (`SPLIT_SR`) AND a cap with a comparison. The parser counts the cap
 *   on the XML, dropped occurrences included, and reports it once per `cac:PayeeParty`, with the
 *   payee as its `contextXPath`. The validator checks that the payee is not the seller against the
 *   model, and passes a payee the parser already reported the id at, so each payee fails once.
 *
 *   Known divergence: the comparison sees only the model's payee name and seller registration
 *   name, while the Schematron's general comparison passes when any payee name differs from any
 *   registration name. They disagree whenever a payee name or a seller registration name sits
 *   where the model does not hold it (a second or dropped `cac:PartyName`, a second
 *   `cac:PartyLegalEntity`, a second `cac:PayeeParty`, a second `cac:AccountingSupplierParty`), and
 *   every such document is already fatal (`UBL-SR-19`, `UBL-SR-09` or `EINV-XML-CARDINALITY`). The
 *   Schematron oracle checks each shape (`tools/oracle/probes.ts`).
 * - `UBL-DT-01`: the validator checks the amounts the model holds, the parser the amounts it drops
 *   (`PARSER_WORDED_BESPOKE`).
 *
 * Every other `UBL-SR` cap is the parser's alone, because the model cannot hold more than it
 * allows. That includes both bounds of `UBL-SR-48` (`LOWER_BOUND_SR`): a canonical line holds
 * exactly one classified tax category, and a line of an `Unchecked*` document without one fails
 * `BR-CO-04`.
 */
const SHARED: readonly string[] = [
  'UBL-DT-01',
  'UBL-SR-12',
  'UBL-SR-13',
  'UBL-SR-19',
  'UBL-SR-20',
  'UBL-SR-21',
];

/**
 * Every element path of both document schemas, as qualified names from the document element down.
 *
 * @returns The paths.
 */
function schemaPaths(): string[][] {
  const paths: string[][] = [];
  const visit = (node: SchemaNode, trail: readonly string[]): void => {
    const here = [...trail, `${node.ns}:${node.name}`];
    paths.push(here);
    for (const child of node.children ?? []) {
      visit(child, here);
    }
  };
  visit(schemaFor('Invoice'), []);
  visit(schemaFor('CreditNote'), []);
  return paths;
}

/**
 * Whether some schema path ends with the given qualified names, which is what a relative
 * Schematron context followed by its counted path selects.
 *
 * @param suffix - The local names.
 * @returns `true` when a document can have such an element.
 */
function reachable(suffix: readonly string[]): boolean {
  return schemaPaths().some(
    (path) =>
      suffix.length <= path.length &&
      suffix.every((name, index) => path[path.length - suffix.length + index] === name),
  );
}

describe('coverage gate', () => {
  it('knows every implemented spec-family id', () => {
    const unknown = validatorIds.filter(
      (id) =>
        /^(BR|UBL|PEPPOL|DE|DK|GR|IS|IT|NL|NO|SE|SK)-/.test(id) && specIndex[id] === undefined,
    );

    expect(unknown).toEqual([]);
    expect(parserIds.filter((id) => specIndex[id] === undefined)).toEqual([]);
  });

  it('counts what is implemented', () => {
    expect(active).toHaveLength(1290);
    expect(parserIds).toHaveLength(741);
    expect(validatorIds).toContain('BR-01');
    expect(validatorIds).toContain('PEPPOL-EN16931-R001');
    expect(validatorIds).toContain('DK-R-002');
  });

  it('implements every active id, except the national packs postponed to #1, #2 and #44', () => {
    expect(unimplemented.filter((id) => !postponed.has(id))).toEqual([]);
    expect(unimplemented).toHaveLength(postponed.size);
  });

  it('postpones exactly the active ids of each national pack it lists, none of them implemented', () => {
    for (const [country, pack] of Object.entries(POSTPONED)) {
      const ids = active.filter((id) => specIndex[id]?.family === `national:${country}`).sort();

      expect({ country, ids: pack.ids }).toEqual({ country, ids });
      expect(pack.ids.filter((id) => implemented.has(id))).toEqual([]);
      expect(pack.issue).toMatch(
        /^https:\/\/github\.com\/albertfdp\/einvoice-ts\/issues\/(1|2|44)$/,
      );
    }
    expect(Object.keys(POSTPONED).sort()).toEqual(['DE', 'GR', 'IS', 'IT', 'NL', 'NO', 'SE', 'SK']);
    expect(
      active
        .filter((id) => specIndex[id]?.family === 'national:DK')
        .every((id) => implemented.has(id)),
    ).toBe(true);
  });

  it('records every id the index does not have in force as an intentional difference, implementing none', () => {
    const inactive = Object.entries(specIndex)
      .filter(([, entry]) => entry.status !== 'active')
      .map(([id]) => id);

    expect(Object.keys(INTENTIONAL_DIFFERENCES).sort()).toEqual(inactive.sort());
    expect(
      Object.entries(INTENTIONAL_DIFFERENCES)
        .filter(
          ([id, reason]) =>
            specIndex[id] === undefined || implemented.has(id) || reason.length < 20,
        )
        .map(([id]) => id),
    ).toEqual([]);
  });

  it('covers every active UBL-CR, UBL-SR and UBL-DT id, each by the parser tables or the validator', () => {
    const structural = active.filter((id) => STRUCTURAL_ID.test(id));
    const uncovered = structural.filter((id) => !implemented.has(id));
    const twice = validatorIds.filter((id) => STRUCTURAL_ID.test(id) && parserIds.includes(id));

    expect(structural).toHaveLength(756);
    expect(uncovered).toEqual([]);
    expect(twice).toEqual([]);
    expect(validatorIds.filter((id) => STRUCTURAL_ID.test(id)).sort()).toEqual(
      [...BESPOKE_DT, ...BESPOKE_SR].sort(),
    );
  });

  it('records why the unreachable ids never fire: their table rows match no schema path', () => {
    for (const id of Object.keys(UNREACHABLE_UPSTREAM)) {
      const paths = [
        ...UBL_SR_TABLE.filter((row) => row.id === id).map((row) => [
          ...row.contextSegments,
          ...row.childSegments,
        ]),
        ...[...UBL_CR_TABLE, ...UBL_CR_ATTRIBUTE_TABLE]
          .filter((row) => row.id === id)
          .map((row) => row.segments),
      ];

      expect(active).toContain(id);
      expect(parserIds).toContain(id);
      expect(validatorIds).not.toContain(id);
      expect(paths.length).toBeGreaterThan(0);
      expect(paths.filter((path) => reachable(path))).toEqual([]);
    }
    expect(
      reachable([
        'cac:AccountingSupplierParty',
        'cac:Party',
        'cac:PartyTaxScheme',
        'cbc:CompanyID',
      ]),
    ).toBe(true);
  });

  it('names the structural ids both the parser and the validator report', () => {
    const parserWorded = new Set(Object.keys(UBL_RULE_TABLE));

    expect(
      [...MODEL_CHECKED_SR, ...Object.keys(SPLIT_SR), ...PARSER_WORDED_BESPOKE].sort(),
    ).toEqual(SHARED);
    expect(
      Object.keys(SPEC_RULES)
        .filter((id) => parserWorded.has(id))
        .sort(),
    ).toEqual(SHARED);
    expect(SHARED.filter((id) => !validatorIds.includes(id))).toEqual([]);
    // The caps with a lower bound are the parser's alone; BR-CO-04 reports a missing category of
    // a document built in code.
    for (const id of LOWER_BOUND_SR) {
      expect(parserIds).toContain(id);
      expect(validatorIds).not.toContain(id);
    }
    expect(validatorIds).toContain('BR-CO-04');
  });
});
