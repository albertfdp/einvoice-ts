import type { UncheckedDocument } from '@einvoice-ts/core';

import { parse } from '@einvoice-ts/parser';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { readSpecFile } from '../../../../../scripts/lib/spec-files.ts';
import { SPEC_CODE_LISTS } from '../../../src/generated/codelists.generated.ts';
import { validate } from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';

const specIndex = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../../../src/generated/spec-index.generated.json', import.meta.url)),
    'utf8',
  ),
) as Record<string, { readonly test: string }>;

/**
 * Applies several patches in turn.
 *
 * @param document - The document; not mutated.
 * @param entries - `[path, value]` pairs; `undefined` deletes.
 * @returns The patched copy.
 */
function patched<T extends UncheckedDocument>(
  document: T,
  entries: readonly (readonly [string, unknown])[],
): T {
  return entries.reduce((doc, [path, value]) => patch(doc, path, value), document);
}

/**
 * The mismatches between what the rules did with a document and what they should have done.
 *
 * @param document - The document.
 * @param expectations - What the rules should do.
 * @returns The mismatches; empty when every expectation holds.
 */
function judge(document: UncheckedDocument, expectations: readonly Expectation[]): string[] {
  return mismatches(validate(document), expectations);
}

/**
 * How many times a rule reported on a document.
 *
 * @param document - The document.
 * @param id - The rule id.
 * @returns The count.
 */
function count(document: UncheckedDocument, id: string): number {
  return validate(document).issues.filter((issue) => issue.id === id).length;
}

