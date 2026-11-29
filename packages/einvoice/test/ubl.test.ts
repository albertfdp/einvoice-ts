import { parse } from 'einvoice-ts';
import { readUbl } from 'einvoice-ts/ubl';
import { describe, expect, it } from 'vitest';

/** The reproduction of issue #80: an OIOUBL 2.02 invoice whose only due date is on its payment means. */
const REPRODUCTION = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
  <cbc:CustomizationID>OIOUBL-2.02</cbc:CustomizationID>
  <cbc:ID>1001</cbc:ID>
  <cbc:IssueDate>2026-11-01</cbc:IssueDate>
  <cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>31</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>2026-12-01</cbc:PaymentDueDate>
  </cac:PaymentMeans>
</Invoice>`;

describe('readUbl() over parse()', () => {
  it('reads the due date an OIOUBL 2.02 invoice states on its payment means', () => {
    const parsed = parse(REPRODUCTION);

    expect(parsed.document.kind === 'Invoice' && parsed.document.dueDate).toBe(undefined);
    expect(readUbl(parsed).paymentMeans?.[0]?.paymentDueDate).toBe('2026-12-01');
  });
});
