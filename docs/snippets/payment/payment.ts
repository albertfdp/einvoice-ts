import type { InvoiceInput } from '@albertfdp/einvoice';

import { createInvoice } from '@albertfdp/einvoice';

import { baseInvoice } from '../base.ts';

// #region credit-transfer
const creditTransfer: InvoiceInput['paymentMeans'] = [
  {
    paymentMeansCode: { value: '30', name: 'Credit transfer' }, // UNCL4461
    paymentId: 'Snippet1', // remittance information the buyer quotes when paying
    payeeFinancialAccount: {
      id: 'NO9386011117947', // IBAN
      name: 'SupplierOfficialName Ltd',
      financialInstitutionBranch: { id: 'DNBANOKK' }, // BIC
    },
  },
];
// #endregion credit-transfer

// #region card
const card: InvoiceInput['paymentMeans'] = [
  {
    paymentMeansCode: { value: '48', name: 'Bank card' },
    cardAccount: {
      primaryAccountNumberId: '1234', // only the last digits, never the full card number
      networkId: 'VISA',
      holderName: 'Lisa Johnson',
    },
  },
];
// #endregion card

// #region direct-debit
const directDebit: InvoiceInput['paymentMeans'] = [
  {
    paymentMeansCode: { value: '59', name: 'SEPA direct debit' },
    paymentMandate: {
      id: 'MANDATE-4711', // mandate reference (BT-89)
      payerFinancialAccount: { id: 'SE8750000000054910000003' }, // debited account (BT-91)
    },
  },
];
// #endregion direct-debit

// #region terms
const terms: Partial<InvoiceInput> = {
  dueDate: '2017-12-13',
  paymentTerms: { note: 'Payment within 30 days, 2 % discount within 10 days' },
};
// #endregion terms

// #region prepaid-rounding
const prepaid = createInvoice({
  ...baseInvoice,
  legalMonetaryTotal: {
    prepaidAmount: 1000, // already paid (BT-113)
    payableRoundingAmount: 0.3, // rounding (BT-114)
  },
});

const due = prepaid.legalMonetaryTotal.payableAmount.value; // '2500.30': 3500.00 − 1000.00 + 0.30
// #endregion prepaid-rounding

export const byCreditTransfer = createInvoice({ ...baseInvoice, paymentMeans: creditTransfer });
export const byCard = createInvoice({ ...baseInvoice, paymentMeans: card });
export const byDirectDebit = createInvoice({ ...baseInvoice, paymentMeans: directDebit });
export const withTerms = createInvoice({ ...baseInvoice, ...terms });
export { due, prepaid };
