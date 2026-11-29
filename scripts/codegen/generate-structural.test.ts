import { describe, expect, it } from 'vitest';

import type { SchAssert, SchDocument } from './lib/sch.ts';

import { readSpecFile } from '../lib/spec-files.ts';
import {
  BESPOKE_SR,
  buildStructuralTables,
  COUNTED_PREDICATES,
  expandPath,
  LOWER_BOUND_SR,
  MODEL_CHECKED_SR,
  parsePath,
  readUblDeclarations,
  renderStructural,
  requireBespokeRules,
  requireDeclaredSegments,
  SEGMENT_QUIRKS,
  SPLIT_SR,
} from './generate-structural.ts';
import { parseSchematron, readSchematron } from './lib/sch.ts';

const ROOT = '/ubl:Invoice | /cn:CreditNote';

/**
 * Parses asserts inside one rule into a Schematron document.
 *
 * @param asserts - The `<assert>` elements, as markup.
 * @param context - The rule context.
 * @returns The parsed document.
 */
const document = (asserts: string, context = ROOT): ReturnType<typeof parseSchematron> =>
  parseSchematron(
    `<schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern><rule context="${context}">${asserts}</rule></pattern></schema>`,
    'inline.sch',
  );

/**
 * Builds the tables of a document made of one rule.
 *
 * @param asserts - The `<assert>` elements, as markup.
 * @param context - The rule context.
 * @returns The tables.
 */
const tablesOf = (asserts: string, context = ROOT): ReturnType<typeof buildStructuralTables> =>
  buildStructuralTables(document(asserts, context));

/**
 * Escapes text for an XML attribute value.
 *
 * @param value - The text.
 * @returns The escaped text.
 */
const escaped = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/**
 * Rebuilds one assert of the pinned file as a document of its own, under a different rule id.
 *
 * @param assert - The assert to rebuild.
 * @param id - The id to give it.
 * @returns The parsed document.
 */
const underAnotherId = (assert: SchAssert, id: string): SchDocument =>
  document(
    `<assert id="${id}" flag="${assert.flag}" test="${escaped(assert.test)}">[${id}]-x</assert>`,
    escaped(assert.context),
  );

describe('parsePath', () => {
  it('drops the namespace prefixes and keeps the order', () => {
    expect(parsePath('cac:InvoicePeriod/cbc:StartTime', 'x')).toEqual({
      anywhere: false,
      attribute: undefined,
      steps: [
        { names: ['cac:InvoicePeriod'], predicate: undefined },
        { names: ['cbc:StartTime'], predicate: undefined },
      ],
    });
  });

  it('reads the descendant prefix, an attribute step and a predicate', () => {
    expect(
      parsePath(
        "//cac:AdditionalDocumentReference[cbc:DocumentTypeCode = '130']/cbc:ID/@schemeID",
        'x',
      ),
    ).toEqual({
      anywhere: true,
      attribute: 'schemeID',
      steps: [
        {
          names: ['cac:AdditionalDocumentReference'],
          predicate: "[cbc:DocumentTypeCode = '130']",
        },
        { names: ['cbc:ID'], predicate: undefined },
      ],
    });
  });

  it('keeps a predicate whole when it holds a path of its own', () => {
    expect(
      parsePath("cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)='VAT']/cbc:CompanyID", 'x')
        .steps,
    ).toEqual([
      { names: ['cac:PartyTaxScheme'], predicate: "[cac:TaxScheme/upper-case(cbc:ID)='VAT']" },
      { names: ['cbc:CompanyID'], predicate: undefined },
    ]);
  });

  it('reads the invoice/credit note union as one step with two names', () => {
    expect(parsePath('(cac:InvoiceLine|cac:CreditNoteLine)/cbc:UUID', 'x').steps[0]).toEqual({
      names: ['cac:InvoiceLine', 'cac:CreditNoteLine'],
      predicate: undefined,
    });
  });

  it('refuses a step it cannot read and an attribute that is not last', () => {
    expect(() => parsePath('cac:Item/text()', 'UBL-CR-999')).toThrow(
      'UBL-CR-999: cannot read step `text()` of `cac:Item/text()`.',
    );
    expect(() => parsePath('@schemeID/cbc:ID', 'UBL-CR-999')).toThrow(
      'attribute step `@schemeID` is not last',
    );
    expect(() => parsePath('(cac:InvoiceLine|line)/cbc:ID', 'UBL-CR-999')).toThrow(
      'cannot read name `line`',
    );
  });
});

describe('expandPath', () => {
  it('turns a union step into one path per member', () => {
    expect(
      expandPath(parsePath('(cac:InvoiceLine|cac:CreditNoteLine)/cac:Item/cbc:Name', 'x')),
    ).toEqual([
      ['cac:InvoiceLine', 'cac:Item', 'cbc:Name'],
      ['cac:CreditNoteLine', 'cac:Item', 'cbc:Name'],
    ]);
  });
});

