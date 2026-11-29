import {
  CIUS_ES_FACE_CUSTOMIZATION_ID,
  codelistDocsUrl,
  elementDocsUrl,
  NS,
  PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID,
  PEPPOL_BIS_BILLING_3_PROFILE_ID,
  PROFILE_IDS,
  ruleDocsUrl,
  SPEC_VERSIONS,
} from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

describe('customization and profile identifiers', () => {
  it('uses the customization id PEPPOL-EN16931-R004 requires as a prefix', () => {
    expect(PEPPOL_BIS_BILLING_3_CUSTOMIZATION_ID).toBe(
      'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0',
    );
  });

  it('uses the BT-24 value of CIUS-ES-FACE 1.0.0 for invoices sent through FACe', () => {
    expect(CIUS_ES_FACE_CUSTOMIZATION_ID).toBe(
      'urn:cen.eu:en16931:2017#compliant#urn:face.gob.es:CIUS-ES-FACE:1.0.0',
    );
  });

  it('uses the billing 01 profile id as the default business process', () => {
    expect(PEPPOL_BIS_BILLING_3_PROFILE_ID).toBe('urn:fdc:peppol.eu:2017:poacc:billing:01:1.0');
  });

  it('maps exactly the four profile ids of the pinned $profile let to their Schematron codes', () => {
    expect(PROFILE_IDS).toEqual({
      'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0': '01',
      'urn:peppol:bis:billing_with_response': '02',
      'urn:peppol:france:billing:non-regulated': '01',
      'urn:peppol:france:billing:regulated': '01',
    });
  });

  it('recognises the default profile id as an 01 business process', () => {
    expect(PROFILE_IDS[PEPPOL_BIS_BILLING_3_PROFILE_ID]).toBe('01');
  });
});

describe('NS', () => {
  it('exposes the four UBL namespaces used by Peppol BIS Billing 3.0', () => {
    expect(NS).toEqual({
      cac: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
      cbc: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
      creditNote: 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2',
      invoice: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
    });
  });
});

describe('SPEC_VERSIONS', () => {
  it('pins the Peppol release and the CEN version its embedded Schematron declares', () => {
    // The CEN repository tag is validation-1.3.17, but the Schematron Peppol 3.0.22 ships (and
    // validators run) declares 1.3.16; the 1.3.17 tag only supplies the unit-test corpus.
    expect(SPEC_VERSIONS).toEqual({ cen: '1.3.16', peppol: '3.0.22' });
  });
});

describe('ruleDocsUrl', () => {
  it.each([
    'PEPPOL-EN16931-R001',
    'PEPPOL-EN16931-CL001',
    'PEPPOL-EN16931-P0100',
    'PEPPOL-EN16931-F001',
    'PEPPOL-COMMON-R040',
    'PEPPOL-COMMON-R056-1',
  ])('points %s at the Peppol rule pages', (id) => {
    expect(ruleDocsUrl(id)).toBe(
      `https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/${id}/`,
    );
  });

  it.each([
    'DE-R-001',
    'DE-R-T02',
    'DK-R-001',
    'GR-R-001-1',
    'GR-S-008-1',
    'IS-R-001',
    'IT-R-001',
    'NL-R-001',
    'NO-R-001',
    'SE-R-001',
    'SK-R-001',
  ])('points the national rule %s at the Peppol rule pages', (id) => {
    expect(ruleDocsUrl(id)).toBe(
      `https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-peppol/${id}/`,
    );
  });

  it.each(['BR-01', 'BR-CO-10', 'BR-S-08', 'BR-CL-25', 'UBL-CR-001', 'UBL-SR-07', 'UBL-DT-01'])(
    'points %s at the CEN TC 434 rule pages',
    (id) => {
      expect(ruleDocsUrl(id)).toBe(
        `https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/${id}/`,
      );
    },
  );

  it.each(['ACME-R-001', 'EINV-XML-ORDER', 'EINV-RULE-ERROR', 'br-01', '', 'FR-R-001'])(
    'has no documentation page for %s',
    (id) => {
      expect(ruleDocsUrl(id)).toBeUndefined();
    },
  );
});

describe('elementDocsUrl', () => {
  it('builds an invoice syntax URL from qualified names', () => {
    expect(elementDocsUrl(['cac:AccountingSupplierParty', 'cac:Party', 'cbc:EndpointID'])).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/cac-Party/cbc-EndpointID/',
    );
  });

  it('accepts segments that already use the documentation site spelling', () => {
    expect(elementDocsUrl(['cac-LegalMonetaryTotal', 'cbc-PayableAmount'])).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-LegalMonetaryTotal/cbc-PayableAmount/',
    );
  });

  it('builds credit note URLs when asked', () => {
    expect(elementDocsUrl(['cbc:CreditNoteTypeCode'], 'creditNote')).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cbc-CreditNoteTypeCode/',
    );
  });

  it('falls back to the document root for an empty path', () => {
    expect(elementDocsUrl([])).toBe('https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/');
  });
});

describe('codelistDocsUrl', () => {
  it('builds the code list URL for a list id', () => {
    expect(codelistDocsUrl('UNCL5305')).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/',
    );
  });
});
