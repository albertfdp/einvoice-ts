import { describe, expect, it } from 'vitest';

import { type InvoiceFormValues, sampleValues } from '@/create/form-schema';
import { runPipeline } from '@/create/pipeline';
import { toInvoiceInput } from '@/create/to-invoice-input';
import { AUTO_RULES, compositionFor, withMode, withNational, withPeppol } from '@/lib/rules-choice';

function mutated(change: (values: InvoiceFormValues) => void): InvoiceFormValues {
  const values = structuredClone(sampleValues);
  change(values);
  return values;
}

describe('toInvoiceInput', () => {
  it('maps the form values onto the builder input', () => {
    const input = toInvoiceInput(sampleValues);

    expect(input).toMatchObject({
      accountingCustomerParty: {
        party: {
          endpointId: {
            schemeId: sampleValues.buyer.endpointScheme,
            value: sampleValues.buyer.endpointId,
          },
          partyLegalEntity: { registrationName: sampleValues.buyer.name },
          partyTaxScheme: { companyId: sampleValues.buyer.vatId },
          postalAddress: { country: { identificationCode: sampleValues.buyer.country } },
        },
      },
      accountingSupplierParty: {
        party: { partyTaxScheme: [{ companyId: sampleValues.seller.vatId }] },
      },
      documentCurrencyCode: sampleValues.currency,
      id: sampleValues.id,
      invoiceLine: [
        { id: '1', invoicedQuantity: { unitCode: sampleValues.lines[0].unitCode } },
        { id: '2' },
      ],
      paymentMeans: [
        {
          payeeFinancialAccount: { id: sampleValues.payment.iban },
          paymentMeansCode: sampleValues.payment.meansCode,
        },
      ],
    });
  });

  it('omits optional fields left empty instead of emitting empty elements', () => {
    const input = toInvoiceInput(
      mutated((v) => {
        v.dueDate = '';
        v.note = '';
        v.orderReference = '';
        v.buyer.vatId = '';
        v.seller.email = '';
        v.seller.street = '';
        v.payment.iban = '';
        v.payment.reference = '';
        v.payment.terms = '';
      }),
    );

    expect(input).not.toHaveProperty('dueDate');
    expect(input).not.toHaveProperty('note');
    expect(input).not.toHaveProperty('orderReference');
    expect(input).not.toHaveProperty('paymentTerms');
    expect(input.accountingCustomerParty.party).not.toHaveProperty('partyTaxScheme');
    expect(input.accountingSupplierParty.party).not.toHaveProperty('contact');
    expect(input.accountingSupplierParty.party.postalAddress).not.toHaveProperty('streetName');
    expect(input.paymentMeans).toEqual([{ paymentMeansCode: sampleValues.payment.meansCode }]);
  });

  it('states the exemption reason of exempt categories in use, and no rate for category O', () => {
    const input = toInvoiceInput(
      mutated((v) => {
        v.lines[0].vatCategory = 'E';
        v.lines[0].vatRate = '0';
        v.lines[1].vatCategory = 'O';
        v.exemptionReasons = { AE: 'unused', E: 'Exempt', O: 'Not subject to VAT' };
      }),
    );

    expect(input.invoiceLine[1].item.classifiedTaxCategory).toEqual({ id: 'O' });
    expect(input.taxTotal).toEqual([
      {
        taxSubtotal: [
          { taxCategory: { id: 'E', percent: '0', taxExemptionReason: 'Exempt' } },
          { taxCategory: { id: 'O', taxExemptionReason: 'Not subject to VAT' } },
        ],
      },
    ]);
  });
});

describe('runPipeline', () => {
  it('builds, validates and serializes the sample into a valid Peppol BIS 3 invoice', () => {
    const result = runPipeline(sampleValues);

    expect(result.status).toBe('ok');
    expect(result.status === 'ok' && result.validation.issues).toEqual([]);
    expect(result.status === 'ok' && result.invoice.legalMonetaryTotal.payableAmount).toEqual({
      currencyId: 'EUR',
      value: '4159.98',
    });
    expect(result.status === 'ok' && result.xml).toContain(`<cbc:ID>${sampleValues.id}</cbc:ID>`);
  });

  it('keeps an exempt invoice valid when the reason is given', () => {
    const result = runPipeline(
      mutated((v) => {
        v.lines[1].vatCategory = 'E';
        v.lines[1].vatRate = '0';
        v.exemptionReasons = { E: 'Exempt based on article 135 of Directive 2006/112/EC' };
      }),
    );

    expect(result.status === 'ok' && result.validation.fatal).toEqual([]);
  });

  it('states one exemption subtotal for rates that differ only in notation', () => {
    const values = mutated((v) => {
      v.lines[0].vatCategory = 'E';
      v.lines[0].vatRate = '0';
      v.lines[1].vatCategory = 'E';
      v.lines[1].vatRate = '0.00';
      v.exemptionReasons = { E: 'Exempt based on article 135 of Directive 2006/112/EC' };
    });

    expect(toInvoiceInput(values).taxTotal?.[0]?.taxSubtotal).toHaveLength(1);
    expect(runPipeline(values)).toMatchObject({ status: 'ok', validation: { fatal: [] } });
  });

  it('reports rule failures of an incomplete invoice', () => {
    const result = runPipeline(
      mutated((v) => {
        v.buyerReference = '';
        v.orderReference = '';
      }),
    );

    expect(result.status === 'ok' && result.validation.fatal.map((issue) => issue.id)).toContain(
      'PEPPOL-EN16931-R003',
    );
  });

  it('validates with the chosen rules', () => {
    const incomplete = mutated((v) => {
      v.buyerReference = '';
      v.orderReference = '';
    });
    const custom = withMode(AUTO_RULES, 'custom');
    const enOnly = runPipeline(incomplete, compositionFor(withPeppol(custom, false)));
    const danish = runPipeline(incomplete, compositionFor(withNational(custom, 'DK', true)));

    expect(enOnly).toMatchObject({ status: 'ok', validation: { ruleset: { ids: ['en16931'] } } });
    expect(
      enOnly.status === 'ok' && enOnly.validation.issues.map((issue) => issue.id),
    ).not.toContain('PEPPOL-EN16931-R003');
    expect(danish).toMatchObject({
      status: 'ok',
      validation: { ruleset: { ids: ['en16931', 'peppol', 'dk'] } },
    });
    expect(danish.status === 'ok' && danish.validation.fatal.map((issue) => issue.id)).toContain(
      'PEPPOL-EN16931-R003',
    );
  });
});
