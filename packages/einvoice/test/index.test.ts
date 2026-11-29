import * as core from '@albertfdp/core';
import * as codelists from '@albertfdp/core/codelists';
import * as schema from '@albertfdp/core/schema';
import * as einvoice from '@albertfdp/einvoice';
import * as umbrellaCodelists from '@albertfdp/einvoice/codelists';
import * as umbrellaSchema from '@albertfdp/einvoice/schema';
import * as parser from '@albertfdp/parser';
import * as serializer from '@albertfdp/serializer';
import * as validator from '@albertfdp/validator';
import { describe, expect, it } from 'vitest';

/** The packages the umbrella re-exports, by name. */
const PACKAGES: Readonly<Record<string, object>> = {
  '@albertfdp/core': core,
  '@albertfdp/parser': parser,
  '@albertfdp/serializer': serializer,
  '@albertfdp/validator': validator,
};

/**
 * The names under which a module exposes a value other than the one another module has.
 *
 * @param reexporting - The module that re-exports.
 * @param original - The module it re-exports.
 * @returns The names of `original` that `reexporting` lacks or binds to something else.
 */
function differences(reexporting: object, original: object): string[] {
  const values = new Map(Object.entries(reexporting));
  return Object.entries(original)
    .filter(([name, value]) => name !== 'PACKAGE_NAME' && values.get(name) !== value)
    .map(([name]) => name);
}

describe('@albertfdp/einvoice', () => {
  it('exports its own package name, not one of the packages it re-exports', () => {
    expect(einvoice.PACKAGE_NAME).toBe('@albertfdp/einvoice');
  });

  it.each(Object.entries(PACKAGES))('re-exports every runtime value of %s', (_name, module) => {
    expect(differences(einvoice, module)).toEqual([]);
  });

  it('adds validateXml and nothing else at runtime', () => {
    const reexported = new Set(Object.values(PACKAGES).flatMap((module) => Object.keys(module)));

    expect(Object.keys(einvoice).filter((name) => !reexported.has(name))).toEqual(['validateXml']);
  });
});

describe('the subpaths of @albertfdp/einvoice', () => {
  it('re-expose @albertfdp/core/codelists as ./codelists', () => {
    expect(Object.keys(umbrellaCodelists)).toEqual(Object.keys(codelists));
    expect(differences(umbrellaCodelists, codelists)).toEqual([]);
  });

  it('re-expose @albertfdp/core/schema as ./schema', () => {
    expect(Object.keys(umbrellaSchema)).toEqual(Object.keys(schema));
    expect(differences(umbrellaSchema, schema)).toEqual([]);
  });
});
