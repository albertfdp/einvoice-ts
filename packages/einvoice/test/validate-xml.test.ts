import type { Issue } from 'einvoice-ts';

import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  createInvoice,
  defineRuleset,
  dkRuleset,
  en16931Ruleset,
  esFaceLenientRuleset,
  esFaceRuleset,
  parse,
  peppolRuleset,
  RulesetError,
  serialize,
  UnsupportedDocumentError,
  validate,
  validateXml,
  XmlSyntaxError,
} from 'einvoice-ts';
import { describe, expect, it } from 'vitest';

import { listSpecFiles, readSpecFile } from '../../../scripts/lib/spec-files.ts';

const examples = listSpecFiles('peppol-bis', 'rules/examples/*.xml');
const BASE = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
const GREEK = readSpecFile('peppol-bis', 'rules/national-examples/GR/GR-base-example-correct.xml');
const GREEK_TAX_REPRESENTATIVE = readSpecFile(
  'peppol-bis',
  'rules/national-examples/GR/GR-base-example-TaxRepresentative.xml',
);
const NORWEGIAN = readSpecFile('peppol-bis', 'rules/national-examples/NO/Norwegian-example-1.xml');

const TYPE_CODE = '<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>';
const PAYABLE = '<cbc:PayableAmount currencyID="EUR">1656.25</cbc:PayableAmount>';
const PAYABLE_XPATH = '/ubl:Invoice/cac:LegalMonetaryTotal/cbc:PayableAmount';
const ACCOUNTING_COST = '<cbc:AccountingCost>4025:123:4343</cbc:AccountingCost>';
const ACCOUNTING_COST_XPATH = '/ubl:Invoice/cbc:AccountingCost';
const LINE_ORDER_REFERENCE = '</cac:OrderLineReference>';
const LINE_DOCUMENT_REFERENCE =
  '<cac:DocumentReference><cbc:ID>ref</cbc:ID><cbc:DocumentTypeCode>130</cbc:DocumentTypeCode></cac:DocumentReference>';
const PEPPOL = [en16931Ruleset, peppolRuleset] as const;

/**
 * A document with one piece of text replaced.
 *
 * @param xml - The document.
 * @param from - The text to replace; it must occur.
 * @param to - The replacement.
 * @returns The edited document.
 */
function edit(xml: string, from: string, to: string): string {
  if (!xml.includes(from)) {
    throw new Error(`\`${from}\` does not occur in the document.`);
  }
  return xml.replace(from, to);
}

/**
 * The base example with elements inserted right after its `cbc:InvoiceTypeCode`.
 *
 * @param elements - The elements to insert.
 * @returns The edited base example.
 */
function afterTypeCode(elements: string): string {
  return edit(BASE, TYPE_CODE, `${TYPE_CODE}${elements}`);
}

/** The base example with an empty document-level `cbc:AccountingCost`, a single-valued leaf. */
const EMPTY_ACCOUNTING_COST = edit(BASE, ACCOUNTING_COST, '<cbc:AccountingCost/>');

/** The base example with two `cac:DocumentReference` on its first line, where one is allowed. */
const TWO_LINE_DOCUMENT_REFERENCES = edit(
  BASE,
  LINE_ORDER_REFERENCE,
  `${LINE_ORDER_REFERENCE}${LINE_DOCUMENT_REFERENCE}${LINE_DOCUMENT_REFERENCE}`,
);

/**
 * Issues as `severity id xpath` lines, for readable comparisons.
 *
 * @param issues - The issues.
 * @returns One line per issue, in order.
 */
function summary(issues: readonly Issue[]): string[] {
  return issues.map((issue) => `${issue.severity} ${issue.id} ${issue.xpath}`);
}

describe('validateXml on the official examples', () => {
  it('covers all ten', () => {
    expect(examples).toHaveLength(10);
  });

  it.each(examples)(
    '%s is valid under the composition its customization id resolves to',
    (path) => {
      const result = validateXml(readSpecFile('peppol-bis', path));

      expect(result.diagnostics).toEqual([]);
      expect(summary(result.issues)).toEqual([]);
      expect(result.ok).toBe(true);
      expect(result.ruleset.ids).toEqual(['en16931', 'peppol']);
    },
  );

  it.each(examples)(
    '%s is valid with the Danish rules listed, which its non-Danish supplier gates off',
    (path) => {
      const xml = readSpecFile('peppol-bis', path);
      const result = validateXml(xml, { ruleset: [...PEPPOL, dkRuleset] });

      expect(summary(result.issues)).toEqual([]);
      expect(result.ok).toBe(true);
      expect(result.ruleset.ids).toEqual(['en16931', 'peppol', 'dk']);
      expect(result.counts.skippedByGate).toBe(
        validateXml(xml).counts.skippedByGate + dkRuleset.rules.length,
      );
    },
  );

  it('runs the Danish rules for a Danish supplier', () => {
    const xml = edit(
      BASE,
      '<cbc:IdentificationCode>GB</cbc:IdentificationCode>',
      '<cbc:IdentificationCode>DK</cbc:IdentificationCode>',
    );
    const peppol = validateXml(xml);
    const result = validateXml(xml, { ruleset: [...PEPPOL, dkRuleset] });

    // The Danish supplier gate passes for all 14 rules: DK-R-002, DK-R-014 and DK-R-016 run, and
    // the other 11 are gated again on a Danish customer, which this invoice (to Sweden) is not.
    expect({
      evaluated: result.counts.evaluated - peppol.counts.evaluated,
      skippedByGate: result.counts.skippedByGate - peppol.counts.skippedByGate,
    }).toEqual({ evaluated: 3, skippedByGate: 11 });
    expect(summary(result.issues.filter((issue) => issue.definedBy === 'dk'))).toEqual([
      'fatal DK-R-014 /ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:CompanyID/@schemeID',
    ]);
  });
});

