import type { CodeList, TaxCategoryCode, UnitCode } from '@einvoice-ts/core/codelists';

import {
  isTaxCategoryCode,
  TAX_CATEGORY_CODES,
  taxCategoryCodeList,
} from '@einvoice-ts/core/codelists/tax-category';
import { describe, expectTypeOf, it } from 'vitest';

describe('@einvoice-ts/core/codelists types', () => {
  it('types the codes as a readonly tuple of literals', () => {
    expectTypeOf(TAX_CATEGORY_CODES).toEqualTypeOf<
      readonly ['AE', 'B', 'E', 'G', 'K', 'L', 'M', 'O', 'S', 'Z']
    >();
  });

  it('derives the code union from the codes', () => {
    expectTypeOf<TaxCategoryCode>().toEqualTypeOf<
      'AE' | 'B' | 'E' | 'G' | 'K' | 'L' | 'M' | 'O' | 'S' | 'Z'
    >();
  });

  it('narrows an arbitrary string through the guard', () => {
    const narrow = (value: string): TaxCategoryCode | undefined =>
      isTaxCategoryCode(value) ? value : undefined;

    expectTypeOf(isTaxCategoryCode).guards.toEqualTypeOf<TaxCategoryCode>();
    expectTypeOf(narrow).returns.toEqualTypeOf<TaxCategoryCode | undefined>();
  });

  it('types each list value as the shared CodeList shape', () => {
    expectTypeOf(taxCategoryCodeList).toEqualTypeOf<CodeList>();
    expectTypeOf(taxCategoryCodeList.codes).toEqualTypeOf<readonly string[]>();
    expectTypeOf(taxCategoryCodeList.version).toEqualTypeOf<string | undefined>();
  });

  it('keeps the big lists as unions too, so a typo is a compile error', () => {
    expectTypeOf<'C62'>().toExtend<UnitCode>();
  });
});
