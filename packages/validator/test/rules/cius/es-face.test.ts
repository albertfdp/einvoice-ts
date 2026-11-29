import type { UncheckedDocument, UncheckedInvoice } from '@einvoice-ts/core';

import { CIUS_ES_FACE_CUSTOMIZATION_ID } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import type { Expectation } from '../../fixtures/builders.ts';

import { compileRulesets, esFaceRuleset, validate } from '../../../src/index.ts';
import { DECIMAL_LIMITS, LENGTH_LIMITS, parseDir3Units } from '../../../src/rules/cius/es-face.ts';
import {
  baseCreditNote,
  baseInvoice,
  fail,
  mismatches,
  pass,
  patch,
} from '../../fixtures/builders.ts';
import { ES_FACE, ES_FACE_LENIENT } from '../../fixtures/rulesets.ts';

interface Case {
  readonly document: UncheckedDocument;
  readonly expectations: readonly Expectation[];
  readonly name: string;
}

/** The buyer reference of the CIUS's first example: the three mandatory units. */
const DIR3 = '01|EA4503152|02|EA3000128|03|E14921301|';

/** The buyer reference of FACe's own sample invoices: no closing `|`, roles in reverse. */
const FACE_SAMPLE_DIR3 = '03|UXXXXXXXX|02|UXXXXXXXX|01|UXXXXXXXX';

/**
 * A document sent through FACe: the CIUS-ES-FACE id, the DIR3 units in BT-10 and a delivery
 * location identifier short enough for FacturaE (the base example's GLN has 13 digits).
 *
 * @param document - The base document.
 * @returns The FACe document.
 */
function face<T extends UncheckedDocument>(document: T): T {
  let faceDocument = patch(document, 'customizationId', CIUS_ES_FACE_CUSTOMIZATION_ID);
  faceDocument = patch(faceDocument, 'buyerReference', DIR3);
  return patch(faceDocument, 'delivery.deliveryLocation.id', { schemeId: '0088', value: '12345' });
}

const invoice: UncheckedInvoice = face(baseInvoice());

/** A document with nothing but its kind, for the rules that look at one element each. */
const bare: UncheckedInvoice = { kind: 'Invoice' };

const IDS = esFaceRuleset.rules.map((rule) => rule.id);

/**
 * The cases of one length limit, on a document that holds only the measured element: one
 * character too many fails at the element (or, for terms measured together, at the aggregate),
 * the most characters pass and, when the CIUS sets a minimum, one character too few fails.
 *
 * @param expectation - `fail(id)`, naming the limit.
 * @param path - Where the first part of the limit sits.
 * @param base - The document to write to; `bare` by default.
 * @returns The cases.
 */
function lengthCases(
  expectation: Expectation,
  path: string,
  base: UncheckedDocument = bare,
): Case[] {
  const limit = LENGTH_LIMITS.find((row) => row.id === expectation.id);
  if (limit === undefined) {
    throw new Error(`No length limit ${expectation.id}.`);
  }
  const [first] = limit.parts;
  const tail = first.join('.');
  // A repeated term (`note[1]`) ends with its index.
  const unindexed = path.replace(/(?:\[\d+\])+$/, '');
  if (unindexed !== tail && !unindexed.endsWith(`.${tail}`)) {
    throw new Error(`${expectation.id}: ${path} does not end with ${tail}.`);
  }
  const at = limit.parts.length === 1 ? path : unindexed.slice(0, -(tail.length + 1));
  const cases: Case[] = [
    {
      document: patch(base, path, 'x'.repeat(limit.max + 1)),
      expectations: [fail(expectation.id, { at })],
      name: `${expectation.id} fails for ${String(limit.max + 1)} characters at ${path}`,
    },
    {
      document: patch(base, path, 'x'.repeat(limit.max)),
      expectations: [pass(expectation.id)],
      name: `${expectation.id} passes for ${String(limit.max)} characters at ${path}`,
    },
  ];
  if (limit.min !== undefined) {
    cases.push({
      document: patch(base, path, 'x'.repeat(limit.min - 1)),
      expectations: [fail(expectation.id, { at: path })],
      name: `${expectation.id} fails for ${String(limit.min - 1)} characters at ${path}`,
    });
  }
  return cases;
}

