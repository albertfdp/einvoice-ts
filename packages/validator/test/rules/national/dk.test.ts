import type { UncheckedCreditNote, UncheckedDocument, UncheckedInvoice } from '@einvoice-ts/core';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { compileRulesets, dkRuleset, validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { PEPPOL, PEPPOL_DK } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

/** What `spec-index.generated.json` records for one rule, as far as this test goes. */
interface IndexedRule {
  readonly family: string;
  readonly flag: string;
  readonly status: string;
}

const INDEX = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../../src/generated/spec-index.generated.json', import.meta.url)),
    'utf8',
  ),
) as Readonly<Record<string, IndexedRule>>;

const DK_IDS = Object.entries(INDEX)
  .filter(([, rule]) => rule.family === 'national:DK' && rule.status === 'active')
  .map(([id]) => id)
  .sort();

const SUPPLIER_COUNTRY = 'accountingSupplierParty.party.postalAddress.country.identificationCode';
const CUSTOMER_COUNTRY = 'accountingCustomerParty.party.postalAddress.country.identificationCode';

/**
 * A document traded between two Danish parties that satisfies every DK rule.
 *
 * @param document - The base document.
 * @returns The Danish document.
 */
function danish<T extends UncheckedDocument>(document: T): T {
  let danishDocument = patch(document, SUPPLIER_COUNTRY, 'DK');
  danishDocument = patch(danishDocument, CUSTOMER_COUNTRY, 'DK');
  danishDocument = patch(
    danishDocument,
    'accountingSupplierParty.party.partyLegalEntity.companyId',
    {
      schemeId: '0184',
      value: 'DK12345678',
    },
  );
  danishDocument = patch(danishDocument, 'accountingSupplierParty.party.partyIdentification', [
    { id: { schemeId: '0088', value: '5790000435951' } },
  ]);
  danishDocument = patch(danishDocument, 'accountingCustomerParty.party.partyIdentification', {
    id: { schemeId: '0088', value: '5790000435968' },
  });
  danishDocument = patch(
    danishDocument,
    'accountingCustomerParty.party.partyLegalEntity.companyId',
    {
      schemeId: '0184',
      value: 'DK87654321',
    },
  );
  return patch(danishDocument, 'paymentMeans', [
    {
      payeeFinancialAccount: { financialInstitutionBranch: { id: '1234' }, id: '12345678' },
      paymentMeansCode: { value: '31' },
    },
  ]);
}

const invoice: UncheckedInvoice = danish(baseInvoice());
const creditNote: UncheckedCreditNote = danish(baseCreditNote());

/**
 * The Danish invoice with its one payment means replaced.
 *
 * @param means - The payment means.
 * @returns The invoice.
 */
const withMeans = (means: object): UncheckedInvoice => patch(invoice, 'paymentMeans', [means]);

/**
 * The Danish invoice paid by Giro (50) or FIK (93).
 *
 * @param code - The payment means code.
 * @param paymentId - The payment identifier.
 * @param account - The payee account identifier.
 * @returns The invoice.
 */
const withTransfer = (code: string, paymentId: string, account: string): UncheckedInvoice =>
  withMeans({
    payeeFinancialAccount: { id: account },
    paymentId,
    paymentMeansCode: { value: code },
  });

/**
 * A Danish document whose first document level allowance carries a reason code and reason.
 *
 * @param reasonCode - `cbc:AllowanceChargeReasonCode`.
 * @param reason - `cbc:AllowanceChargeReason`; absent when `undefined`.
 * @returns The invoice.
 */
const withAllowance = (reasonCode: string, reason: string | undefined): UncheckedInvoice =>
  patch(invoice, 'allowanceCharge', [
    {
      allowanceChargeReasonCode: reasonCode,
      amount: { currencyId: 'EUR', value: '10.00' },
      chargeIndicator: 'false',
      ...(reason === undefined ? {} : { allowanceChargeReason: reason }),
    },
  ]);

/**
 * A Danish document whose first line has the given commodity classifications.
 *
 * @param document - The Danish document.
 * @param classifications - `[listID, listVersionID]` pairs; `undefined` omits the attribute.
 * @returns The document.
 */
