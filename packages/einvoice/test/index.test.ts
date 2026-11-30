import * as core from '@einvoice-ts/core';
import * as codelists from '@einvoice-ts/core/codelists';
import * as schema from '@einvoice-ts/core/schema';
import * as ubl from '@einvoice-ts/core/ubl';
import * as parser from '@einvoice-ts/parser';
import * as parserOioubl from '@einvoice-ts/parser/oioubl';
import * as serializer from '@einvoice-ts/serializer';
import * as validator from '@einvoice-ts/validator';
import * as validatorOioubl from '@einvoice-ts/validator/oioubl';
import * as einvoice from 'einvoice-ts';
import * as umbrellaCodelists from 'einvoice-ts/codelists';
import * as umbrellaOioubl from 'einvoice-ts/oioubl';
import * as umbrellaSchema from 'einvoice-ts/schema';
import * as umbrellaUbl from 'einvoice-ts/ubl';
import { describe, expect, it } from 'vitest';

/** The packages the umbrella re-exports, by name. */
const PACKAGES: Readonly<Record<string, object>> = {
  '@einvoice-ts/core': core,
  '@einvoice-ts/parser': parser,
  '@einvoice-ts/serializer': serializer,
  '@einvoice-ts/validator': validator,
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

describe('einvoice-ts', () => {
  it('exports its own package name, not one of the packages it re-exports', () => {
    expect(einvoice.PACKAGE_NAME).toBe('einvoice-ts');
  });

  it.each(Object.entries(PACKAGES))('re-exports every runtime value of %s', (_name, module) => {
    expect(differences(einvoice, module)).toEqual([]);
  });

  it('adds validateXml and nothing else at runtime', () => {
    const reexported = new Set(Object.values(PACKAGES).flatMap((module) => Object.keys(module)));

    expect(Object.keys(einvoice).filter((name) => !reexported.has(name))).toEqual(['validateXml']);
  });
});

describe('the subpaths of einvoice-ts', () => {
  it('re-expose @einvoice-ts/core/codelists as ./codelists', () => {
    expect(Object.keys(umbrellaCodelists)).toEqual(Object.keys(codelists));
    expect(differences(umbrellaCodelists, codelists)).toEqual([]);
  });

  it('re-expose @einvoice-ts/core/schema as ./schema', () => {
    expect(Object.keys(umbrellaSchema)).toEqual(Object.keys(schema));
    expect(differences(umbrellaSchema, schema)).toEqual([]);
  });

  it('re-expose @einvoice-ts/core/ubl as ./ubl', () => {
    expect(Object.keys(umbrellaUbl).sort()).toEqual([
      'UBL_NAMESPACE_URIS',
      'childrenOf',
      'readUbl',
      'wildcardOf',
    ]);
    expect(differences(umbrellaUbl, ubl)).toEqual([]);
  });

  it('expose parse() and OIOUBL_RULESET of the packages’ ./oioubl, and validate(), as ./oioubl', () => {
    expect(Object.keys(umbrellaOioubl).sort()).toEqual(['OIOUBL_RULESET', 'parse', 'validate']);
    expect(umbrellaOioubl.parse).toBe(parserOioubl.parse);
    expect(umbrellaOioubl.OIOUBL_RULESET).toBe(validatorOioubl.OIOUBL_RULESET);
  });
});
