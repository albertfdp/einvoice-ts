import type * as core from '@einvoice-ts/core';
import type * as coreCodelists from '@einvoice-ts/core/codelists';
import type * as coreSchema from '@einvoice-ts/core/schema';
import type * as parser from '@einvoice-ts/parser';
import type * as serializer from '@einvoice-ts/serializer';
import type * as validator from '@einvoice-ts/validator';
import type {
  Document,
  Invoice,
  Issue,
  ParseResult,
  RulesetComposition,
  SerializeOptions,
  UncheckedInvoice,
  ValidateOptions,
  ValidateXmlOptions,
  ValidationResult,
  XmlValidationResult,
} from 'einvoice-ts';
import type { CodeList, TaxCategoryCode } from 'einvoice-ts/codelists';
import type { SchemaNode } from 'einvoice-ts/schema';

import { PACKAGE_NAME, validateXml } from 'einvoice-ts';
import { describe, expectTypeOf, it } from 'vitest';

describe('einvoice-ts types', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'einvoice-ts'>();
  });

  it('re-exports the types of the four packages unchanged', () => {
    expectTypeOf<Invoice>().toEqualTypeOf<core.Invoice>();
    expectTypeOf<Issue>().toEqualTypeOf<core.Issue>();
    expectTypeOf<ParseResult<UncheckedInvoice>>().toEqualTypeOf<
      parser.ParseResult<core.UncheckedInvoice>
    >();
    expectTypeOf<SerializeOptions>().toEqualTypeOf<serializer.SerializeOptions>();
    expectTypeOf<RulesetComposition>().toEqualTypeOf<validator.RulesetComposition>();
    expectTypeOf<ValidationResult>().toEqualTypeOf<validator.ValidationResult>();
  });

  it('re-exposes the code list and schema types on the subpaths', () => {
    expectTypeOf<CodeList>().toEqualTypeOf<coreCodelists.CodeList>();
    expectTypeOf<TaxCategoryCode>().toEqualTypeOf<coreCodelists.TaxCategoryCode>();
    expectTypeOf<SchemaNode>().toEqualTypeOf<coreSchema.SchemaNode>();
  });

  it('takes the options of validate() without the diagnostics and the dropped elements, which come from the parser', () => {
    expectTypeOf<ValidateXmlOptions>().toEqualTypeOf<
      Omit<ValidateOptions, 'diagnostics' | 'dropped'>
    >();
    expectTypeOf<keyof ValidateXmlOptions>().toEqualTypeOf<'ruleset'>();
    expectTypeOf(validateXml).parameter(0).toEqualTypeOf<string>();
    expectTypeOf(validateXml).parameter(1).toEqualTypeOf<undefined | ValidateXmlOptions>();
    // @ts-expect-error the diagnostics are the parser's, not the caller's
    validateXml('<Invoice/>', { diagnostics: [] });
    // @ts-expect-error so are the dropped elements
    validateXml('<Invoice/>', { dropped: [] });
  });

  it('returns a validation result with the raw parser diagnostics', () => {
    const result = validateXml('<Invoice/>');

    expectTypeOf(result).toEqualTypeOf<XmlValidationResult>();
    expectTypeOf(result).toExtend<ValidationResult>();
    expectTypeOf(result.diagnostics).toEqualTypeOf<readonly Issue[]>();
    if (result.ok) {
      expectTypeOf(result.document).toEqualTypeOf<Document>();
    } else {
      expectTypeOf(result.document).toEqualTypeOf<undefined>();
    }
  });
});