/**
 * The cases of one decimal limit: nine fraction digits fail at the number, eight pass.
 *
 * @param expectation - `fail(id)`, naming the limit.
 * @param path - Where the number sits.
 * @returns The cases.
 */
function decimalCases(expectation: Expectation, path: string): Case[] {
  return [
    {
      document: patch(bare, path, '1.123456789'),
      expectations: [fail(expectation.id, { at: path })],
      name: `${expectation.id} fails for nine decimals at ${path}`,
    },
    {
      document: patch(bare, path, '1.12345678'),
      expectations: [pass(expectation.id)],
      name: `${expectation.id} passes for eight decimals at ${path}`,
    },
  ];
}

const SUPPLIER = 'accountingSupplierParty.party';
const CUSTOMER = 'accountingCustomerParty.party';
const LINE = 'invoiceLine[0]';

const withInvoicedObject = patch(bare, 'additionalDocumentReference[0].documentTypeCode', '130');
const withSupplierSepa = patch(bare, `${SUPPLIER}.partyIdentification[0].id.schemeId`, 'SEPA');
const withPayeeSepa = patch(bare, 'payeeParty.partyIdentification.id.schemeId', 'SEPA');
const withSupplierVat = patch(bare, `${SUPPLIER}.partyTaxScheme[0].taxScheme.id`, 'VAT');

