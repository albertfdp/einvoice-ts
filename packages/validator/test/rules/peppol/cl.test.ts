import type { UncheckedDocument } from '@einvoice-ts/core';

import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { PEPPOL } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const eur = (value: string) => ({ currencyId: 'EUR', value });

/**
 * The base invoice with one supporting document carrying an attachment.
 *
 * @param attachment - The binary object's fields.
 * @returns The invoice.
 */
const withAttachment = (attachment: Readonly<Record<string, unknown>>): UncheckedDocument =>
  patch(invoice, 'additionalDocumentReference', [
    {
      attachment: {
        embeddedDocumentBinaryObject: { filename: 'a.pdf', value: 'aGk=', ...attachment },
      },
      id: { value: 'ATT-1' },
    },
  ]);

const ATTACHMENT = 'additionalDocumentReference[0].attachment.embeddedDocumentBinaryObject';

const cl001: readonly Case[] = [
  {
    document: withAttachment({ mimeCode: 'application/pdf' }),
    expectations: [pass('PEPPOL-EN16931-CL001')],
    name: 'CL001: a PDF attachment',
  },
  {
    document: withAttachment({ mimeCode: 'image/gif' }),
    expectations: [fail('PEPPOL-EN16931-CL001', { at: `${ATTACHMENT}.mimeCode` })],
    name: 'CL001: a MIME code outside the subset',
  },
  {
    document: withAttachment({ mimeCode: ' application/pdf' }),
    expectations: [fail('PEPPOL-EN16931-CL001', { at: `${ATTACHMENT}.mimeCode` })],
    name: 'CL001: the MIME code is compared exactly',
  },
  {
    document: withAttachment({}),
    expectations: [pass('PEPPOL-EN16931-CL001')],
    name: 'CL001: no MIME code, no context',
  },
];

const cl002cl003: readonly Case[] = [
  {
    document: patch(invoice, 'allowanceCharge[0].allowanceChargeReasonCode', 'ABK'),
    expectations: [pass('PEPPOL-EN16931-CL003'), pass('PEPPOL-EN16931-CL002')],
    name: 'CL003: a charge reason code',
  },
  {
    document: patch(invoice, 'allowanceCharge[0].allowanceChargeReasonCode', '95'),
    expectations: [
      fail('PEPPOL-EN16931-CL003', { at: 'allowanceCharge[0].allowanceChargeReasonCode' }),
      pass('PEPPOL-EN16931-CL002'),
    ],
    name: 'CL003: an allowance reason code on a charge',
  },
  {
    document: patch(
      patch(creditNote, 'allowanceCharge[0].chargeIndicator', 'false'),
      'allowanceCharge[0].allowanceChargeReasonCode',
      ' 95\n',
    ),
    expectations: [pass('PEPPOL-EN16931-CL002')],
    name: 'CL002: an allowance reason code, normalized',
  },
  {
    document: patch(
      patch(invoice, 'allowanceCharge[0].chargeIndicator', 'false'),
      'allowanceCharge[0].allowanceChargeReasonCode',
      'ABK',
    ),
    expectations: [
      fail('PEPPOL-EN16931-CL002', { at: 'allowanceCharge[0].allowanceChargeReasonCode' }),
      pass('PEPPOL-EN16931-CL003'),
    ],
    name: 'CL002: a charge reason code on an allowance',
  },
  {
    document: patch(invoice, 'invoiceLine[1].allowanceCharge', [
      { allowanceChargeReasonCode: 'ZZZ', amount: eur('1'), chargeIndicator: 'false' },
      { allowanceChargeReasonCode: '95', amount: eur('1'), chargeIndicator: 'true' },
    ]),
    expectations: [
      fail('PEPPOL-EN16931-CL002', {
        at: 'invoiceLine[1].allowanceCharge[0].allowanceChargeReasonCode',
      }),
      fail('PEPPOL-EN16931-CL003', {
        at: 'invoiceLine[1].allowanceCharge[1].allowanceChargeReasonCode',
      }),
    ],
    name: 'CL002/CL003: line allowances and charges',
  },
  {
    document: patch(
      patch(invoice, 'allowanceCharge[0].chargeIndicator', ' true'),
      'allowanceCharge[0].allowanceChargeReasonCode',
      'none',
    ),
    expectations: [pass('PEPPOL-EN16931-CL002'), pass('PEPPOL-EN16931-CL003')],
    name: 'CL002/CL003: the indicator of the context is compared exactly',
  },
];

const cl006: readonly Case[] = [
  {
    document: patch(invoice, 'invoicePeriod', { descriptionCode: '35' }),
    expectations: [pass('PEPPOL-EN16931-CL006')],
    name: 'CL006: a delivery period code',
  },
  {
    document: patch(creditNote, 'invoicePeriod', { descriptionCode: '1' }),
    expectations: [fail('PEPPOL-EN16931-CL006', { at: 'invoicePeriod.descriptionCode' })],
    name: 'CL006: a code outside UNCL 2005 subset',
  },
];

const cl007: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-CL007')],
    name: 'CL007: euros',
  },
  {
    document: patch(invoice, 'legalMonetaryTotal.payableAmount.currencyId', 'ZZZ'),
    expectations: [
      fail('PEPPOL-EN16931-CL007', { at: 'legalMonetaryTotal.payableAmount.currencyId' }),
    ],
    name: 'CL007: an unknown currency',
  },
  {
    document: patch(creditNote, 'taxTotal[0].taxSubtotal[0].taxableAmount.currencyId', 'eur'),
    expectations: [
      fail('PEPPOL-EN16931-CL007', { at: 'taxTotal[0].taxSubtotal[0].taxableAmount.currencyId' }),
    ],
    name: 'CL007: the code is compared exactly',
  },
  {
    document: patch(invoice, 'invoiceLine[1].price.priceAmount.currencyId', undefined),
    expectations: [
      fail('PEPPOL-EN16931-CL007', { at: 'invoiceLine[1].price.priceAmount.currencyId' }),
    ],
    name: 'CL007: an amount without a currency',
  },
];

const cl008: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-CL008')],
    name: 'CL008: known schemes',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.endpointId.schemeId', '9999'),
    expectations: [
      fail('PEPPOL-EN16931-CL008', { at: 'accountingSupplierParty.party.endpointId.schemeId' }),
    ],
    name: 'CL008: an unknown scheme',
  },
  {
    document: patch(creditNote, 'accountingCustomerParty.party.endpointId', { value: 'FR23342' }),
    expectations: [pass('PEPPOL-EN16931-CL008')],
    name: 'CL008: no scheme, no context',
  },
];

describe('Peppol code list rules', () => {
  it.each([...cl001, ...cl002cl003, ...cl006, ...cl007, ...cl008])(
    '$name',
    ({ document, expectations }) => {
      expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
    },
  );
});
