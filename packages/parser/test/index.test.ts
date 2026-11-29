import { NS } from '@einvoice-ts/core';
import {
  PACKAGE_NAME,
  parse,
  parseCreditNote,
  parseInvoice,
  UBL_RULE_TABLE,
} from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

const invoice = `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}"><cbc:ID>INV-1</cbc:ID></Invoice>`;
const creditNote = `<CreditNote xmlns="${NS.creditNote}" xmlns:cbc="${NS.cbc}"><cbc:ID>CN-1</cbc:ID></CreditNote>`;

describe('@einvoice-ts/parser', () => {
  it('exports its package name', () => {
    expect(PACKAGE_NAME).toBe('@einvoice-ts/parser');
  });

  it('exports the three entry points through the package root', () => {
    expect(parse(invoice).document.kind).toBe('Invoice');
    expect(parseInvoice(invoice).document.id).toBe('INV-1');
    expect(parseCreditNote(creditNote).document.id).toBe('CN-1');
  });

  it('exports the generated structural tables', () => {
    expect(UBL_RULE_TABLE['UBL-CR-005']?.severity).toBe('warning');
  });
});
