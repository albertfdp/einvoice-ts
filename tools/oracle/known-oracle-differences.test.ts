import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { Difference } from './compare.ts';
import type { DifferenceEvidence } from './known-oracle-differences.ts';

import {
  ACCEPTANCE_CATEGORIES,
  COMPARISON_POLICIES,
  insideDropped,
  KNOWN_ORACLE_DIFFERENCES,
  namesOf,
  POSTPONED_NATIONAL_PREFIXES,
} from './known-oracle-differences.ts';

/** The repository root, which the `tree/main` links are relative to. */
const REPOSITORY = join(import.meta.dirname, '..', '..');

const NS = [
  'xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"',
  'xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"',
].join(' ');
const invoice = (body: string) =>
  `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" ${NS}>${body}</Invoice>`;
const creditNote = (body: string) =>
  `<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" ${NS}>${body}</CreditNote>`;

const evidence = (xml: string, issues: DifferenceEvidence['issues'] = []): DifferenceEvidence => ({
  issues,
  name: 'test',
  xml,
});
const difference = (
  id: string,
  kind: Difference['kind'],
  oracle: readonly string[] = [],
  ours: readonly string[] = [],
): Difference => ({ id, kind, oracle, ours });

/**
 * The titles of the known differences that match.
 *
 * @param found - The difference.
 * @param document - The evidence.
 * @returns The titles.
 */
const explaining = (found: Difference, document: DifferenceEvidence) =>
  KNOWN_ORACLE_DIFFERENCES.filter((entry) => entry.matches(found, document)).map(
    (entry) => entry.category,
  );

const ROOT = '/ubl:Invoice[1]';
const PERIODS = invoice(
  '<cac:InvoicePeriod><cbc:DescriptionCode>3</cbc:DescriptionCode></cac:InvoicePeriod><cac:InvoicePeriod><cbc:DescriptionCode>35</cbc:DescriptionCode></cac:InvoicePeriod><cac:InvoicePeriod><cbc:DescriptionCode/></cac:InvoicePeriod>',
);
const code = (period: number) =>
  `${ROOT}/cac:InvoicePeriod[${String(period)}]/cbc:DescriptionCode[1]`;

