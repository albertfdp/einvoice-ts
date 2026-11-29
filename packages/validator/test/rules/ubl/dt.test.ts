/**
 * Table tests for the bespoke `UBL-DT` rules (`rules/ubl/dt.ts`): `UBL-DT-01` counts the
 * fraction digits of every amount but prices and price allowances, `UBL-DT-06`/`07` require the
 * attributes of a binary object.
 */
import { describe, expect, it } from 'vitest';

import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';

const BINARY_OBJECT = 'additionalDocumentReference[0].attachment.embeddedDocumentBinaryObject';

describe('UBL-DT-01 (amounts up to two fraction digits)', () => {
  it('judges the raw text of every amount', () => {
    const total = patch(baseInvoice(), 'legalMonetaryTotal.payableAmount.value', '1.234');
    const twoDigits = patch(baseInvoice(), 'legalMonetaryTotal.payableAmount.value', '1234.10');
    const noText = patch(baseInvoice(), 'legalMonetaryTotal.payableAmount', { currencyId: 'EUR' });
    const lineAllowance = patch(baseCreditNote(), 'creditNoteLine[0].allowanceCharge[0].amount', {
      currencyId: 'EUR',
      value: '0.001',
    });

    expect(mismatches(validate(baseInvoice()), [pass('UBL-DT-01')])).toEqual([]);
    expect(mismatches(validate(twoDigits), [pass('UBL-DT-01')])).toEqual([]);
    expect(mismatches(validate(noText), [pass('UBL-DT-01')])).toEqual([]);
    expect(
      mismatches(validate(total), [fail('UBL-DT-01', { at: 'legalMonetaryTotal.payableAmount' })]),
    ).toEqual([]);
    expect(
      mismatches(validate(lineAllowance), [
        fail('UBL-DT-01', { at: 'creditNoteLine[0].allowanceCharge[0].amount' }),
      ]),
    ).toEqual([]);
  });

  it('leaves prices and price allowances alone, as the Schematron context does', () => {
    const price = patch(baseInvoice(), 'invoiceLine[0].price.priceAmount.value', '12.3456');
    const priceAllowance = patch(price, 'invoiceLine[0].price.allowanceCharge', {
      amount: { currencyId: 'EUR', value: '1.234' },
      baseAmount: { currencyId: 'EUR', value: '13.5796' },
      chargeIndicator: 'false',
    });

    expect(mismatches(validate(price), [pass('UBL-DT-01')])).toEqual([]);
    expect(mismatches(validate(priceAllowance), [pass('UBL-DT-01')])).toEqual([]);
  });

  it('reports the offending text', () => {
    const result = validate(patch(baseInvoice(), 'taxTotal[0].taxAmount.value', '331.250'));
    const issue = result.issues.find((candidate) => candidate.id === 'UBL-DT-01');

    expect(issue?.data).toEqual({ value: '331.250' });
    expect(issue?.xpath).toBe('/ubl:Invoice/cac:TaxTotal[1]/cbc:TaxAmount');
    expect(issue?.contextXPath).toBe(issue?.xpath);
  });
});

describe('UBL-DT-06 and UBL-DT-07 (binary object attributes)', () => {
  it('require mimeCode and filename on every embedded document', () => {
    const complete = patch(baseInvoice(), BINARY_OBJECT, {
      filename: 'a.pdf',
      mimeCode: 'application/pdf',
      value: 'AA==',
    });
    const noMime = patch(baseInvoice(), BINARY_OBJECT, { filename: 'a.pdf', value: 'AA==' });
    const noName = patch(baseCreditNote(), BINARY_OBJECT, {
      mimeCode: 'application/pdf',
      value: 'AA==',
    });
    const external = patch(baseInvoice(), 'additionalDocumentReference[0].attachment', {
      externalReference: { uri: 'https://example.test/a.pdf' },
    });

    expect(mismatches(validate(baseInvoice()), [pass('UBL-DT-06'), pass('UBL-DT-07')])).toEqual([]);
    expect(mismatches(validate(complete), [pass('UBL-DT-06'), pass('UBL-DT-07')])).toEqual([]);
    expect(mismatches(validate(external), [pass('UBL-DT-06'), pass('UBL-DT-07')])).toEqual([]);
    expect(
      mismatches(validate(noMime), [
        fail('UBL-DT-06', { at: `${BINARY_OBJECT}.mimeCode` }),
        pass('UBL-DT-07'),
      ]),
    ).toEqual([]);
    expect(
      mismatches(validate(noName), [
        pass('UBL-DT-06'),
        fail('UBL-DT-07', { at: `${BINARY_OBJECT}.filename` }),
      ]),
    ).toEqual([]);
  });

  it('anchor the issue at the binary object', () => {
    const result = validate(patch(baseInvoice(), BINARY_OBJECT, { value: 'AA==' }));
    const issue = result.issues.find((candidate) => candidate.id === 'UBL-DT-06');

    expect(issue?.contextXPath).toBe(
      '/ubl:Invoice/cac:AdditionalDocumentReference[1]/cac:Attachment/cbc:EmbeddedDocumentBinaryObject',
    );
    expect(issue?.xpath).toBe(`${issue?.contextXPath ?? ''}/@mimeCode`);
  });
});