describe('UBL-CR classification', () => {
  it('turns a forbidden element into a table row', () => {
    expect(
      tablesOf(
        '<assert id="UBL-CR-005" flag="warning" test="not(cbc:UUID)">[UBL-CR-005]-x</assert>',
      ).crElements,
    ).toEqual([{ anywhere: false, id: 'UBL-CR-005', segments: ['cbc:UUID'], special: undefined }]);
  });

  it('turns a forbidden attribute into an attribute row', () => {
    expect(
      tablesOf(
        '<assert id="UBL-CR-650" flag="warning" test="not(cbc:ID/@schemeID)">[UBL-CR-650]-x</assert>',
      ).crAttributes,
    ).toEqual([
      {
        anywhere: false,
        attribute: 'schemeID',
        id: 'UBL-CR-650',
        segments: ['cbc:ID'],
        special: undefined,
      },
    ]);
  });

  it('marks the two conditional rules and checks their condition is unchanged', () => {
    const tables = tablesOf(
      `<assert id="UBL-CR-002" flag="warning" test="not(cbc:UBLVersionID) or cbc:UBLVersionID = '2.1'">[UBL-CR-002]-x</assert>
       <assert id="UBL-CR-412" flag="warning" test="not(cac:PaymentMeans/cbc:PaymentDueDate) or ../cn:CreditNote">[UBL-CR-412]-x</assert>`,
    );

    expect(tables.crElements).toEqual([
      { anywhere: false, id: 'UBL-CR-002', segments: ['cbc:UBLVersionID'], special: 'ubl-version' },
      {
        anywhere: false,
        id: 'UBL-CR-412',
        segments: ['cac:PaymentMeans', 'cbc:PaymentDueDate'],
        special: 'payment-due-date',
      },
    ]);

    expect(() =>
      tablesOf(
        `<assert id="UBL-CR-002" flag="warning" test="not(cbc:UBLVersionID) or cbc:UBLVersionID = '2.2'">[UBL-CR-002]-x</assert>`,
      ),
    ).toThrow('UBL-CR-002: its condition changed upstream.');
  });

  it('maps a known predicate to a marker and refuses an unknown one', () => {
    expect(
      tablesOf(
        `<assert id="UBL-CR-666" flag="warning" test="not(//cac:AdditionalDocumentReference[cbc:DocumentTypeCode  = '130']/cac:Attachment)">[UBL-CR-666]-x</assert>`,
      ).crElements,
    ).toEqual([
      {
        anywhere: true,
        id: 'UBL-CR-666',
        segments: ['cac:AdditionalDocumentReference', 'cac:Attachment'],
        special: 'document-type-code-130',
      },
    ]);

    expect(() =>
      tablesOf(
        `<assert id="UBL-CR-900" flag="warning" test="not(cac:Item[cbc:Name = 'x']/cbc:ID)">[UBL-CR-900]-x</assert>`,
      ),
    ).toThrow("UBL-CR-900: predicate `[cbc:Name = 'x']` is unknown.");

    expect(() =>
      tablesOf(
        `<assert id="UBL-CR-901" flag="warning" test="not(cac:Item[cbc:Name = 'x']/cbc:ID[cbc:A = 'b'])">[UBL-CR-901]-x</assert>`,
      ),
    ).toThrow('UBL-CR-901: it has more than one predicate.');
  });

  it('refuses a test that is not a forbidden path, and a rule that moved off the document', () => {
    expect(() =>
      tablesOf(
        '<assert id="UBL-CR-902" flag="warning" test="exists(cbc:ID)">[UBL-CR-902]-x</assert>',
      ),
    ).toThrow('UBL-CR-902: its test is not `not(path)`.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-CR-903" flag="warning" test="not(cbc:UUID)">[UBL-CR-903]-x</assert>',
        'cac:Item',
      ),
    ).toThrow('UBL-CR-903: context `cac:Item` is not the document.');
  });

  it('refuses two rules that forbid the same path', () => {
    expect(() =>
      tablesOf(
        `<assert id="UBL-CR-904" flag="warning" test="not(cbc:UUID)">[UBL-CR-904]-x</assert>
         <assert id="UBL-CR-905" flag="warning" test="not(cbc:UUID)">[UBL-CR-905]-x</assert>`,
      ),
    ).toThrow('UBL-CR-904 and UBL-CR-905 both forbid `/cbc:UUID`.');
  });
});

