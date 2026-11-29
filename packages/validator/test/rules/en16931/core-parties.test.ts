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
import { EN16931 } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

const invoice = baseInvoice();
const creditNote = baseCreditNote();

const PARTY_IDS = [
  'BR-09',
  'BR-11',
  'BR-17',
  'BR-18',
  'BR-19',
  'BR-20',
  'BR-56',
  'BR-57',
  'BR-62',
  'BR-63',
];

const PAYEE = {
  partyIdentification: { id: { value: 'PAYEE-1' } },
  partyName: { name: 'Payee Ltd' },
};

const TAX_REPRESENTATIVE = {
  partyName: { name: 'Tax Representative AS' },
  partyTaxScheme: { companyId: 'NO999888777MVA', taxScheme: { id: 'VAT' } },
  postalAddress: { country: { identificationCode: 'NO' } },
};

const complete = patch(
  patch(invoice, 'payeeParty', PAYEE),
  'taxRepresentativeParty',
  TAX_REPRESENTATIVE,
);

const cases: readonly Case[] = [
  {
    document: invoice,
    expectations: PARTY_IDS.map((id) => pass(id)),
    name: 'the base invoice passes every party rule',
  },
  {
    document: creditNote,
    expectations: PARTY_IDS.map((id) => pass(id)),
    name: 'the base credit note passes every party rule',
  },
  {
    document: complete,
    expectations: PARTY_IDS.map((id) => pass(id)),
    name: 'a payee and a tax representative with everything they need pass',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.postalAddress.country', {
      identificationCode: '\t',
    }),
    expectations: [
      fail('BR-09', {
        at: 'accountingSupplierParty.party.postalAddress.country.identificationCode',
      }),
    ],
    name: 'BR-09: a blank seller country code',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.postalAddress', undefined),
    expectations: [pass('BR-09')],
    name: 'BR-09: no seller address, so no context',
  },
  {
    document: patch(creditNote, 'accountingCustomerParty.party.postalAddress.country', undefined),
    expectations: [
      fail('BR-11', {
        at: 'accountingCustomerParty.party.postalAddress.country.identificationCode',
      }),
    ],
    name: 'BR-11: no buyer country',
  },
  {
    document: patch(invoice, 'payeeParty', {}),
    expectations: [fail('BR-17', { at: 'payeeParty.partyName.name' })],
    name: 'BR-17: a payee without a name',
  },
  {
    document: patch(invoice, 'payeeParty', { partyName: { name: 'SupplierTradingName Ltd.' } }),
    expectations: [fail('BR-17', { at: 'payeeParty.partyName.name' })],
    name: 'BR-17: a payee named like the seller',
  },
  {
    document: patch(creditNote, 'payeeParty', {
      partyIdentification: { id: { schemeId: '0088', value: '99887766' } },
      partyName: { name: 'Payee Ltd' },
    }),
    expectations: [fail('BR-17', { at: 'payeeParty.partyIdentification.id' })],
    name: 'BR-17: a payee identified like the seller (the scheme is not compared)',
  },
  {
    document: patch(
      patch(invoice, 'payeeParty', {
        partyIdentification: { id: { value: '99887766' } },
        partyName: { name: 'Payee Ltd' },
      }),
      'accountingSupplierParty.party.partyIdentification',
      undefined,
    ),
    expectations: [pass('BR-17')],
    name: 'BR-17: a seller without identifiers cannot share one with the payee',
  },
  {
    document: patch(
      patch(invoice, 'payeeParty', { partyName: { name: '' } }),
      'accountingSupplierParty',
      undefined,
    ),
    expectations: [pass('BR-17')],
    name: 'BR-17: an empty payee name exists, and there is no seller to compare with',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.partyName.name', ' '),
    expectations: [fail('BR-18', { at: 'taxRepresentativeParty.partyName.name' })],
    name: 'BR-18: a blank tax representative name',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.postalAddress', undefined),
    expectations: [fail('BR-19', { at: 'taxRepresentativeParty.postalAddress' }), pass('BR-20')],
    name: 'BR-19: no tax representative address',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.postalAddress', { cityName: 'Oslo' }),
    expectations: [
      pass('BR-19'),
      fail('BR-20', { at: 'taxRepresentativeParty.postalAddress.country.identificationCode' }),
    ],
    name: 'BR-20: no tax representative country',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.partyTaxScheme.taxScheme.id', 'GST'),
    expectations: [fail('BR-56', { at: 'taxRepresentativeParty.partyTaxScheme.companyId' })],
    name: 'BR-56: a tax representative identifier outside the VAT scheme',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.partyTaxScheme.taxScheme.id', '\nvat '),
    expectations: [pass('BR-56')],
    name: 'BR-56: the tax scheme is compared normalized and upper-cased',
  },
  {
    document: patch(complete, 'taxRepresentativeParty.partyTaxScheme.companyId', undefined),
    expectations: [fail('BR-56', { at: 'taxRepresentativeParty.partyTaxScheme.companyId' })],
    name: 'BR-56: no tax representative VAT identifier',
  },
  {
    document: patch(invoice, 'delivery.deliveryLocation.address.country', undefined),
    expectations: [
      fail('BR-57', { at: 'delivery.deliveryLocation.address.country.identificationCode' }),
    ],
    name: 'BR-57: a deliver-to address without a country',
  },
  {
    document: patch(creditNote, 'delivery.deliveryLocation.address.country.identificationCode', ''),
    expectations: [pass('BR-57')],
    name: 'BR-57: an empty deliver-to country code still exists',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.endpointId.schemeId', undefined),
    expectations: [
      fail('BR-62', { at: 'accountingSupplierParty.party.endpointId.schemeId' }),
      pass('BR-63'),
    ],
    name: 'BR-62: a seller electronic address without a scheme',
  },
  {
    document: patch(invoice, 'accountingSupplierParty.party.endpointId', undefined),
    expectations: [pass('BR-62')],
    name: 'BR-62: no seller electronic address, so no context',
  },
  {
    document: patch(creditNote, 'accountingCustomerParty.party.endpointId', { value: 'FR23342' }),
    expectations: [
      fail('BR-63', { at: 'accountingCustomerParty.party.endpointId.schemeId' }),
      pass('BR-62'),
    ],
    name: 'BR-63: a buyer electronic address without a scheme',
  },
  {
    document: patch(invoice, 'accountingCustomerParty', undefined),
    expectations: [pass('BR-11'), pass('BR-63')],
    name: 'BR-11, BR-63: no buyer, so no context',
  },
];

describe('EN 16931 core rules: parties', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: EN16931 }), expectations)).toEqual([]);
  });
});
