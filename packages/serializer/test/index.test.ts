import * as serializer from '@albertfdp/serializer';
import { describe, expect, it } from 'vitest';

describe('@albertfdp/serializer', () => {
  it('exports serialize and its package name, and nothing else', () => {
    expect(Object.keys(serializer).toSorted()).toStrictEqual(['PACKAGE_NAME', 'serialize']);
    expect(serializer.PACKAGE_NAME).toBe('@albertfdp/serializer');
  });
});