describe('validateXml reads only an unprefixed attribute as the UBL one', () => {
  const PRICE = '<cbc:PriceAmount currencyID="EUR">400</cbc:PriceAmount>';
  const PRICE_XPATH = '/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:PriceAmount';
  const priced = (attributes: string) =>
    validateXml(
      edit(BASE, PRICE, `<cbc:PriceAmount xmlns:x="urn:x" ${attributes}>400</cbc:PriceAmount>`),
    );

  it.each([
    ['x:currencyID', 'Q{urn:x}currencyID'],
    ['zz:currencyID', 'zz:currencyID'],
  ])('checks currencyID beside %s, in either order', (written, reported) => {
    const unknown = `warning EINV-XML-UNKNOWN-ATTRIBUTE ${PRICE_XPATH}/@${reported}`;

    for (const attributes of [
      `currencyID="EUR" ${written}="USD"`,
      `${written}="USD" currencyID="EUR"`,
    ]) {
      const result = priced(attributes);

      expect(summary(result.issues)).toEqual([unknown]);
      expect(result.ok).toBe(true);
    }
  });

  it.each(['x:currencyID', 'zz:currencyID'])('rejects an amount with only %s', (written) => {
    const result = priced(`${written}="EUR"`);

    expect(summary(result.fatal)).toEqual(
      ['BR-CL-03', 'PEPPOL-EN16931-R051', 'PEPPOL-EN16931-CL007'].map(
        (id) => `fatal ${id} ${PRICE_XPATH}/@currencyID`,
      ),
    );
    expect(result.ok).toBe(false);
  });

  it('takes no longer over attributes of a long namespace URI than over elements', () => {
    const count = 500;
    const fastest = (from: string, to: string): number => {
      const xml = edit(
        edit(BASE, '<Invoice ', `<Invoice xmlns:x="http://example.test/${'a/'.repeat(5000)}" `),
        from,
        to,
      );
      return Math.min(
        ...Array.from({ length: 3 }, () => {
          const start = performance.now();
          expect(validateXml(xml).issues.length).toBeGreaterThanOrEqual(count);
          return performance.now() - start;
        }),
      );
    };
    const names = Array.from({ length: count }, (_, index) => `x:a${String(index)}`);
    const attributes = fastest(
      '<cbc:ProfileID>',
      `<cbc:ProfileID ${names.map((name) => `${name}="1"`).join(' ')}>`,
    );
    const elements = fastest(TYPE_CODE, TYPE_CODE + names.map((name) => `<${name}/>`).join(''));

    expect(attributes).toBeLessThan(2 * elements + 50);
  });
});

describe('validateXml on a CIUS-ES-FACE invoice', () => {
  // The base example sent through FACe: the CIUS id, the DIR3 units as FACe's own samples write
  // them (no closing `|`), and a delivery location identifier FacturaE can hold.
  const xml = edit(
    edit(
      edit(
        BASE,
        'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
        CIUS_ES_FACE_CUSTOMIZATION_ID,
      ),
      '<cbc:BuyerReference>0150abc</cbc:BuyerReference>',
      '<cbc:BuyerReference>03|E14921301|02|EA3000128|01|EA4503152</cbc:BuyerReference>',
    ),
    '<cbc:ID schemeID="0088">9483759475923478</cbc:ID>',
    '<cbc:ID schemeID="0088">94837</cbc:ID>',
  );

  it('resolves to EN 16931 plus CIUS-ES-FACE, which wants the closing | of every DIR3 unit', () => {
    const result = validateXml(xml);

    expect(result.ruleset.ids).toEqual(['en16931', 'es-face']);
    expect(summary(result.issues)).toEqual(['fatal ES-FACE-R007 /ubl:Invoice/cbc:BuyerReference']);
  });

  it('is valid under the lenient constant', () => {
    const result = validateXml(xml, {
      ruleset: [en16931Ruleset, esFaceRuleset, esFaceLenientRuleset],
    });

    expect(summary(result.issues)).toEqual([]);
    expect(result.ok).toBe(true);
  });
});