describe('UBL-SR classification', () => {
  it('reads a cap on the document element', () => {
    expect(
      tablesOf(
        '<assert id="UBL-SR-08" flag="warning" test="(count(cac:InvoicePeriod) &lt;= 1)">[UBL-SR-08]-x</assert>',
      ).srRules,
    ).toEqual([
      {
        anywhere: false,
        attribute: undefined,
        chargeIndicator: undefined,
        childSegments: ['cac:InvoicePeriod'],
        contextSegments: [],
        id: 'UBL-SR-08',
        max: 1,
        min: undefined,
        special: undefined,
      },
    ]);
  });

  it('reads `not(path) or count(path) = 1` as a cap of one, under a descendant context', () => {
    // UBL-SR-51: an address has no third line or exactly one, so the second one is the overflow.
    // A `//` rule context matches the same elements as a relative one.
    expect(
      tablesOf(
        '<assert id="UBL-SR-51" flag="fatal" test="not(cac:AddressLine) or count(cac:AddressLine) = 1">[UBL-SR-51]-x</assert>',
        '//cac:PostalAddress | //cac:Address',
      ).srRules,
    ).toEqual(
      ['cac:PostalAddress', 'cac:Address'].map((context) => ({
        anywhere: true,
        attribute: undefined,
        chargeIndicator: undefined,
        childSegments: ['cac:AddressLine'],
        contextSegments: [context],
        id: 'UBL-SR-51',
        max: 1,
        min: undefined,
        special: undefined,
      })),
    );
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-96" flag="fatal" test="not(cac:AddressLine) or count(cac:Other) = 1">[UBL-SR-96]-x</assert>',
      ),
    ).toThrow('UBL-SR-96: it tests `cac:AddressLine` for absence but counts `cac:Other`.');
  });

  it('reads both bounds of `count(path) = n`, for a rule listed as one whose lower bound the parser checks', () => {
    const exactlyOne = (id: string): string =>
      `<assert id="${id}" flag="fatal" test="count(cac:Item/cac:ClassifiedTaxCategory) = 1">[${id}]-x</assert>`;

    expect(LOWER_BOUND_SR).toEqual(['UBL-SR-48']);
    expect(BESPOKE_SR).not.toContain('UBL-SR-48');
    expect(
      tablesOf(exactlyOne('UBL-SR-48'), 'cac:InvoiceLine | cac:CreditNoteLine').srRules,
    ).toEqual(
      ['cac:InvoiceLine', 'cac:CreditNoteLine'].map((context) => ({
        anywhere: true,
        attribute: undefined,
        chargeIndicator: undefined,
        childSegments: ['cac:Item', 'cac:ClassifiedTaxCategory'],
        contextSegments: [context],
        id: 'UBL-SR-48',
        max: 1,
        min: 1,
        special: undefined,
      })),
    );
    expect(() => tablesOf(exactlyOne('UBL-SR-97'), 'cac:InvoiceLine')).toThrow(
      'UBL-SR-97: its test also requires the element. List it in LOWER_BOUND_SR once the parser checks its lower bound.',
    );
    expect(() =>
      tablesOf(exactlyOne('UBL-SR-48'), 'cac:AllowanceCharge[cbc:ChargeIndicator = true()]'),
    ).toThrow('UBL-SR-48: its lower bound sits on a context with a predicate.');
  });

  it('marks the predicates of a counted path, on the step each one filters', () => {
    const taxScheme = (id: string, predicate: string, party = 'AccountingSupplierParty'): string =>
      `<assert id="${id}" flag="fatal" test="(count(cac:${party}/cac:Party/cac:PartyTaxScheme[${predicate}]/cbc:CompanyID) &lt;= 1)">[${id}]-x</assert>`;
    const payeeIds = (predicate: string): string =>
      `<assert id="UBL-SR-90" flag="fatal" test="(count(cac:PartyIdentification/cbc:ID${predicate}) &lt;= 1)">[UBL-SR-90]-x</assert>`;

    expect(
      tablesOf(
        taxScheme('UBL-SR-12', "cac:TaxScheme/upper-case(cbc:ID)='VAT'") +
          taxScheme('UBL-SR-13', "cac:TaxScheme/upper-case(cbc:ID)!='VAT'") +
          taxScheme(
            'UBL-SR-18',
            "cac:TaxScheme/upper-case(cbc:ID)='VAT'",
            'AccountingCustomerParty',
          ),
      ).srRules,
    ).toEqual([
      expect.objectContaining({
        childSegments: [
          'cac:AccountingSupplierParty',
          'cac:Party',
          'cac:PartyTaxScheme',
          'cbc:CompanyID',
        ],
        id: 'UBL-SR-12',
        special: 'tax-scheme-vat',
      }),
      expect.objectContaining({ id: 'UBL-SR-13', special: 'tax-scheme-not-vat' }),
      expect.objectContaining({
        childSegments: [
          'cac:AccountingCustomerParty',
          'cac:Party',
          'cac:PartyTaxScheme',
          'cbc:CompanyID',
        ],
        id: 'UBL-SR-18',
        special: 'tax-scheme-vat',
      }),
    ]);
    expect(
      tablesOf(payeeIds("[upper-case(@schemeID) != 'SEPA']"), 'cac:PayeeParty').srRules,
    ).toEqual([
      expect.objectContaining({
        childSegments: ['cac:PartyIdentification', 'cbc:ID'],
        special: 'scheme-id-not-sepa',
      }),
    ]);
    expect(Object.keys(COUNTED_PREDICATES)).toHaveLength(3);
  });

  it('refuses a counted predicate it does not know, one on the wrong step and two of them', () => {
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-18" flag="fatal" test="(count(cac:AccountingCustomerParty/cac:Party/cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)=\'GST\']/cbc:CompanyID) &lt;= 1)">[UBL-SR-18]-x</assert>',
      ),
    ).toThrow(
      "UBL-SR-18: the counted path has a predicate the parser does not evaluate, `[cac:TaxScheme/upper-case(cbc:ID)='GST']`.",
    );
    expect(() =>
      tablesOf(
        `<assert id="UBL-SR-90" flag="fatal" test="(count(cac:PartyTaxScheme/cbc:CompanyID[cac:TaxScheme/upper-case(cbc:ID)='VAT']) &lt;= 1)">[UBL-SR-90]-x</assert>`,
      ),
    ).toThrow(
      "UBL-SR-90: predicate `[cac:TaxScheme/upper-case(cbc:ID)='VAT']` is not on the parent step.",
    );
    expect(() =>
      tablesOf(
        `<assert id="UBL-SR-91" flag="fatal" test="(count(cac:PartyIdentification[upper-case(@schemeID) != 'SEPA']/cbc:ID) &lt;= 1)">[UBL-SR-91]-x</assert>`,
      ),
    ).toThrow(
      "UBL-SR-91: predicate `[upper-case(@schemeID) != 'SEPA']` is not on the counted step.",
    );
    expect(() =>
      tablesOf(
        `<assert id="UBL-SR-92" flag="fatal" test="(count(cac:PartyTaxScheme[cac:TaxScheme/upper-case(cbc:ID)='VAT']/cbc:ID[upper-case(@schemeID) != 'SEPA']) &lt;= 1)">[UBL-SR-92]-x</assert>`,
      ),
    ).toThrow('UBL-SR-92: the counted path has more than one predicate.');
  });

  it('tables the count of a split assert and leaves its condition to the validator', () => {
    const payee = (id: string, count: string, condition: string): string =>
      `<assert id="${id}" flag="fatal" test="${escaped(`(count(${count}) <= 1) and ${condition}`)}">[${id}]-x</assert>`;
    const condition = SPLIT_SR['UBL-SR-19']!;

    expect(
      tablesOf(
        payee('UBL-SR-19', 'cac:PartyName/cbc:Name', condition) +
          payee(
            'UBL-SR-20',
            "cac:PartyIdentification/cbc:ID[upper-case(@schemeID) != 'SEPA']",
            condition,
          ),
        'cac:PayeeParty',
      ).srRules,
    ).toEqual([
      {
        anywhere: true,
        attribute: undefined,
        chargeIndicator: undefined,
        childSegments: ['cac:PartyName', 'cbc:Name'],
        contextSegments: ['cac:PayeeParty'],
        id: 'UBL-SR-19',
        max: 1,
        min: undefined,
        special: undefined,
      },
      expect.objectContaining({ id: 'UBL-SR-20', special: 'scheme-id-not-sepa' }),
    ]);
    // The condition is checked verbatim, up to white space.
    expect(() =>
      tablesOf(
        payee('UBL-SR-19', 'cac:PartyName/cbc:Name', '((cac:PartyName/cbc:Name) = (cbc:Other))'),
        'cac:PayeeParty',
      ),
    ).toThrow('UBL-SR-19: its condition changed upstream.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-19" flag="fatal" test="count(cac:PartyName/cbc:Name) &lt;= 1">[UBL-SR-19]-x</assert>',
        'cac:PayeeParty',
      ),
    ).toThrow('UBL-SR-19: its condition changed upstream.');
    // A conjunction that is not listed is not a cap at all.
    expect(() =>
      tablesOf(payee('UBL-SR-99', 'cac:PartyName/cbc:Name', condition), 'cac:PayeeParty'),
    ).toThrow('UBL-SR-99: its test is not');
  });

  it('marks a nested context as matched at any depth', () => {
    // `cac:TaxSubtotal` is never a child of the document element: the Schematron context matches
    // it wherever it sits, so the parser has to match the segments as a suffix.
    expect(
      tablesOf(
        '<assert id="UBL-SR-32" flag="warning" test="(count(cac:TaxCategory/cbc:TaxExemptionReason) &lt;= 1)">[UBL-SR-32]-x</assert>',
        'cac:TaxSubtotal',
      ).srRules,
    ).toEqual([
      {
        anywhere: true,
        attribute: undefined,
        chargeIndicator: undefined,
        childSegments: ['cac:TaxCategory', 'cbc:TaxExemptionReason'],
        contextSegments: ['cac:TaxSubtotal'],
        id: 'UBL-SR-32',
        max: 1,
        min: undefined,
        special: undefined,
      },
    ]);
  });

  it('reads a relative context, a counted attribute and a context predicate', () => {
    expect(
      tablesOf(
        '<assert id="UBL-SR-42" flag="warning" test="(count(cac:PartyTaxScheme) &lt;= 2)">[UBL-SR-42]-x</assert>',
        'cac:AccountingSupplierParty/cac:Party',
      ).srRules[0],
    ).toMatchObject({ contextSegments: ['cac:AccountingSupplierParty', 'cac:Party'], max: 2 });

    expect(
      tablesOf(
        '<assert id="UBL-SR-46" flag="warning" test="(count(cac:PaymentMeans/cbc:PaymentMeansCode/@name) &lt;=1)">[UBL-SR-46]-x</assert>',
      ).srRules[0],
    ).toMatchObject({
      attribute: 'name',
      childSegments: ['cac:PaymentMeans', 'cbc:PaymentMeansCode'],
    });

    expect(
      tablesOf(
        '<assert id="UBL-SR-30" flag="warning" test="(count(cbc:AllowanceChargeReason) &lt;= 1)">[UBL-SR-30]-x</assert>',
        'cac:AllowanceCharge[cbc:ChargeIndicator = false()]',
      ).srRules[0],
    ).toMatchObject({ chargeIndicator: false, contextSegments: ['cac:AllowanceCharge'] });
  });

  it('writes one row per context alternative', () => {
    expect(
      tablesOf(
        '<assert id="UBL-SR-34" flag="warning" test="(count(cbc:Note) &lt;= 1)">[UBL-SR-34]-x</assert>',
        'cac:InvoiceLine | cac:CreditNoteLine',
      ).srRules.map((rule) => rule.contextSegments),
    ).toEqual([['cac:InvoiceLine'], ['cac:CreditNoteLine']]);
  });

  it('refuses a shape the parser cannot check', () => {
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-90" flag="warning" test="exists(cac:InvoiceDocumentReference/cbc:ID)">[UBL-SR-90]-x</assert>',
      ),
    ).toThrow(
      'UBL-SR-90: its test is not `count(path) <= n`, `count(path) = n` or `not(path) or count(path) = 1`.',
    );
    expect(() =>
      tablesOf(
        `<assert id="UBL-SR-91" flag="warning" test="(count(cac:AdditionalDocumentReference[cbc:DocumentTypeCode='130']/cbc:ID) &lt;= 1)">[UBL-SR-91]-x</assert>`,
      ),
    ).toThrow(
      "UBL-SR-91: the counted path has a predicate the parser does not evaluate, `[cbc:DocumentTypeCode='130']`.",
    );
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-92" flag="warning" test="(count((cac:InvoiceLine|cac:CreditNoteLine)/cbc:Note) &lt;= 1)">[UBL-SR-92]-x</assert>',
      ),
    ).toThrow('UBL-SR-92: the counted path is a union.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-89" flag="warning" test="(count(//cbc:PaymentID) &lt;= 1)">[UBL-SR-89]-x</assert>',
      ),
    ).toThrow('UBL-SR-89: the counted path is a descendant path.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-93" flag="warning" test="(count(cbc:Note) &lt;= 1)">[UBL-SR-93]-x</assert>',
        "cac:Item[cbc:Name = 'x']",
      ),
    ).toThrow("UBL-SR-93: context predicate `[cbc:Name = 'x']` is unknown.");
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-94" flag="warning" test="(count(cbc:Note) &lt;= 1)">[UBL-SR-94]-x</assert>',
        'cac:Item | /ubl:Invoice',
      ),
    ).toThrow('UBL-SR-94: context `cac:Item | /ubl:Invoice` is not the document.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-98" flag="warning" test="not(cbc:Note) or count(cbc:Note) = 2">[UBL-SR-98]-x</assert>',
      ),
    ).toThrow('UBL-SR-98: its test is not');
    expect(() =>
      tablesOf(
        '<assert id="UBL-SR-95" flag="warning" test="(count(cbc:Note) &lt;= 1)">[UBL-SR-95]-x</assert>',
        "cac:Item[cbc:Name = 'x']/cac:Detail[cbc:ID = 'y']",
      ),
    ).toThrow('UBL-SR-95: its context has more than one predicate.');
  });
});

