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

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: [pass('PEPPOL-EN16931-R010'), pass('PEPPOL-EN16931-R020')],
    name: 'R010/R020: both parties have an electronic address',
  },
  {
    document: patch(invoice, 'accountingCustomerParty.party.endpointId', undefined),
    expectations: [
      fail('PEPPOL-EN16931-R010', { at: 'accountingCustomerParty.party.endpointId' }),
      pass('PEPPOL-EN16931-R020'),
    ],
    name: 'R010: a buyer without an electronic address',
  },
  {
    document: patch(creditNote, 'accountingSupplierParty.party.endpointId', undefined),
    expectations: [
      pass('PEPPOL-EN16931-R010'),
      fail('PEPPOL-EN16931-R020', { at: 'accountingSupplierParty.party.endpointId' }),
    ],
    name: 'R020: a seller without an electronic address',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.endpointId', { value: '' }),
    expectations: [pass('PEPPOL-EN16931-R020')],
    name: 'R020: an empty electronic address exists',
  },
  {
    document: patch(
      patch(invoice, 'accountingCustomerParty', undefined),
      'accountingSupplierParty',
      {},
    ),
    expectations: [pass('PEPPOL-EN16931-R010'), pass('PEPPOL-EN16931-R020')],
    name: 'R010/R020: no party, no context',
  },
];

describe('Peppol party rules', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: PEPPOL }), expectations)).toEqual([]);
  });
});