describe('validateXml on the national examples', () => {
  // The parser tests pin what is wrong with these three; the umbrella reports exactly that.
  it('rejects the Greek example for its out-of-sequence document references', () => {
    const result = validateXml(GREEK);

    expect(summary(result.issues)).toEqual([
      'fatal EINV-XML-ORDER /ubl:Invoice/cac:AdditionalDocumentReference[1]',
      'fatal EINV-XML-ORDER /ubl:Invoice/cac:AdditionalDocumentReference[2]',
    ]);
    expect(result.ok).toBe(false);
    expect(result.document).toBeUndefined();
    expect(result.diagnostics).toEqual(parse(GREEK).diagnostics);
  });

  it('rejects the Greek tax representative example, which also has no seller name', () => {
    const result = validateXml(GREEK_TAX_REPRESENTATIVE);

    expect(summary(result.fatal)).toEqual([
      'fatal EINV-XML-ORDER /ubl:Invoice/cac:AdditionalDocumentReference[1]',
      'fatal EINV-XML-ORDER /ubl:Invoice/cac:AdditionalDocumentReference[2]',
      'fatal BR-06 /ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cbc:RegistrationName',
    ]);
    expect(result.ok).toBe(false);
  });

  it('accepts the Norwegian example with one warning per spelled-out tax category scheme', () => {
    const result = validateXml(NORWEGIAN);

    expect(summary(result.issues)).toEqual(
      [2, 3, 4, 5].map(
        (line) =>
          `warning UBL-CR-679 /ubl:Invoice/cac:InvoiceLine[${String(line)}]/cac:Item/cac:ClassifiedTaxCategory/cbc:ID/@schemeID`,
      ),
    );
    expect(result.ok).toBe(true);
    expect(result.document?.kind).toBe('Invoice');
    expect(result.counts).toMatchObject({ fatal: 0, warning: 4 });
  });
});

describe('validateXml on a mutated example', () => {
  it('reports a wrong payable amount as BR-CO-16 at cbc:PayableAmount', () => {
    const result = validateXml(
      edit(BASE, PAYABLE, '<cbc:PayableAmount currencyID="EUR">1000.00</cbc:PayableAmount>'),
    );

    expect(summary(result.issues)).toEqual([`fatal BR-CO-16 ${PAYABLE_XPATH}`]);
    expect(result.fatal[0]).toMatchObject({
      data: { expected: '1656.25' },
      pathString: 'legalMonetaryTotal.payableAmount',
    });
    expect(result.ok).toBe(false);
  });
});

