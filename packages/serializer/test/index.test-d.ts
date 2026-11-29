import type { CreditNote, Invoice, UncheckedCreditNote, UncheckedInvoice } from '@albertfdp/core';
import type { SerializeOptions } from '@albertfdp/serializer';

import { PACKAGE_NAME, serialize } from '@albertfdp/serializer';
import { assertType, describe, expectTypeOf, it } from 'vitest';

describe('@albertfdp/serializer', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@albertfdp/serializer'>();
  });
});

declare const invoice: Invoice;
declare const creditNote: CreditNote;
declare const uncheckedInvoice: UncheckedInvoice;
declare const uncheckedCreditNote: UncheckedCreditNote;

describe('serialize', () => {
  it('returns a string', () => {
    expectTypeOf(serialize(invoice)).toEqualTypeOf<string>();
  });

  it('accepts canonical and unchecked documents of both kinds', () => {
    assertType<string>(serialize(invoice));
    assertType<string>(serialize(creditNote));
    assertType<string>(serialize(uncheckedInvoice));
    assertType<string>(serialize(uncheckedCreditNote));
  });

  it('rejects a document without a kind', () => {
    // @ts-expect-error - `kind` discriminates the document unions and is required.
    expectTypeOf(serialize({ id: 'A' })).toEqualTypeOf<string>();
  });

  it('takes the options apart', () => {
    expectTypeOf<SerializeOptions['declaration']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<SerializeOptions['indent']>().toEqualTypeOf<false | number | string | undefined>();
  });
});
