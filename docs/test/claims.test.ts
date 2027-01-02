/**
 * The values the snippets state in their comments (`// '3500.00'`), asserted: a change in the
 * libraries that makes a page wrong fails here rather than misleading a reader.
 */
import { describe, expect, it } from 'vitest';

import * as allowancesCharges from '../snippets/allowances-charges/allowances-charges.ts';
import * as amounts from '../snippets/amounts/amounts.ts';
import * as resolution from '../snippets/concepts/resolution.ts';
import * as creditNotes from '../snippets/credit-notes/credit-notes.ts';
import * as firstInvoice from '../snippets/first-invoice/create.ts';
import * as subpaths from '../snippets/installation/subpaths.ts';
import * as issues from '../snippets/issues/issues.ts';
import * as lines from '../snippets/lines/lines.ts';
import * as oioubl from '../snippets/oioubl/oioubl.ts';
import * as oioublValidate from '../snippets/oioubl/validate.ts';
import * as otherCius from '../snippets/other-cius/other-cius.ts';
import * as payment from '../snippets/payment/payment.ts';
import * as parsing from '../snippets/read-validate-write/parse.ts';
import * as serializing from '../snippets/read-validate-write/serialize.ts';
import * as xmlValidation from '../snippets/read-validate-write/validate-xml.ts';
import * as company from '../snippets/rulesets/company.ts';
import * as composition from '../snippets/rulesets/compose.ts';
import * as customSum from '../snippets/rulesets/custom-sum.ts';
import * as structural from '../snippets/rulesets/structural.ts';

describe('guide snippets say what the libraries do', () => {
  it('first invoice: the computed line amount, VAT and amount due', () => {
    expect(firstInvoice.lineAmount).toEqual({ currencyId: 'EUR', value: '2800.00' });
    expect(firstInvoice.vat).toEqual({ currencyId: 'EUR', value: '700.00' });
    expect(firstInvoice.payable).toEqual({ currencyId: 'EUR', value: '3500.00' });
    expect(firstInvoice.xml).toContain(
      '<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>',
    );
  });

  it('concepts: the compositions the customization ids resolve to, and the four profile ids', () => {
    expect(resolution.peppol).toEqual(['en16931', 'peppol']);
    expect(resolution.suffixed).toEqual(['en16931', 'peppol']);
    expect(resolution.plain).toEqual(['en16931']);
    expect(resolution.profiles).toEqual([
      'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0',
      'urn:peppol:bis:billing_with_response',
      'urn:peppol:france:billing:non-regulated',
      'urn:peppol:france:billing:regulated',
    ]);
  });

  it('reading and writing: parsed text, serializer options and the merged report', () => {
    expect(parsing.kind).toBe('Invoice');
    expect(parsing.payable).toBe('3500.00');
    expect(serializing.pretty.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true);
    expect(serializing.tabs).toContain('\n\t<cbc:ID>Snippet1</cbc:ID>');
    expect(serializing.compact.startsWith('<Invoice')).toBe(true);
    expect(serializing.compact).not.toContain('\n');
    expect(xmlValidation.valid).toBe(true);
  });

  it('rulesets: the company constant, the Danish composition and the structural configuration', () => {
    expect(company.resolved).toEqual(['en16931', 'peppol', 'acme']);
    expect(company.failing).toEqual(['ACME-R-001']);
    expect(company.explicit.ok).toBe(true);
    expect(composition.result.ruleset.ids).toEqual(['en16931', 'peppol', 'dk']);
    expect(structural.byDefault).toEqual(['UBL-CR-004']);
    expect(structural.quiet).toEqual([]);
    expect(customSum.warnings).toEqual(['ACME-R-002']);
    expect(composition.ran).toEqual(['en16931', 'peppol', 'dk']);
  });

  it('installation: the code-list and schema subpaths', () => {
    expect(subpaths.codes).toBe(10);
    expect(subpaths.xpath).toBe('/ubl:Invoice/cac:InvoiceLine[1]/cac:Price/cbc:PriceAmount');
  });
});