describe('validateXml gives the issues a source location', () => {
  const ISSUE_DATE = '<cbc:IssueDate>2017-11-13</cbc:IssueDate>';
  const BUYER_REFERENCE = '<cbc:BuyerReference>0150abc</cbc:BuyerReference>';
  const DUE_DATE = '<cbc:DueDate>2017-12-01</cbc:DueDate>';
  const WRONG_PAYABLE = '<cbc:PayableAmount currencyID="EUR">1000.00</cbc:PayableAmount>';

  /**
   * Where a piece of text first occurs, counted without the parser.
   *
   * @param xml - The document, with `\n` line breaks.
   * @param needle - The text; it must occur.
   * @returns Its position.
   */
  const positionOf = (xml: string, needle: string): NonNullable<Issue['location']> => {
    const offset = xml.indexOf(needle);
    expect(offset).toBeGreaterThan(-1);
    const before = xml.slice(0, offset);
    return {
      column: offset - (before.lastIndexOf('\n') + 1) + 1,
      line: before.split('\n').length,
      offset,
    };
  };

  it('at the elements EINV-XSD-LEXICAL, BR-CO-16 and PEPPOL-EN16931-F001 report', () => {
    const xml = edit(
      edit(BASE, ISSUE_DATE, '<cbc:IssueDate>2017-13-45</cbc:IssueDate>'),
      PAYABLE,
      WRONG_PAYABLE,
    );
    const result = validateXml(xml);

    expect(result.issues.map((found) => [found.id, found.xpath, found.location])).toEqual([
      ['EINV-XSD-LEXICAL', '/ubl:Invoice/cbc:IssueDate', positionOf(xml, '<cbc:IssueDate>')],
      ['BR-CO-16', PAYABLE_XPATH, positionOf(xml, '<cbc:PayableAmount')],
      ['PEPPOL-EN16931-F001', '/ubl:Invoice/cbc:IssueDate', positionOf(xml, '<cbc:IssueDate>')],
    ]);
    expect(result.issues.map((found) => found.location)).toMatchObject([
      { column: 5, line: 8 },
      { column: 9, line: 144 },
      { column: 5, line: 8 },
    ]);
    expect(result.fatal).toEqual(result.issues);
  });

  it('keeping the location the parser gave its diagnostics', () => {
    const xml = edit(afterTypeCode('<cbc:Foo>bar</cbc:Foo>'), PAYABLE, WRONG_PAYABLE);
    const result = validateXml(xml);

    expect(result.issues[0]).toEqual(parse(xml).diagnostics[0]);
    expect(result.issues.map((found) => found.location)).toEqual([
      positionOf(xml, '<cbc:Foo>'),
      positionOf(xml, '<cbc:PayableAmount'),
    ]);
  });

  it.each([
    ['no', '<cbc:StartDate>2017-11-01</cbc:StartDate>'],
    ['a valid', '<cbc:EndDate>2017-11-30</cbc:EndDate>'],
  ])(
    'at data.xpath for an empty cbc:EndDate in a second cac:InvoicePeriod, the first with %s one',
    (_, first) => {
      const xml = edit(
        BASE,
        BUYER_REFERENCE,
        `${BUYER_REFERENCE}\n    <cac:InvoicePeriod>${first}</cac:InvoicePeriod>\n    <cac:InvoicePeriod><cbc:EndDate/></cac:InvoicePeriod>`,
      );
      const empty = validateXml(xml).issues.filter((found) => found.id === 'PEPPOL-EN16931-R008');

      expect(empty.map((found) => [found.data?.['xpath'], found.location])).toEqual([
        ['/ubl:Invoice/cac:InvoicePeriod[2]/cbc:EndDate', positionOf(xml, '<cbc:EndDate/>')],
      ]);
      expect(empty[0]?.location).toMatchObject({ column: 24, line: 15 });
    },
  );

  it('at data.xpath for an empty second cbc:DueDate, not at the valid first one', () => {
    const xml = edit(BASE, DUE_DATE, `${DUE_DATE}\n    <cbc:DueDate/>`);
    const result = validateXml(xml);
    const empty = result.issues.filter((found) => found.id === 'PEPPOL-EN16931-R008');

    expect(empty.map((found) => [found.data?.['xpath'], found.location])).toEqual([
      ['/ubl:Invoice/cbc:DueDate[2]', positionOf(xml, '<cbc:DueDate/>')],
    ]);
    expect(empty[0]?.location).toMatchObject({ column: 5, line: 10 });
    expect(result.issues.find((found) => found.id === 'EINV-XML-CARDINALITY')?.location).toEqual(
      empty[0]?.location,
    );
  });

  it('at data.xpath for an empty unknown element, where its own diagnostic points', () => {
    const xml = edit(BASE, TYPE_CODE, `${TYPE_CODE}\n    <cbc:Foo/>`);
    const result = validateXml(xml);

    expect(result.issues.map((found) => [found.id, found.location])).toEqual([
      ['EINV-XML-UNKNOWN-ELEMENT', positionOf(xml, '<cbc:Foo/>')],
      ['PEPPOL-EN16931-R008', positionOf(xml, '<cbc:Foo/>')],
    ]);
    expect(result.issues[1]?.location).toMatchObject({ column: 5, line: 11 });
  });

  it('at its own element for an empty foreign element written like a UBL one (#9)', () => {
    const xml = edit(
      edit(BASE, TYPE_CODE, `${TYPE_CODE}\n    <cbc:Note>real</cbc:Note>`),
      BUYER_REFERENCE,
      `${BUYER_REFERENCE}\n    <cbc:Note xmlns:cbc="urn:x"/>`,
    );
    const result = validateXml(xml);
    const foreign = positionOf(xml, '<cbc:Note xmlns');

    expect(
      result.issues.map((found) => [
        found.id,
        found.data?.['xpath'] ?? found.xpath,
        found.location,
      ]),
    ).toEqual([
      ['EINV-XML-UNKNOWN-ELEMENT', '/ubl:Invoice/Q{urn:x}Note', foreign],
      ['PEPPOL-EN16931-R008', '/ubl:Invoice/Q{urn:x}Note', foreign],
    ]);
    expect(foreign).toMatchObject({ column: 5, line: 15 });
    expect(parse(xml).locate('/ubl:Invoice/cbc:Note')).toEqual(positionOf(xml, '<cbc:Note>real'));
    expect(positionOf(xml, '<cbc:Note>real')).toMatchObject({ column: 5, line: 11 });
  });

  it('at contextXPath for an element the document lacks', () => {
    const xml = edit(BASE, BUYER_REFERENCE, '');
    const missing = validateXml(xml).issues.filter((found) => found.id === 'PEPPOL-EN16931-R003');

    expect(missing.map((found) => [found.xpath, found.contextXPath, found.location])).toEqual([
      ['/ubl:Invoice/cbc:BuyerReference', '/ubl:Invoice', positionOf(xml, '<Invoice')],
    ]);
  });

  it('while validate(), which has no source, gives none', () => {
    const { document } = parse(edit(BASE, PAYABLE, WRONG_PAYABLE));

    expect(validate(document).issues.map((found) => found.location)).toEqual([undefined]);
  });
});

