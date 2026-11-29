import type { UncheckedDocument } from '@einvoice-ts/core';

import { Decimal } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import {
  createDocumentView,
  createRuleContext,
  validate,
  XSD_LEXICAL_ID,
} from '../../../src/index.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';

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

const eur = (value: string) => ({ currencyId: 'EUR', value });

describe('BR-CO rules', () => {
  it('pass on the official base examples', () => {
    const expectations = [
      pass('BR-CO-03'),
      pass('BR-CO-04'),
      pass('BR-CO-05'),
      pass('BR-CO-06'),
      pass('BR-CO-07'),
      pass('BR-CO-08'),
      pass('BR-CO-09'),
      pass('BR-CO-10'),
      pass('BR-CO-11'),
      pass('BR-CO-12'),
      pass('BR-CO-13'),
      pass('BR-CO-14'),
      pass('BR-CO-15'),
      pass('BR-CO-16'),
      pass('BR-CO-17'),
      pass('BR-CO-18'),
      pass('BR-CO-19'),
      pass('BR-CO-20'),
      pass('BR-CO-21'),
      pass('BR-CO-22'),
      pass('BR-CO-23'),
      pass('BR-CO-24'),
      pass('BR-CO-25'),
      pass('BR-CO-26'),
    ];

    expect(judge(baseInvoice(), expectations)).toEqual([]);
    expect(judge(baseCreditNote(), expectations)).toEqual([]);
  });

  it('round the way XPath round() does: halves towards positive infinity', () => {
    const ctx = createRuleContext(createDocumentView(baseInvoice()));

    expect(ctx.round2(Decimal.from('0.025')).toString()).toBe('0.03');
    expect(ctx.round2(Decimal.from('-0.025')).toString()).toBe('-0.02');
    expect(ctx.round2(Decimal.from('-0.026')).toString()).toBe('-0.03');
    expect(Decimal.from('-2.5').round().toString()).toBe('-2');
    expect(Decimal.from('2.5').round().toString()).toBe('3');
  });

  it('BR-CO-03: tax point date and invoice period description code are exclusive', () => {
    const both = patched(baseInvoice(), [
      ['taxPointDate', '2017-11-01'],
      ['invoicePeriod.descriptionCode', '3'],
    ]);

    expect(judge(both, [fail('BR-CO-03', { at: 'taxPointDate' })])).toEqual([]);
    expect(judge(patch(baseInvoice(), 'taxPointDate', '2017-11-01'), [pass('BR-CO-03')])).toEqual(
      [],
    );
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod.descriptionCode', '3'), [pass('BR-CO-03')]),
    ).toEqual([]);
    expect(
      judge(patch(both, 'taxPointDate', ''), [fail('BR-CO-03', { at: 'taxPointDate' })]),
    ).toEqual([]);
  });

  it('BR-CO-04: every line has a VAT category code', () => {
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].item.classifiedTaxCategory.taxScheme.id', 'GST'), [
        fail('BR-CO-04', { at: 'invoiceLine[0].item.classifiedTaxCategory' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[1].item.classifiedTaxCategory.id', undefined), [
        fail('BR-CO-04', { at: 'invoiceLine[1].item.classifiedTaxCategory' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].item', undefined), [
        fail('BR-CO-04', { at: 'invoiceLine[0].item.classifiedTaxCategory' }),
      ]),
    ).toEqual([]);
    expect(
      judge(
        patch(
          baseCreditNote(),
          'creditNoteLine[0].item.classifiedTaxCategory.taxScheme.id',
          ' vat ',
        ),
        [pass('BR-CO-04')],
      ),
    ).toEqual([]);
  });

  it('BR-CO-05..08: allowances and charges at both levels always pass (test is true())', () => {
    const document = patched(baseInvoice(), [
      ['allowanceCharge[1]', { amount: eur('1'), chargeIndicator: 'false' }],
      ['invoiceLine[0].allowanceCharge[0]', { amount: eur('1'), chargeIndicator: '0' }],
      ['invoiceLine[0].allowanceCharge[1]', { amount: eur('1'), chargeIndicator: '1' }],
    ]);

    expect(
      judge(document, [pass('BR-CO-05'), pass('BR-CO-06'), pass('BR-CO-07'), pass('BR-CO-08')]),
    ).toEqual([]);
  });

  it('BR-CO-09: VAT identifiers start with a country prefix, compared as a substring', () => {
    const supplier = 'accountingSupplierParty.party.partyTaxScheme[0]';

    expect(
      judge(patch(baseInvoice(), `${supplier}.companyId`, 'XX123'), [
        fail('BR-CO-09', { at: `${supplier}.companyId` }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'accountingCustomerParty.party.partyTaxScheme.companyId', 'QQ1'), [
        fail('BR-CO-09', { at: 'accountingCustomerParty.party.partyTaxScheme.companyId' }),
      ]),
    ).toEqual([]);
    expect(
      judge(
        patch(baseInvoice(), 'taxRepresentativeParty.partyTaxScheme', {
          companyId: 'QQ1',
          taxScheme: { id: 'VAT' },
        }),
        [fail('BR-CO-09', { at: 'taxRepresentativeParty.partyTaxScheme.companyId' })],
      ),
    ).toEqual([]);
    // EL (Greece) is in the rule's list although it is not an ISO 3166 code.
    expect(
      judge(patch(baseInvoice(), `${supplier}.companyId`, 'EL123'), [pass('BR-CO-09')]),
    ).toEqual([]);
    // contains() with a partial token: 'G' is found inside ' GA '.
    expect(judge(patch(baseInvoice(), `${supplier}.companyId`, 'G'), [pass('BR-CO-09')])).toEqual(
      [],
    );
    // substring() of an absent identifier is '', which every string contains.
    expect(
      judge(patch(baseInvoice(), `${supplier}.companyId`, undefined), [pass('BR-CO-09')]),
    ).toEqual([]);
    // Only VAT schemes (normalize-space(upper-case())) are in context.
    expect(
      judge(
        patched(baseInvoice(), [
          [`${supplier}.companyId`, 'XX123'],
          [`${supplier}.taxScheme.id`, 'FC'],
        ]),
        [pass('BR-CO-09')],
      ),
    ).toEqual([]);
    expect(
      judge(
        patched(baseInvoice(), [
          [`${supplier}.companyId`, 'XX123'],
          [`${supplier}.taxScheme.id`, ' vat'],
        ]),
        [fail('BR-CO-09', { at: `${supplier}.companyId` })],
      ),
    ).toEqual([]);
  });

  it('BR-CO-10: sum of line net amounts, rounded to two decimals, equals BT-106 exactly', () => {
    const lea = 'legalMonetaryTotal.lineExtensionAmount';

    expect(
      judge(patch(baseInvoice(), `${lea}.value`, '1300.01'), [fail('BR-CO-10', { at: lea })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), lea, undefined), [fail('BR-CO-10', { at: lea })])).toEqual(
      [],
    );
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].lineExtensionAmount.value', '2800.004'), [
        pass('BR-CO-10'),
      ]),
    ).toEqual([]);

    const half = patch(baseInvoice(), 'invoiceLine[0].lineExtensionAmount.value', '2800.005');
    expect(judge(patch(half, `${lea}.value`, '1300.01'), [pass('BR-CO-10')])).toEqual([]);
    expect(judge(half, [fail('BR-CO-10')])).toEqual([]);

    const negativeHalf = patched(baseInvoice(), [
      ['invoiceLine[0].lineExtensionAmount.value', '-0.005'],
      ['invoiceLine[1].lineExtensionAmount.value', '0'],
    ]);
    expect(judge(patch(negativeHalf, `${lea}.value`, '0'), [pass('BR-CO-10')])).toEqual([]);
    expect(judge(patch(negativeHalf, `${lea}.value`, '-0.01'), [fail('BR-CO-10')])).toEqual([]);
    expect(judge(patch(baseCreditNote(), `${lea}.value`, '1300.00'), [pass('BR-CO-10')])).toEqual(
      [],
    );
  });

  it('BR-CO-11: sum of document allowances equals BT-107, or both are absent', () => {
    const ata = 'legalMonetaryTotal.allowanceTotalAmount';
    const allowances = patched(baseInvoice(), [
      ['allowanceCharge[1]', { amount: eur('10.004'), chargeIndicator: 'false' }],
      ['allowanceCharge[2]', { amount: eur('5'), chargeIndicator: '0' }],
    ]);

    expect(judge(allowances, [fail('BR-CO-11', { at: ata })])).toEqual([]);
    expect(judge(patch(allowances, ata, eur('15')), [pass('BR-CO-11')])).toEqual([]);
    expect(judge(patch(allowances, ata, eur('15.01')), [fail('BR-CO-11', { at: ata })])).toEqual(
      [],
    );
    expect(judge(patch(baseInvoice(), ata, eur('0')), [pass('BR-CO-11')])).toEqual([]);
    expect(judge(patch(baseInvoice(), ata, eur('1')), [fail('BR-CO-11')])).toEqual([]);
  });

  it('BR-CO-12: sum of document charges equals BT-108, or both are absent', () => {
    const cta = 'legalMonetaryTotal.chargeTotalAmount';

    expect(
      judge(patch(baseInvoice(), `${cta}.value`, '26'), [fail('BR-CO-12', { at: cta })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), cta, undefined), [fail('BR-CO-12', { at: cta })])).toEqual(
      [],
    );
    expect(
      judge(
        patched(baseInvoice(), [
          [cta, undefined],
          ['allowanceCharge', undefined],
        ]),
        [pass('BR-CO-12')],
      ),
    ).toEqual([]);
  });

  it('BR-CO-13: BT-109 branches on which of BT-107 and BT-108 are present', () => {
    const tea = 'legalMonetaryTotal.taxExclusiveAmount';
    const ata = 'legalMonetaryTotal.allowanceTotalAmount';
    const cta = 'legalMonetaryTotal.chargeTotalAmount';
    const lea = 'legalMonetaryTotal.lineExtensionAmount';

    // charge only (the base example)
    expect(
      judge(patch(baseInvoice(), `${tea}.value`, '1324'), [fail('BR-CO-13', { at: tea })]),
    ).toEqual([]);
    // charge and allowance
    const both = patch(baseInvoice(), ata, eur('5'));
    expect(judge(both, [fail('BR-CO-13', { at: tea })])).toEqual([]);
    expect(judge(patch(both, `${tea}.value`, '1320'), [pass('BR-CO-13')])).toEqual([]);
    // allowance only
    const allowance = patched(baseInvoice(), [
      [ata, eur('5')],
      [cta, undefined],
      [`${tea}.value`, '1295'],
    ]);
    expect(judge(allowance, [pass('BR-CO-13')])).toEqual([]);
    expect(judge(patch(allowance, `${tea}.value`, '1296'), [fail('BR-CO-13')])).toEqual([]);
    // neither: exact equality, no rounding
    const neither = patched(baseInvoice(), [
      [cta, undefined],
      [`${lea}.value`, '1300.004'],
      [`${tea}.value`, '1300.00'],
    ]);
    expect(judge(neither, [fail('BR-CO-13', { at: tea })])).toEqual([]);
    expect(judge(patch(neither, `${tea}.value`, '1300.004'), [pass('BR-CO-13')])).toEqual([]);
    // rounding applies when a total takes part
    expect(
      judge(patched(baseInvoice(), [[`${lea}.value`, '1300.004']]), [pass('BR-CO-13')]),
    ).toEqual([]);
    // an absent operand never matches
    expect(judge(patch(baseInvoice(), lea, undefined), [fail('BR-CO-13')])).toEqual([]);
    expect(judge(patch(neither, lea, undefined), [fail('BR-CO-13')])).toEqual([]);
    // an operand that is not a decimal is the lexical pre-pass's, and the rule is skipped
    expect(
      judge(patch(both, `${ata}.value`, 'x'), [
        pass('BR-CO-13'),
        fail(XSD_LEXICAL_ID, { at: ata }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), `${cta}.value`, ''), [
        pass('BR-CO-13'),
        fail(XSD_LEXICAL_ID, { at: cta }),
      ]),
    ).toEqual([]);
  });

  it('BR-CO-14: BT-110 equals the rounded sum of the VAT breakdown, when there is one', () => {
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxAmount.value', '331.26'), [
        fail('BR-CO-14', { at: 'taxTotal[0].taxAmount' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxAmount', undefined), [
        fail('BR-CO-14', { at: 'taxTotal[0].taxAmount' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxSubtotal[0].taxAmount.value', '331.254'), [
        pass('BR-CO-14'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxTotal[1]', { taxAmount: { currencyId: 'SEK', value: '1' } }), [
        pass('BR-CO-14'),
      ]),
    ).toEqual([]);
  });

  it('BR-CO-15: BT-112 = BT-109 + the one BT-110 in the document currency', () => {
    const tia = 'legalMonetaryTotal.taxInclusiveAmount';

    expect(
      judge(patch(baseInvoice(), `${tia}.value`, '1656.26'), [fail('BR-CO-15', { at: tia })]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'legalMonetaryTotal.taxExclusiveAmount.value', '1325.004'), [
        pass('BR-CO-15'),
      ]),
    ).toEqual([]);
    // a second tax total in the tax currency is ignored
    expect(
      judge(
        patch(baseInvoice(), 'taxTotal[1]', { taxAmount: { currencyId: 'SEK', value: '3000' } }),
        [pass('BR-CO-15')],
      ),
    ).toEqual([]);
    // exactly one tax total in the document currency, compared as a string
    expect(
      judge(patch(baseInvoice(), 'taxTotal[1]', { taxAmount: eur('331.25') }), [fail('BR-CO-15')]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxAmount.currencyId', 'eur'), [fail('BR-CO-15')]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxAmount.value', ''), [
        pass('BR-CO-15'),
        fail(XSD_LEXICAL_ID, { at: 'taxTotal[0].taxAmount' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'legalMonetaryTotal', undefined), [fail('BR-CO-15')]),
    ).toEqual([]);
    // every $Currency in () is true
    expect(
      judge(patch(baseInvoice(), 'documentCurrencyCode', undefined), [pass('BR-CO-15')]),
    ).toEqual([]);
  });

  it('BR-CO-16: BT-115 branches on which of BT-113 and BT-114 are present', () => {
    const pa = 'legalMonetaryTotal.payableAmount';
    const prepaid = 'legalMonetaryTotal.prepaidAmount';
    const rounding = 'legalMonetaryTotal.payableRoundingAmount';

    // neither: exact equality
    expect(
      judge(patch(baseInvoice(), `${pa}.value`, '1656.24'), [fail('BR-CO-16', { at: pa })]),
    ).toEqual([]);
    expect(judge(patch(baseInvoice(), pa, undefined), [fail('BR-CO-16', { at: pa })])).toEqual([]);
    // prepaid only
    const prepaidOnly = patched(baseInvoice(), [
      [prepaid, eur('100.004')],
      [`${pa}.value`, '1556.25'],
    ]);
    expect(judge(prepaidOnly, [pass('BR-CO-16')])).toEqual([]);
    expect(judge(patch(prepaidOnly, `${pa}.value`, '1556.24'), [fail('BR-CO-16')])).toEqual([]);
    expect(
      judge(patch(prepaidOnly, `${prepaid}.value`, ''), [
        pass('BR-CO-16'),
        fail(XSD_LEXICAL_ID, { at: prepaid }),
      ]),
    ).toEqual([]);
    // prepaid and rounding
    const both = patched(baseInvoice(), [
      [prepaid, eur('100')],
      [rounding, eur('0.25')],
      [`${pa}.value`, '1556.50'],
    ]);
    expect(judge(both, [pass('BR-CO-16')])).toEqual([]);
    expect(judge(patch(both, `${rounding}.value`, '0.26'), [fail('BR-CO-16')])).toEqual([]);
    // rounding only: round(BT-115 - BT-114) against the unrounded tax inclusive amount
    const roundingOnly = patched(baseInvoice(), [
      [rounding, eur('-0.25')],
      [`${pa}.value`, '1656.00'],
    ]);
    expect(judge(roundingOnly, [pass('BR-CO-16')])).toEqual([]);
    expect(
      judge(patch(roundingOnly, `${rounding}.value`, '0.25'), [fail('BR-CO-16', { at: pa })]),
    ).toEqual([]);
    expect(
      judge(patch(roundingOnly, `${rounding}.value`, 'x'), [
        pass('BR-CO-16'),
        fail(XSD_LEXICAL_ID, { at: rounding }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'legalMonetaryTotal.taxInclusiveAmount', undefined), [
        fail('BR-CO-16', { at: pa }),
      ]),
    ).toEqual([]);
    // Without a prepaid amount the tax inclusive amount is compared unrounded; with one, both
    // sides are rounded.
    const unroundedInclusive = patched(baseInvoice(), [
      ['legalMonetaryTotal.taxInclusiveAmount.value', '1656.254'],
      [rounding, eur('0')],
    ]);
    expect(judge(unroundedInclusive, [fail('BR-CO-16', { at: pa })])).toEqual([]);
    expect(judge(patch(unroundedInclusive, prepaid, eur('0')), [pass('BR-CO-16')])).toEqual([]);
  });

  it('BR-CO-17: VAT category tax amount = taxable amount x rate, within a strict +-1', () => {
    const subtotal = 'taxTotal[0].taxSubtotal[0]';
    const withAmount = (value: string) =>
      patch(baseInvoice(), `${subtotal}.taxAmount.value`, value);

    const failsHere = fail('BR-CO-17', { at: subtotal });

    // tolerance edges: 331.25 +- 1 is excluded
    expect(judge(withAmount('332.25'), [failsHere])).toEqual([]);
    expect(judge(withAmount('332.24'), [pass('BR-CO-17')])).toEqual([]);
    expect(judge(withAmount('330.25'), [failsHere])).toEqual([]);
    expect(judge(withAmount('330.26'), [pass('BR-CO-17')])).toEqual([]);
    expect(judge(patch(baseInvoice(), `${subtotal}.taxAmount`, undefined), [failsHere])).toEqual(
      [],
    );
    expect(
      judge(patch(baseInvoice(), `${subtotal}.taxableAmount`, undefined), [failsHere]),
    ).toEqual([]);
    // a VAT rate that is present but not a decimal is the lexical pre-pass's: the rule is
    // skipped rather than reading the rate as absent
    const zeroTax = patch(baseInvoice(), `${subtotal}.taxAmount.value`, '0');
    const rate = `${subtotal}.taxCategory.percent`;
    const lexical = fail(XSD_LEXICAL_ID, { at: rate });
    expect(judge(patch(zeroTax, rate, ''), [pass('BR-CO-17'), lexical])).toEqual([]);
    expect(judge(patch(zeroTax, rate, 'abc'), [pass('BR-CO-17'), lexical])).toEqual([]);
    expect(
      judge(
        patched(zeroTax, [
          [rate, 'abc'],
          [`${subtotal}.taxCategory.taxScheme.id`, 'GST'],
        ]),
        [pass('BR-CO-17'), lexical],
      ),
    ).toEqual([]);
    // sign-symmetric
    expect(
      judge(
        patched(baseInvoice(), [
          [`${subtotal}.taxableAmount.value`, '-1325'],
          [`${subtotal}.taxAmount.value`, '-331.25'],
        ]),
        [pass('BR-CO-17')],
      ),
    ).toEqual([]);
    // the rate is rounded to an integer before the zero test
    const lowRate = patch(baseInvoice(), `${subtotal}.taxCategory.percent`, '0.4');
    expect(judge(lowRate, [failsHere])).toEqual([]);
    expect(
      judge(patch(lowRate, `${subtotal}.taxAmount.value`, '0.49'), [pass('BR-CO-17')]),
    ).toEqual([]);
    expect(
      judge(patch(lowRate, `${subtotal}.taxAmount.value`, '-0.5'), [pass('BR-CO-17')]),
    ).toEqual([]);
    expect(judge(patch(lowRate, `${subtotal}.taxAmount.value`, '0.5'), [failsHere])).toEqual([]);
    expect(judge(patch(lowRate, `${subtotal}.taxAmount`, undefined), [failsHere])).toEqual([]);
    const halfRate = patched(baseInvoice(), [
      [`${subtotal}.taxCategory.percent`, '0.5'],
      [`${subtotal}.taxAmount.value`, '6.63'],
    ]);
    expect(judge(halfRate, [pass('BR-CO-17')])).toEqual([]);
    expect(judge(patch(halfRate, `${subtotal}.taxAmount.value`, '0'), [failsHere])).toEqual([]);
    // no VAT rate: the tax amount must round to zero
    const noVat = patch(baseInvoice(), `${subtotal}.taxCategory.taxScheme.id`, 'GST');
    expect(judge(noVat, [failsHere])).toEqual([]);
    expect(judge(patch(noVat, `${subtotal}.taxAmount.value`, '0.2'), [pass('BR-CO-17')])).toEqual(
      [],
    );
    expect(
      judge(patch(baseInvoice(), `${subtotal}.taxCategory.percent`, undefined), [failsHere]),
    ).toEqual([]);
    expect(
      judge(
        patched(baseInvoice(), [
          [`${subtotal}.taxCategory`, undefined],
          [`${subtotal}.taxAmount.value`, '0'],
        ]),
        [pass('BR-CO-17')],
      ),
    ).toEqual([]);
  });

  it('BR-CO-18: at least one VAT breakdown', () => {
    expect(
      judge(patch(baseInvoice(), 'taxTotal[0].taxSubtotal', undefined), [fail('BR-CO-18')]),
    ).toEqual([]);
    expect(judge(patch(baseCreditNote(), 'taxTotal', undefined), [fail('BR-CO-18')])).toEqual([]);
  });

  it('BR-CO-19: a document invoice period has a start date, an end date or a description code', () => {
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod', {}), [fail('BR-CO-19', { at: 'invoicePeriod' })]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod', { startDate: '2017-11-01' }), [pass('BR-CO-19')]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod', { endDate: '2017-11-01' }), [pass('BR-CO-19')]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoicePeriod', { descriptionCode: '3' }), [pass('BR-CO-19')]),
    ).toEqual([]);
  });

  it('BR-CO-20: a line invoice period has a start or an end date; BR-CO-19 does not apply to it', () => {
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[1].invoicePeriod', {}), [
        fail('BR-CO-20', { at: 'invoiceLine[1].invoicePeriod' }),
        pass('BR-CO-19'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseCreditNote(), 'creditNoteLine[0].invoicePeriod', {}), [
        fail('BR-CO-20', { at: 'creditNoteLine[0].invoicePeriod' }),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].invoicePeriod', { startDate: '2017-11-01' }), [
        pass('BR-CO-20'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(baseInvoice(), 'invoiceLine[0].invoicePeriod', { endDate: '2017-11-01' }), [
        pass('BR-CO-20'),
      ]),
    ).toEqual([]);
  });

  it('BR-CO-21..24: allowances and charges have a reason or a reason code', () => {
    const document = patched(baseInvoice(), [
      ['allowanceCharge[0].allowanceChargeReason', undefined],
      ['allowanceCharge[1]', { amount: eur('1'), chargeIndicator: 'false' }],
      ['invoiceLine[0].allowanceCharge[0]', { amount: eur('1'), chargeIndicator: '0' }],
      ['invoiceLine[0].allowanceCharge[1]', { amount: eur('1'), chargeIndicator: '1' }],
    ]);

    expect(
      judge(document, [
        fail('BR-CO-21', { at: 'allowanceCharge[1]' }),
        fail('BR-CO-22', { at: 'allowanceCharge[0]' }),
        fail('BR-CO-23', { at: 'invoiceLine[0].allowanceCharge[0]' }),
        fail('BR-CO-24', { at: 'invoiceLine[0].allowanceCharge[1]' }),
      ]),
    ).toEqual([]);

    const reasoned = patched(document, [
      ['allowanceCharge[0].allowanceChargeReasonCode', 'FC'],
      ['allowanceCharge[1].allowanceChargeReason', 'Discount'],
      ['invoiceLine[0].allowanceCharge[0].allowanceChargeReasonCode', '95'],
      ['invoiceLine[0].allowanceCharge[1].allowanceChargeReason', 'Freight'],
    ]);
    expect(
      judge(reasoned, [pass('BR-CO-21'), pass('BR-CO-22'), pass('BR-CO-23'), pass('BR-CO-24')]),
    ).toEqual([]);
  });

  it('BR-CO-25: a positive amount due needs a due date or payment terms (invoices only)', () => {
    const pa = 'legalMonetaryTotal.payableAmount';
    const noTerms = patched(baseInvoice(), [
      ['dueDate', undefined],
      ['paymentTerms', undefined],
    ]);

    expect(judge(noTerms, [fail('BR-CO-25', { at: pa })])).toEqual([]);
    expect(judge(patch(baseInvoice(), 'dueDate', undefined), [pass('BR-CO-25')])).toEqual([]);
    expect(judge(patch(baseInvoice(), 'paymentTerms', undefined), [pass('BR-CO-25')])).toEqual([]);
    expect(judge(patch(noTerms, 'paymentTerms', {}), [fail('BR-CO-25')])).toEqual([]);
    expect(judge(patch(noTerms, `${pa}.value`, '0'), [pass('BR-CO-25')])).toEqual([]);
    expect(judge(patch(noTerms, `${pa}.value`, '-1'), [pass('BR-CO-25')])).toEqual([]);
    expect(
      judge(patch(noTerms, `${pa}.value`, ''), [
        pass('BR-CO-25'),
        fail(XSD_LEXICAL_ID, { at: pa }),
      ]),
    ).toEqual([]);
    // an amount without a value is an empty sequence: neither `> 0` nor `<= 0` holds
    expect(judge(patch(noTerms, pa, { currencyId: 'EUR' }), [fail('BR-CO-25')])).toEqual([]);
    expect(judge(patch(noTerms, pa, undefined), [pass('BR-CO-25')])).toEqual([]);
    expect(judge(patch(baseCreditNote(), 'paymentTerms', undefined), [pass('BR-CO-25')])).toEqual(
      [],
    );
  });

  it('BR-CO-26: the seller has a VAT identifier, an identifier or a legal registration identifier', () => {
    const party = 'accountingSupplierParty.party';
    const bare = patched(baseInvoice(), [
      [`${party}.partyTaxScheme`, undefined],
      [`${party}.partyIdentification`, undefined],
      [`${party}.partyLegalEntity.companyId`, undefined],
    ]);

    expect(judge(bare, [fail('BR-CO-26', { at: 'accountingSupplierParty' })])).toEqual([]);
    expect(
      judge(
        patch(bare, `${party}.partyTaxScheme[0]`, { companyId: 'X', taxScheme: { id: 'vat' } }),
        [pass('BR-CO-26')],
      ),
    ).toEqual([]);
    expect(
      judge(
        patch(bare, `${party}.partyTaxScheme[0]`, { companyId: 'X', taxScheme: { id: 'FC' } }),
        [fail('BR-CO-26')],
      ),
    ).toEqual([]);
    expect(
      judge(patch(bare, `${party}.partyTaxScheme[0]`, { taxScheme: { id: 'VAT' } }), [
        fail('BR-CO-26'),
      ]),
    ).toEqual([]);
    expect(
      judge(patch(bare, `${party}.partyIdentification[0]`, { id: { value: '1' } }), [
        pass('BR-CO-26'),
      ]),
    ).toEqual([]);
    expect(judge(patch(bare, `${party}.partyIdentification[0]`, {}), [fail('BR-CO-26')])).toEqual(
      [],
    );
    expect(
      judge(patch(bare, `${party}.partyLegalEntity.companyId`, { value: '1' }), [pass('BR-CO-26')]),
    ).toEqual([]);
    expect(judge(patch(bare, party, undefined), [fail('BR-CO-26')])).toEqual([]);
  });
});
