/**
 * The lexical spaces the UBL 2.1 structure step checks, each value judged as xmllint judges it on
 * the pinned UBL 2.1 schemas: `structure-xmllint.test.ts` runs the same table through xmllint.
 */
import { describe, expect, it } from 'vitest';

import { inLexicalSpace } from '../src/oioubl/lexical.ts';
import { LEXICAL_CASES } from './lexical-cases.ts';

describe('inLexicalSpace', () => {
  it.each(Object.entries(LEXICAL_CASES))('judges %s values as xmllint does', (type, cases) => {
    expect({
      invalid: cases.invalid.filter((value) => inLexicalSpace(type, value)),
      valid: cases.valid.filter((value) => !inLexicalSpace(type, value)),
    }).toEqual({ invalid: [], valid: [] });
  });

  it('takes any text for a string type', () => {
    expect(inLexicalSpace('string', ' x ')).toBe(true);
    expect(inLexicalSpace('normalizedString', '\tx\n')).toBe(true);
  });
});