describe('validateXml merges the parser diagnostics', () => {
  it('exactly once: validate() reads them but does not copy them into its issues', () => {
    const parsed = parse(NORWEGIAN);

    expect(validate(parsed.document, { diagnostics: parsed.diagnostics }).issues).toEqual([]);
    expect(validateXml(NORWEGIAN).issues).toEqual(parsed.diagnostics);
    expect(parsed.diagnostics).toHaveLength(4);
  });

  it('before the validation issues, and counts them', () => {
    const xml = edit(
      afterTypeCode('<cbc:Foo>bar</cbc:Foo>'),
      PAYABLE,
      '<cbc:PayableAmount currencyID="EUR">1000.00</cbc:PayableAmount>',
    );
    const parsed = parse(xml);
    const validation = validate(parsed.document, { diagnostics: parsed.diagnostics });
    const result = validateXml(xml);

    expect(summary(result.issues)).toEqual([
      'fatal EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/cbc:Foo',
      `fatal BR-CO-16 ${PAYABLE_XPATH}`,
    ]);
    expect(result.fatal).toEqual(result.issues);
    expect(result.warnings).toEqual([]);
    expect(result.counts).toEqual({ ...validation.counts, fatal: 2, warning: 0 });
    expect(result.ruleset).toEqual(validation.ruleset);
  });

  it('so that a fatal parser diagnostic alone makes the document invalid', () => {
    const xml = afterTypeCode('<cbc:Foo>bar</cbc:Foo>');
    const parsed = parse(xml);

    expect(validate(parsed.document, { diagnostics: parsed.diagnostics }).ok).toBe(true);
    expect(validateXml(xml)).toMatchObject({ document: undefined, ok: false });
  });
});

describe('validateXml reports a UBL-SR cap once, whichever package checks it', () => {
  const SCHEMES = '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme';
  const taxScheme = (companyId: string, id: string): string =>
    `<cac:PartyTaxScheme><cbc:CompanyID>${companyId}</cbc:CompanyID><cac:TaxScheme><cbc:ID>${id}</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`;
  const reported = (xml: string, id: string): Issue[] =>
    validateXml(xml).issues.filter((issue) => issue.id === id);

  it('UBL-SR-12 and UBL-SR-13, for a supplier with two tax schemes of a kind', () => {
    // Inserted before the base example's VAT scheme: the model holds the first two schemes, so
    // the validator would count them too.
    const twoVat = edit(
      BASE,
      '<cac:PartyTaxScheme>',
      `${taxScheme('GB2', 'VAT')}<cac:PartyTaxScheme>`,
    );
    const twoOther = edit(
      BASE,
      '<cac:PartyTaxScheme>',
      `${taxScheme('1', 'FC')}${taxScheme('2', 'FC')}<cac:PartyTaxScheme>`,
    );

    expect(summary(reported(twoVat, 'UBL-SR-12'))).toEqual([
      `fatal UBL-SR-12 ${SCHEMES}[2]/cbc:CompanyID`,
    ]);
    expect(summary(reported(twoOther, 'UBL-SR-13'))).toEqual([
      `fatal UBL-SR-13 ${SCHEMES}[2]/cbc:CompanyID`,
    ]);
    expect(reported(twoVat, 'UBL-SR-12')[0]).toMatchObject({
      contextXPath: '/ubl:Invoice',
      source: 'structure',
    });
  });

  it("UBL-SR-48, the parser's alone, for a line without a classified tax category", () => {
    const start = BASE.indexOf('<cac:ClassifiedTaxCategory>');
    const end =
      BASE.indexOf('</cac:ClassifiedTaxCategory>', start) + '</cac:ClassifiedTaxCategory>'.length;
    const xml = `${BASE.slice(0, start)}${BASE.slice(end)}`;

    expect(summary(reported(xml, 'UBL-SR-48'))).toEqual([
      'fatal UBL-SR-48 /ubl:Invoice/cac:InvoiceLine[1]',
    ]);
    expect(reported(xml, 'UBL-SR-48')[0]).toMatchObject({
      contextXPath: '/ubl:Invoice/cac:InvoiceLine[1]',
      source: 'structure',
    });
  });
});

