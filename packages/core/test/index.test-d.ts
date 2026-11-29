import { PACKAGE_NAME } from '@albertfdp/core';
import { describe, expectTypeOf, it } from 'vitest';

describe('@albertfdp/core', () => {
  it('types PACKAGE_NAME as its string literal', () => {
    expectTypeOf(PACKAGE_NAME).toEqualTypeOf<'@albertfdp/core'>();
  });
});
