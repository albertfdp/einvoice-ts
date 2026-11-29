import type {
  DroppedAttribute,
  DroppedRoot,
  Issue,
  IssueLocation,
  UncheckedCreditNote,
  UncheckedDocument,
  UncheckedInvoice,
} from '@einvoice-ts/core';
import type { ParseResult } from '@einvoice-ts/parser';

import { PACKAGE_NAME, parse, parseCreditNote, parseInvoice } from '@einvoice-ts/parser';
import { describe, expectTypeOf, it } from 'vitest';

describe('@einvoice-ts/parser types', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@einvoice-ts/parser'>();
  });

  it('narrows the document to the kind the entry point asked for', () => {
    expectTypeOf(parse).returns.toEqualTypeOf<ParseResult<UncheckedDocument>>();
    expectTypeOf(parseInvoice).returns.toEqualTypeOf<ParseResult<UncheckedInvoice>>();
    expectTypeOf(parseCreditNote).returns.toEqualTypeOf<ParseResult<UncheckedCreditNote>>();
  });

  it('gives a result a document, its diagnostics, the elements and attributes it dropped, whether any diagnostic is fatal and a locator', () => {
    expectTypeOf<ParseResult<UncheckedInvoice>>().toEqualTypeOf<{
      readonly diagnostics: readonly Issue[];
      readonly document: UncheckedInvoice;
      readonly dropped: readonly DroppedRoot[];
      readonly droppedAttributes: readonly DroppedAttribute[];
      readonly locate: (xpath: string) => IssueLocation | undefined;
      readonly ok: boolean;
    }>();
  });

  it('leaves every property of a parsed document optional but its kind', () => {
    const { document } = parseInvoice('');

    expectTypeOf(document.kind).toEqualTypeOf<'Invoice'>();
    expectTypeOf(document.id).toEqualTypeOf<string | undefined>();
  });
});