describe('UBL-DT classification', () => {
  it('reads a forbidden attribute and the one that is allowed on a single element', () => {
    const tables = tablesOf(
      `<assert id="UBL-DT-08" flag="warning" test="not(//@schemeName)">[UBL-DT-08]-x</assert>
       <assert id="UBL-DT-18" flag="warning" test="count(//@name) - count(//cbc:PaymentMeansCode/@name) &lt;= 0">[UBL-DT-18]-x</assert>`,
    );

    expect(tables.dtAttributes).toEqual({
      name: { allowedOn: ['cbc:PaymentMeansCode'], id: 'UBL-DT-18' },
      schemeName: { allowedOn: undefined, id: 'UBL-DT-08' },
    });
  });

  it('refuses a shape it does not know and two rules on one attribute', () => {
    expect(() =>
      tablesOf('<assert id="UBL-DT-90" flag="warning" test="(@mimeCode)">[UBL-DT-90]-x</assert>'),
    ).toThrow('UBL-DT-90: its test does not forbid an attribute.');
    expect(() =>
      tablesOf(
        '<assert id="UBL-DT-91" flag="warning" test="count(//@name) - count(//cbc:PaymentMeansCode/@other) &lt;= 0">[UBL-DT-91]-x</assert>',
      ),
    ).toThrow('UBL-DT-91: it counts two different attributes.');
    expect(() =>
      tablesOf(
        `<assert id="UBL-DT-92" flag="warning" test="not(//@schemeName)">[UBL-DT-92]-x</assert>
         <assert id="UBL-DT-93" flag="warning" test="not(//@schemeName)">[UBL-DT-93]-x</assert>`,
      ),
    ).toThrow('UBL-DT-93: attribute `schemeName` is already forbidden.');
  });
});