describe('validateXml reports an empty element once', () => {
  it('as PEPPOL-EN16931-R008 under Peppol, keeping EINV-XML-EMPTY in the raw diagnostics', () => {
    const result = validateXml(EMPTY_ACCOUNTING_COST);

    expect(summary(result.issues)).toEqual([`fatal PEPPOL-EN16931-R008 ${ACCOUNTING_COST_XPATH}`]);
    expect(summary(result.diagnostics)).toEqual([
      `warning EINV-XML-EMPTY ${ACCOUNTING_COST_XPATH}`,
    ]);
  });

  it('as PEPPOL-EN16931-R008 for an element the model does not hold', () => {
    const result = validateXml(afterTypeCode('<cbc:Foo/>'));

    expect(summary(result.issues)).toEqual([
      'fatal EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/cbc:Foo',
      'fatal PEPPOL-EN16931-R008 /ubl:Invoice/cbc:Foo',
    ]);
    expect(result.issues[1]).toMatchObject({
      data: { xpath: '/ubl:Invoice/cbc:Foo' },
      pathString: '',
    });
  });

  it('as PEPPOL-EN16931-R008 naming an element of a namespace whose URI has slashes', () => {
    const foo = '/ubl:Invoice/Q{http://example.test/a/b}Foo';
    const result = validateXml(afterTypeCode('<x:Foo xmlns:x="http://example.test/a/b"/>'));

    expect(summary(result.issues)).toEqual([
      `fatal EINV-XML-UNKNOWN-ELEMENT ${foo}`,
      `fatal PEPPOL-EN16931-R008 ${foo}`,
    ]);
    expect(result.issues[1]?.data).toEqual({
      element: 'Q{http://example.test/a/b}Foo',
      xpath: foo,
    });
  });

  it('rejects an unbound prefix before a UBL name, as the official pipeline does', () => {
    const result = validateXml(
      afterTypeCode('<q:cac:Signature><cbc:ID>1</cbc:ID></q:cac:Signature>'),
    );

    expect(summary(result.fatal)).toEqual([
      'fatal EINV-XML-UNKNOWN-ELEMENT /ubl:Invoice/Q{}cac:Signature',
    ]);
    expect(result.ok).toBe(false);
  });

  it('as PEPPOL-EN16931-R008 at its own XPath inside an occurrence the parser dropped', () => {
    const buyerReference = '<cbc:BuyerReference>0150abc</cbc:BuyerReference>';
    const xpath = '/ubl:Invoice/cac:InvoicePeriod[3]/cbc:DescriptionCode';
    const result = validateXml(
      edit(
        BASE,
        buyerReference,
        [
          buyerReference,
          '<cac:InvoicePeriod><cbc:DescriptionCode>35</cbc:DescriptionCode></cac:InvoicePeriod>',
          '<cac:InvoicePeriod><cbc:DescriptionCode>3</cbc:DescriptionCode></cac:InvoicePeriod>',
          '<cac:InvoicePeriod><cbc:DescriptionCode></cbc:DescriptionCode></cac:InvoicePeriod>',
        ].join(''),
      ),
      { ruleset: PEPPOL },
    );
    const empty = (issues: readonly Issue[]): Issue[] =>
      issues.filter((issue) => ['EINV-XML-EMPTY', 'PEPPOL-EN16931-R008'].includes(issue.id));

    expect(empty(result.issues).map((issue) => [summary([issue])[0], issue.contextXPath])).toEqual([
      [`fatal PEPPOL-EN16931-R008 ${xpath}`, xpath],
    ]);
    expect(summary(empty(result.diagnostics))).toEqual([`warning EINV-XML-EMPTY ${xpath}`]);
  });

  it('as EINV-XSD-LEXICAL and PEPPOL-EN16931-R008 for an empty amount, each once', () => {
    const result = validateXml(edit(BASE, PAYABLE, '<cbc:PayableAmount currencyID="EUR"/>'));

    expect(summary(result.issues)).toEqual([
      `fatal EINV-XSD-LEXICAL ${PAYABLE_XPATH}`,
      `fatal PEPPOL-EN16931-R008 ${PAYABLE_XPATH}`,
    ]);
  });

  it('as EINV-XSD-LEXICAL for an empty amount under EN 16931 alone', () => {
    const result = validateXml(edit(BASE, PAYABLE, '<cbc:PayableAmount currencyID="EUR"/>'), {
      ruleset: [en16931Ruleset],
    });

    expect(summary(result.issues)).toEqual([`fatal EINV-XSD-LEXICAL ${PAYABLE_XPATH}`]);
  });

  it('as EINV-XSD-LEXICAL for a value outside the lexical space, which the parser accepts', () => {
    const xml = edit(BASE, PAYABLE, '<cbc:PayableAmount currencyID="EUR">-1E2</cbc:PayableAmount>');
    const result = validateXml(xml);

    expect(parse(xml).diagnostics).toEqual([]);
    expect(summary(result.issues)).toEqual([`fatal EINV-XSD-LEXICAL ${PAYABLE_XPATH}`]);
  });

  it('as EINV-XML-EMPTY when no rule reports it: EN 16931 alone, a warning', () => {
    const result = validateXml(EMPTY_ACCOUNTING_COST, { ruleset: [en16931Ruleset] });

    expect(summary(result.issues)).toEqual([`warning EINV-XML-EMPTY ${ACCOUNTING_COST_XPATH}`]);
    expect(result.ok).toBe(true);
  });

  it('as EINV-XML-EMPTY when the composition disables PEPPOL-EN16931-R008', () => {
    const emptyAllowed = defineRuleset({
      disable: ['PEPPOL-EN16931-R008'],
      id: 'empty-allowed',
      requires: [peppolRuleset],
      version: '1.0.0',
    });
    const result = validateXml(EMPTY_ACCOUNTING_COST, { ruleset: [...PEPPOL, emptyAllowed] });

    expect(summary(result.issues)).toEqual([`warning EINV-XML-EMPTY ${ACCOUNTING_COST_XPATH}`]);
  });

  it('as PEPPOL-EN16931-R008 when an override makes it fail without data', () => {
    const bare = defineRuleset({
      id: 'bare',
      override: { 'PEPPOL-EN16931-R008': { test: () => false } },
      requires: [peppolRuleset],
      version: '1.0.0',
    });
    const result = validateXml(EMPTY_ACCOUNTING_COST, { ruleset: [...PEPPOL, bare] });

    expect(summary(result.issues)).toEqual([`fatal PEPPOL-EN16931-R008 ${ACCOUNTING_COST_XPATH}`]);
    expect(result.issues[0]?.data).toBeUndefined();
  });
});