describe('recipe snippets say what the libraries do', () => {
  it('lines: net amounts from quantity, price, base quantity and price discounts', () => {
    expect(lines.lineAmounts).toEqual(['25.00', '180.00', '250.00', '240.00']);
  });

  it('allowances and charges: the document totals', () => {
    expect(allowancesCharges.totals).toEqual({
      allowanceTotalAmount: { currencyId: 'EUR', value: '100.00' },
      chargeTotalAmount: { currencyId: 'EUR', value: '70.00' },
      lineExtensionAmount: { currencyId: 'EUR', value: '2500.00' },
      payableAmount: { currencyId: 'EUR', value: '3087.50' },
      taxExclusiveAmount: { currencyId: 'EUR', value: '2470.00' },
      taxInclusiveAmount: { currencyId: 'EUR', value: '3087.50' },
    });
  });

  it('payment and credit notes: amounts due', () => {
    expect(payment.due).toBe('2500.30');
    expect(creditNotes.credited).toBe('1000.00');
  });

  it('amounts: kept precision, stated amounts and Decimal arithmetic', () => {
    expect(amounts.prices).toEqual(['19.99', '19.990']);
    expect(amounts.net).toEqual(['139.93', '139.93']);
    expect(amounts.kept).toBe('2799');
    expect(amounts.reported).toEqual(['PEPPOL-EN16931-R120']);
    expect([amounts.sum, amounts.halfUp, amounts.negativeHalf]).toEqual(['0.3', '2.68', '-2']);
    expect(amounts.notDecimal).toBeNull();
  });

  it('issues: the anatomy of an issue, parser locations, lexical errors and ValidationError', () => {
    expect(issues.anatomy).toEqual({
      definedBy: 'peppol',
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/PEPPOL-EN16931-R003/',
      family: 'PEPPOL-EN16931-R',
      id: 'PEPPOL-EN16931-R003',
      message: 'A buyer reference or purchase order reference MUST be provided.',
      pathString: 'buyerReference',
      severity: 'fatal',
      xpath: '/ubl:Invoice/cbc:BuyerReference',
    });
    expect(issues.where).toEqual(['EINV-XML-UNKNOWN-ELEMENT line 9']);
    expect(issues.lexical).toEqual(['EINV-XSD-LEXICAL line 80']);
    expect(issues.summary).toBe(
      'Validation against en16931+peppol@1.3.16+3.0.22 failed with 1 fatal issue(s): PEPPOL-EN16931-R003.',
    );
  });

  it('other CIUS: the compositions each customization id resolves to', () => {
    expect(otherCius.cenRules).toEqual(['en16931']);
    expect(otherCius.ciusRules).toEqual(['en16931', 'example-cius']);
    expect(otherCius.danishRules).toEqual(['en16931', 'peppol', 'dk']);
    expect(otherCius.faceRules).toEqual(['en16931', 'es-face']);
    expect(otherCius.strictIssues).toEqual(['ES-FACE-R007']);
    expect(otherCius.lenientOk).toBe(true);
  });

  it('OIOUBL: the facts the UBL view reads, the Peppol verdict and what OIOUBL states', () => {
    expect(oioubl.dueDate).toBe('2026-12-01');
    expect(oioubl.buildingNumber).toBe('11');
    expect(oioubl.lineVat).toEqual({ currencyId: 'DKK', value: '1250.00' });
    expect(oioubl.chargeVat).toEqual({ currencyId: 'DKK', value: '12.50' });
    expect(oioubl.terms).toEqual(['Netto 30 dage', 'Rykkergebyr 100 DKK']);
    expect(oioubl.vatNumber).toEqual({ schemeId: 'DK:SE', value: 'DK16356706' });
    expect(oioubl.reported).toBe(true);
    expect(oioubl.fikLine).toEqual(['71', '000000000095678', '87654321']);
    expect(oioubl.ok).toBe(false);
    expect(oioubl.fatal).toEqual(['EINV-XML-CARDINALITY', 'UBL-SR-05', 'UBL-SR-48']);
    expect(oioubl.taxExclusive).toBe('1262.50');
  });

  it('oioubl: the OIOUBL 2.1 verdict, issues and view of einvoice-ts/oioubl', () => {
    expect(oioublValidate.ok).toBe(true);
    expect(oioublValidate.count).toBe(0);
    expect(oioublValidate.release).toBe('oioubl@1.17.2');
    expect(oioublValidate.failed).toEqual([
      'F-INV133',
      'fatal',
      '/Invoice[1]/cac:LegalMonetaryTotal[1]',
    ]);
    expect(oioublValidate.path).toEqual(['legalMonetaryTotal']);
    expect(oioublValidate.structure).toEqual(['EINV-XML-ORDER /Invoice[1]/cbc:DueDate[1]']);
    expect(oioublValidate.payable).toEqual({ currencyId: 'DKK', value: '1000.00' });
  });
});
