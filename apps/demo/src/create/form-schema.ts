import { Decimal } from '@einvoice-ts/core';
import { isCountryCode } from '@einvoice-ts/core/codelists/country';
import { isCurrencyCode } from '@einvoice-ts/core/codelists/currency';
import { isEasCode } from '@einvoice-ts/core/codelists/eas';
import { INVOICE_TYPE_CODES } from '@einvoice-ts/core/codelists/invoice-type';
import { isPaymentMeansCode } from '@einvoice-ts/core/codelists/payment-means';
import { TAX_CATEGORY_CODES } from '@einvoice-ts/core/codelists/tax-category';
import { isUnitCode } from '@einvoice-ts/core/codelists/unit';
import { z } from 'zod';

// The form only checks what a user can fix field by field: required values, lexical formats and
// code lists. Business rules (VAT, totals, references) are the validator's job, not zod's.

const DECIMAL_MESSAGE = 'Enter a number such as 1250.50';

const required = z.string().trim().min(1, 'Required');
const optional = z.string().trim();
const isDecimal = (value: string) => Decimal.parse(value) !== null;
const decimal = z.string().trim().refine(isDecimal, DECIMAL_MESSAGE);
const isoDate = z.iso.date('Use the YYYY-MM-DD format');

function code(isCode: (value: string) => boolean, message: string) {
  return z.string().trim().refine(isCode, message);
}

const partySchema = z.object({
  city: optional,
  companyId: optional,
  country: code(isCountryCode, 'Unknown ISO 3166-1 country code'),
  email: z.union([z.literal(''), z.email('Enter an email address')]),
  endpointId: required,
  endpointScheme: code(isEasCode, 'Unknown electronic address scheme (EAS)'),
  name: required,
  postalCode: optional,
  street: optional,
  vatId: optional,
});

const lineSchema = z
  .object({
    name: required,
    price: decimal,
    quantity: decimal,
    unitCode: code(isUnitCode, 'Unknown UN/ECE Rec 20 unit code'),
    vatCategory: z.enum(TAX_CATEGORY_CODES),
    vatRate: optional,
  })
  // Category O carries no rate (its field is disabled and the mapping drops it), so an old value
  // left in the field must not block the form.
  .refine((line) => line.vatCategory === 'O' || isDecimal(line.vatRate), {
    message: DECIMAL_MESSAGE,
    path: ['vatRate'],
  });

export const invoiceFormSchema = z.object({
  buyer: partySchema,
  buyerReference: optional,
  currency: code(isCurrencyCode, 'Unknown ISO 4217 currency code'),
  dueDate: z.union([z.literal(''), isoDate]),
  exemptionReasons: z.partialRecord(z.enum(TAX_CATEGORY_CODES), z.string()),
  id: required,
  invoiceTypeCode: z.enum(INVOICE_TYPE_CODES),
  issueDate: isoDate,
  lines: z.array(lineSchema).min(1, 'Add at least one line'),
  note: optional,
  orderReference: optional,
  payment: z.object({
    accountName: optional,
    iban: optional,
    meansCode: code(isPaymentMeansCode, 'Unknown UNCL4461 payment means code'),
    reference: optional,
    terms: optional,
  }),
  seller: partySchema,
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;
export type LineFormValues = InvoiceFormValues['lines'][number];
export type PartyFormValues = InvoiceFormValues['seller'];

export const emptyLine: LineFormValues = {
  name: '',
  price: '',
  quantity: '1',
  unitCode: 'C62',
  vatCategory: 'S',
  vatRate: '21',
};

/** A made-up cross-border invoice (NL seller, BE buyer) that passes EN 16931 and Peppol BIS 3. */
export const sampleValues: InvoiceFormValues = {
  buyer: {
    city: 'Brussels',
    companyId: '0123456749',
    country: 'BE',
    email: 'accounts@atelier-brabant.example',
    endpointId: '0123456749',
    endpointScheme: '0208',
    name: 'Atelier Brabant SRL',
    postalCode: '1000',
    street: 'Rue de la Loi 42',
    vatId: 'BE0123456749',
  },
  buyerReference: 'PROJ-7731',
  currency: 'EUR',
  dueDate: '2026-10-01',
  exemptionReasons: {},
  id: 'INV-2026-0042',
  invoiceTypeCode: '380',
  issueDate: '2026-09-01',
  lines: [
    {
      name: 'Design sprint',
      price: '950.00',
      quantity: '3',
      unitCode: 'DAY',
      vatCategory: 'S',
      vatRate: '21',
    },
    {
      name: 'Managed hosting',
      price: '49.00',
      quantity: '12',
      unitCode: 'MON',
      vatCategory: 'S',
      vatRate: '21',
    },
  ],
  note: 'Thank you for your business.',
  orderReference: 'PO-4711',
  payment: {
    accountName: 'Lumen Labs BV',
    iban: 'NL91ABNA0417164300',
    meansCode: '58',
    reference: 'INV-2026-0042',
    terms: 'Payment within 30 days of the invoice date.',
  },
  seller: {
    city: 'Amsterdam',
    companyId: '12345678',
    country: 'NL',
    email: 'billing@lumenlabs.example',
    endpointId: '12345678',
    endpointScheme: '0106',
    name: 'Lumen Labs BV',
    postalCode: '1017 AB',
    street: 'Keizersgracht 123',
    vatId: 'NL123456789B01',
  },
};
