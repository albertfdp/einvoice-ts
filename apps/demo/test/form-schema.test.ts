import { describe, expect, it } from 'vitest';

import { invoiceFormSchema, type InvoiceFormValues, sampleValues } from '@/create/form-schema';

function errorPaths(values: InvoiceFormValues): string[] {
  const result = invoiceFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

function mutated(change: (values: InvoiceFormValues) => void): InvoiceFormValues {
  const values = structuredClone(sampleValues);
  change(values);
  return values;
}

describe('invoiceFormSchema', () => {
  it('accepts the sample invoice', () => {
    expect(errorPaths(sampleValues)).toEqual([]);
  });

  it('accepts empty optional fields', () => {
    const values = mutated((v) => {
      v.dueDate = '';
      v.note = '';
      v.orderReference = '';
      v.seller.email = '';
      v.seller.vatId = '';
      v.payment.iban = '';
    });

    expect(errorPaths(values)).toEqual([]);
  });

  it('ignores the VAT rate of a line not subject to VAT', () => {
    const values = mutated((v) => {
      v.lines[1].vatCategory = 'O';
      v.lines[1].vatRate = '21%';
    });

    expect(errorPaths(values)).toEqual([]);
  });

  it.each<[string, (values: InvoiceFormValues) => void]>([
    ['id', (v) => (v.id = ' ')],
    ['issueDate', (v) => (v.issueDate = '01/09/2026')],
    ['currency', (v) => (v.currency = 'EURO')],
    ['seller.country', (v) => (v.seller.country = 'QQ')],
    ['seller.endpointScheme', (v) => (v.seller.endpointScheme = '9999')],
    ['buyer.email', (v) => (v.buyer.email = 'not-an-email')],
    ['lines', (v) => (v.lines = [])],
    ['lines.0.quantity', (v) => (v.lines[0].quantity = '1,5')],
    ['lines.0.price', (v) => (v.lines[0].price = '')],
    ['lines.0.unitCode', (v) => (v.lines[0].unitCode = 'XYZ123')],
    ['lines.1.vatRate', (v) => (v.lines[1].vatRate = '21%')],
    ['payment.meansCode', (v) => (v.payment.meansCode = 'cash')],
  ])('rejects an invalid %s', (path, change) => {
    expect(errorPaths(mutated(change))).toContain(path);
  });
});