describe('requireBespokeRules', () => {
  it('refuses a list that names a rule the Schematron no longer has', () => {
    expect(() => {
      requireBespokeRules(document(''));
    }).toThrow('The pinned Schematron no longer has UBL-SR-04, UBL-SR-07');
  });

  it('passes on the pinned file', () => {
    expect(() => {
      requireBespokeRules(readSchematron('cen'));
    }).not.toThrow();
  });

  it('keeps every bespoke rule out of reach of the tables', () => {
    // The bespoke ids are skipped before classification, so an upstream simplification would
    // leave them bespoke without anyone noticing. Re-classify each of them under an id the
    // generator does not know: it must still refuse to put it in a table.
    const cen = readSchematron('cen');
    const tables = buildStructuralTables(cen);

    const classifies = (id: string, unknownId: string): boolean => {
      const assert = cen.asserts.find((candidate) => candidate.id === id);
      try {
        return buildStructuralTables(underAnotherId(assert!, unknownId)).srRules.length >= 0;
      } catch {
        return false;
      }
    };

    // Positive control: a rule that *is* in the table classifies when rebuilt the same way, so a
    // green result below cannot come from a broken rebuild.
    expect(classifies('UBL-SR-08', 'UBL-SR-99')).toBe(true);
    expect(classifies('UBL-DT-08', 'UBL-DT-99')).toBe(true);
    expect([...tables.srBespoke, ...tables.dtBespoke]).toHaveLength(15);

    // `UBL-SR-19`, `20` and `21` classify under their own ids only: their count is a table row,
    // the condition they AND it with stays with the validator. `UBL-SR-12` and `13` are plain caps
    // the tables express under any id; they are bespoke as well, because a document built in code
    // can break them.
    const classifiable = [...tables.srBespoke, ...tables.dtBespoke].filter((id) =>
      classifies(id, id.startsWith('UBL-SR-') ? 'UBL-SR-99' : 'UBL-DT-99'),
    );

    expect(classifiable).toEqual(['UBL-SR-12', 'UBL-SR-13']);
    expect(
      [...new Set(tables.srRules.map((rule) => rule.id))].filter((id) => BESPOKE_SR.includes(id)),
    ).toEqual(['UBL-SR-12', 'UBL-SR-13', 'UBL-SR-19', 'UBL-SR-20', 'UBL-SR-21']);
  });

  it('keeps the split and the model-checked rules bespoke, and the lower bounds out of the validator', () => {
    expect(Object.keys(SPLIT_SR).filter((id) => !BESPOKE_SR.includes(id))).toEqual([]);
    expect(MODEL_CHECKED_SR.filter((id) => !BESPOKE_SR.includes(id))).toEqual([]);
    expect(LOWER_BOUND_SR.filter((id) => BESPOKE_SR.includes(id))).toEqual([]);
  });

  it('records the message and severity of every assert it puts in a table', () => {
    const tables = tablesOf(
      '<assert id="UBL-CR-005" flag="warning" test="not(cbc:UUID)">[UBL-CR-005]-A UBL invoice should not include the UUID</assert>' +
        '<assert id="UBL-CR-650" flag="warning" test="not(cbc:ID/@schemeID)">[UBL-CR-650]-Scheme identifier shall not be present</assert>' +
        '<assert id="UBL-DT-08" flag="warning" test="not(//@schemeName)">[UBL-DT-08]-Scheme name attribute should not be present</assert>',
    );

    expect(tables.ruleInfo).toEqual({
      'UBL-CR-005': { message: 'A UBL invoice should not include the UUID', severity: 'warning' },
      'UBL-CR-650': { message: 'Scheme identifier shall not be present', severity: 'warning' },
      'UBL-DT-08': { message: 'Scheme name attribute should not be present', severity: 'warning' },
    });
  });

  it('records a UBL-SR assert with the severity the specification flags it with', () => {
    const tables = tablesOf(
      '<assert id="UBL-SR-08" flag="fatal" test="count(cac:InvoicePeriod) &lt;= 1">[UBL-SR-08]-Invoice period shall occur maximum once</assert>',
    );

    expect(tables.ruleInfo).toEqual({
      'UBL-SR-08': { message: 'Invoice period shall occur maximum once', severity: 'fatal' },
    });
  });

  it('words UBL-DT-01 too, which the parser reports on amounts it drops, but tables nothing for it', () => {
    const tables = tablesOf(
      `<assert id="UBL-DT-01" flag="fatal" test="string-length(substring-after(.,'.'))&lt;=2">[UBL-DT-01]-Amounts shall be decimal up to two fraction digits</assert>`,
    );

    expect(tables.ruleInfo).toEqual({
      'UBL-DT-01': {
        message: 'Amounts shall be decimal up to two fraction digits',
        severity: 'fatal',
      },
    });
    expect(tables.dtAttributes).toEqual({});
  });

  it('refuses a flag that is neither fatal nor warning', () => {
    expect(() =>
      tablesOf('<assert id="UBL-CR-005" flag="info" test="not(cbc:UUID)">[UBL-CR-005]-x</assert>'),
    ).toThrow(/flag `info`/);
  });
});

