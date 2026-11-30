import type {
  DroppedAttribute,
  DroppedElement,
  DroppedRoot,
  ModelPath,
  UncheckedCreditNote,
  UncheckedInvoice,
} from '@einvoice-ts/core';

import { createInvoice } from '@einvoice-ts/core';
import { readUbl } from '@einvoice-ts/core/ubl';
import { describe, expect, it } from 'vitest';

import { invoiceInput } from './fixtures.ts';

/**
 * A dropped element, as the parser records it.
 *
 * @param name - Its qualified name.
 * @param content - Its text, attributes and children.
 * @param content.attributes - Its attributes.
 * @param content.children - Its child elements.
 * @param content.text - Its text.
 * @returns The record.
 */
function dropped(
  name: string,
  content: {
    attributes?: Readonly<Record<string, string>>;
    children?: readonly DroppedElement[];
    text?: string;
  } = {},
): DroppedElement {
  return {
    attributes: content.attributes ?? {},
    children: content.children ?? [],
    name,
    ...(content.text === undefined ? {} : { text: content.text }),
    xpath: `/ubl:Invoice/${name}`,
  };
}

/**
 * A dropped root: a dropped element and the model path of the element it sits in.
 *
 * @param parentPath - The model path of its parent.
 * @param element - The element.
 * @returns The record.
 */
function at(parentPath: ModelPath, element: DroppedElement): DroppedRoot {
  return { ...element, parentPath };
}

/**
 * An attribute the parser did not put in the model, as it records it.
 *
 * @param path - The model path of the element that carries it.
 * @param name - Its name.
 * @param value - Its value.
 * @returns The record.
 */
function attribute(path: ModelPath, name: string, value: string): DroppedAttribute {
  return { name, path, value, xpath: `/ubl:Invoice/${path.join('/')}/@${name}` };
}

/** The `cac:TaxTotal` an OIOUBL line or charge states, as the parser records it. */
const taxTotal = dropped('cac:TaxTotal', {
  children: [
    dropped('cbc:TaxAmount', { attributes: { currencyID: 'DKK' }, text: '25.00' }),
    dropped('cac:TaxSubtotal', {
      children: [
        dropped('cac:TaxCategory', {
          children: [
            dropped('cbc:ID', {
              attributes: { schemeID: 'urn:oioubl:id:taxcategoryid-1.1' },
              text: 'StandardRated',
            }),
            dropped('cbc:Percent', { text: '25' }),
          ],
        }),
      ],
    }),
  ],
});

const invoice = (document: Omit<UncheckedInvoice, 'kind'>): UncheckedInvoice => ({
  kind: 'Invoice',
  ...document,
});