const cases: readonly Case[] = [
  // The whole CIUS
  {
    document: invoice,
    expectations: IDS.map((id) => pass(id)),
    name: 'a FACe invoice passes every CIUS-ES-FACE rule',
  },
  {
    document: face(baseCreditNote()),
    expectations: [
      fail('ES-FACE-R001', { at: 'creditNoteTypeCode' }),
      ...IDS.filter((id) => id !== 'ES-FACE-R001').map((id) => pass(id)),
    ],
    name: 'a FACe credit note fails only the type code rule: corrections are 384 invoices',
  },

  // ES-FACE-R001: invoice type code
  {
    document: patch(invoice, 'invoiceTypeCode', '384'),
    expectations: [pass('ES-FACE-R001')],
    name: 'a corrected invoice (384) is allowed',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', ' 380 '),
    expectations: [pass('ES-FACE-R001')],
    name: 'the type code is compared after normalize-space()',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', '389'),
    expectations: [fail('ES-FACE-R001', { at: 'invoiceTypeCode' })],
    name: 'a self-billed invoice (389) is not allowed',
  },
  {
    document: patch(invoice, 'invoiceTypeCode', undefined),
    expectations: [pass('ES-FACE-R001')],
    name: 'a missing type code is left to BR-04',
  },
  {
    document: patch(face(baseCreditNote()), 'creditNoteTypeCode', undefined),
    expectations: [pass('ES-FACE-R001')],
    name: 'a missing credit note type code is left to BR-04',
  },

  // ES-FACE-R002: attachment mime code
  ...['application/pdf', 'text/html', ' text/html '].map((mimeCode) => ({
    document: patch(
      bare,
      'additionalDocumentReference[0].attachment.embeddedDocumentBinaryObject.mimeCode',
      mimeCode,
    ),
    expectations: [pass('ES-FACE-R002')],
    name: `an attachment of type "${mimeCode}" is allowed`,
  })),
  {
    document: patch(
      bare,
      'additionalDocumentReference[1].attachment.embeddedDocumentBinaryObject.mimeCode',
      'image/png',
    ),
    expectations: [
      fail('ES-FACE-R002', {
        at: 'additionalDocumentReference[1].attachment.embeddedDocumentBinaryObject.mimeCode',
      }),
    ],
    name: 'a PNG attachment is not allowed',
  },
  {
    document: patch(bare, 'additionalDocumentReference[0].attachment.externalReference.uri', 'x'),
    expectations: [pass('ES-FACE-R002')],
    name: 'an external reference without an embedded document has no mime code to check',
  },

  // ES-FACE-R003: preceding invoice references
  {
    document: patch(bare, 'billingReference[0].invoiceDocumentReference.id', 'A-1'),
    expectations: [pass('ES-FACE-R003')],
    name: 'one preceding invoice reference is allowed',
  },
  {
    document: patch(
      patch(bare, 'billingReference[0].invoiceDocumentReference.id', 'A-1'),
      'billingReference[1].invoiceDocumentReference.id',
      'A-2',
    ),
    expectations: [fail('ES-FACE-R003', { at: 'billingReference[1]' })],
    name: 'a second preceding invoice reference is not allowed',
  },

  // ES-FACE-R004 to R007: the DIR3 units of the buyer reference
  {
    document: patch(invoice, 'buyerReference', undefined),
    expectations: [
      fail('ES-FACE-R004', { at: 'buyerReference' }),
      pass('ES-FACE-R005'),
      pass('ES-FACE-R006'),
      pass('ES-FACE-R007'),
    ],
    name: 'a missing buyer reference fails R004 alone',
  },
  {
    document: patch(invoice, 'buyerReference', '  '),
    expectations: [fail('ES-FACE-R004', { at: 'buyerReference' }), pass('ES-FACE-R005')],
    name: 'a blank buyer reference counts as missing',
  },
  {
    document: patch(
      invoice,
      'buyerReference',
      '01|EA4503152|02|EA3000128|03|E14921301|04|E03002365|',
    ),
    expectations: [
      pass('ES-FACE-R004'),
      pass('ES-FACE-R005'),
      pass('ES-FACE-R006'),
      pass('ES-FACE-R007'),
    ],
    name: 'an optional fourth unit is allowed (the CIUS second example)',
  },
  {
    document: patch(invoice, 'buyerReference', ` ${DIR3} `),
    expectations: [pass('ES-FACE-R005'), pass('ES-FACE-R007')],
    name: 'the buyer reference is read after normalize-space()',
  },
  {
    document: patch(invoice, 'buyerReference', '03|E14921301|01|EA4503152|02|EA3000128|'),
    expectations: [pass('ES-FACE-R005'), pass('ES-FACE-R006'), pass('ES-FACE-R007')],
    name: 'the units may come in any order',
  },
  ...[
    'PO-4711',
    '01|EA4503152|02|EA3000128|03|',
    '01|EA4503152|02|EA3000128|03|E14921301||',
    '10|EA4503152|02|EA3000128|03|E14921301|',
    '1|EA4503152|02|EA3000128|03|E14921301|',
    '01|EA4503152|01|EA3000128|03|E14921301|',
    '01|EA 4503152|02|EA3000128|03|E14921301|',
    '01||02|EA3000128|03|E14921301|',
  ].map((buyerReference) => ({
    document: patch(invoice, 'buyerReference', buyerReference),
    expectations: [
      fail('ES-FACE-R005', { at: 'buyerReference' }),
      pass('ES-FACE-R006'),
      pass('ES-FACE-R007'),
    ],
    name: `"${buyerReference}" is not a list of DIR3 units, so only R005 reports it`,
  })),
  {
    document: patch(invoice, 'buyerReference', '01|EA4503152|03|E14921301|'),
    expectations: [pass('ES-FACE-R005'), fail('ES-FACE-R006', { at: 'buyerReference' })],
    name: 'the managing office (02) is mandatory',
  },
  {
    document: patch(invoice, 'buyerReference', '04|E03002365|'),
    expectations: [fail('ES-FACE-R006', { at: 'buyerReference' })],
    name: 'an optional unit does not replace the mandatory ones',
  },
  {
    document: patch(invoice, 'buyerReference', FACE_SAMPLE_DIR3),
    expectations: [
      pass('ES-FACE-R005'),
      pass('ES-FACE-R006'),
      fail('ES-FACE-R007', { at: 'buyerReference' }),
    ],
    name: "FACe's own sample lacks the closing | of its last unit",
  },

  // ES-FACE-R101 to R183: the value-domain table, in its order
  ...lengthCases(fail('ES-FACE-R101'), 'id'),
  ...lengthCases(fail('ES-FACE-R102'), 'taxPointDate'),
  ...lengthCases(fail('ES-FACE-R103'), 'invoicePeriod.descriptionCode'),
  ...lengthCases(fail('ES-FACE-R104'), 'projectReference.id'),
  ...lengthCases(fail('ES-FACE-R105'), 'contractDocumentReference.id'),
  ...lengthCases(fail('ES-FACE-R106'), 'orderReference.id'),
  ...lengthCases(fail('ES-FACE-R107'), 'orderReference.salesOrderId'),
  ...lengthCases(fail('ES-FACE-R108'), 'receiptDocumentReference.id'),
  ...lengthCases(fail('ES-FACE-R109'), 'despatchDocumentReference.id'),
  ...lengthCases(fail('ES-FACE-R110'), 'originatorDocumentReference.id'),
  ...lengthCases(
    fail('ES-FACE-R111'),
    'additionalDocumentReference[0].id.value',
    withInvoicedObject,
  ),
  ...lengthCases(
    fail('ES-FACE-R112'),
    'additionalDocumentReference[0].id.schemeId',
    withInvoicedObject,
  ),
  ...lengthCases(fail('ES-FACE-R113'), 'accountingCost'),
  ...lengthCases(fail('ES-FACE-R114'), 'paymentTerms.note'),
  ...lengthCases(fail('ES-FACE-R115'), 'note[1]', patch(bare, 'note[0]', 'A first note')),
  ...lengthCases(fail('ES-FACE-R116'), 'profileId'),
  ...lengthCases(fail('ES-FACE-R117'), 'customizationId'),
  ...lengthCases(fail('ES-FACE-R118'), 'billingReference[0].invoiceDocumentReference.id'),
  ...lengthCases(fail('ES-FACE-R119'), `${SUPPLIER}.partyLegalEntity.registrationName`),
  ...lengthCases(fail('ES-FACE-R120'), `${SUPPLIER}.partyName.name`),
  ...lengthCases(fail('ES-FACE-R121'), `${SUPPLIER}.partyIdentification[0].id.value`),
  ...lengthCases(fail('ES-FACE-R122'), `${SUPPLIER}.partyLegalEntity.companyId.value`),
  ...lengthCases(fail('ES-FACE-R123'), `${SUPPLIER}.partyTaxScheme[0].companyId`, withSupplierVat),
  ...lengthCases(fail('ES-FACE-R124'), `${SUPPLIER}.partyTaxScheme[0].companyId`),
  ...lengthCases(fail('ES-FACE-R125'), `${SUPPLIER}.partyLegalEntity.companyLegalForm`),
  ...lengthCases(fail('ES-FACE-R126'), `${SUPPLIER}.endpointId.value`),
  ...lengthCases(fail('ES-FACE-R127'), `${SUPPLIER}.postalAddress.streetName`),
  ...lengthCases(fail('ES-FACE-R128'), `${SUPPLIER}.postalAddress.cityName`),
  ...lengthCases(fail('ES-FACE-R129'), `${SUPPLIER}.postalAddress.postalZone`),
  ...lengthCases(fail('ES-FACE-R130'), `${SUPPLIER}.postalAddress.countrySubentity`),
  ...lengthCases(fail('ES-FACE-R131'), `${SUPPLIER}.contact.name`),
  ...lengthCases(fail('ES-FACE-R132'), `${SUPPLIER}.contact.telephone`),
  ...lengthCases(fail('ES-FACE-R133'), `${SUPPLIER}.contact.electronicMail`),
  ...lengthCases(fail('ES-FACE-R134'), `${CUSTOMER}.partyLegalEntity.registrationName`),
  ...lengthCases(fail('ES-FACE-R135'), `${CUSTOMER}.partyName.name`),
  ...lengthCases(fail('ES-FACE-R136'), `${CUSTOMER}.partyIdentification.id.value`),
  ...lengthCases(fail('ES-FACE-R137'), `${CUSTOMER}.partyLegalEntity.companyId.value`),
  ...lengthCases(fail('ES-FACE-R138'), `${CUSTOMER}.partyTaxScheme.companyId`),
  ...lengthCases(fail('ES-FACE-R139'), `${CUSTOMER}.endpointId.value`),
  ...lengthCases(fail('ES-FACE-R140'), `${CUSTOMER}.postalAddress.streetName`),
  ...lengthCases(fail('ES-FACE-R141'), `${CUSTOMER}.postalAddress.cityName`),
  ...lengthCases(fail('ES-FACE-R142'), `${CUSTOMER}.postalAddress.postalZone`),
  ...lengthCases(fail('ES-FACE-R143'), `${CUSTOMER}.postalAddress.countrySubentity`),
  ...lengthCases(fail('ES-FACE-R144'), `${CUSTOMER}.contact.name`),
  ...lengthCases(fail('ES-FACE-R145'), `${CUSTOMER}.contact.telephone`),
  ...lengthCases(fail('ES-FACE-R146'), `${CUSTOMER}.contact.electronicMail`),
  ...lengthCases(fail('ES-FACE-R147'), 'payeeParty.partyName.name'),
  ...lengthCases(fail('ES-FACE-R148'), 'payeeParty.partyIdentification.id.value'),
  ...lengthCases(fail('ES-FACE-R149'), 'payeeParty.partyLegalEntity.companyId.value'),
  ...lengthCases(fail('ES-FACE-R150'), 'taxRepresentativeParty.partyName.name'),
  ...lengthCases(fail('ES-FACE-R151'), 'taxRepresentativeParty.partyTaxScheme.companyId'),
  ...lengthCases(fail('ES-FACE-R152'), 'taxRepresentativeParty.postalAddress.streetName'),
  ...lengthCases(fail('ES-FACE-R153'), 'taxRepresentativeParty.postalAddress.cityName'),
  ...lengthCases(fail('ES-FACE-R154'), 'taxRepresentativeParty.postalAddress.postalZone'),
  ...lengthCases(fail('ES-FACE-R155'), 'taxRepresentativeParty.postalAddress.countrySubentity'),
  ...lengthCases(fail('ES-FACE-R156'), 'delivery.deliveryParty.partyName.name'),
  ...lengthCases(fail('ES-FACE-R157'), 'delivery.deliveryLocation.id.value'),
  ...lengthCases(fail('ES-FACE-R158'), 'delivery.deliveryLocation.id.schemeId'),
  ...lengthCases(fail('ES-FACE-R159'), 'delivery.deliveryLocation.address.streetName'),
  ...lengthCases(fail('ES-FACE-R160'), 'delivery.deliveryLocation.address.cityName'),
  ...lengthCases(fail('ES-FACE-R161'), 'delivery.deliveryLocation.address.postalZone'),
  ...lengthCases(fail('ES-FACE-R162'), 'delivery.deliveryLocation.address.countrySubentity'),
  ...lengthCases(fail('ES-FACE-R163'), 'paymentMeans[0].paymentMeansCode.name'),
  ...lengthCases(fail('ES-FACE-R164'), 'paymentMeans[0].paymentId'),
  ...lengthCases(fail('ES-FACE-R165'), 'paymentMeans[0].payeeFinancialAccount.id'),
  ...lengthCases(fail('ES-FACE-R166'), 'paymentMeans[0].payeeFinancialAccount.name'),
  ...lengthCases(
    fail('ES-FACE-R167'),
    'paymentMeans[0].payeeFinancialAccount.financialInstitutionBranch.id',
  ),
  ...lengthCases(fail('ES-FACE-R168'), 'paymentMeans[0].cardAccount.primaryAccountNumberId'),
  ...lengthCases(fail('ES-FACE-R169'), 'paymentMeans[0].cardAccount.holderName'),
  ...lengthCases(fail('ES-FACE-R170'), 'paymentMeans[0].paymentMandate.id'),
  ...lengthCases(
    fail('ES-FACE-R171'),
    `${SUPPLIER}.partyIdentification[0].id.value`,
    withSupplierSepa,
  ),
  ...lengthCases(fail('ES-FACE-R171'), 'payeeParty.partyIdentification.id.value', withPayeeSepa),
  ...lengthCases(fail('ES-FACE-R172'), 'paymentMeans[0].paymentMandate.payerFinancialAccount.id'),
  ...lengthCases(fail('ES-FACE-R173'), 'allowanceCharge[0].taxCategory.id'),
  ...lengthCases(fail('ES-FACE-R174'), 'allowanceCharge[0].allowanceChargeReason'),
  ...lengthCases(fail('ES-FACE-R175'), 'taxTotal[0].taxSubtotal[0].taxCategory.taxExemptionReason'),
  ...lengthCases(
    fail('ES-FACE-R176'),
    'taxTotal[0].taxSubtotal[0].taxCategory.taxExemptionReasonCode',
  ),
  ...lengthCases(fail('ES-FACE-R177'), 'additionalDocumentReference[0].id.value'),
  ...lengthCases(
    fail('ES-FACE-R178'),
    'additionalDocumentReference[0].attachment.embeddedDocumentBinaryObject.filename',
  ),
  ...lengthCases(fail('ES-FACE-R179'), `${LINE}.accountingCost`),
  ...lengthCases(fail('ES-FACE-R180'), `${LINE}.allowanceCharge[0].allowanceChargeReason`),
  ...lengthCases(fail('ES-FACE-R181'), `${LINE}.item.name`),
  ...lengthCases(fail('ES-FACE-R182'), `${LINE}.item.standardItemIdentification.id.value`),
  ...lengthCases(fail('ES-FACE-R183'), `${LINE}.id`),
  ...lengthCases(fail('ES-FACE-R183'), 'creditNoteLine[0].id', { kind: 'CreditNote' }),

  // How the parts of a limit are measured
  {
    document: patch(
      patch(bare, `${SUPPLIER}.postalAddress.streetName`, 'x'.repeat(40)),
      `${SUPPLIER}.postalAddress.addressLine.line`,
      'x'.repeat(41),
    ),
    expectations: [fail('ES-FACE-R127', { at: `${SUPPLIER}.postalAddress` })],
    name: 'terms measured together add up their lengths',
  },
  {
    document: patch(
      patch(bare, `${SUPPLIER}.postalAddress.streetName`, 'x'.repeat(40)),
      `${SUPPLIER}.postalAddress.additionalStreetName`,
      'x'.repeat(40),
    ),
    expectations: [pass('ES-FACE-R127')],
    name: 'terms measured together may reach the limit',
  },
  {
    document: patch(
      patch(bare, `${LINE}.item.additionalItemProperty[0].name`, 'x'.repeat(1250)),
      `${LINE}.item.additionalItemProperty[1].value`,
      'x'.repeat(1251),
    ),
    expectations: [fail('ES-FACE-R183', { at: LINE })],
    name: 'RULE I adds up every repeated line term',
  },
  {
    document: patch(bare, `${SUPPLIER}.postalAddress.cityName`, 'ñ'.repeat(40)),
    expectations: [pass('ES-FACE-R128')],
    name: 'lengths count characters, not bytes',
  },
  {
    document: patch(bare, 'payeeParty.partyIdentification.id', { schemeId: '0088', value: 'AB' }),
    expectations: [fail('ES-FACE-R148', { at: 'payeeParty.partyIdentification.id.value' })],
    name: 'a minimum applies to the identifier itself, not to it and its scheme',
  },
  {
    document: patch(
      withInvoicedObject,
      'additionalDocumentReference[0].id.value',
      'x'.repeat(2501),
    ),
    expectations: [pass('ES-FACE-R177'), fail('ES-FACE-R111')],
    name: 'the invoiced object identifier (130) is not a supporting document',
  },
  {
    document: patch(
      withSupplierSepa,
      `${SUPPLIER}.partyIdentification[0].id.value`,
      'x'.repeat(251),
    ),
    expectations: [pass('ES-FACE-R121'), fail('ES-FACE-R171')],
    name: 'the bank assigned creditor identifier (SEPA) is not a seller identifier',
  },
  {
    document: patch(withSupplierVat, `${SUPPLIER}.partyTaxScheme[0].companyId`, 'x'.repeat(31)),
    expectations: [fail('ES-FACE-R123'), pass('ES-FACE-R124')],
    name: 'the VAT identifier is not a tax registration identifier',
  },

  // ES-FACE-R201 to R209: the numbers EN 16931 leaves without a precision
  ...decimalCases(fail('ES-FACE-R201'), 'allowanceCharge[0].multiplierFactorNumeric'),
  ...decimalCases(fail('ES-FACE-R202'), 'allowanceCharge[0].taxCategory.percent'),
  ...decimalCases(fail('ES-FACE-R203'), 'taxTotal[0].taxSubtotal[0].taxCategory.percent'),
  ...decimalCases(fail('ES-FACE-R204'), `${LINE}.allowanceCharge[0].multiplierFactorNumeric`),
  ...decimalCases(fail('ES-FACE-R205'), `${LINE}.item.classifiedTaxCategory.percent`),
  ...decimalCases(fail('ES-FACE-R206'), `${LINE}.price.priceAmount.value`),
  ...decimalCases(fail('ES-FACE-R207'), `${LINE}.price.allowanceCharge.amount.value`),
  ...decimalCases(fail('ES-FACE-R208'), `${LINE}.price.allowanceCharge.baseAmount.value`),
  ...decimalCases(fail('ES-FACE-R209'), `${LINE}.price.baseQuantity.value`),
  {
    document: patch(invoice, 'legalMonetaryTotal.payableAmount.value', '1.123'),
    expectations: [fail('BR-DEC-18'), ...IDS.map((id) => pass(id))],
    name: 'amounts keep the two decimals of EN 16931',
  },
];