describe('renderStructural', () => {
  const source = renderStructural(
    {
      crAttributes: [
        {
          anywhere: false,
          attribute: 'schemeID',
          id: 'UBL-CR-650',
          segments: ['cbc:ID'],
          special: undefined,
        },
      ],
      crElements: [
        { anywhere: false, id: 'UBL-CR-005', segments: ['cbc:UUID'], special: undefined },
        {
          anywhere: true,
          id: 'UBL-CR-664',
          segments: ['cac:FinancialInstitution'],
          special: undefined,
        },
      ],
      dtAttributes: {
        name: { allowedOn: ['cbc:PaymentMeansCode'], id: 'UBL-DT-18' },
        schemeName: { allowedOn: undefined, id: 'UBL-DT-08' },
      },
      dtBespoke: ['UBL-DT-01', 'UBL-DT-06', 'UBL-DT-07'],
      ruleInfo: {
        'UBL-CR-005': { message: 'A UBL invoice should not include the UUID', severity: 'warning' },
        'UBL-SR-08': { message: 'Invoice period shall occur maximum once', severity: 'fatal' },
      },
      srBespoke: ['UBL-SR-04'],
      srRules: [
        {
          anywhere: false,
          attribute: undefined,
          chargeIndicator: undefined,
          childSegments: ['cac:InvoicePeriod'],
          contextSegments: [],
          id: 'UBL-SR-08',
          max: 1,
          min: undefined,
          special: undefined,
        },
        {
          anywhere: true,
          attribute: 'name',
          chargeIndicator: false,
          childSegments: ['cbc:PaymentMeansCode'],
          contextSegments: ['cac:AllowanceCharge'],
          id: 'UBL-SR-46',
          max: 1,
          min: undefined,
          special: undefined,
        },
        {
          anywhere: false,
          attribute: undefined,
          chargeIndicator: undefined,
          childSegments: ['cac:PartyTaxScheme', 'cbc:CompanyID'],
          contextSegments: [],
          id: 'UBL-SR-18',
          max: 1,
          min: undefined,
          special: 'tax-scheme-vat',
        },
        {
          anywhere: true,
          attribute: undefined,
          chargeIndicator: undefined,
          childSegments: ['cac:Item', 'cac:ClassifiedTaxCategory'],
          contextSegments: ['cac:InvoiceLine'],
          id: 'UBL-SR-48',
          max: 1,
          min: 1,
          special: undefined,
        },
      ],
    },
    'OpenPEPPOL/peppol-bis-invoice-3@abc (3.0.21)',
    'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)',
  );

  it('emits one row per rule in each table', () => {
    expect(source.startsWith('// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@abc')).toBe(
      true,
    );
    expect(source).toContain('{ id: "UBL-CR-005", segments: ["cbc:UUID"] },');
    expect(source).toContain(
      '{ anywhere: true, id: "UBL-CR-664", segments: ["cac:FinancialInstitution"] },',
    );
    expect(source).toContain('{ attribute: "schemeID", id: "UBL-CR-650", segments: ["cbc:ID"] },');
    expect(source).toContain(
      '{ childSegments: ["cac:InvoicePeriod"], contextSegments: [], id: "UBL-SR-08", max: 1 },',
    );
    expect(source).toContain(
      '{ anywhere: true, attribute: "name", chargeIndicator: false, childSegments: ["cbc:PaymentMeansCode"], contextSegments: ["cac:AllowanceCharge"], id: "UBL-SR-46", max: 1 },',
    );
    expect(source).toContain(
      '{ childSegments: ["cac:PartyTaxScheme", "cbc:CompanyID"], contextSegments: [], id: "UBL-SR-18", max: 1, special: "tax-scheme-vat" },',
    );
    expect(source).toContain(
      '{ anywhere: true, childSegments: ["cac:Item", "cac:ClassifiedTaxCategory"], contextSegments: ["cac:InvoiceLine"], id: "UBL-SR-48", max: 1, min: 1 },',
    );
    expect(source).toContain(
      'export type UblSrSpecial = "scheme-id-not-sepa" | "tax-scheme-not-vat" | "tax-scheme-vat";',
    );
    expect(source).toContain('"name": { allowedOn: ["cbc:PaymentMeansCode"], id: "UBL-DT-18" },');
    expect(source).toContain('"schemeName": { id: "UBL-DT-08" },');
  });

  it('names the Schematron file it was generated from, with the version it declares', () => {
    expect(source).toContain(
      '// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15).',
    );
  });

  it('carries the wording and severity of each rule, so the parser needs no other table', () => {
    expect(source).toContain(
      '  "UBL-CR-005": { message: "A UBL invoice should not include the UUID", severity: "warning" },',
    );
    expect(source).toContain(
      '  "UBL-SR-08": { message: "Invoice period shall occur maximum once", severity: "fatal" },',
    );
  });

  it('lists the rules the validator implements instead', () => {
    expect(source).toContain('export const UBL_SR_BESPOKE_IDS: readonly string[] = ["UBL-SR-04"');
    expect(source).toContain(
      'export const UBL_DT_BESPOKE_IDS: readonly string[] = ["UBL-DT-01", "UBL-DT-06", "UBL-DT-07"];',
    );
  });
});

