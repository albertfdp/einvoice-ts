import * as serializer from '@einvoice-ts/serializer';
import { describe, expect, it } from 'vitest';

describe('@einvoice-ts/serializer', () => {
  it('exports serialize and its package name, and nothing else', () => {
    expect(Object.keys(serializer).toSorted()).toStrictEqual(['PACKAGE_NAME', 'serialize']);
    expect(serializer.PACKAGE_NAME).toBe('@einvoice-ts/serializer');
  });
});
