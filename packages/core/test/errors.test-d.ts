import {
  DocumentKindError,
  EInvoiceError,
  InvalidDecimalError,
  RulesetError,
  UnsupportedDocumentError,
  ValidationError,
  XmlSyntaxError,
} from '@einvoice-ts/core';
import { describe, expectTypeOf, it } from 'vitest';

describe('error codes', () => {
  it('is a free-form string on the base class', () => {
    expectTypeOf<EInvoiceError['code']>().toEqualTypeOf<string>();
  });

  it('narrows to a literal on every subclass', () => {
    expectTypeOf<XmlSyntaxError['code']>().toEqualTypeOf<'EINV-XML-SYNTAX'>();
    expectTypeOf<UnsupportedDocumentError['code']>().toEqualTypeOf<'EINV-UNSUPPORTED-DOCUMENT'>();
    expectTypeOf<DocumentKindError['code']>().toEqualTypeOf<'EINV-DOCUMENT-KIND'>();
    expectTypeOf<InvalidDecimalError['code']>().toEqualTypeOf<'EINV-INVALID-DECIMAL'>();
    expectTypeOf<RulesetError['code']>().toEqualTypeOf<'EINV-RULESET'>();
    expectTypeOf<ValidationError['code']>().toEqualTypeOf<'EINV-VALIDATION'>();
  });
});