describe('validateXml evaluates the rules inside an element the Peppol syntax forbids', () => {
  const COMPANY_ID = '<cbc:CompanyID>GB983294</cbc:CompanyID>';
  const ADDRESS_XPATH =
    '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cac:RegistrationAddress';
  const withRegistrationCountry = (code: string) =>
    edit(
      BASE,
      COMPANY_ID,
      `${COMPANY_ID}<cac:RegistrationAddress><cac:Country><cbc:IdentificationCode>${code}</cbc:IdentificationCode></cac:Country></cac:RegistrationAddress>`,
    );

  it('rejects an invalid country code there, as BR-CL-14 at its own XPath', () => {
    const xml = withRegistrationCountry('XX');
    const result = validateXml(xml);
    const countryXPath = `${ADDRESS_XPATH}/cac:Country/cbc:IdentificationCode`;

    expect(result.ok).toBe(false);
    expect(summary(result.issues)).toEqual([
      `warning UBL-CR-185 ${ADDRESS_XPATH}`,
      `fatal BR-CL-14 ${countryXPath}`,
    ]);
    expect(result.issues[1]?.location).toEqual(parse(xml).locate(countryXPath));
  });

  it('accepts a valid one, with the UBL-CR warning alone', () => {
    const result = validateXml(withRegistrationCountry('GB'));

    expect(result.ok).toBe(true);
    expect(summary(result.issues)).toEqual([`warning UBL-CR-185 ${ADDRESS_XPATH}`]);
  });
});

describe('validateXml applies the structural ids the composition disables or overrides', () => {
  it('dropping the diagnostics of a disabled id, which stay in the raw diagnostics', () => {
    const noUblCr = defineRuleset({ disable: ['UBL-CR-*'], id: 'no-ubl-cr', version: '1.0.0' });
    const result = validateXml(NORWEGIAN, { ruleset: [...PEPPOL, noUblCr] });

    expect(result.issues).toEqual([]);
    expect(result.counts).toMatchObject({ fatal: 0, warning: 0 });
    expect(result.ok).toBe(true);
    expect(result.diagnostics).toEqual(parse(NORWEGIAN).diagnostics);
    expect(result.diagnostics.map((issue) => issue.id)).toEqual([
      'UBL-CR-679',
      'UBL-CR-679',
      'UBL-CR-679',
      'UBL-CR-679',
    ]);
  });

  it("matching the parser's ids with a family glob, not only the bespoke rules", () => {
    const noUblSr = defineRuleset({ disable: ['UBL-SR-*'], id: 'no-ubl-sr', version: '1.0.0' });
    const result = validateXml(TWO_LINE_DOCUMENT_REFERENCES, {
      ruleset: [en16931Ruleset, noUblSr],
    });

    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.diagnostics.map((issue) => issue.id)).toEqual(['UBL-SR-52']);
  });

  it('applying an overridden severity and message, so that the document becomes valid', () => {
    const tolerated = defineRuleset({
      id: 'tolerated',
      override: {
        'UBL-SR-52': {
          message: 'A second line document reference, tolerated.',
          severity: 'warning',
        },
      },
      version: '1.0.0',
    });
    const strict = validateXml(TWO_LINE_DOCUMENT_REFERENCES, { ruleset: [en16931Ruleset] });
    const result = validateXml(TWO_LINE_DOCUMENT_REFERENCES, {
      ruleset: [en16931Ruleset, tolerated],
    });

    expect(strict.fatal.map((issue) => issue.id)).toEqual(['UBL-SR-52']);
    expect(strict.ok).toBe(false);
    expect(result.issues.map((issue) => `${issue.severity} ${issue.id} ${issue.message}`)).toEqual([
      'warning UBL-SR-52 A second line document reference, tolerated.',
    ]);
    expect(result.issues[0]?.xpath).toBe(strict.fatal[0]?.xpath);
    expect(result.ok).toBe(true);
    expect(result.diagnostics.map((issue) => issue.severity)).toEqual(['fatal']);
  });

  it("giving a bespoke rule's diagnostics the compiled rule's severity", () => {
    // The parser reports UBL-DT-01 inside elements it drops; the validator has the rule too.
    const xml = afterTypeCode(
      '<cac:Foo><cbc:BarAmount currencyID="EUR">1.001</cbc:BarAmount></cac:Foo>',
    );
    const softened = defineRuleset({
      id: 'softened',
      override: { 'UBL-DT-01': { severity: 'warning' } },
      version: '1.0.0',
    });
    const strict = validateXml(xml, { ruleset: [en16931Ruleset] });
    const result = validateXml(xml, { ruleset: [en16931Ruleset, softened] });

    expect(strict.issues.filter((issue) => issue.id === 'UBL-DT-01')).toHaveLength(1);
    expect(
      result.issues.filter((issue) => issue.id === 'UBL-DT-01').map((issue) => issue.severity),
    ).toEqual(['warning']);
    expect(
      result.diagnostics.filter((issue) => issue.id === 'UBL-DT-01').map((issue) => issue.severity),
    ).toEqual(strict.issues.filter((issue) => issue.id === 'UBL-DT-01').map((i) => i.severity));
  });

  it.each([['UBL-CR-9999'], ['EINV-XML-EMPTY'], ['EINV-*']])(
    "refusing disable: ['%s'], a typo or one of the library's own ids",
    (entry) => {
      const refused = defineRuleset({ disable: [entry], id: 'refused', version: '1.0.0' });

      expect(() => validateXml(NORWEGIAN, { ruleset: [...PEPPOL, refused] })).toThrow(RulesetError);
    },
  );
});