describe('CIUS-ES-FACE rules', () => {
  it.each(cases)('$name', ({ document, expectations }) => {
    expect(mismatches(validate(document, { ruleset: ES_FACE }), expectations)).toEqual([]);
  });

  it('has a length case for every row of the value-domain table and a decimal case for every number', () => {
    const tested = new Set(cases.flatMap((entry) => entry.expectations.map(({ id }) => id)));

    expect(LENGTH_LIMITS.filter((limit) => !tested.has(limit.id))).toEqual([]);
    expect(DECIMAL_LIMITS.filter((limit) => !tested.has(limit.id))).toEqual([]);
  });

  it('defines rule ids that are unique, sorted and in the CIUS-ES-FACE family', () => {
    const compiled = compileRulesets(ES_FACE).rules.filter(
      (entry) => entry.definedBy === 'es-face',
    );

    expect(compiled.map((entry) => entry.rule.id)).toEqual(IDS);
    expect(IDS).toEqual([...new Set(IDS)].sort());
    expect(new Set(esFaceRuleset.rules.map((rule) => rule.family))).toEqual(
      new Set(['cius:ES-FACE']),
    );
    expect(esFaceRuleset.rules.every((rule) => rule.severity === 'fatal')).toBe(true);
  });

  it('reports what a limit measured', () => {
    const tooLong = validate(patch(bare, 'id', 'x'.repeat(21)), { ruleset: ES_FACE }).issues.find(
      (issue) => issue.id === 'ES-FACE-R101',
    );
    const together = validate(patch(bare, `${SUPPLIER}.postalAddress.streetName`, 'x'.repeat(81)), {
      ruleset: ES_FACE,
    }).issues.find((issue) => issue.id === 'ES-FACE-R127');
    const tooShort = validate(patch(bare, `${CUSTOMER}.partyTaxScheme.companyId`, 'ES'), {
      ruleset: ES_FACE,
    }).issues.find((issue) => issue.id === 'ES-FACE-R138');

    expect(tooLong).toMatchObject({
      bt: ['BT-1'],
      data: { max: '20' },
      message: 'The Invoice number (BT-1) shall not exceed 20 characters.',
    });
    expect(together).toMatchObject({
      data: { length: '81', max: '80' },
      message:
        'The Seller address lines 1 to 3 (BT-35, BT-36, BT-162) together shall not exceed 80 characters.',
    });
    expect(tooShort).toMatchObject({
      data: { min: '3' },
      message: 'The Buyer VAT identifier (BT-48) shall have between 3 and 30 characters.',
    });
  });

  it('lists the mandatory DIR3 roles that are missing', () => {
    const issue = validate(patch(invoice, 'buyerReference', '02|EA3000128|'), {
      ruleset: ES_FACE,
    }).issues.find((entry) => entry.id === 'ES-FACE-R006');

    expect(issue?.data).toEqual({ missing: '01 03' });
  });

  it('accepts the sample without the closing | under the lenient constant, and nothing else', () => {
    const sample = patch(invoice, 'buyerReference', FACE_SAMPLE_DIR3);
    const ids = (document: UncheckedDocument) =>
      validate(document, { ruleset: ES_FACE_LENIENT }).issues.map((issue) => issue.id);

    expect(ids(sample).filter((id) => id.startsWith('ES-FACE-'))).toEqual([]);
    expect(ids(patch(invoice, 'buyerReference', '03|UXXXXXXXX'))).toContain('ES-FACE-R006');
    expect(ids(patch(invoice, 'buyerReference', 'PO-4711'))).toContain('ES-FACE-R005');
  });
});

describe('parseDir3Units', () => {
  it('reads the units in document order, with or without the closing |', () => {
    const units = [
      { code: 'EA4503152', role: '01' },
      { code: 'EA3000128', role: '02' },
      { code: 'E14921301', role: '03' },
    ];

    expect(parseDir3Units(DIR3)).toEqual(units);
    expect(parseDir3Units(DIR3.slice(0, -1))).toEqual(units);
  });

  it.each(['', '|', '01', '01|', '01|A|02', '00|A|', '1|A|', '01|A-1|', '01|A|01|B|'])(
    'rejects "%s"',
    (value) => {
      expect(parseDir3Units(value)).toBeUndefined();
    },
  );
});
