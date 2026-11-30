/**
 * The shadow run's comparison and report, without Java: what counts as a disagreement between the
 * evaluator and Saxon, the per-rule counts, and the report files (the parity and mutation runs
 * compare the whole corpus with Saxon's reports).
 */
import { NS } from '@einvoice-ts/core';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { ShadowDisagreement } from './cen-shadow.ts';

import { extractSchematron } from './cen-evaluator.ts';
import {
  compareShadow,
  formatShadowDisagreement,
  saxonErrorCode,
  shadowDocuments,
  shadowRun,
  writeShadowReport,
} from './cen-shadow.ts';
import { SCHEMATRON_ERROR_ID } from './compare.ts';

const at = (location: string, id = 'BR-01', flag = 'fatal') => ({ flag, id, location });
const failure = {
  code: 'FORG0001',
  id: 'BR-02',
  location: '/',
  message: 'Cannot cast "" to xs:decimal.',
};
const stop = 'Running the ISO Schematron validation failed. Error code: err:FORG0001 Reason: x';

describe('saxonErrorCode', () => {
  it("reads the code of Saxon's error", () => {
    expect(saxonErrorCode(stop)).toBe('FORG0001');
    expect(saxonErrorCode('Error code: XPTY0004')).toBe('XPTY0004');
    expect(saxonErrorCode('Saxon wrote no report')).toBeUndefined();
  });
});

describe('compareShadow', () => {
  it('agrees on the same failed asserts, in any order', () => {
    const asserts = [at('/a'), at('/b'), at('/a', 'BR-02')];
    expect(compareShadow('d', { asserts }, { asserts: asserts.toReversed(), errors: [] })).toEqual(
      [],
    );
  });

  it('reports an id each side fails where the other does not', () => {
    const differences = compareShadow(
      'd',
      { asserts: [at('/a'), at('/a'), at('/b', 'BR-02')] },
      { asserts: [at('/a'), at('/c', 'BR-03'), at('/b', 'BR-02', 'warning')], errors: [] },
    );
    expect(differences.map((entry) => [entry.id, entry.kind])).toEqual([
      ['BR-01', 'missing'],
      ['BR-02', 'missing'],
      ['BR-02', 'unexpected'],
      ['BR-03', 'unexpected'],
    ]);
    expect(differences[1]).toEqual({
      document: 'd',
      evaluator: ['warning /b'],
      id: 'BR-02',
      kind: 'missing',
      saxon: ['fatal /b'],
    });
  });

  it('agrees where both stop with the same code', () => {
    expect(compareShadow('d', { error: stop }, { asserts: [], errors: [failure] })).toEqual([]);
  });

  it('reports a stop on one side only, or with another code', () => {
    const error = (saxon: string[], evaluator: string[]): ShadowDisagreement => ({
      document: 'd',
      evaluator,
      id: SCHEMATRON_ERROR_ID,
      kind: 'error',
      saxon,
    });
    const ours = 'FORG0001 BR-02 at /: Cannot cast "" to xs:decimal.';
    expect(compareShadow('d', { error: stop }, { asserts: [at('/a')], errors: [] })).toEqual([
      error([stop], []),
    ]);
    expect(
      compareShadow('d', { error: stop }, { asserts: [], errors: [{ ...failure, code: 'X' }] }),
    ).toEqual([error([stop], ['X BR-02 at /: Cannot cast "" to xs:decimal.'])]);
    expect(compareShadow('d', { asserts: [] }, { asserts: [], errors: [failure] })).toEqual([
      error([], [ours]),
    ]);
    expect(compareShadow('d', { error: 'no code' }, { asserts: [], errors: [] })).toEqual([
      error(['no code'], []),
    ]);
  });
});