describe('validateXml resolves the composition as validate() does', () => {
  it('EN 16931 alone for a document without a customization id', () => {
    const result = validateXml(
      '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"><cbc:ID xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">1</cbc:ID></Invoice>',
    );

    expect(result.ruleset.ids).toEqual(['en16931']);
    expect(result.fatal.map((issue) => issue.id)).toContain('BR-01');
    expect(result.ok).toBe(false);
  });

  it('EN 16931 and Peppol for a suffixed Peppol customization id', () => {
    const xml = edit(
      BASE,
      'billing:3.0</cbc:CustomizationID>',
      'billing:3.0#ext</cbc:CustomizationID>',
    );
    const parsed = parse(xml);
    const result = validateXml(xml);

    expect(result.ruleset).toEqual(
      validate(parsed.document, { diagnostics: parsed.diagnostics }).ruleset,
    );
    expect(result.ruleset.ids).toEqual(['en16931', 'peppol']);
  });
});

describe('validateXml throws', () => {
  it('an XmlSyntaxError for a document that is not well-formed', () => {
    expect(() => validateXml('<Invoice')).toThrow(XmlSyntaxError);
  });

  it('an XmlSyntaxError, not a stack overflow, for elements nested deeper than 1,000 levels', () => {
    const nested = (depth: number): string =>
      `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">${'<a>'.repeat(depth)}${'</a>'.repeat(depth)}</Invoice>`;

    // The document element is the first level.
    expect(validateXml(nested(999)).ok).toBe(false);
    expect(() => validateXml(nested(1000))).toThrow(XmlSyntaxError);

    let error: unknown;
    try {
      validateXml(nested(20_000));
    } catch (caught) {
      error = caught;
    }
    expect(error).not.toBeInstanceOf(RangeError);
    expect(error).toBeInstanceOf(XmlSyntaxError);
  });

  it('an UnsupportedDocumentError for a document that is not an invoice or credit note', () => {
    expect(() => validateXml('<Order xmlns="urn:x"/>')).toThrow(UnsupportedDocumentError);
  });

  it('a RulesetError for a ruleset option that is not a list of ruleset constants', () => {
    const notAList = new RulesetError(
      '`ruleset` must be a list of ruleset constants, e.g. `[en16931Ruleset, peppolRuleset]`.',
      '',
    );

    expect(() => validateXml(BASE, { ruleset: en16931Ruleset } as never)).toThrow(notAList);
    expect(() => validateXml(BASE, { ruleset: 'peppol' } as never)).toThrow(notAList);
    expect(() => validateXml(BASE, { ruleset: [en16931Ruleset, 'peppol'] } as never)).toThrow(
      notAList,
    );
  });

  it('a RulesetError for a composition that does not compile', () => {
    expect(() => validateXml(BASE, { ruleset: [peppolRuleset] })).toThrow(RulesetError);
  });
});

describe('the README quickstart', () => {
  it('builds, serializes, parses and validates an invoice', () => {
    const invoice = createInvoice({
      accountingCustomerParty: {
        party: {
          endpointId: { schemeId: '0002', value: '4598375937' },
          partyLegalEntity: { registrationName: 'Buyer AB' },
          postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
        },
      },
      accountingSupplierParty: {
        party: {
          endpointId: { schemeId: '0088', value: '7300010000001' },
          partyLegalEntity: { registrationName: 'Seller Ltd' },
          partyTaxScheme: [{ companyId: 'GB1232434' }],
          postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
        },
      },
      buyerReference: 'PO-4711',
      documentCurrencyCode: 'EUR',
      dueDate: '2026-10-12',
      id: 'INV-1',
      invoiceLine: [
        {
          id: '1',
          invoicedQuantity: { unitCode: 'C62', value: 10 },
          item: { classifiedTaxCategory: { id: 'S', percent: 25 }, name: 'Widget' },
          price: { priceAmount: 41 },
        },
      ],
      invoiceTypeCode: '380',
      issueDate: '2026-09-12',
    });
    const xml = serialize(invoice);
    const { diagnostics, document } = parse(xml);
    const result = validateXml(xml);

    expect(diagnostics).toEqual([]);
    expect(document.legalMonetaryTotal?.payableAmount).toEqual({
      currencyId: 'EUR',
      value: '512.50',
    });
    expect(summary(result.issues)).toEqual([]);
    expect(result.ok).toBe(true);
  });
});
