import type { Issue, IssueInput, IssueLocation } from '@einvoice-ts/core';

import { createIssue } from '@einvoice-ts/core';
import { describe, expect, it } from 'vitest';

import { withSourceLocations } from '../src/locations.ts';

/**
 * A made-up position, distinct per line.
 *
 * @param line - The line.
 * @returns The position.
 */
const at = (line: number): IssueLocation => ({ column: 1, line, offset: line * 10 });

/** The elements the made-up source has, by XPath. */
const SOURCE: Readonly<Record<string, IssueLocation>> = {
  '/ubl:Invoice': at(2),
  '/ubl:Invoice/cbc:ID': at(3),
  '/ubl:Invoice/cbc:Note[2]': at(4),
};

/**
 * A locator over {@link SOURCE} that remembers what it was asked.
 *
 * @returns The locator and the XPaths it was called with.
 */
function recordingLocator(): {
  asked: unknown[];
  locate: (xpath: string) => IssueLocation | undefined;
} {
  const asked: unknown[] = [];
  return {
    asked,
    locate: (xpath) => {
      asked.push(xpath);
      return SOURCE[xpath];
    },
  };
}

/**
 * A rule issue at an XPath the source does not have, with the given fields on top.
 *
 * @param fields - The fields to set.
 * @returns The issue.
 */
const issue = (fields: Partial<IssueInput> = {}): Issue =>
  createIssue({
    id: 'BR-01',
    message: 'A message.',
    path: [],
    severity: 'fatal',
    source: 'rule',
    xpath: '/ubl:Invoice/cbc:Missing',
    ...fields,
  });

describe('withSourceLocations', () => {
  it('locates an issue at data.xpath first, which a rule sets to name the element it is about', () => {
    const { locate } = recordingLocator();
    const [located] = withSourceLocations(
      [
        issue({
          contextXPath: '/ubl:Invoice',
          data: { xpath: '/ubl:Invoice/cbc:Note[2]' },
          xpath: '/ubl:Invoice/cbc:ID',
        }),
      ],
      locate,
    );

    expect(located?.location).toEqual(at(4));
  });

  it('then at its own XPath', () => {
    const { locate } = recordingLocator();
    const [located] = withSourceLocations(
      [
        issue({
          contextXPath: '/ubl:Invoice',
          data: { xpath: '/ubl:Invoice/cbc:Gone' },
          xpath: '/ubl:Invoice/cbc:ID',
        }),
      ],
      locate,
    );

    expect(located?.location).toEqual(at(3));
  });

  it('then at contextXPath', () => {
    const { locate } = recordingLocator();
    const [located] = withSourceLocations(
      [issue({ contextXPath: '/ubl:Invoice', data: { xpath: '/ubl:Invoice/cbc:Gone' } })],
      locate,
    );

    expect(located?.location).toEqual(at(2));
  });

  it('reads data.xpath only when it is a string', () => {
    const { asked, locate } = recordingLocator();
    const data = { xpath: 42 } as unknown as Readonly<Record<string, string>>;
    const [located] = withSourceLocations([issue({ contextXPath: '/ubl:Invoice', data })], locate);

    expect(located?.location).toEqual(at(2));
    expect(asked).toEqual(['/ubl:Invoice/cbc:Missing', '/ubl:Invoice']);
  });

  it('leaves an issue it cannot place as it was, without a location property', () => {
    const { locate } = recordingLocator();
    const unplaced = issue();
    const [result] = withSourceLocations([unplaced], locate);

    expect(result).toBe(unplaced);
    expect(Object.hasOwn(result!, 'location')).toBe(false);
  });

  it('never replaces a location the issue already has, and does not look it up', () => {
    const { asked, locate } = recordingLocator();
    const parsed = issue({ location: at(9), source: 'structure', xpath: '/ubl:Invoice/cbc:ID' });
    const [result] = withSourceLocations([parsed], locate);

    expect(result).toBe(parsed);
    expect(asked).toEqual([]);
  });

  it('keeps every issue, in order', () => {
    const { locate } = recordingLocator();
    const issues = [
      issue({ id: 'A' }),
      issue({ id: 'B', xpath: '/ubl:Invoice' }),
      issue({ id: 'C' }),
    ];

    expect(withSourceLocations(issues, locate).map((found) => found.id)).toEqual(['A', 'B', 'C']);
  });
});