describe('readUbl', () => {
  it('puts a dropped leaf on the element it belongs to', () => {
    const view = readUbl({
      document: invoice({ paymentMeans: [{ paymentMeansCode: { value: '31' } }] }),
      dropped: [at(['paymentMeans', 0], dropped('cbc:PaymentDueDate', { text: '2026-12-01' }))],
    });

    expect(view).toEqual({
      kind: 'Invoice',
      paymentMeans: [{ paymentDueDate: '2026-12-01', paymentMeansCode: { value: '31' } }],
    });
  });

  it('gives a fact the same place whether the model held it or the parser dropped it', () => {
    const creditNote: UncheckedCreditNote = {
      kind: 'CreditNote',
      paymentMeans: [{ paymentDueDate: '2026-12-01', paymentMeansCode: { value: '31' } }],
    };

    expect(readUbl({ document: creditNote, dropped: [] }).paymentMeans).toEqual([
      { paymentDueDate: '2026-12-01', paymentMeansCode: { value: '31' } },
    ]);
  });

  it('reads a dropped aggregate with everything below it, as a list where UBL repeats it', () => {
    const view = readUbl({
      document: invoice({ invoiceLine: [{ id: '1' }] }),
      dropped: [at(['invoiceLine', 0], taxTotal)],
    });

    expect(view.invoiceLine?.[0]?.taxTotal).toEqual([
      {
        taxAmount: { currencyId: 'DKK', value: '25.00' },
        taxSubtotal: [
          {
            taxCategory: {
              id: { schemeId: 'urn:oioubl:id:taxcategoryid-1.1', value: 'StandardRated' },
              percent: '25',
            },
          },
        ],
      },
    ]);
  });

  it('reads a dropped aggregate as one object where UBL has it once', () => {
    const view = readUbl({
      document: invoice({ allowanceCharge: [{ chargeIndicator: 'true' }] }),
      dropped: [at(['allowanceCharge', 0], taxTotal)],
    });

    expect(view.allowanceCharge?.[0]?.taxTotal?.taxAmount).toEqual({
      currencyId: 'DKK',
      value: '25.00',
    });
  });

  it('lists an occurrence past the cap of the model after the held one, in document order', () => {
    const view = readUbl({
      document: invoice({ paymentTerms: { note: 'a' } }),
      dropped: [
        at([], dropped('cac:PaymentTerms', { children: [dropped('cbc:Note', { text: 'b' })] })),
      ],
    });

    expect(view.paymentTerms).toEqual([{ note: ['a'] }, { note: ['b'] }]);
  });

  it('gives held content the UBL shape: a list where UBL repeats, { value } for a valued leaf', () => {
    const view = readUbl({
      document: invoice({
        accountingSupplierParty: {
          party: {
            endpointId: { schemeId: '0184', value: 'DK16356706' },
            partyName: { name: 'Tavleverandoeren' },
          },
        },
        id: 'A1',
        issueDate: '2026-11-01',
      }),
      dropped: [],
    });

    expect(view).toEqual({
      accountingSupplierParty: {
        party: {
          endpointId: { schemeId: '0184', value: 'DK16356706' },
          partyName: [{ name: 'Tavleverandoeren' }],
        },
      },
      id: { value: 'A1' },
      issueDate: '2026-11-01',
      kind: 'Invoice',
    });
  });

  it('keeps the attributes UBL gives the term of a dropped leaf, and no other', () => {
    const view = readUbl({
      document: invoice({ paymentMeans: [{}] }),
      dropped: [
        at(
          ['paymentMeans', 0],
          dropped('cbc:PaymentChannelCode', {
            attributes: { currencyID: 'DKK', listAgencyID: '320', listID: 'paymentchannelcode' },
            text: 'DK:FIK',
          }),
        ),
      ],
    });

    expect(view.paymentMeans?.[0]?.paymentChannelCode).toEqual({
      listAgencyId: '320',
      listId: 'paymentchannelcode',
      value: 'DK:FIK',
    });
  });

  it('reads a dropped leaf of a text term as its text, as written', () => {
    const view = readUbl({
      document: invoice({}),
      dropped: [at([], dropped('cbc:Note', { attributes: { languageID: 'da' }, text: ' Tak ' }))],
    });

    expect(view.note).toEqual([' Tak ']);
  });

  it('leaves out an element UBL 2.1 does not define where it stands', () => {
    const view = readUbl({
      document: invoice({}),
      dropped: [
        at([], dropped('cbc:BuildingNumber', { text: '1' })),
        at([], dropped('cac:Foo', { children: [dropped('cbc:ID', { text: 'x' })] })),
        at([], dropped('Q{urn:x}Signature')),
        at([], dropped('ext:UBLExtensions', { children: [dropped('ext:UBLExtension')] })),
      ],
    });

    expect(view).toEqual({ kind: 'Invoice' });
  });

  it('keeps the first occurrence of an element UBL has once', () => {
    const view = readUbl({
      document: invoice({ paymentMeans: [{}] }),
      dropped: [
        at(['paymentMeans', 0], dropped('cbc:PaymentDueDate', { text: '2026-12-01' })),
        at(['paymentMeans', 0], dropped('cbc:PaymentDueDate', { text: '2027-01-01' })),
      ],
    });

    expect(view.paymentMeans).toEqual([{ paymentDueDate: '2026-12-01' }]);
  });

  it('ignores an element inside a leaf', () => {
    const view = readUbl({
      document: invoice({ id: 'A1' }),
      dropped: [at(['id'], dropped('cbc:Note', { text: 'x' }))],
    });

    expect(view).toEqual({ id: { value: 'A1' }, kind: 'Invoice' });
  });

  it('reads a leaf with child elements as empty, held or dropped, so the first occurrence wins', () => {
    const inner = [dropped('cbc:Note', { text: 'x' })];
    const view = readUbl({
      document: invoice({ dueDate: '', id: '', paymentMeans: [{}] }),
      dropped: [
        at([], dropped('cbc:DueDate', { text: '2026-12-01' })),
        at(['paymentMeans', 0], dropped('cbc:PaymentDueDate', { children: inner })),
        at(['paymentMeans', 0], dropped('cbc:PaymentDueDate', { text: '2026-12-01' })),
        at(
          ['paymentMeans', 0],
          dropped('cbc:InstructionID', { attributes: { schemeID: 's' }, children: inner }),
        ),
        at(['paymentMeans', 0], dropped('cbc:InstructionID', { text: '2' })),
      ],
    });

    expect(view).toEqual({
      dueDate: '',
      id: { value: '' },
      kind: 'Invoice',
      paymentMeans: [{ instructionId: { schemeId: 's', value: '' }, paymentDueDate: '' }],
    });
  });

  it('leaves out a valued leaf of the model that has no value', () => {
    const view = readUbl({
      document: invoice({ taxTotal: [{ taxAmount: { currencyId: 'DKK' } }] }),
      dropped: [],
    });

    expect(view.taxTotal).toEqual([{}]);
  });

  it('throws when a dropped element belongs to no element of the document', () => {
    const read = () =>
      readUbl({
        document: invoice({ invoiceLine: [{}] }),
        dropped: [
          {
            ...at(['invoiceLine', 3], taxTotal),
            xpath: '/ubl:Invoice/cac:InvoiceLine[4]/cac:TaxTotal',
          },
        ],
      });

    expect(read).toThrow(RangeError);
    expect(read).toThrow('/ubl:Invoice/cac:InvoiceLine[4]/cac:TaxTotal');
  });

  it('puts each attribute the model has no place for on its leaf, where UBL gives the term that attribute', () => {
    const company = ['accountingSupplierParty', 'party', 'partyTaxScheme', 0, 'companyId'];
    const view = readUbl({
      document: invoice({
        accountingSupplierParty: {
          party: { partyTaxScheme: [{ companyId: 'DK16356706', taxScheme: { id: 'VAT' } }] },
        },
        invoiceTypeCode: '380',
        paymentMeans: [{ paymentId: '71', paymentMeansCode: { name: 'FIK', value: '93' } }],
      }),
      dropped: [
        at(
          ['paymentMeans', 0],
          dropped('cbc:PaymentID', {
            attributes: { schemeAgencyID: '320', schemeID: 'paymentid' },
            text: '73',
          }),
        ),
      ],
      droppedAttributes: [
        attribute(['invoiceTypeCode'], 'listID', 'invoicetypecode'),
        attribute(['invoiceTypeCode'], 'currencyID', 'DKK'),
        attribute(company, 'schemeID', 'DK:SE'),
        attribute(['paymentMeans', 0, 'paymentId'], 'schemeAgencyID', '320'),
        attribute(['paymentMeans', 0, 'paymentId'], 'schemeID', 'paymentid'),
        attribute(['paymentMeans', 0, 'paymentMeansCode'], 'listID', 'UNCL4461'),
      ],
    });

    expect(view.invoiceTypeCode).toEqual({ listId: 'invoicetypecode', value: '380' });
    expect(view.accountingSupplierParty?.party?.partyTaxScheme?.[0]?.companyId).toEqual({
      schemeId: 'DK:SE',
      value: 'DK16356706',
    });
    expect(view.paymentMeans?.[0]?.paymentId).toEqual([
      { schemeAgencyId: '320', schemeId: 'paymentid', value: '71' },
      { schemeAgencyId: '320', schemeId: 'paymentid', value: '73' },
    ]);
    expect(view.paymentMeans?.[0]?.paymentMeansCode).toEqual({
      listId: 'UNCL4461',
      name: 'FIK',
      value: '93',
    });
  });

  it('leaves out an attribute of the document element, of an aggregate, of a text leaf or of a leaf with no value', () => {
    const view = readUbl({
      document: invoice({
        accountingSupplierParty: {},
        issueDate: '2026-11-01',
        taxTotal: [{ taxAmount: { currencyId: 'DKK' } }],
      }),
      dropped: [],
      droppedAttributes: [
        attribute([], 'version', '2.1'),
        attribute(['accountingSupplierParty'], 'schemeID', 's'),
        attribute(['issueDate'], 'format', 'YYYY-MM-DD'),
        attribute(['taxTotal', 0, 'taxAmount'], 'currencyCodeListVersionID', '2001'),
      ],
    });

    expect(view).toEqual({
      accountingSupplierParty: {},
      issueDate: '2026-11-01',
      kind: 'Invoice',
      taxTotal: [{}],
    });
  });

  it('throws when a dropped attribute belongs to no element of the document', () => {
    const read = () =>
      readUbl({
        document: invoice({ id: 'A1' }),
        dropped: [],
        droppedAttributes: [
          {
            ...attribute(['buyerReference'], 'schemeID', 's'),
            xpath: '/ubl:Invoice/cbc:BuyerReference/@schemeID',
          },
        ],
      });

    expect(read).toThrow(RangeError);
    expect(read).toThrow('/ubl:Invoice/cbc:BuyerReference/@schemeID');
  });

  it('reads a document that was built, with no dropped elements', () => {
    const built = createInvoice(
      invoiceInput({
        invoiceLine: [
          {
            id: '1',
            invoicedQuantity: { unitCode: 'C62', value: 2 },
            item: { classifiedTaxCategory: { id: 'S', percent: 25 }, name: 'Widget' },
            price: { priceAmount: 10 },
          },
        ],
      }),
    );
    const view = readUbl({ document: built, dropped: [] });

    expect(view.legalMonetaryTotal?.payableAmount).toEqual({ currencyId: 'EUR', value: '25.00' });
    expect(view.invoiceLine?.[0]?.item?.classifiedTaxCategory?.[0]?.percent).toBe('25');
  });

  it('leaves its input alone, builds a new view each call, and writes it in schema order', () => {
    const source = {
      document: invoice({
        paymentMeans: [{ paymentId: '71', paymentMeansCode: { value: '93' } }],
      }),
      dropped: [
        at(['paymentMeans', 0], dropped('cbc:InstructionID', { text: '000000000095678' })),
        at(['paymentMeans', 0], dropped('cbc:ID', { text: '1' })),
      ],
    };
    const before = structuredClone(source);
    const first = readUbl(source);
    const second = readUbl(source);

    expect(source).toEqual(before);
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(Object.keys(first.paymentMeans?.[0] ?? {})).toEqual([
      'id',
      'paymentMeansCode',
      'instructionId',
      'paymentId',
    ]);
    expect(first.paymentMeans?.[0]?.paymentId).toEqual([{ value: '71' }]);
  });

  it('reads content nested as deep as the parser allows', () => {
    let nested = dropped('cac:SubsidiaryLocation', {
      children: [dropped('cbc:ID', { text: 'x' })],
    });
    for (let depth = 1; depth < 990; depth += 1) {
      nested = dropped('cac:SubsidiaryLocation', { children: [nested] });
    }
    const view = readUbl({
      document: invoice({ delivery: { deliveryLocation: {} } }),
      dropped: [at(['delivery', 'deliveryLocation'], nested)],
    });

    let location = view.delivery?.[0]?.deliveryLocation?.subsidiaryLocation?.[0];
    let depth = 1;
    while (location?.subsidiaryLocation !== undefined) {
      location = location.subsidiaryLocation[0];
      depth += 1;
    }

    expect(depth).toBe(990);
    expect(location?.id).toEqual({ value: 'x' });
  });
});