describe('BR-CL rules', () => {
  it('check against Sets that are the Schematron literals, token for token', () => {
    const lists = Object.entries(SPEC_CODE_LISTS).filter(([id]) => /^BR-C[LO]-/.test(id));

    const differing = lists
      .filter(([id, codes]) => {
        const test = specIndex[id.replace(/^(BR-CL-01)-\d$/, '$1')]!.test;
        const literal =
          id === 'BR-CL-24'
            ? `'${[...codes].join("' or @mimeCode = '")}'`
            : `' ${[...codes].join(' ')} '`;
        return !test.includes(literal);
      })
      .map(([id]) => id);

    expect(lists).toHaveLength(25);
    expect(differing).toEqual([]);
  });

  it('pass on the official base examples', () => {
    const expectations = [
      pass('BR-CL-01'),
      pass('BR-CL-03'),
      pass('BR-CL-04'),
      pass('BR-CL-05'),
      pass('BR-CL-06'),
      pass('BR-CL-07'),
      pass('BR-CL-08'),
      pass('BR-CL-10'),
      pass('BR-CL-11'),
      pass('BR-CL-13'),
      pass('BR-CL-14'),
      pass('BR-CL-15'),
      pass('BR-CL-16'),
      pass('BR-CL-17'),
      pass('BR-CL-18'),
      pass('BR-CL-19'),
      pass('BR-CL-20'),
      pass('BR-CL-21'),
      pass('BR-CL-22'),
      pass('BR-CL-23'),
      pass('BR-CL-24'),
      pass('BR-CL-25'),
      pass('BR-CL-26'),
    ];

    expect(judge(baseInvoice(), expectations)).toEqual([]);
    expect(judge(baseCreditNote(), expectations)).toEqual([]);
  });

  it('BR-CL-01: the type code list depends on the document', () => {
    expect(
      judge(patch(baseInvoice(), 'invoiceTypeCode', '999'), [
        fail('BR-CL-01', { at: 'invoiceTypeCode' }),
      ]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), 'invoiceTypeCode', ' 81 '), [pass('BR-CL-01')])).toEqual([]);
    expect(judge(patch(baseInvoice(), 'invoiceTypeCode', '380 381'), [fail('BR-CL-01')])).toEqual(
      [],
    );
    expect(judge(patch(baseInvoice(), 'invoiceTypeCode', undefined), [pass('BR-CL-01')])).toEqual(
      [],
    );
    expect(
      judge(patch(baseCreditNote(), 'creditNoteTypeCode', '380'), [
        fail('BR-CL-01', { at: 'creditNoteTypeCode' }),
      ]),
    ).toEqual([]);
    expect(judge(patch(baseCreditNote(), 'creditNoteTypeCode', '83'), [pass('BR-CL-01')])).toEqual(
      [],
    );
  });

  it('BR-CL-03: every amount has a currencyID from ISO 4217 as the CEN file lists it', () => {
    const pa = 'legalMonetaryTotal.payableAmount';

    expect(
      judge(patch(baseInvoice(), `${pa}.currencyId`, 'XXY'), [
        fail('BR-CL-03', { at: `${pa}.currencyId` }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), `${pa}.currencyId`, undefined), [
        fail('BR-CL-03', { at: `${pa}.currencyId` }),
      ]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), `${pa}.currencyId`, ' EUR '), [pass('BR-CL-03')])).toEqual(
      [],
    );
    expect(judge(patch(baseInvoice(), `${pa}.currencyId`, 'CNH'), [pass('BR-CL-03')])).toEqual([]);
    expect(judge(patch(baseInvoice(), `${pa}.currencyId`, 'XCG'), [pass('BR-CL-03')])).toEqual([]);
    expect(judge(patch(baseInvoice(), `${pa}.currencyId`, 'ANG'), [fail('BR-CL-03')])).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].price.priceAmount.currencyId', 'ABC'), [
        fail('BR-CL-03', { at: 'invoiceLine[0].price.priceAmount.currencyId' }),
      ]),
    ).toEqual([]);
    expect(
      count(
        patched(baseInvoice(), [
          ['taxTotal[0].taxAmount.currencyId', 'X'],
          ['taxTotal[0].taxSubtotal[0].taxAmount.currencyId', 'X'],
          ['taxTotal[0].taxSubtotal[0].taxableAmount.currencyId', 'X'],
          [
            'invoiceLine[1].price.allowanceCharge',
            { amount: { value: '1' }, baseAmount: { value: '2' } },
          ],
        ]),
        'BR-CL-03',
      ),
    ).toBe(5);
  });

  it('BR-CL-04/05: document and tax currency codes', () => {
    expect(
      judge(patch(baseInvoice(), 'documentCurrencyCode', 'EURO'), [
        fail('BR-CL-04', { at: 'documentCurrencyCode' }),
      ]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), 'documentCurrencyCode', 'eur'), [fail('BR-CL-04')])).toEqual(
      [],
    );
    expect(judge(patch(baseInvoice(), 'taxCurrencyCode', 'SEK'), [pass('BR-CL-05')])).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxCurrencyCode', 'XYZ'), [
        fail('BR-CL-05', { at: 'taxCurrencyCode' }),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-06: invoice period description code', () => {
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod.descriptionCode', '35'), [pass('BR-CL-06')]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod.descriptionCode', '1'), [
        fail('BR-CL-06', { at: 'invoicePeriod.descriptionCode' }),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-07: object identifier scheme, only for document type 130 with a schemeID', () => {
    const reference = (schemeId: string | undefined, documentTypeCode = '130') => ({
      documentTypeCode,
      id: { value: 'X', ...(schemeId === undefined ? {} : { schemeId }) },
    });

    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', reference('ZZZ')), [
        pass('BR-CL-07'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', reference('BAD')), [
        fail('BR-CL-07', { at: 'additionalDocumentReference[0].id.schemeId' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', reference('BAD', '916')), [
        pass('BR-CL-07'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', reference('BAD', ' 130')), [
        pass('BR-CL-07'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', reference(undefined)), [
        pass('BR-CL-07'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'additionalDocumentReference[0]', { documentTypeCode: '130' }), [
        pass('BR-CL-07'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[1].documentReference', reference('BAD')), [
        fail('BR-CL-07', { at: 'invoiceLine[1].documentReference.id.schemeId' }),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-08: a #code# prefix in the note must be a UNTDID 4451 code, matched as a substring', () => {
    const note = (...texts: string[]) => patch(baseInvoice(), 'note', texts);

    expect(judge(note('#AAA#text'), [pass('BR-CL-08')])).toEqual([]);
    expect(judge(note('#XYZ#text'), [fail('BR-CL-08', { at: 'note[0]' })])).toEqual([]);
    expect(judge(note('#AAA#text', '#XYZ#text'), [fail('BR-CL-08', { at: 'note[1]' })])).toEqual(
      [],
    );
    expect(judge(note('no subject code'), [pass('BR-CL-08')])).toEqual([]);
    expect(judge(note('#AB#text'), [pass('BR-CL-08')])).toEqual([]);
    expect(judge(note('#ABCD#text'), [pass('BR-CL-08')])).toEqual([]);
    expect(judge(note('#XYZ'), [pass('BR-CL-08')])).toEqual([]);
    expect(judge(note('text #XYZ# more'), [fail('BR-CL-08')])).toEqual([]);
    // contains() on the list string, not a token match: 'A A' occurs in ' AAA AAB '.
    expect(judge(note('#A A#'), [pass('BR-CL-08')])).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'note', ['#QQQ#']), [fail('BR-CL-08', { at: 'note[0]' })]),
    ).toEqual([]);
  });

  it('BR-CL-10: party identifier schemes; SEPA only for the seller and the payee', () => {
    const customer = 'accountingCustomerParty.party.partyIdentification.id.schemeId';

    expect(
      judge(patch(baseInvoice(), customer, '9999'), [fail('BR-CL-10', { at: customer })]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), customer, 'SEPA'), [fail('BR-CL-10', { at: customer })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), customer, ' 0088 '), [pass('BR-CL-10')])).toEqual([]);
    expect(
      judge(
        patch(
          baseInvoice(),
          'accountingSupplierParty.party.partyIdentification[0].id.schemeId',
          ' SEPA',
        ),
        [pass('BR-CL-10')],
      ),
    ).toEqual([]);
    expect(
      judge(
        patch(baseInvoice(), 'payeeParty.partyIdentification.id', { schemeId: 'SEPA', value: 'X' }),
        [pass('BR-CL-10')],
      ),
    ).toEqual([]);
    expect(
      judge(
        patch(baseInvoice(), 'payeeParty.partyIdentification.id', { schemeId: 'SEPB', value: 'X' }),
        [fail('BR-CL-10', { at: 'payeeParty.partyIdentification.id.schemeId' })],
      ),
    ).toEqual([]);
  });

  it('BR-CL-11: legal registration identifier schemes', () => {
    const customer = 'accountingCustomerParty.party.partyLegalEntity.companyId.schemeId';

    expect(
      judge(patch(baseInvoice(), customer, '9999'), [fail('BR-CL-11', { at: customer })]),
    ).toEqual([]);
    expect(
      judge(
        patch(
          baseInvoice(),
          'accountingSupplierParty.party.partyLegalEntity.companyId.schemeId',
          '0007',
        ),
        [pass('BR-CL-11')],
      ),
    ).toEqual([]);
    expect(
      judge(
        patch(baseInvoice(), 'payeeParty.partyLegalEntity.companyId', {
          schemeId: 'X',
          value: '1',
        }),
        [fail('BR-CL-11', { at: 'payeeParty.partyLegalEntity.companyId.schemeId' })],
      ),
    ).toEqual([]);
  });

  it('BR-CL-13: item classification list identifiers', () => {
    const listId = 'invoiceLine[0].item.commodityClassification[0].itemClassificationCode.listId';

    expect(judge(patch(baseInvoice(), listId, 'XX'), [fail('BR-CL-13', { at: listId })])).toEqual(
      [],
    );
    expect(judge(patch(baseInvoice(), listId, 'STI'), [pass('BR-CL-13')])).toEqual([]);
  });

  it('BR-CL-14: every address country code, one issue each', () => {
    const supplier = 'accountingSupplierParty.party.postalAddress.country.identificationCode';
    const document = patched(baseInvoice(), [
      [supplier, 'UK'],
      ['accountingCustomerParty.party.postalAddress.country.identificationCode', 'se'],
      ['taxRepresentativeParty.postalAddress.country.identificationCode', 'XX'],
      ['delivery.deliveryLocation.address.country.identificationCode', 'EL'],
    ]);

    expect(
      judge(document, [
        fail('BR-CL-14', { at: supplier }),
        fail('BR-CL-14', {
          at: 'accountingCustomerParty.party.postalAddress.country.identificationCode',
        }),
        fail('BR-CL-14', { at: 'taxRepresentativeParty.postalAddress.country.identificationCode' }),
        fail('BR-CL-14', { at: 'delivery.deliveryLocation.address.country.identificationCode' }),
      ]),
    ).toEqual([]);
    expect(count(document, 'BR-CL-14')).toBe(4);
    expect(judge(patch(baseInvoice(), supplier, '1A'), [pass('BR-CL-14')])).toEqual([]);
  });

  it('BR-CL-14: a country code inside an element the Peppol syntax forbids, at its XPath', () => {
    const companyId = '<cbc:CompanyID>GB983294</cbc:CompanyID>';
    const address =
      '/ubl:Invoice/cac:AccountingSupplierParty/cac:Party/cac:PartyLegalEntity/cac:RegistrationAddress';
    const parsed = (code: string) =>
      parse(
        readSpecFile('peppol-bis', 'rules/examples/base-example.xml').replace(
          companyId,
          `${companyId}<cac:RegistrationAddress><cac:Country><cbc:IdentificationCode>${code}</cbc:IdentificationCode></cac:Country></cac:RegistrationAddress>`,
        ),
      );
    const reported = (code: string) => {
      const { diagnostics, document, dropped } = parsed(code);
      return validate(document, { diagnostics, dropped }).issues.filter(
        (issue) => issue.id === 'BR-CL-14',
      );
    };

    expect(reported('XX')).toMatchObject([
      {
        contextXPath: `${address}/cac:Country/cbc:IdentificationCode`,
        path: ['accountingSupplierParty', 'party', 'partyLegalEntity'],
        severity: 'fatal',
        xpath: `${address}/cac:Country/cbc:IdentificationCode`,
      },
    ]);
    expect(reported('GB')).toEqual([]);
    expect(count(parsed('XX').document, 'BR-CL-14')).toBe(0);
  });

  it('BR-CL-15: item country of origin', () => {
    const origin = 'invoiceLine[1].item.originCountry.identificationCode';

    expect(judge(patch(baseInvoice(), origin, 'XX'), [fail('BR-CL-15', { at: origin })])).toEqual(
      [],
    );
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[1].item.originCountry', {}), [pass('BR-CL-15')]),
    ).toEqual([]);
  });

  it('BR-CL-16: payment means codes', () => {
    const code = 'paymentMeans[0].paymentMeansCode';

    expect(
      judge(patch(baseInvoice(), `${code}.value`, '99'), [fail('BR-CL-16', { at: code })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), `${code}.value`, 'ZZZ'), [pass('BR-CL-16')])).toEqual([]);
    expect(
      judge(patch(baseInvoice(), code, { name: 'x' }), [fail('BR-CL-16', { at: code })]),
    ).toEqual([]);
  });

  it('BR-CL-17/18: VAT category codes of tax categories and classified tax categories', () => {
    expect(
      judge(
        patched(baseInvoice(), [
          ['allowanceCharge[0].taxCategory.id', 'Q'],
          ['taxTotal[0].taxSubtotal[0].taxCategory.id', 's'],
          ['invoiceLine[0].item.classifiedTaxCategory.id', 'AA'],
        ]),
        [
          fail('BR-CL-17', { at: 'allowanceCharge[0].taxCategory.id' }),
          fail('BR-CL-17', { at: 'taxTotal[0].taxSubtotal[0].taxCategory.id' }),
          fail('BR-CL-18', { at: 'invoiceLine[0].item.classifiedTaxCategory.id' }),
        ],
      ),
    ).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'creditNoteLine[1].item.classifiedTaxCategory.id', ' Z '), [
        pass('BR-CL-18'),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-19/20: allowance and charge reason codes, at document and line level', () => {
    const document = patched(baseInvoice(), [
      ['allowanceCharge[0].allowanceChargeReasonCode', '95'],
      ['allowanceCharge[1]', { allowanceChargeReasonCode: 'ZZZ', chargeIndicator: 'false' }],
      [
        'invoiceLine[0].allowanceCharge[0]',
        { allowanceChargeReasonCode: 'X', chargeIndicator: '0' },
      ],
      [
        'invoiceLine[0].allowanceCharge[1]',
        { allowanceChargeReasonCode: 'XX', chargeIndicator: 'true' },
      ],
    ]);

    expect(
      judge(document, [
        fail('BR-CL-19', { at: 'allowanceCharge[1].allowanceChargeReasonCode' }),
        fail('BR-CL-19', { at: 'invoiceLine[0].allowanceCharge[0].allowanceChargeReasonCode' }),
        fail('BR-CL-20', { at: 'allowanceCharge[0].allowanceChargeReasonCode' }),
        fail('BR-CL-20', { at: 'invoiceLine[0].allowanceCharge[1].allowanceChargeReasonCode' }),
      ]),
    ).toEqual([]);
    expect(
      judge(
        patched(document, [
          ['allowanceCharge[0].allowanceChargeReasonCode', 'FC'],
          ['allowanceCharge[1].allowanceChargeReasonCode', '95'],
          ['invoiceLine[0].allowanceCharge[0].allowanceChargeReasonCode', '100'],
          ['invoiceLine[0].allowanceCharge[1].allowanceChargeReasonCode', 'ABL'],
        ]),
        [pass('BR-CL-19'), pass('BR-CL-20')],
      ),
    ).toEqual([]);
  });

  it('BR-CL-21: standard item identifier schemes', () => {
    const schemeId = 'invoiceLine[0].item.standardItemIdentification.id.schemeId';

    expect(
      judge(patch(baseInvoice(), schemeId, '9999'), [fail('BR-CL-21', { at: schemeId })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), schemeId, undefined), [pass('BR-CL-21')])).toEqual([]);
  });

  it('BR-CL-22: VAT exemption reason codes, upper-cased', () => {
    const code = 'taxTotal[0].taxSubtotal[0].taxCategory.taxExemptionReasonCode';

    expect(judge(patch(baseInvoice(), code, 'vatex-eu-79-c'), [pass('BR-CL-22')])).toEqual([]);
    expect(judge(patch(baseInvoice(), code, ' VATEX-EU-G '), [pass('BR-CL-22')])).toEqual([]);
    expect(
      judge(patch(baseInvoice(), code, 'VATEX-EU-XX'), [fail('BR-CL-22', { at: code })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), code, 'VATEX-EU-G VATEX-EU-O'), [fail('BR-CL-22')])).toEqual(
      [],
    );
  });

  it('BR-CL-23: unit codes of invoiced, credited and base quantities', () => {
    expect(
      judge(
        patched(baseInvoice(), [
          ['invoiceLine[0].invoicedQuantity.unitCode', 'BAD'],
          ['invoiceLine[1].price.baseQuantity', { unitCode: 'BAD', value: '1' }],
        ]),
        [
          fail('BR-CL-23', { at: 'invoiceLine[0].invoicedQuantity.unitCode' }),
          fail('BR-CL-23', { at: 'invoiceLine[1].price.baseQuantity.unitCode' }),
        ],
      ),
    ).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'creditNoteLine[0].creditedQuantity.unitCode', 'BAD'), [
        fail('BR-CL-23', { at: 'creditNoteLine[0].creditedQuantity.unitCode' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[1].price.baseQuantity', { value: '1' }), [
        pass('BR-CL-23'),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-24: attachment MIME codes, compared without normalization', () => {
    const attachment = 'additionalDocumentReference[0].attachment.embeddedDocumentBinaryObject';
    const withMime = (mimeCode: string) =>
      patched(baseInvoice(), [
        ['additionalDocumentReference[0].id', { value: 'A' }],
        [attachment, { filename: 'a', mimeCode, value: 'aGk=' }],
      ]);

    expect(judge(withMime('image/png'), [pass('BR-CL-24')])).toEqual([]);
    expect(
      judge(withMime('image/gif'), [fail('BR-CL-24', { at: `${attachment}.mimeCode` })]),
    ).toEqual([]);
    expect(judge(withMime(' image/png'), [fail('BR-CL-24')])).toEqual([]);
  });

  it('BR-CL-25: endpoint identifier schemes, as the CEN file lists them', () => {
    const schemeId = 'accountingSupplierParty.party.endpointId.schemeId';

    expect(
      judge(patch(baseInvoice(), schemeId, '0000'), [fail('BR-CL-25', { at: schemeId })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), schemeId, 'AN'), [pass('BR-CL-25')])).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'accountingCustomerParty.party.endpointId.schemeId', 'EM '), [
        pass('BR-CL-25'),
      ]),
    ).toEqual([]);
  });

  it('BR-CL-26: delivery location identifier schemes', () => {
    const schemeId = 'delivery.deliveryLocation.id.schemeId';

    expect(
      judge(patch(baseInvoice(), schemeId, 'SEPA'), [fail('BR-CL-26', { at: schemeId })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), schemeId, '0060'), [pass('BR-CL-26')])).toEqual([]);
  });
});