describe('shadowRun', () => {
  const table = extractSchematron(
    `<schema xmlns="http://purl.oclc.org/dsdl/schematron"><ns prefix="cbc" uri="${NS.cbc}"/><ns prefix="xs" uri="http://www.w3.org/2001/XMLSchema"/><pattern id="p"><rule context="cbc:Note"><assert id="N-1" flag="fatal" test=". != '0'">n</assert><assert id="N-2" flag="warning" test="xs:decimal(.) >= 0">m</assert></rule></pattern></schema>`,
  );
  const xml = (...notes: string[]): string =>
    `<Invoice xmlns="${NS.invoice}" xmlns:cbc="${NS.cbc}">${notes.map((note) => `<cbc:Note>${note}</cbc:Note>`).join('')}</Invoice>`;
  const note = (n: number): string => `/Q{${NS.invoice}}Invoice[1]/Q{${NS.cbc}}Note[${String(n)}]`;

  it('counts the documents, asserts and stops, per rule and in all', () => {
    const run = shadowRun(table, [
      { name: 'agrees', saxon: { asserts: [at(note(2), 'N-1')] }, xml: xml('1', '0') },
      { name: 'disagrees', saxon: { asserts: [] }, xml: xml('-1') },
      { name: 'stops', saxon: { error: stop }, xml: xml('x') },
    ]);
    expect(run).toEqual({
      agreeing: 2,
      checks: 8,
      disagreements: [
        {
          document: 'disagrees',
          evaluator: [`warning ${note(1)}`],
          id: 'N-2',
          kind: 'unexpected',
          saxon: [],
        },
      ],
      documents: 3,
      failedAsserts: 1,
      rules: [
        {
          disagreements: 0,
          evaluator: { documents: 1, reports: 1 },
          id: 'N-1',
          saxon: { documents: 1, reports: 1 },
        },
        {
          disagreements: 1,
          evaluator: { documents: 1, reports: 1 },
          id: 'N-2',
          saxon: { documents: 0, reports: 0 },
        },
      ],
      stopped: [{ document: 'stops', error: stop }],
    });
  });

  it('writes the report as JSON and Markdown', () => {
    const dir = mkdtempSync(join(tmpdir(), 'einvoice-shadow-'));
    try {
      const run = shadowRun(table, [
        { name: 'disagrees', saxon: { asserts: [] }, xml: xml('-1') },
        { name: 'stops', saxon: { error: stop }, xml: xml('x') },
      ]);
      writeShadowReport(join(dir, 'shadow.json'), run);
      expect(JSON.parse(readFileSync(join(dir, 'shadow.json'), 'utf8'))).toEqual(run);
      const markdown = readFileSync(join(dir, 'shadow.md'), 'utf8');
      expect(markdown).toContain('2 documents, 1 in agreement; 1 disagreements.');
      expect(markdown).toContain('| N-2 | 0 (0) | 1 (1) | 1 |');
      expect(markdown).toContain(
        `- disagrees: N-2 unexpected; Saxon nothing; evaluator warning ${note(1)}`,
      );
      expect(markdown).toContain(`- stops: ${stop}`);

      writeShadowReport(join(dir, 'clean.json'), shadowRun(table, []));
      expect(readFileSync(join(dir, 'clean.md'), 'utf8')).toContain('No rule has a disagreement.');
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });
});

describe('shadowDocuments', () => {
  it("takes the CEN Schematron's outcome of each parity document", () => {
    const outcome = { asserts: [] };
    expect(
      shadowDocuments([
        {
          name: 'd',
          outcomes: [
            { outcome: { error: 'peppol' }, source: 'peppol' },
            { outcome, source: 'cen' },
          ],
          xml: '<a/>',
        },
      ]),
    ).toEqual([{ name: 'd', saxon: outcome, xml: '<a/>' }]);
    expect(() => shadowDocuments([{ name: 'd', outcomes: [], xml: '<a/>' }])).toThrow(
      'The CEN Schematron did not run on d.',
    );
  });
});

describe('formatShadowDisagreement', () => {
  it('writes both sides on one line', () => {
    expect(
      formatShadowDisagreement({
        document: 'd',
        evaluator: ['fatal /a', 'fatal /b'],
        id: 'BR-01',
        kind: 'unexpected',
        saxon: [],
      }),
    ).toBe('d: BR-01 unexpected; Saxon nothing; evaluator fatal /a, fatal /b');
  });
});
