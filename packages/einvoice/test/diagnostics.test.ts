import type { Issue } from '@albertfdp/einvoice';

import { createIssue } from '@albertfdp/einvoice';
import { describe, expect, it } from 'vitest';

import { withoutReportedEmptyElements } from '../src/diagnostics.ts';

/**
 * An issue.
 *
 * @param id - Its id.
 * @param xpath - Where it is.
 * @param data - Its data.
 * @returns The issue.
 */
function issue(id: string, xpath: string, data?: Readonly<Record<string, string>>): Issue {
  return createIssue({
    ...(data === undefined ? {} : { data }),
    id,
    message: id,
    path: [],
    severity: 'fatal',
    source: 'rule',
    xpath,
  });
}

describe('withoutReportedEmptyElements', () => {
  const empty = issue('EINV-XML-EMPTY', '/ubl:Invoice/cbc:Note');
  const unknown = issue('EINV-XML-UNKNOWN-ELEMENT', '/ubl:Invoice/cbc:Note');

  it('drops EINV-XML-EMPTY where EINV-XSD-LEXICAL is reported', () => {
    expect(
      withoutReportedEmptyElements(
        [empty, unknown],
        [issue('EINV-XSD-LEXICAL', '/ubl:Invoice/cbc:Note')],
      ),
    ).toEqual([unknown]);
  });

  it('drops EINV-XML-EMPTY where PEPPOL-EN16931-R008 names the element, by its data or its path', () => {
    expect(
      withoutReportedEmptyElements(
        [empty],
        [issue('PEPPOL-EN16931-R008', '/ubl:Invoice', { xpath: '/ubl:Invoice/cbc:Note' })],
      ),
    ).toEqual([]);
    expect(
      withoutReportedEmptyElements(
        [empty],
        [issue('PEPPOL-EN16931-R008', '/ubl:Invoice/cbc:Note')],
      ),
    ).toEqual([]);
  });

  it('keeps EINV-XML-EMPTY elsewhere, and under any other issue', () => {
    expect(
      withoutReportedEmptyElements(
        [empty],
        [
          issue('PEPPOL-EN16931-R008', '/ubl:Invoice', { xpath: '/ubl:Invoice/cbc:UUID' }),
          issue('EINV-XSD-LEXICAL', '/ubl:Invoice/cbc:DueDate'),
          issue('BR-01', '/ubl:Invoice/cbc:Note'),
        ],
      ),
    ).toEqual([empty]);
  });
});
