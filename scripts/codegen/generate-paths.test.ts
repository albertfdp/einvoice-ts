import { beforeAll, describe, expect, it } from 'vitest';

import { formatGenerated } from '../lib/codegen.ts';
import { PATHS_FILE, renderPaths } from './generate-paths.ts';
import { FIXTURE_PROVENANCE, fixtureDocuments } from './lib/structure-fixture.ts';

describe('renderPaths', () => {
  let source = '';

  beforeAll(async () => {
    source = await formatGenerated(PATHS_FILE, renderPaths(fixtureDocuments(), FIXTURE_PROVENANCE));
  });

  it('starts with the AUTO-GENERATED header', () => {
    expect(source.split('\n')[0]).toBe(
      `// AUTO-GENERATED from ${FIXTURE_PROVENANCE} by scripts/codegen/generate-paths.ts — do not edit.`,
    );
  });

  it('maps every aggregate path pattern of both documents to its unchecked type', () => {
    expect(source).toContain("  'invoiceLine[]': UncheckedInvoiceLine;");
    expect(source).toContain("  'creditNoteLine[]': UncheckedCreditNoteLine;");
    expect(source).toContain("  'invoiceLine[].item': UncheckedItem;");
    expect(source).toContain(
      "  'invoiceLine[].item.commodityClassification[]': UncheckedCommodityClassification;",
    );
    expect(source).toContain(
      "  'invoiceLine[].price.allowanceCharge': UncheckedPriceAllowanceCharge;",
    );
    expect(source).toContain("  'taxTotal[].taxSubtotal[]': UncheckedTaxSubtotal;");
    expect(source).toContain(
      "  'taxTotal[].taxSubtotal[].taxCategory': UncheckedTaxSubtotalTaxCategory;",
    );
    expect(source).toContain("  'allowanceCharge[]': UncheckedAllowanceCharge;");
    expect(source).toContain("  'accountingSupplierParty.party': UncheckedSupplierParty;");
    expect(source).toContain("  'accountingSupplierParty.party.postalAddress': UncheckedAddress;");
    expect(source).toContain("  'delivery.deliveryLocation.address': UncheckedAddress;");
    expect(source).toContain(
      "  'accountingSupplierParty.party.partyTaxScheme[]': UncheckedPartyTaxScheme;",
    );
    expect(source).toContain(
      "  'accountingCustomerParty.party.partyTaxScheme': UncheckedPartyTaxScheme;",
    );
    expect(source).toContain('  projectReference: UncheckedProjectReference;');
    expect(source).not.toContain("'invoiceLine[].id'");
  });

  it('unions the types where the two documents differ, the root included', () => {
    expect(source).toContain('  document: UncheckedCreditNote | UncheckedInvoice;');
    expect(source).toContain(
      "  'paymentMeans[]': UncheckedCreditNotePaymentMeans | UncheckedInvoicePaymentMeans;",
    );
  });

  it('sorts the patterns and imports each type from the file that declares it', () => {
    const keys = source
      .split('\n')
      .filter((line) => /^ {2}\S.*: Unchecked/.test(line))
      .map((line) => (line.trim().split(':')[0] ?? '').replace(/'/g, ''));

    expect(keys).toEqual([...keys].sort());
    expect(source).toMatch(
      /import type \{[^}]*UncheckedAddress[^}]*\} from '\.\/common\.types\.generated';/,
    );
    expect(source).toMatch(
      /import type \{\s*UncheckedCreditNote,\s*UncheckedCreditNoteLine,\s*UncheckedCreditNotePaymentMeans,?\s*\} from '\.\/credit-note\.types\.generated';/,
    );
    expect(source).toMatch(
      /import type \{[^}]*UncheckedInvoice,[^}]*UncheckedProjectReference[^}]*\} from '\.\/invoice\.types\.generated';/,
    );
    expect(source).toContain('export interface DocumentPaths {');
    expect(source).toContain('export type DocumentPath = keyof DocumentPaths;');
  });

  it('is byte-stable', () => {
    expect(renderPaths(fixtureDocuments(), FIXTURE_PROVENANCE)).toBe(
      renderPaths(fixtureDocuments(), FIXTURE_PROVENANCE),
    );
  });
});
