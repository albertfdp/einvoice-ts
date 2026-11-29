import { describe, expect, it } from 'vitest';

import {
  buildInferredCardinality,
  INFERRED_PATTERN,
  renderInferredCardinality,
} from './generate-inferred-cardinality.ts';
import { parseSchematron, readSchematron } from './lib/sch.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { parseStructure } from './lib/structure-ir.ts';

/**
 * A structure file with the given document element and children.
 *
 * @param term - The structure's `<Term>`, `ubl-invoice` or `ubl-creditnote`.
 * @param root - The document element, e.g. `ubl:Invoice`.
 * @param children - The `<Element>` markup below it.
 * @returns The parsed structure.
 */
const structure = (
  term: string,
  root: string,
  children: string,
): ReturnType<typeof parseStructure> =>
  parseStructure(
    `<Structure xmlns="urn:fdc:difi.no:2017:vefa:structure-1"><Term>${term}</Term><Name>x</Name><Document><Term>${root}</Term>${children}</Document></Structure>`,
    { include: () => '', sourcePath: 'x.xml' },
  );

const PARTY =
  '<Element><Term>cac:AccountingSupplierParty</Term><Element><Term>cac:Party</Term><Element cardinality="0..1"><Term>cac:PartyLegalEntity</Term><Element><Term>cbc:RegistrationName</Term></Element></Element></Element></Element>';

const STRUCTURES = [
  structure(
    'ubl-invoice',
    'ubl:Invoice',
    `<Element><Term>cbc:CustomizationID</Term></Element>${PARTY}`,
  ),
  structure(
    'ubl-creditnote',
    'ubl:CreditNote',
    '<Element><Term>cbc:CreditNoteTypeCode</Term></Element>',
  ),
];

/**
 * A Peppol Schematron whose cardinality pattern holds the given rules, next to a rule in
 * another pattern.
 *
 * @param rules - The `<rule>` markup of the pattern.
 * @returns The parsed file.
 */
const schematron = (rules: string): ReturnType<typeof parseSchematron> =>
  parseSchematron(
    `<schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern><rule context="cbc:Note"><assert id="PEPPOL-EN16931-R001" flag="fatal" test="false()">[PEPPOL-EN16931-R001]-x</assert></rule></pattern><pattern id="${INFERRED_PATTERN}">${rules}</pattern></schema>`,
    'inline.sch',
  );

/**
 * One `<rule>` with one assert.
 *
 * @param id - The rule id.
 * @param context - The rule context.
 * @param test - The test.
 * @returns The markup.
 */
const rule = (id: string, context: string, test: string): string =>
  `<rule context="${context}"><assert id="${id}" flag="fatal" test="${test}">[${id}]-x</assert></rule>`;

describe('buildInferredCardinality', () => {
  it('resolves each assert of the pattern to a model selector and property, by rule id', () => {
    const rows = buildInferredCardinality(
      schematron(
        [
          rule(
            'PEPPOL-EN16931-R222',
            'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity',
            'count(cbc:RegistrationName) = 1',
          ),
          rule(
            'PEPPOL-EN16931-R205',
            'ubl-creditnote:CreditNote',
            'count(cbc:CreditNoteTypeCode) = 1',
          ),
          rule(
            'PEPPOL-EN16931-R221',
            'ubl-invoice:Invoice/cac:AccountingSupplierParty/cac:Party',
            'count(cac:PartyLegalEntity) = 1',
          ),
        ].join(''),
      ),
      STRUCTURES,
    );

    expect(rows).toEqual([
      {
        context: 'document',
        document: 'CreditNote',
        element: 'cbc:CreditNoteTypeCode',
        id: 'PEPPOL-EN16931-R205',
        prop: 'creditNoteTypeCode',
      },
      {
        context: 'accountingSupplierParty.party',
        document: 'Invoice',
        element: 'cac:PartyLegalEntity',
        id: 'PEPPOL-EN16931-R221',
        prop: 'partyLegalEntity',
      },
      {
        context: 'accountingSupplierParty.party.partyLegalEntity',
        document: 'Invoice',
        element: 'cbc:RegistrationName',
        id: 'PEPPOL-EN16931-R222',
        prop: 'registrationName',
      },
    ]);
  });

  it('skips a commented-out assert', () => {
    expect(
      buildInferredCardinality(
        schematron(
          `<!-- ${rule('PEPPOL-EN16931-R205', 'ubl-creditnote:CreditNote', 'count(cbc:CreditNoteTypeCode) = 1')} -->`,
        ),
        STRUCTURES,
      ),
    ).toEqual([]);
  });

  it.each([
    ['cac:Party', 'count(cbc:ID) = 1', 'the context is not a path from the document element'],
    [
      'ubl-invoice:Invoice//cac:Party',
      'count(cbc:ID) = 1',
      'the context is not a path from the document element',
    ],
    ['ubl-invoice:Invoice', 'count(cbc:ID) &lt;= 1', 'the test is not `count(child) = 1`'],
    ['ubl-invoice:Invoice', 'count(cbc:Note) = 1', 'the structure has no `cbc:Note` there'],
    [
      'ubl-invoice:Invoice/cac:Delivery',
      'count(cbc:ID) = 1',
      'the structure has no `cac:Delivery` there',
    ],
  ])('refuses context %j with test %j', (context, test, why) => {
    expect(() =>
      buildInferredCardinality(schematron(rule('PEPPOL-EN16931-R900', context, test)), STRUCTURES),
    ).toThrow(`PEPPOL-EN16931-R900: ${why}.`);
  });

  it('places all 137 asserts of the pinned Peppol file', () => {
    const rows = buildInferredCardinality(readSchematron('peppol'), loadStructureDocuments());

    expect(rows).toHaveLength(137);
    expect(rows[0]?.id).toBe('PEPPOL-EN16931-R140');
    expect(rows.at(-1)?.id).toBe('PEPPOL-EN16931-R276');
    expect(rows.filter((row) => row.document === 'Invoice')).toHaveLength(68);
    expect(rows.find((row) => row.id === 'PEPPOL-EN16931-R249')).toEqual({
      context: 'invoiceLine',
      document: 'Invoice',
      element: 'cac:Price',
      id: 'PEPPOL-EN16931-R249',
      prop: 'price',
    });
  });
});

describe('renderInferredCardinality', () => {
  it('writes the header, the row type and one row per assert', () => {
    const source = renderInferredCardinality(
      [
        {
          context: 'document',
          document: 'CreditNote',
          element: 'cbc:CreditNoteTypeCode',
          id: 'PEPPOL-EN16931-R205',
          prop: 'creditNoteTypeCode',
        },
      ],
      'peppol@abc (3.0.22)',
      'rules/sch/PEPPOL-EN16931-UBL.sch',
    );

    expect(source).toMatch(
      /^\/\/ AUTO-GENERATED from peppol@abc \(3\.0\.22\) by scripts\/codegen\/generate-inferred-cardinality\.ts/,
    );
    expect(source).toContain('export interface InferredCardinalityRule {');
    expect(source).toContain(' * The 1 asserts of the pattern');
    expect(source).toContain(
      '  { context: "document", document: "CreditNote", element: "cbc:CreditNoteTypeCode", id: "PEPPOL-EN16931-R205", prop: "creditNoteTypeCode" },',
    );
  });
});