describe('the pinned CEN Schematron', () => {
  const tables = buildStructuralTables(readSchematron('cen'));

  it('classifies every one of the 678 UBL-CR asserts', () => {
    const ids = new Set([
      ...tables.crElements.map((rule) => rule.id),
      ...tables.crAttributes.map((rule) => rule.id),
    ]);
    expect(ids.size).toBe(678);
    expect(tables.crElements).toHaveLength(783);
    expect(tables.crAttributes).toHaveLength(26);
  });

  it('expands the invoice/credit note union into two rows', () => {
    const uuid = tables.crElements.filter((rule) => rule.id === 'UBL-CR-515');
    expect(uuid.map((rule) => rule.segments)).toEqual([
      ['cac:InvoiceLine', 'cbc:UUID'],
      ['cac:CreditNoteLine', 'cbc:UUID'],
    ]);
  });

  it('marks exactly the five conditional CR rules', () => {
    const special = [...tables.crElements, ...tables.crAttributes]
      .filter((rule) => rule.special !== undefined)
      .map((rule) => [rule.id, rule.special]);

    expect(special).toEqual([
      ['UBL-CR-002', 'ubl-version'],
      ['UBL-CR-412', 'payment-due-date'],
      ['UBL-CR-666', 'document-type-code-130'],
      ['UBL-CR-673', 'document-type-code-130'],
      ['UBL-CR-665', 'document-type-code-not-130'],
    ]);
  });

  it('splits the 53 UBL-SR asserts: 46 in the tables, 12 in the validator, five of them in both', () => {
    const tabled = new Set(tables.srRules.map((rule) => rule.id));

    expect(tabled.size).toBe(46);
    expect(tables.srRules).toHaveLength(54);
    expect(tables.srBespoke).toHaveLength(12);
    expect(tables.srBespoke.filter((id) => tabled.has(id))).toEqual([
      'UBL-SR-12',
      'UBL-SR-13',
      'UBL-SR-19',
      'UBL-SR-20',
      'UBL-SR-21',
    ]);
    expect(tables.srRules.filter((rule) => rule.max === 2).map((rule) => rule.id)).toEqual([
      'UBL-SR-42',
    ]);
  });

  it('caps the count-based rules the Schematron writes with `=`, and requires UBL-SR-48', () => {
    expect(tables.srRules.filter((rule) => rule.id === 'UBL-SR-51')).toEqual([
      expect.objectContaining({
        childSegments: ['cac:AddressLine'],
        contextSegments: ['cac:PostalAddress'],
        min: undefined,
      }),
      expect.objectContaining({
        childSegments: ['cac:AddressLine'],
        contextSegments: ['cac:Address'],
        min: undefined,
      }),
    ]);
    expect(
      tables.srRules.filter((rule) => rule.min !== undefined).map((rule) => [rule.id, rule.min]),
    ).toEqual([
      ['UBL-SR-48', 1],
      ['UBL-SR-48', 1],
    ]);
    expect(
      tables.srRules
        .filter((rule) => rule.special !== undefined)
        .map((rule) => [rule.id, rule.special]),
    ).toEqual([
      ['UBL-SR-12', 'tax-scheme-vat'],
      ['UBL-SR-13', 'tax-scheme-not-vat'],
      ['UBL-SR-18', 'tax-scheme-vat'],
      ['UBL-SR-20', 'scheme-id-not-sepa'],
    ]);
  });

  it('anchors a relative UBL-SR context at any depth and the document one at the root', () => {
    const relative = tables.srRules.filter((rule) => rule.contextSegments.length > 0);
    const root = tables.srRules.filter((rule) => rule.contextSegments.length === 0);

    expect(relative).toHaveLength(31);
    expect(relative.every((rule) => rule.anywhere)).toBe(true);
    expect(root.every((rule) => !rule.anywhere)).toBe(true);
    expect(tables.srRules.find((rule) => rule.id === 'UBL-SR-32')).toMatchObject({
      anywhere: true,
      contextSegments: ['cac:TaxSubtotal'],
    });
  });

  it('splits the 24 UBL-DT asserts into 21 forbidden attributes and 3 bespoke ones', () => {
    expect(Object.keys(tables.dtAttributes)).toHaveLength(21);
    expect(tables.dtBespoke).toEqual(['UBL-DT-01', 'UBL-DT-06', 'UBL-DT-07']);
    expect(tables.dtAttributes['name']).toEqual({
      allowedOn: ['cbc:PaymentMeansCode'],
      id: 'UBL-DT-18',
    });
    expect(tables.dtAttributes['schemeID']).toBeUndefined();
  });

  it('gives every table row a message and a severity, and nothing else one', () => {
    const inTables = new Set([
      ...tables.crElements.map((rule) => rule.id),
      ...tables.crAttributes.map((rule) => rule.id),
      ...tables.srRules.map((rule) => rule.id),
      ...Object.values(tables.dtAttributes).map((rule) => rule.id),
    ]);

    expect(new Set(Object.keys(tables.ruleInfo))).toEqual(new Set([...inTables, 'UBL-DT-01']));
    expect(tables.ruleInfo['UBL-CR-001']).toEqual({
      message: 'A UBL invoice should not include extensions',
      severity: 'warning',
    });
    // The two UBL-CR asserts the specification flags as fatal: severity is read, never assumed
    // from the family.
    expect(
      Object.entries(tables.ruleInfo)
        .filter(([id, info]) => id.startsWith('UBL-CR-') && info.severity === 'fatal')
        .map(([id]) => id),
    ).toEqual(['UBL-CR-666', 'UBL-CR-673']);
  });

  it('keeps the seven descendant paths anchored anywhere', () => {
    expect(tables.crElements.filter((rule) => rule.anywhere).map((rule) => rule.id)).toEqual([
      'UBL-CR-664',
      'UBL-CR-666',
      'UBL-CR-669',
      'UBL-CR-670',
      'UBL-CR-671',
      'UBL-CR-673',
      'UBL-CR-680',
    ]);
  });
});

