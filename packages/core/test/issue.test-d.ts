import type {
  Issue,
  IssueInput,
  IssueLocation,
  ModelPath,
  RulesetInfo,
  Severity,
} from '@einvoice-ts/core';

import { createIssue } from '@einvoice-ts/core';
import { describe, expectTypeOf, it } from 'vitest';

/** Keys of `T` that may be omitted. */
type OptionalKeys<T> = {
  [K in keyof T]-?: object extends Pick<T, K> ? K : never;
}[keyof T];

describe('Severity', () => {
  it('is the closed set of Schematron flags', () => {
    expectTypeOf<Severity>().toEqualTypeOf<'fatal' | 'warning'>();
  });
});

describe('ModelPath', () => {
  it('is a read-only sequence of property names and array indexes', () => {
    expectTypeOf<ModelPath>().toEqualTypeOf<readonly (number | string)[]>();
  });
});

describe('Issue', () => {
  it('types the required fields', () => {
    expectTypeOf<Issue['id']>().toEqualTypeOf<string>();
    expectTypeOf<Issue['severity']>().toEqualTypeOf<Severity>();
    expectTypeOf<Issue['message']>().toEqualTypeOf<string>();
    expectTypeOf<Issue['path']>().toEqualTypeOf<ModelPath>();
    expectTypeOf<Issue['pathString']>().toEqualTypeOf<string>();
    expectTypeOf<Issue['xpath']>().toEqualTypeOf<string>();
    expectTypeOf<Issue['source']>().toEqualTypeOf<'rule' | 'structure'>();
  });

  it('types the optional fields', () => {
    expectTypeOf<Issue['bt']>().toEqualTypeOf<readonly string[] | undefined>();
    expectTypeOf<Issue['docsUrl']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Issue['location']>().toEqualTypeOf<IssueLocation | undefined>();
    expectTypeOf<Issue['contextPath']>().toEqualTypeOf<ModelPath | undefined>();
    expectTypeOf<Issue['contextXPath']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Issue['family']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Issue['ruleset']>().toEqualTypeOf<RulesetInfo | undefined>();
    expectTypeOf<Issue['definedBy']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Issue['data']>().toEqualTypeOf<Readonly<Record<string, string>> | undefined>();
  });

  it('makes exactly the reported metadata optional', () => {
    expectTypeOf<OptionalKeys<Issue>>().toEqualTypeOf<
      | 'bt'
      | 'contextPath'
      | 'contextXPath'
      | 'data'
      | 'definedBy'
      | 'docsUrl'
      | 'family'
      | 'location'
      | 'ruleset'
    >();
  });

  it('describes a source location by offset, line and column', () => {
    expectTypeOf<IssueLocation>().toEqualTypeOf<{
      readonly column: number;
      readonly line: number;
      readonly offset: number;
    }>();
  });

  it('names the ruleset that produced the issue', () => {
    expectTypeOf<RulesetInfo>().toEqualTypeOf<{
      readonly id: string;
      readonly ids: readonly string[];
      readonly version: string;
      readonly versions: readonly string[];
    }>();
  });

  it('is read-only', () => {
    expectTypeOf<Readonly<Issue>>().toEqualTypeOf<Issue>();

    const issue = createIssue({
      id: 'BR-01',
      message: 'An Invoice shall have a Specification identifier.',
      path: ['customizationId'],
      severity: 'fatal',
      source: 'rule',
      xpath: '/*/cbc:CustomizationID',
    });

    // @ts-expect-error -- issues are immutable once created
    issue.id = 'BR-02';
  });
});

describe('createIssue', () => {
  it('returns an Issue and only makes pathString optional in its input', () => {
    expectTypeOf(createIssue).returns.toEqualTypeOf<Issue>();
    expectTypeOf<IssueInput>().toEqualTypeOf<
      Omit<Issue, 'pathString'> & { readonly pathString?: string }
    >();
  });

  it('rejects a severity outside the Schematron flags', () => {
    expectTypeOf<IssueInput['severity']>().toEqualTypeOf<Severity>();

    createIssue({
      id: 'BR-01',
      message: 'An Invoice shall have a Specification identifier.',
      path: ['customizationId'],
      // @ts-expect-error -- 'error' is not a Severity
      severity: 'error',
      source: 'rule',
      xpath: '/*/cbc:CustomizationID',
    });
  });
});
