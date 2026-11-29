import { PACKAGE_NAME } from '@einvoice-ts/core';
import { describe, expectTypeOf, it } from 'vitest';

describe('@einvoice-ts/core', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@einvoice-ts/core'>();
  });
});