describe('qualified names and the conditional list', () => {
  it('refuses a prefix the parser cannot bind to a UBL namespace', () => {
    expect(() => parsePath('udt:AmountType', 'UBL-CR-999')).toThrow(
      'UBL-CR-999: prefix `udt` in `udt:AmountType` is not cac, cbc or ext.',
    );
    expect(() => parsePath('(cac:InvoiceLine|udt:Line)/cbc:ID', 'UBL-CR-999')).toThrow(
      'prefix `udt` in `(cac:InvoiceLine|udt:Line)/cbc:ID`',
    );
  });

  it('splits exactly the three payee caps, on the same condition', () => {
    expect(Object.entries(SPLIT_SR)).toEqual([
      ['UBL-SR-19', expect.stringContaining('cac:PartyLegalEntity/cbc:RegistrationName')],
      ['UBL-SR-20', SPLIT_SR['UBL-SR-19']],
      ['UBL-SR-21', SPLIT_SR['UBL-SR-19']],
    ]);
  });
});

describe('requireDeclaredSegments', () => {
  const XSD = 'xmlns:xsd="http://www.w3.org/2001/XMLSchema"';
  const modules: Readonly<Record<string, string>> = {
    'common/UBL-CommonAggregateComponents-2.1.xsd': `<xsd:schema ${XSD}><xsd:element name="Price" type="PriceType"/><xsd:complexType name="PriceType"><xsd:sequence><xsd:element ref="cbc:PriceAmount"/></xsd:sequence></xsd:complexType></xsd:schema>`,
    'common/UBL-CommonBasicComponents-2.1.xsd': `<xsd:schema ${XSD}><xsd:element name="PriceAmount" type="PriceAmountType"/></xsd:schema>`,
    'common/UBL-CommonExtensionComponents-2.1.xsd': `<xsd:schema ${XSD}/>`,
  };
  const declarations = readUblDeclarations((path) => modules[path] ?? '');

  it('reads the global element declarations of each UBL namespace, not the references', () => {
    expect(declarations.get('cac')).toEqual(new Set(['Price']));
    expect(declarations.get('cbc')).toEqual(new Set(['PriceAmount']));
    expect(declarations.get('ext')).toEqual(new Set());
  });

  it('refuses a segment its namespace does not declare, unless a quirk records it as unreachable', () => {
    const declared =
      '<assert id="UBL-CR-900" flag="warning" test="not(cac:Price/cbc:PriceAmount)">[UBL-CR-900]-x</assert>';
    const misnamed =
      '<assert id="UBL-CR-901" flag="warning" test="not(cac:Price/cac:PriceAmount)">[UBL-CR-901]-x</assert>';
    const unreachable = `<assert id="UBL-CR-674" flag="warning" test="${SEGMENT_QUIRKS['UBL-CR-674']!.test}">[UBL-CR-674]-x</assert>`;

    expect(() => {
      requireDeclaredSegments(tablesOf(declared), declarations);
    }).not.toThrow();
    expect(() => {
      requireDeclaredSegments(tablesOf(declared + misnamed), declarations);
    }).toThrow(
      'The pinned UBL 2.1 schemas do not declare UBL-CR-901 `cac:PriceAmount` in that namespace.',
    );
    expect(() => {
      requireDeclaredSegments(tablesOf(unreachable), declarations);
    }).not.toThrow();
  });

  it('corrects the prefixes upstream got wrong, and fails when the upstream test changes', () => {
    const assert = (test: string): string =>
      `<assert id="UBL-CR-629" flag="warning" test="${test}">[UBL-CR-629]-x</assert>`;

    expect(
      tablesOf(assert(SEGMENT_QUIRKS['UBL-CR-629']!.test)).crElements.map((rule) => rule.segments),
    ).toEqual([
      ['cac:InvoiceLine', 'cac:Price', 'cac:ValidityPeriod'],
      ['cac:CreditNoteLine', 'cac:Price', 'cac:ValidityPeriod'],
    ]);
    expect(() => tablesOf(assert('not(cac:InvoiceLine/cac:Price/cac:ValidityPeriod)'))).toThrow(
      'UBL-CR-629: its condition changed upstream.',
    );
  });

  it('holds for every segment of the pinned tables, with the three quirks recorded', () => {
    const tables = buildStructuralTables(readSchematron('cen'));
    const last = (id: string): (string | undefined)[] =>
      [...tables.crElements, ...tables.crAttributes]
        .filter((rule) => rule.id === id)
        .map((rule) => rule.segments.at(-1));

    expect(() => {
      requireDeclaredSegments(
        tables,
        readUblDeclarations((path) => readSpecFile('ubl-2.1', path)),
      );
    }).not.toThrow();
    expect(Object.keys(SEGMENT_QUIRKS)).toEqual(['UBL-CR-629', 'UBL-CR-630', 'UBL-CR-674']);
    expect(last('UBL-CR-629')).toEqual(['cac:ValidityPeriod', 'cac:ValidityPeriod']);
    expect(last('UBL-CR-630')).toEqual(['cac:PriceList', 'cac:PriceList']);
    expect(last('UBL-CR-674')).toEqual(['cbc:PrimaryAccountNumber']);
  });
});
