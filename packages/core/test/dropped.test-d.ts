import type { DroppedAttribute, DroppedElement, DroppedRoot, ModelPath } from '@einvoice-ts/core';

import { describe, expectTypeOf, it } from 'vitest';

describe('the records of dropped elements', () => {
  it('keep an element as XML: its name, XPath, attributes, text and children', () => {
    expectTypeOf<DroppedElement>().toEqualTypeOf<{
      readonly attributes: Readonly<Record<string, string>>;
      readonly children: readonly DroppedElement[];
      readonly name: string;
      readonly text?: string;
      readonly xpath: string;
    }>();
  });

  it('give an outermost one the model path of the element it sits in', () => {
    expectTypeOf<DroppedRoot>().toExtend<DroppedElement>();
    expectTypeOf<Exclude<keyof DroppedRoot, keyof DroppedElement>>().toEqualTypeOf<'parentPath'>();
    expectTypeOf<DroppedRoot['parentPath']>().toEqualTypeOf<ModelPath>();
  });

  it('keep an attribute of a held element with the model path of that element', () => {
    expectTypeOf<DroppedAttribute>().toEqualTypeOf<{
      readonly name: string;
      readonly path: ModelPath;
      readonly value: string;
      readonly xpath: string;
    }>();
  });
});
