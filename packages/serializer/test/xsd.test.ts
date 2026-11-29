import { describe, expect, it } from 'vitest';

import { serialize } from '../src/index.ts';
import { fullCreditNote, fullInvoice } from './fixtures.ts';
import { UBL_SCHEMA_MODULE_COUNT, ublSchemaErrors } from './xsd.ts';

describe('XSD conformance (OASIS UBL 2.1)', () => {
  it('preloads all 15 pinned schema modules', () => {
    expect(UBL_SCHEMA_MODULE_COUNT).toBe(15);
  });

  it('validates the full invoice', async () => {
    await expect(ublSchemaErrors(serialize(fullInvoice), 'Invoice')).resolves.toStrictEqual([]);
  });

  it('validates the full credit note', async () => {
    await expect(ublSchemaErrors(serialize(fullCreditNote), 'CreditNote')).resolves.toStrictEqual(
      [],
    );
  });

  it('validates an unindented, undeclared invoice too', async () => {
    const xml = serialize(fullInvoice, { declaration: false, indent: false });
    await expect(ublSchemaErrors(xml, 'Invoice')).resolves.toStrictEqual([]);
  });

  it('reports the schema violation of a document whose elements are missing', async () => {
    const errors = await ublSchemaErrors(serialize({ kind: 'Invoice' }), 'Invoice');
    expect(errors.join('\n')).toContain('Missing child element(s)');
  });
});