describe('the known differences', () => {
  it('are named, reasoned and linked', () => {
    const titles = [...KNOWN_ORACLE_DIFFERENCES, ...COMPARISON_POLICIES].map(
      (entry) => entry.title,
    );

    expect(new Set(titles).size).toBe(titles.length);
    expect(
      [...KNOWN_ORACLE_DIFFERENCES, ...COMPARISON_POLICIES]
        .filter(
          (entry) =>
            !/^https:\/\/github\.com\/albertfdp\/einvoice-ts\/(?:issues\/\d+|tree\/main\/[\w./-]+)$/.test(
              entry.link,
            ) || entry.reason.length < 80,
        )
        .map((entry) => entry.title),
    ).toEqual([]);
    expect(
      [...KNOWN_ORACLE_DIFFERENCES, ...COMPARISON_POLICIES]
        .map((entry) => /\/tree\/main\/(.+)$/.exec(entry.link)?.[1])
        .filter((path) => path !== undefined && !existsSync(join(REPOSITORY, path))),
    ).toEqual([]);
    expect(Object.keys(POSTPONED_NATIONAL_PREFIXES)).toEqual([
      'DE-',
      'GR-',
      'IS-',
      'IT-',
      'NL-',
      'NO-',
      'SE-',
    ]);
  });

  it('link every library bug to its own follow-up issue, and let only a tracked one excuse an acceptance or a rejection', () => {
    const bugs = KNOWN_ORACLE_DIFFERENCES.filter((entry) => entry.category === 'library-bug');

    expect(bugs.map((entry) => entry.link).sort()).toEqual([
      'https://github.com/albertfdp/einvoice-ts/issues/5',
      'https://github.com/albertfdp/einvoice-ts/issues/6',
      'https://github.com/albertfdp/einvoice-ts/issues/7',
      'https://github.com/albertfdp/einvoice-ts/issues/8',
    ]);
    expect(
      KNOWN_ORACLE_DIFFERENCES.filter((entry) => entry.allowsRejection === true).map(
        (entry) => entry.link,
      ),
    ).toEqual(['https://github.com/albertfdp/einvoice-ts/issues/8']);
    expect(
      bugs.filter(
        (entry) => !entry.reason.includes(`tracked in #${entry.link.split('/').pop() ?? ''}`),
      ),
    ).toEqual([]);
    expect(
      KNOWN_ORACLE_DIFFERENCES.filter((entry) => entry.allowsAcceptance === true).map(
        (entry) => entry.link,
      ),
    ).toEqual(['https://github.com/albertfdp/einvoice-ts/issues/5']);
    expect([...ACCEPTANCE_CATEGORIES].sort()).toEqual([
      'double-arithmetic',
      'postponed-national',
      'untyped-comparison',
    ]);
  });

  it('postpone the national rules of the countries still to come, each linking its issue, and only when they are missing', () => {
    const postponed = KNOWN_ORACLE_DIFFERENCES.filter(
      (entry) => entry.category === 'postponed-national',
    );
    const linkOf = (id: string) =>
      postponed.find((entry) =>
        entry.matches(difference(id, 'missing', [ROOT]), evidence(invoice(''))),
      )?.link;

    expect(linkOf('NL-R-001')).toBe('https://github.com/albertfdp/einvoice-ts/issues/1');
    expect(linkOf('SE-R-013')).toBe('https://github.com/albertfdp/einvoice-ts/issues/2');
    expect(linkOf('IS-R-001')).toBe('https://github.com/albertfdp/einvoice-ts/issues/2');
    expect(explaining(difference('SE-R-013', 'missing', [ROOT]), evidence(invoice('')))).toEqual([
      'postponed-national',
    ]);
    expect(explaining(difference('DK-R-002', 'missing', [ROOT]), evidence(invoice('')))).toEqual(
      [],
    );
    expect(
      explaining(difference('SE-R-013', 'unexpected', [], [ROOT]), evidence(invoice(''))),
    ).toEqual([]);
  });

  it('accept a Schematron error on a lexically invalid value only with EINV-XSD-LEXICAL', () => {
    const reason =
      'Running the ISO Schematron validation failed with a dynamic error. Error code: err:FORG0001 Reason: Cannot convert string "" to double';

    expect(
      explaining(
        difference('(schematron error)', 'error', [reason], ['EINV-XSD-LEXICAL']),
        evidence(invoice('')),
      ),
    ).toEqual(['schematron-error']);
    expect(
      explaining(
        difference('(schematron error)', 'error', [reason], ['BR-01']),
        evidence(invoice('')),
      ),
    ).toEqual([]);
    expect(
      explaining(
        difference(
          '(schematron error)',
          'error',
          ['Error code: err:XPDY0050 Reason: other'],
          ['EINV-XSD-LEXICAL'],
        ),
        evidence(invoice('')),
      ),
    ).toEqual([]);
  });

  it('accept a Schematron error on a repeated element only when the library reports the repetition as fatal', () => {
    const reason =
      'Error code: err:XPTY0004 Reason: A sequence of more than one item { ("a", "b") } is not allowed';
    const twoLegalEntities = invoice(
      '<cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>a</cbc:RegistrationName></cac:PartyLegalEntity><cac:PartyLegalEntity><cbc:RegistrationName>b</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>',
    );
    const found = difference('(schematron error)', 'error', [reason], ['EINV-XML-CARDINALITY']);

    expect(
      explaining(
        found,
        evidence(twoLegalEntities, [
          { id: 'EINV-XML-CARDINALITY', severity: 'fatal', xpath: ROOT },
        ]),
      ),
    ).toEqual(['schematron-error']);
    expect(
      explaining(
        found,
        evidence(invoice(''), [{ id: 'EINV-XML-CARDINALITY', severity: 'fatal', xpath: ROOT }]),
      ),
    ).toEqual([]);
    expect(explaining(found, evidence(twoLegalEntities))).toEqual([]);
  });

  it('explain Schematron locations inside dropped elements, but not a location the library adds', () => {
    expect(
      explaining(
        difference('BR-CL-06', 'location', [code(1), code(2), code(3)], [code(1)]),
        evidence(PERIODS),
      ),
    ).toEqual(['dropped-element']);
    expect(explaining(difference('BR-CL-06', 'missing', [code(2)]), evidence(PERIODS))).toEqual([
      'dropped-element',
    ]);
    expect(
      explaining(difference('BR-CL-06', 'location', [code(2)], [code(1)]), evidence(PERIODS)),
    ).toEqual([]);
    expect(explaining(difference('BR-CL-06', 'missing', [code(1)]), evidence(PERIODS))).toEqual([]);
    expect(
      explaining(difference('BR-CL-06', 'flag', [code(2)], [code(2)]), evidence(PERIODS)),
    ).toEqual([]);
  });

  it('explain R008 reporting an empty element inside a dropped element at the path the model would use', () => {
    expect(
      explaining(
        difference('PEPPOL-EN16931-R008', 'location', [code(3)], [code(1)]),
        evidence(PERIODS),
      ),
    ).toEqual(['library-bug']);
    expect(
      explaining(
        difference('PEPPOL-EN16931-R008', 'location', [code(3)], [ROOT]),
        evidence(PERIODS),
      ),
    ).toEqual(['library-bug']);
    expect(
      explaining(
        difference('PEPPOL-EN16931-R008', 'location', [code(3)], [`${ROOT}/cbc:Note[1]`]),
        evidence(PERIODS),
      ),
    ).toEqual([]);
  });

  it('explain the counts the model cannot make: invoice lines in a credit note, the seller name, SEPA identifiers', () => {
    const lines = creditNote('<cac:InvoiceLine><cbc:ID>1</cbc:ID></cac:InvoiceLine>');
    const legalEntities = invoice(
      '<cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:CompanyID>1</cbc:CompanyID></cac:PartyLegalEntity><cac:PartyLegalEntity><cbc:RegistrationName>b</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>',
    );
    const identifications = invoice(
      '<cac:PayeeParty><cac:PartyIdentification><cbc:ID schemeID="SEPA">1</cbc:ID></cac:PartyIdentification><cac:PartyIdentification><cbc:ID schemeID="SEPA">2</cbc:ID></cac:PartyIdentification></cac:PayeeParty>',
    );

    expect(
      explaining(difference('BR-16', 'unexpected', [], ['/cn:CreditNote[1]']), evidence(lines)),
    ).toEqual(['dropped-element']);
    expect(
      explaining(
        difference('BR-16', 'unexpected', [], ['/cn:CreditNote[1]']),
        evidence(creditNote('')),
      ),
    ).toEqual([]);
    expect(
      explaining(difference('BR-06', 'unexpected', [], [ROOT]), evidence(legalEntities)),
    ).toEqual(['dropped-element']);
    expect(
      explaining(difference('BR-06', 'unexpected', [], [ROOT]), evidence(invoice(''))),
    ).toEqual([]);
    expect(
      explaining(difference('UBL-SR-29', 'missing', [ROOT]), evidence(identifications)),
    ).toEqual(['dropped-element']);
    expect(explaining(difference('UBL-SR-29', 'missing', [ROOT]), evidence(invoice('')))).toEqual(
      [],
    );
  });

  it('explain DK-R-004 on a price allowance whose reason code the model does not hold', () => {
    const allowance = `${ROOT}/cac:InvoiceLine[1]/cac:Price[1]/cac:AllowanceCharge[1]`;
    const withCode = invoice(
      '<cac:InvoiceLine><cbc:ID>1</cbc:ID><cac:Price><cbc:PriceAmount currencyID="EUR">1</cbc:PriceAmount><cac:AllowanceCharge><cbc:ChargeIndicator>false</cbc:ChargeIndicator><cbc:AllowanceChargeReasonCode>ZZZ</cbc:AllowanceChargeReasonCode></cac:AllowanceCharge></cac:Price></cac:InvoiceLine>',
    );

    expect(explaining(difference('DK-R-004', 'missing', [allowance]), evidence(withCode))).toEqual([
      'model-gap',
    ]);
    expect(
      explaining(
        difference('DK-R-004', 'missing', [`${ROOT}/cac:AllowanceCharge[1]`]),
        evidence(withCode),
      ),
    ).toEqual([]);
  });

  it('explain the payee against seller comparison only on fatal documents with a name the model does not hold', () => {
    const payee = `${ROOT}/cac:PayeeParty[1]`;
    const twoNames = invoice(
      '<cac:PayeeParty><cac:PartyName><cbc:Name>Seller</cbc:Name></cac:PartyName><cac:PartyName><cbc:Name>Payee</cbc:Name></cac:PartyName></cac:PayeeParty>',
    );
    const fatal = [{ id: 'UBL-SR-19', severity: 'fatal' as const, xpath: payee }];

    expect(
      explaining(difference('UBL-SR-20', 'unexpected', [], [payee]), evidence(twoNames, fatal)),
    ).toEqual(['payee-seller-comparison']);
    expect(
      explaining(difference('UBL-SR-20', 'unexpected', [], [payee]), evidence(twoNames)),
    ).toEqual([]);
    expect(
      explaining(difference('UBL-SR-20', 'missing', [payee]), evidence(twoNames, fatal)),
    ).toEqual([]);
  });

  it('explain UBL-SR-12 counted by local name on a tax scheme with a misplaced child', () => {
    const wrapped = invoice(
      '<cac:AccountingSupplierParty><cac:Party><cac:PartyTaxScheme><cbc:CompanyID>1</cbc:CompanyID><cbc:TaxScheme><cbc:ID>VAT</cbc:ID></cbc:TaxScheme></cac:PartyTaxScheme></cac:Party></cac:AccountingSupplierParty>',
    );
    const unknown = [{ id: 'EINV-XML-UNKNOWN-ELEMENT', severity: 'fatal' as const, xpath: ROOT }];

    expect(
      explaining(difference('UBL-SR-12', 'unexpected', [], [ROOT]), evidence(wrapped, unknown)),
    ).toEqual(['library-bug']);
    expect(
      explaining(difference('UBL-SR-12', 'unexpected', [], [ROOT]), evidence(invoice(''), unknown)),
    ).toEqual([]);
  });

  it('explain the segment quirks, the overlapping UBL-CR rules and the double arithmetic of slot 08', () => {
    const price = `${ROOT}/cac:InvoiceLine[1]/cac:Price[1]`;

    expect(
      explaining(
        difference('UBL-CR-629', 'unexpected', [], [`${price}/cac:ValidityPeriod[1]`]),
        evidence(invoice('')),
      ),
    ).toEqual(['segment-quirk']);
    expect(
      explaining(
        difference('UBL-CR-630', 'unexpected', [], [`${price}/cac:PriceList[1]`]),
        evidence(invoice('')),
      ),
    ).toEqual(['segment-quirk']);
    expect(
      explaining(
        difference('UBL-CR-630', 'unexpected', [], [`${price}/cac:ValidityPeriod[1]`]),
        evidence(invoice('')),
      ),
    ).toEqual([]);

    const multiplier = {
      id: 'UBL-CR-635',
      severity: 'warning' as const,
      xpath:
        '/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cac:AllowanceCharge/cbc:MultiplierFactorNumeric',
    };
    expect(
      explaining(difference('UBL-CR-671', 'missing', [ROOT]), evidence(invoice(''), [multiplier])),
    ).toEqual(['overlapping-forbidden-element']);
    expect(explaining(difference('UBL-CR-671', 'missing', [ROOT]), evidence(invoice('')))).toEqual(
      [],
    );

    const category = `${ROOT}/cac:TaxTotal[1]/cac:TaxSubtotal[1]/cac:TaxCategory[1]`;
    const off = (actual: string, expected: string) => [
      { data: { actual, expected }, id: 'BR-S-08', severity: 'fatal' as const, xpath: category },
    ];
    expect(
      explaining(
        difference('BR-S-08', 'unexpected', [], [category]),
        evidence(invoice(''), off('1326.1', '1325.1')),
      ),
    ).toEqual(['double-arithmetic']);
    expect(
      explaining(
        difference('BR-S-08', 'unexpected', [], [category]),
        evidence(invoice(''), off('1327', '1325')),
      ),
    ).toEqual([]);
    expect(
      explaining(
        difference('BR-S-09', 'unexpected', [], [category]),
        evidence(invoice(''), off('1326.1', '1325.1')),
      ),
    ).toEqual([]);
  });

  it('call a fatal rule missed inside an element UBL allows and Peppol forbids a library bug, and only that', () => {
    const address = `${ROOT}/cac:AccountingSupplierParty[1]/cac:Party[1]/cac:PartyLegalEntity[1]/cac:RegistrationAddress[1]`;
    const code = `${address}/cac:Country[1]/cbc:IdentificationCode[1]`;
    const xml = invoice(
      '<cac:AccountingSupplierParty><cac:Party><cac:PartyLegalEntity><cbc:RegistrationName>a</cbc:RegistrationName><cac:RegistrationAddress><cac:Country><cbc:IdentificationCode>XX</cbc:IdentificationCode></cac:Country></cac:RegistrationAddress></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>',
    );
    const warning = {
      id: 'UBL-CR-185',
      severity: 'warning' as const,
      xpath:
        '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cac:RegistrationAddress',
    };
    const failed = (flag: string) => [
      {
        flag,
        id: 'BR-CL-14',
        location: `/Q{urn:oasis:names:specification:ubl:schema:xsd:Invoice-2}Invoice[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2}AccountingSupplierParty[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2}Party[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2}PartyLegalEntity[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2}RegistrationAddress[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2}Country[1]/Q{urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2}IdentificationCode[1]`,
      },
    ];
    const found = difference('BR-CL-14', 'missing', [code]);

    expect(explaining(found, { ...evidence(xml, [warning]), asserts: failed('fatal') })).toEqual([
      'library-bug',
      'dropped-element',
    ]);
    expect(explaining(found, { ...evidence(xml, [warning]), asserts: failed('warning') })).toEqual([
      'dropped-element',
    ]);
    expect(
      explaining(found, {
        ...evidence(xml, [warning, { id: 'EINV-XML-ORDER', severity: 'fatal', xpath: ROOT }]),
        asserts: failed('fatal'),
      }),
    ).toEqual(['dropped-element']);
  });

  it('explain R055 on a negative zero tax total in the tax currency, and nothing else', () => {
    const totals = (amount: string, currency = 'SEK') =>
      invoice(
        `<cbc:TaxCurrencyCode> SEK </cbc:TaxCurrencyCode><cac:TaxTotal><cbc:TaxAmount currencyID="EUR">1</cbc:TaxAmount></cac:TaxTotal><cac:TaxTotal><cbc:TaxAmount currencyID="${currency}">${amount}</cbc:TaxAmount></cac:TaxTotal>`,
      );
    const found = difference('PEPPOL-EN16931-R055', 'missing', [ROOT]);

    expect(explaining(found, evidence(totals('-0.00')))).toEqual(['untyped-comparison']);
    expect(explaining(found, evidence(totals('-0')))).toEqual(['untyped-comparison']);
    expect(explaining(found, evidence(totals('-1.00')))).toEqual([]);
    expect(explaining(found, evidence(totals('-')))).toEqual([]);
    expect(explaining(found, evidence(totals('-.')))).toEqual([]);
    expect(explaining(found, evidence(totals('-0.00', 'EUR')))).toEqual([]);
    expect(
      explaining(
        found,
        evidence(
          invoice(
            '<cac:TaxTotal><cbc:TaxAmount currencyID="SEK">-0.00</cbc:TaxAmount></cac:TaxTotal>',
          ),
        ),
      ),
    ).toEqual([]);
    expect(
      explaining(difference('BR-CO-15', 'missing', [ROOT]), evidence(totals('-0.00'))),
    ).toEqual([]);
  });

  it('explain the untyped >= 0 rules only on a negative zero at the value they compare', () => {
    const line = (position: number) => `${ROOT}/cac:InvoiceLine[${String(position)}]`;
    const lines = (first: string, second: string) =>
      invoice(
        `<cac:InvoiceLine><cac:Price><cbc:PriceAmount currencyID="EUR">${first}</cbc:PriceAmount></cac:Price></cac:InvoiceLine><cac:InvoiceLine><cac:Price><cbc:PriceAmount currencyID="EUR">${second}</cbc:PriceAmount><cac:AllowanceCharge><cbc:BaseAmount currencyID="EUR">-0.00</cbc:BaseAmount></cac:AllowanceCharge></cac:Price><cac:Item><cac:ClassifiedTaxCategory><cbc:ID>L</cbc:ID><cbc:Percent>-0.0</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item></cac:InvoiceLine>`,
      );
    const category = `${line(2)}/cac:Item[1]/cac:ClassifiedTaxCategory[1]`;

    expect(
      explaining(difference('BR-27', 'missing', [line(1)]), evidence(lines('-0.00', '1'))),
    ).toEqual(['untyped-comparison']);
    expect(
      explaining(difference('BR-27', 'missing', [line(2)]), evidence(lines('-0.00', '1'))),
    ).toEqual([]);
    expect(
      explaining(
        difference('BR-27', 'location', [line(1), line(2)], [line(2)]),
        evidence(lines('-0.00', '-1')),
      ),
    ).toEqual(['untyped-comparison']);
    expect(
      explaining(difference('BR-28', 'missing', [line(2)]), evidence(lines('1', '1'))),
    ).toEqual(['untyped-comparison']);
    expect(
      explaining(difference('BR-AF-05', 'missing', [category]), evidence(lines('1', '1'))),
    ).toEqual(['untyped-comparison']);
    expect(
      explaining(difference('BR-S-05', 'missing', [category]), evidence(lines('1', '1'))),
    ).toEqual([]);
    expect(
      explaining(difference('BR-27', 'unexpected', [], [line(1)]), evidence(lines('-0.00', '1'))),
    ).toEqual([]);
  });

  it('explain R120 skipped on a charge indicator that is not an xs:boolean, and no other rule', () => {
    const line = `${ROOT}/cac:InvoiceLine[1]`;
    const indicator = (xpath: string) => [
      { id: 'EINV-XSD-LEXICAL', severity: 'fatal' as const, xpath },
    ];
    const lexical = indicator(
      '/ubl:Invoice/cac:InvoiceLine[1]/cac:AllowanceCharge[1]/cbc:ChargeIndicator',
    );
    const found = difference('PEPPOL-EN16931-R120', 'missing', [line]);

    expect(explaining(found, evidence(invoice(''), lexical))).toEqual(['lexical-value']);
    expect(
      explaining(
        difference('PEPPOL-EN16931-R120', 'missing', [`${ROOT}/cac:InvoiceLine[2]`]),
        evidence(invoice(''), lexical),
      ),
    ).toEqual([]);
    expect(explaining(found, evidence(invoice('')))).toEqual([]);
    // A rule that does not read the value is never explained, at the document element least of all.
    for (const id of ['PEPPOL-EN16931-R003', 'BR-CO-16', 'BR-01', 'PEPPOL-EN16931-R001']) {
      expect(explaining(difference(id, 'missing', [ROOT]), evidence(invoice(''), lexical))).toEqual(
        [],
      );
    }
    expect(
      explaining(
        difference('PEPPOL-EN16931-R121', 'missing', [line]),
        evidence(invoice(''), lexical),
      ),
    ).toEqual([]);
    expect(
      explaining(
        found,
        evidence(
          invoice(''),
          indicator('/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:PriceAmount'),
        ),
      ),
    ).toEqual([]);
  });

  it('let the XSD verdict difference of a second seller legal entity through, and nothing else', () => {
    const cardinality = (xpath: string) => ({
      id: 'EINV-XML-CARDINALITY',
      severity: 'fatal' as const,
      xpath,
    });
    const second = cardinality(
      '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity[2]',
    );
    const found = difference('(xsd)', 'unexpected', [], ['EINV-XML-CARDINALITY']);

    expect(explaining(found, evidence(invoice(''), [second]))).toEqual(['library-bug']);
    expect(
      explaining(
        found,
        evidence(invoice(''), [second, cardinality('/ubl:Invoice/cac:InvoicePeriod[2]')]),
      ),
    ).toEqual([]);
    expect(
      explaining(
        difference('(xsd)', 'unexpected', [], ['EINV-XML-CARDINALITY', 'EINV-XML-ORDER']),
        evidence(invoice(''), [second]),
      ),
    ).toEqual([]);
    expect(
      explaining(difference('(xsd)', 'missing', ['not expected']), evidence(invoice(''), [second])),
    ).toEqual([]);
  });

  it('read dropped locations and names', () => {
    expect(insideDropped(code(2), [`${ROOT}/cac:InvoicePeriod[2]`])).toBe(true);
    expect(insideDropped(`${ROOT}/cac:InvoicePeriod[20]`, [`${ROOT}/cac:InvoicePeriod[2]`])).toBe(
      false,
    );
    expect(namesOf(code(2))).toEqual(['cac:InvoicePeriod', 'cbc:DescriptionCode']);
  });
});
