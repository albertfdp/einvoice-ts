import type * as core from '@albertfdp/core';
import type * as coreCodelists from '@albertfdp/core/codelists';
import type * as coreSchema from '@albertfdp/core/schema';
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
} from '@albertfdp/einvoice';
import type { CodeList, TaxCategoryCode } from '@albertfdp/einvoice/codelists';
import type { SchemaNode } from '@albertfdp/einvoice/schema';
import type * as parser from '@albertfdp/parser';
import type * as serializer from '@albertfdp/serializer';
import type * as validator from '@albertfdp/validator';

import { PACKAGE_NAME, validateXml } from '@albertfdp/einvoice';
import { describe, expectTypeOf, it } from 'vitest';

describe('@albertfdp/einvoice types', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@albertfdp/einvoice'>();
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

  it('takes the options of validate() without the diagnostics, which come from the parser', () => {
    expectTypeOf<ValidateXmlOptions>().toEqualTypeOf<Omit<ValidateOptions, 'diagnostics'>>();
    expectTypeOf(validateXml).parameter(0).toEqualTypeOf<string>();
    expectTypeOf(validateXml).parameter(1).toEqualTypeOf<undefined | ValidateXmlOptions>();
    // @ts-expect-error the diagnostics are the parser's, not the caller's
    validateXml('<Invoice/>', { diagnostics: [] });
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