function withClassifications<T extends UncheckedDocument>(
  document: T,
  classifications: readonly (readonly [string, string | undefined])[],
): T {
  const line = document.kind === 'Invoice' ? 'invoiceLine[0]' : 'creditNoteLine[0]';
  return patch(
    document,
    `${line}.item.commodityClassification`,
    classifications.map(([listId, listVersionId]) => ({
      itemClassificationCode: {
        listId,
        value: '12345678',
        ...(listVersionId === undefined ? {} : { listVersionId }),
      },
    })),
  );
}

const MEANS_IDS = [
  'DK-R-005',
  'DK-R-006',
  'DK-R-007',
  'DK-R-008',
  'DK-R-009',
  'DK-R-010',
  'DK-R-011',
];

const cases: readonly Case[] = [
  // The pack gate and the per-rule gates
  {
    document: invoice,
    expectations: DK_IDS.map((id) => pass(id)),
    name: 'a Danish invoice between Danish parties passes every DK rule',
  },
  {
    document: creditNote,
    expectations: DK_IDS.map((id) => pass(id)),
    name: 'a Danish credit note between Danish parties passes every DK rule',
  },
  {
    document: patch(
      patch(invoice, SUPPLIER_COUNTRY, ' DK'),
      'accountingSupplierParty.party.partyLegalEntity',
      undefined,
    ),
    expectations: [pass('DK-R-002')],
    name: 'the supplier country is compared raw, as concat() does',
  },
  {
    document: patch(
      patch(withMeans({ paymentMeansCode: { value: '30' } }), CUSTOMER_COUNTRY, 'SE'),
      'accountingSupplierParty.party.partyLegalEntity.companyId',
      undefined,
    ),
    expectations: [fail('DK-R-002'), pass('DK-R-005')],
    name: 'a non-Danish customer skips the rules that need both parties to be Danish',
  },
  {
    document: patch(creditNote, 'paymentMeans[0].paymentMeansCode.value', '30'),
    expectations: MEANS_IDS.map((id) => pass(id)),
    name: 'the payment means rules apply to invoices only',
  },

  // DK-R-002
  {
    document: patch(invoice, 'accountingSupplierParty.party.partyLegalEntity.companyId', undefined),
    expectations: [
      fail('DK-R-002', { at: 'accountingSupplierParty.party.partyLegalEntity.companyId' }),
      pass('DK-R-014'),
    ],
    name: 'DK-R-002: no supplier CVR number (DK-R-014 then has nothing to check)',
  },
  {
    document: patch(
      patch(creditNote, 'accountingSupplierParty.party.partyLegalEntity.companyId.value', ' \n '),
      CUSTOMER_COUNTRY,
      'SE',
    ),
    expectations: [
      fail('DK-R-002', { at: 'accountingSupplierParty.party.partyLegalEntity.companyId' }),
    ],
    name: 'DK-R-002: a blank CVR number, whatever the customer country',
  },

  // DK-R-014
  {
    document: patch(
      invoice,
      'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
      '0088',
    ),
    expectations: [
      fail('DK-R-014', {
        at: 'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
      }),
    ],
    name: 'DK-R-014: a supplier legal entity identifier that is not a CVR number',
  },
  {
    document: patch(
      invoice,
      'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
      undefined,
    ),
    expectations: [
      fail('DK-R-014', {
        at: 'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
      }),
      pass('DK-R-002'),
    ],
    name: 'DK-R-014: a supplier legal entity identifier without a scheme',
  },
  {
    document: patch(
      invoice,
      'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
      ' 0184\t',
    ),
    expectations: [pass('DK-R-014')],
    name: 'DK-R-014: the scheme is compared after normalize-space',
  },

  // DK-R-016
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.value', '-0.01'),
    expectations: [fail('DK-R-016', { at: 'legalMonetaryTotal.payableAmount' })],
    name: 'DK-R-016: a negative credit note total between Danish parties',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.value', ' -1E2 '),
    expectations: [
      pass('DK-R-016'),
      fail('EINV-XSD-LEXICAL', { at: 'legalMonetaryTotal.payableAmount' }),
    ],
    name: 'DK-R-016: an exponent that number() would read is rejected by the XSD step first',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.value', ' -1.5 '),
    expectations: [fail('DK-R-016', { at: 'legalMonetaryTotal.payableAmount' })],
    name: 'DK-R-016: surrounding whitespace is collapsed',
  },
  {
    document: patch(invoice, 'legalMonetaryTotal.payableAmount.value', '-10.00'),
    expectations: [pass('DK-R-016')],
    name: 'DK-R-016: an invoice may have a negative total',
  },
  {
    document: patch(
      patch(creditNote, 'legalMonetaryTotal.payableAmount.value', '-10.00'),
      CUSTOMER_COUNTRY,
      'SE',
    ),
    expectations: [pass('DK-R-016')],
    name: 'DK-R-016: a credit note to a non-Danish customer may have a negative total',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.value', '-INF'),
    expectations: [
      pass('DK-R-016'),
      fail('EINV-XSD-LEXICAL', { at: 'legalMonetaryTotal.payableAmount' }),
    ],
    name: 'DK-R-016: minus infinity is not an xs:decimal, so the XSD step rejects it first',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount.value', '-ten'),
    expectations: [
      pass('DK-R-016'),
      fail('EINV-XSD-LEXICAL', { at: 'legalMonetaryTotal.payableAmount' }),
    ],
    name: 'DK-R-016: a total that is not a number is left to the lexical pre-pass',
  },
  {
    document: patch(creditNote, 'legalMonetaryTotal.payableAmount', undefined),
    expectations: [pass('DK-R-016')],
    name: 'DK-R-016: no total',
  },

  // DK-R-013
  {
    document: patch(
      invoice,
      'accountingSupplierParty.party.partyIdentification[0].id.schemeId',
      undefined,
    ),
    expectations: [
      fail('DK-R-013', {
        at: 'accountingSupplierParty.party.partyIdentification[0].id.schemeId',
      }),
    ],
    name: 'DK-R-013: a supplier party identifier without a scheme',
  },
  {
    document: patch(
      creditNote,
      'accountingCustomerParty.party.partyIdentification.id.schemeId',
      '  ',
    ),
    expectations: [
      fail('DK-R-013', { at: 'accountingCustomerParty.party.partyIdentification.id.schemeId' }),
    ],
    name: 'DK-R-013: a customer party identifier with a blank scheme',
  },
  {
    document: patch(invoice, 'accountingCustomerParty.party.partyIdentification', {}),
    expectations: [pass('DK-R-013')],
    name: 'DK-R-013: a party identification without an identifier',
  },

  // DK-R-017
  {
    document: patch(invoice, 'accountingCustomerParty.party.partyLegalEntity.companyId', {
      schemeId: '0088',
      value: '5790000435968',
    }),
    expectations: [
      fail('DK-R-017', {
        at: 'accountingCustomerParty.party.partyLegalEntity.companyId.schemeId',
      }),
    ],
    name: 'DK-R-017: a customer legal entity identifier that is not a CVR number',
  },
  {
    document: patch(creditNote, 'accountingCustomerParty.party.partyLegalEntity.companyId', {
      value: 'DK87654321',
    }),
    expectations: [
      fail('DK-R-017', {
        at: 'accountingCustomerParty.party.partyLegalEntity.companyId.schemeId',
      }),
    ],
    name: 'DK-R-017: a customer legal entity identifier without a scheme',
  },
  {
    document: patch(invoice, 'accountingCustomerParty.party.partyLegalEntity.companyId', {
      schemeId: '0184',
      value: 'DK87654321',
    }),
    expectations: [pass('DK-R-017')],
    name: 'DK-R-017: a customer CVR number',
  },

  // DK-R-005
  {
    document: withMeans({ paymentMeansCode: { value: '30' } }),
    expectations: [fail('DK-R-005', { at: 'paymentMeans[0].paymentMeansCode' })],
    name: 'DK-R-005: a payment means code outside the Danish list',
  },
  {
    document: withMeans({ paymentMeansCode: { value: ' 1' } }),
    expectations: [fail('DK-R-005', { at: 'paymentMeans[0].paymentMeansCode' })],
    name: 'DK-R-005: the code is compared raw',
  },
  {
    document: withMeans({}),
    expectations: [fail('DK-R-005', { at: 'paymentMeans[0].paymentMeansCode' })],
    name: 'DK-R-005: no payment means code',
  },
  {
    document: withMeans({ paymentMeansCode: { value: '58 59' } }),
    expectations: [pass('DK-R-005')],
    name: 'DK-R-005: contains() matches adjacent codes of the list, as the Schematron does',
  },
  {
    document: withMeans({ paymentMeansCode: { value: '97' } }),
    expectations: [pass('DK-R-005')],
    name: 'DK-R-005: the last code of the list',
  },

  // DK-R-006
  {
    document: withMeans({
      payeeFinancialAccount: { id: '12345678' },
      paymentMeansCode: { value: '31' },
    }),
    expectations: [
      fail('DK-R-006', {
        at: 'paymentMeans[0].payeeFinancialAccount.financialInstitutionBranch.id',
      }),
    ],
    name: 'DK-R-006: a credit transfer without a registration number',
  },
  {
    document: withMeans({
      payeeFinancialAccount: { financialInstitutionBranch: { id: '1234' }, id: ' ' },
      paymentMeansCode: { value: '42' },
    }),
    expectations: [fail('DK-R-006', { at: 'paymentMeans[0].payeeFinancialAccount.id' })],
    name: 'DK-R-006: a bank payment with a blank account number',
  },
  {
    document: withMeans({ paymentMeansCode: { value: '1' } }),
    expectations: [pass('DK-R-006')],
    name: 'DK-R-006: other payment means need no account',
  },

  // DK-R-007
  {
    document: withMeans({ paymentMeansCode: { value: '49' } }),
    expectations: [fail('DK-R-007', { at: 'paymentMeans[0].paymentMandate.id' })],
    name: 'DK-R-007: a direct debit without a mandate',
  },
  {
    document: withMeans({ paymentMandate: { id: 'MANDATE-1' }, paymentMeansCode: { value: '49' } }),
    expectations: [
      fail('DK-R-007', { at: 'paymentMeans[0].paymentMandate.payerFinancialAccount.id' }),
    ],
    name: 'DK-R-007: a direct debit mandate without the payer account',
  },
  {
    document: withMeans({
      paymentMandate: { id: 'MANDATE-1', payerFinancialAccount: { id: '12345678' } },
      paymentMeansCode: { value: '49' },
    }),
    expectations: [pass('DK-R-007')],
    name: 'DK-R-007: a complete direct debit mandate',
  },

  // DK-R-008
  {
    document: withTransfer('50', '01#1234', '1234567'),
    expectations: [pass('DK-R-008'), pass('DK-R-009')],
    name: 'DK-R-008: a Giro payment with card type 01 and a seven digit account',
  },
  {
    document: withTransfer('50', '02#1234', '12345678'),
    expectations: [fail('DK-R-008', { at: 'paymentMeans[0].paymentId' })],
    name: 'DK-R-008: a Giro payment with an unknown card type',
  },
  {
    document: withMeans({
      payeeFinancialAccount: { id: '12345678' },
      paymentMeansCode: { value: '50' },
    }),
    expectations: [fail('DK-R-008', { at: 'paymentMeans[0].paymentId' }), pass('DK-R-009')],
    name: 'DK-R-008: a Giro payment without a payment identifier',
  },
  {
    document: withTransfer('50', '15#1234567890123456', ' 1234567'),
    expectations: [
      fail('DK-R-008', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
      pass('DK-R-009'),
    ],
    name: 'DK-R-008: the Giro account is matched raw',
  },
  {
    document: withTransfer('50', '04#1234567890123456', '123456789'),
    expectations: [fail('DK-R-008', { at: 'paymentMeans[0].payeeFinancialAccount.id' })],
    name: 'DK-R-008: a Giro account of nine digits',
  },

  // DK-R-009
  {
    document: withTransfer('50', '04#123456789012345', '12345678'),
    expectations: [fail('DK-R-009', { at: 'paymentMeans[0].paymentId' }), pass('DK-R-008')],
    name: 'DK-R-009: card type 04 with a fifteen digit instruction identifier',
  },
  {
    document: withTransfer('50', '15#12345678901234567', '12345678'),
    expectations: [fail('DK-R-009', { at: 'paymentMeans[0].paymentId' })],
    name: 'DK-R-009: card type 15 with a seventeen digit instruction identifier',
  },
  {
    document: withTransfer('50', '04#\u{1D7CF}\u{1D7D0}34567890123456', '12345678'),
    expectations: [pass('DK-R-009')],
    name: 'DK-R-009: string-length() counts code points',
  },

  // DK-R-010
  {
    document: withTransfer('93', '73#1234', '12345678'),
    expectations: [pass('DK-R-010'), pass('DK-R-011')],
    name: 'DK-R-010: a FIK payment with card type 73 and an eight character account',
  },
  {
    document: withTransfer('93', '72#1234', '12345678'),
    expectations: [fail('DK-R-010', { at: 'paymentMeans[0].paymentId' })],
    name: 'DK-R-010: a FIK payment with an unknown card type',
  },
  {
    document: withTransfer('93', '71#123456789012345', '1234567'),
    expectations: [
      fail('DK-R-010', { at: 'paymentMeans[0].payeeFinancialAccount.id' }),
      pass('DK-R-011'),
    ],
    name: 'DK-R-010: a FIK account of seven characters',
  },
  {
    document: withMeans({ paymentId: '75#1234567890123456', paymentMeansCode: { value: '93' } }),
    expectations: [fail('DK-R-010', { at: 'paymentMeans[0].payeeFinancialAccount.id' })],
    name: 'DK-R-010: a FIK payment without a payee account',
  },

  // DK-R-011
  {
    document: withTransfer('93', '75#1234567890123456', '12345678'),
    expectations: [pass('DK-R-011')],
    name: 'DK-R-011: card type 75 with a sixteen digit instruction identifier',
  },
  {
    document: withTransfer('93', '71#12345678901234', '12345678'),
    expectations: [fail('DK-R-011', { at: 'paymentMeans[0].paymentId' }), pass('DK-R-010')],
    name: 'DK-R-011: card type 71 with a fourteen digit instruction identifier',
  },
  {
    document: withTransfer('93', '75#12345678901234567', '12345678'),
    expectations: [fail('DK-R-011', { at: 'paymentMeans[0].paymentId' })],
    name: 'DK-R-011: card type 75 with a seventeen digit instruction identifier',
  },

  // DK-R-003
  {
    document: withClassifications(invoice, [['TST', '20.0601']]),
    expectations: [
      fail('DK-R-003', {
        at: 'invoiceLine[0].item.commodityClassification[0].itemClassificationCode.listVersionId',
      }),
    ],
    name: 'DK-R-003: an UNSPSC classification of another version',
  },
  {
    document: withClassifications(creditNote, [
      ['STI', '1.0'],
      ['TST', undefined],
    ]),
    expectations: [
      fail('DK-R-003', {
        at: 'creditNoteLine[0].item.commodityClassification[1].itemClassificationCode.listVersionId',
      }),
    ],
    name: 'DK-R-003: an UNSPSC classification without a version on a credit note line',
  },
  {
    document: withClassifications(invoice, [
      ['TST', undefined],
      ['MP', '26.0801'],
    ]),
    expectations: [pass('DK-R-003')],
    name: 'DK-R-003: the version may sit on any classification of the line (general comparison)',
  },
  {
    document: withClassifications(invoice, [['TST', '19.05.01']]),
    expectations: [pass('DK-R-003')],
    name: 'DK-R-003: UNSPSC 19.05.01',
  },
  {
    document: withClassifications(invoice, [['STI', '1.0']]),
    expectations: [pass('DK-R-003')],
    name: 'DK-R-003: other classification schemes are not checked',
  },

  // DK-R-004
  {
    document: withAllowance('ZZZ', '0012'),
    expectations: [pass('DK-R-004')],
    name: 'DK-R-004: a four digit tax category',
  },
  {
    document: withAllowance('ZZZ', '1E03'),
    expectations: [pass('DK-R-004')],
    name: 'DK-R-004: four characters that number() reads as 1000',
  },
  {
    document: withAllowance('ZZZ', 'Afgift#1234'),
    expectations: [pass('DK-R-004')],
    name: 'DK-R-004: a reason with an inner #',
  },
  {
    document: withAllowance('ZZZ', '-001'),
    expectations: [fail('DK-R-004', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'DK-R-004: a four character negative number',
  },
  {
    document: withAllowance('ZZZ', '#1234'),
    expectations: [fail('DK-R-004', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'DK-R-004: a reason starting with #',
  },
  {
    document: withAllowance('ZZZ', '1234#'),
    expectations: [fail('DK-R-004', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'DK-R-004: a reason ending with #',
  },
  {
    document: withAllowance('ZZZ', ' 12 '),
    expectations: [fail('DK-R-004', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'DK-R-004: the length is taken after normalize-space',
  },
  {
    document: withAllowance('ZZZ', undefined),
    expectations: [fail('DK-R-004', { at: 'allowanceCharge[0].allowanceChargeReason' })],
    name: 'DK-R-004: no reason',
  },
  {
    document: withAllowance('ZZZ ', 'Tax'),
    expectations: [pass('DK-R-004')],
    name: 'DK-R-004: the reason code is compared raw',
  },
  {
    document: patch(creditNote, 'creditNoteLine[0].allowanceCharge', [
      {
        allowanceChargeReason: 'Tax',
        allowanceChargeReasonCode: 'ZZZ',
        amount: { currencyId: 'EUR', value: '1.00' },
        chargeIndicator: 'true',
      },
    ]),
    expectations: [
      fail('DK-R-004', { at: 'creditNoteLine[0].allowanceCharge[0].allowanceChargeReason' }),
    ],
    name: 'DK-R-004: line level allowances and charges are checked too',
  },
  {
    document: patch(withAllowance('ZZZ', 'Tax'), CUSTOMER_COUNTRY, 'NO'),
    expectations: [pass('DK-R-004')],
    name: 'DK-R-004: not checked for a non-Danish customer',
  },
];

describe('Danish national rules (DK-R-*)', () => {
  it('ships every active DK rule of the pinned Schematron as the opt-in dkRuleset', () => {
    expect(DK_IDS).toHaveLength(14);
    expect(dkRuleset.id).toBe('dk');
    expect(dkRuleset.requires.map((ruleset) => ruleset.id)).toEqual(['peppol']);
    expect(Object.isFrozen(dkRuleset)).toBe(true);
    expect(dkRuleset.rules.map((entry) => entry.id).sort()).toEqual(DK_IDS);
    expect(Object.fromEntries(dkRuleset.rules.map((entry) => [entry.id, entry.severity]))).toEqual(
      Object.fromEntries(DK_IDS.map((id) => [id, INDEX[id]!.flag])),
    );
    expect(
      compileRulesets(PEPPOL_DK)
        .rules.filter((entry) => entry.definedBy === 'dk')
        .map((entry) => entry.rule.id)
        .sort(),
    ).toEqual(DK_IDS);
    expect(
      compileRulesets(PEPPOL).rules.filter((entry) => entry.rule.id.startsWith('DK-')),
    ).toEqual([]);
  });

  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: PEPPOL_DK }), expectations)).toEqual([]);
  });

  it('is never run by the default composition, even between Danish parties', () => {
    for (const document of [violating(invoice), violating(creditNote)]) {
      const result = validate(document);

      expect(result.ruleset.ids).toEqual(['en16931', 'peppol']);
      expect(result.issues.filter((issue) => issue.id.startsWith('DK-'))).toEqual([]);
    }
  });

  it('reports every DK rule as fatal, DK-R-003 and DK-R-017 included since 3.0.22', () => {
    const result = validate(
      patch(
        withClassifications(invoice, [['TST', '1']]),
        'accountingCustomerParty.party.partyLegalEntity.companyId',
        {
          value: 'DK87654321',
        },
      ),
      { ruleset: PEPPOL_DK },
    );

    expect(result.warnings.filter((issue) => issue.id.startsWith('DK-'))).toEqual([]);
    expect(
      result.fatal
        .filter((issue) => issue.id === 'DK-R-017' || issue.id === 'DK-R-003')
        .map((issue) => issue.id),
    ).toEqual(['DK-R-017', 'DK-R-003']);
    expect(result.issues.find((issue) => issue.id === 'DK-R-003')).toMatchObject({
      contextPath: ['invoiceLine', 0],
      definedBy: 'dk',
      family: 'national:DK',
      xpath:
        '/ubl:Invoice/cac:InvoiceLine[1]/cac:Item/cac:CommodityClassification[1]/cbc:ItemClassificationCode/@listVersionID',
    });
  });

  /**
   * A document between Danish parties that breaks every DK rule its kind can break: DK-R-002
   * and DK-R-014 (a blank CVR number with another scheme), DK-R-013, DK-R-017, DK-R-003 and
   * DK-R-004, plus DK-R-016 on a credit note and DK-R-005..011 on an invoice.
   *
   * @param document - The Danish document.
   * @returns The violating document.
   */
  function violating<T extends UncheckedDocument>(document: T): T {
    let broken = patch(document, 'accountingSupplierParty.party.partyLegalEntity.companyId', {
      schemeId: '0088',
      value: '',
    });
    broken = patch(
      broken,
      'accountingSupplierParty.party.partyIdentification[0].id.schemeId',
      undefined,
    );
    broken = patch(
      broken,
      'accountingCustomerParty.party.partyLegalEntity.companyId.schemeId',
      '0088',
    );
    broken = withClassifications(broken, [['TST', '1']]);
    broken = patch(broken, 'allowanceCharge', [
      {
        allowanceChargeReason: 'Tax',
        allowanceChargeReasonCode: 'ZZZ',
        amount: { currencyId: 'EUR', value: '1.00' },
        chargeIndicator: 'false',
      },
    ]);
    if (broken.kind === 'CreditNote') {
      return patch(broken, 'legalMonetaryTotal.payableAmount.value', '-1.00');
    }
    return patch(broken, 'paymentMeans', [
      { paymentMeansCode: { value: '30' } },
      { paymentMeansCode: { value: '31' } },
      { paymentMeansCode: { value: '49' } },
      { paymentId: '04#1', paymentMeansCode: { value: '50' } },
      { paymentId: '71#1', paymentMeansCode: { value: '93' } },
    ]);
  }

  const violations: readonly UncheckedDocument[] = [violating(invoice), violating(creditNote)];
  const dkRuleCount =
    compileRulesets(PEPPOL_DK).rules.length - compileRulesets(PEPPOL).rules.length;

  /**
   * The counts of the DK rules alone in a run of `PEPPOL_DK`, by subtracting a run of `PEPPOL`.
   *
   * @param document - The document.
   * @returns How many DK rules were evaluated, skipped by their gate, and skipped (as rules or as
   *   tests) because they cast a value the lexical pre-pass reported.
   */
  function dkCounts(document: UncheckedDocument): {
    evaluated: number;
    rulesSkippedByLexical: number;
    skippedByGate: number;
    testsSkippedByLexical: number;
  } {
    const withDk = validate(document, { ruleset: PEPPOL_DK }).counts;
    const without = validate(document, { ruleset: PEPPOL }).counts;
    return {
      evaluated: withDk.evaluated - without.evaluated,
      rulesSkippedByLexical: withDk.rulesSkippedByLexical - without.rulesSkippedByLexical,
      skippedByGate: withDk.skippedByGate - without.skippedByGate,
      testsSkippedByLexical: withDk.testsSkippedByLexical - without.testsSkippedByLexical,
    };
  }

  it('reports every DK rule on the violating fixtures when both parties are Danish', () => {
    const reported = new Set(
      violations.flatMap((document) =>
        validate(document, { ruleset: PEPPOL_DK }).issues.map((issue) => issue.id),
      ),
    );

    expect([...reported].filter((id) => id.startsWith('DK-')).sort()).toEqual(DK_IDS);
    expect(dkRuleCount).toBe(DK_IDS.length);
  });

  const nonDanishSuppliers: readonly (readonly [
    string,
    (document: UncheckedDocument) => UncheckedDocument,
  ])[] = [
    ['a Swedish supplier', (document) => patch(document, SUPPLIER_COUNTRY, 'SE')],
    [
      'a supplier without an address',
      (document) => patch(document, 'accountingSupplierParty.party.postalAddress', undefined),
    ],
  ];

  it.each(nonDanishSuppliers)(
    'skips every DK rule for %s, even with a Danish customer',
    (_, toNonDanish) => {
      for (const document of violations.map(toNonDanish)) {
        expect(
          document.accountingCustomerParty?.party?.postalAddress?.country?.identificationCode,
        ).toBe('DK');
        expect(
          validate(document, { ruleset: PEPPOL_DK }).issues.filter((issue) =>
            issue.id.startsWith('DK-'),
          ),
        ).toEqual([]);
        expect(dkCounts(document)).toEqual({
          evaluated: 0,
          rulesSkippedByLexical: 0,
          skippedByGate: DK_IDS.length,
          testsSkippedByLexical: 0,
        });
      }
    },
  );
});
