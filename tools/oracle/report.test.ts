import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { KnownOracleDifference } from './known-oracle-differences.ts';
import type { ParityDocument, Verdicts } from './parity.ts';

import { readSpecFile } from '../../scripts/lib/spec-files.ts';
import { SCHEMATRON_ERROR_ID } from './compare.ts';
import {
  classify,
  compareOne,
  contextOf,
  ownIdCounts,
  unallowedMismatches,
  verdictMismatches,
  XSD_ID,
} from './parity.ts';
import { formatDifference, formatMismatch, paritySummary, writeReport } from './report.ts';

const ACCEPTED: Verdicts = {
  library: 'accept',
  official: 'accept',
  schematron: 'accept',
  xsd: 'valid',
  xsdStandIns: [],
};

const document = (
  name: string,
  differences: ParityDocument['differences'],
  oracle: [string, number][] = [],
  verdicts: Verdicts = ACCEPTED,
): ParityDocument => ({
  asserts: [],
  composition: 'peppol',
  differences,
  issues: [],
  name,
  oracle: new Map(oracle),
  ours: new Map([['EINV-XML-ORDER', 2], ...oracle]),
  outcomes: [],
  part: 'probe',
  verdicts,
  xml: '<Invoice/>',
  xsdErrors: [],
});

const missingBr01 = {
  id: 'BR-01',
  kind: 'missing' as const,
  oracle: ['/ubl:Invoice[1]'],
  ours: [],
};
const known: KnownOracleDifference = {
  category: 'dropped-element',
  link: 'https://example.test',
  matches: (difference) => difference.id === 'BR-01',
  reason: 'because',
  title: 'BR-01 is known',
};

describe('classify', () => {
  it('sorts each difference into the first known difference that matches it, or the unexplained', () => {
    const documents = [
      document(
        'a',
        [missingBr01, { id: 'BR-02', kind: 'unexpected', oracle: [], ours: ['/ubl:Invoice[1]'] }],
        [['BR-01', 1]],
      ),
    ];
    const { explained, explanationOf, unexplained } = classify(documents, [known]);

    expect(explained.get(known)).toEqual([{ ...missingBr01, document: 'a' }]);
    expect(explanationOf.get(missingBr01)).toBe(known);
    expect(unexplained.map(formatDifference)).toEqual([
      'a: unexpected BR-02 (Schematron: -; validateXml: /ubl:Invoice[1])',
    ]);
  });
});

describe('paritySummary / ownIdCounts / writeReport', () => {
  const documents = [
    document('a', [missingBr01], [['BR-01', 1]]),
    document(
      'b',
      [
        { id: SCHEMATRON_ERROR_ID, kind: 'error', oracle: ['cen: boom'], ours: [] },
        { id: XSD_ID, kind: 'missing', oracle: ['bad'], ours: [] },
      ],
      [
        ['BR-01', 2],
        ['BR-CO-10', 1],
      ],
      { ...ACCEPTED, official: 'reject', schematron: 'error', xsd: 'invalid' },
    ),
  ];
  const classification = classify(documents, [known]);

  it('counts per rule how often and in how many documents the Schematron fired it, and the verdicts', () => {
    expect(paritySummary(documents, classification, 4)).toEqual({
      corpus: { documents: 2, excluded: 4, parts: { probe: 2 } },
      knownDifferences: { 'BR-01 is known': { category: 'dropped-element', differences: 1 } },
      rules: {
        'BR-01': { documents: 2, knownDifferences: ['dropped-element'], reports: 3 },
        'BR-CO-10': { documents: 1, knownDifferences: [], reports: 1 },
      },
      verdicts: {
        bothAccept: 1,
        bothReject: 0,
        libraryAcceptsOfficialRejects: 1,
        libraryRejectsOfficialAccepts: 0,
        rejectedOnlyByXsd: 0,
      },
    });
    expect(ownIdCounts(documents)).toEqual({ 'EINV-XML-ORDER': 4 });
  });

  it('writes the JSON and Markdown reports, with the verdict mismatches', () => {
    const directory = mkdtempSync(join(tmpdir(), 'oracle-report-'));
    try {
      const path = join(directory, 'reports', 'parity.json');
      writeReport(path, 'Parity', {
        classification,
        corpus: {
          excluded: [{ name: 'order', reason: '<Order> is not an invoice or credit note' }],
        },
        documents,
        known: [known],
      });

      expect(JSON.parse(readFileSync(path, 'utf8'))).toMatchObject({
        documents: 2,
        explained: [{ differences: 1, title: 'BR-01 is known' }],
        ownIds: { 'EINV-XML-ORDER': 4 },
        verdicts: { libraryAcceptsOfficialRejects: 1 },
      });
      const markdown = readFileSync(path.replace(/\.json$/, '.md'), 'utf8');
      expect(markdown).toContain(
        '| [BR-01 is known](https://example.test) | dropped-element | 1 |',
      );
      expect(markdown).toContain(
        '- b: error (schematron error) (Schematron: cen: boom; validateXml: -)',
      );
      expect(markdown).toContain(
        '- b: validateXml accepts, the official pipeline rejects ((schematron error), (xsd)) - UNEXPLAINED',
      );
      expect(markdown).toContain('- order: <Order> is not an invoice or credit note');
    } finally {
      rmSync(directory, { force: true, recursive: true });
    }
  });
});

describe('compareOne', () => {
  const INVOICE_NS = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
  const empty = `<Invoice xmlns="${INVOICE_NS}"/>`;
  const br01 = { flag: 'fatal', id: 'BR-01', location: `/Q{${INVOICE_NS}}Invoice[1]` };

  it('compares a document with the failed asserts of every Schematron file, and gives the verdicts', () => {
    const compared = compareOne({ name: 'empty', part: 'probe', scope: 'cen', xml: empty }, [
      { outcome: { asserts: [br01] }, source: 'cen' },
    ]);

    expect(compared.composition).toBe('en16931');
    expect(compared.oracle.get('BR-01')).toBe(1);
    expect(compared.differences.some((difference) => difference.id === 'BR-01')).toBe(false);
    expect(compared.verdicts).toMatchObject({
      library: 'reject',
      official: 'reject',
      schematron: 'reject',
      xsd: 'valid',
    });
  });

  it('keeps comparing the Schematron file that ran when the other one could not evaluate the document', () => {
    const compared = compareOne({ name: 'empty', part: 'probe', scope: 'peppol', xml: empty }, [
      { outcome: { asserts: [br01] }, source: 'cen' },
      { outcome: { error: 'boom' }, source: 'peppol' },
    ]);

    expect(compared.asserts).toEqual([br01]);
    expect(compared.verdicts.schematron).toBe('error');
    expect(compared.differences[0]).toEqual({
      id: SCHEMATRON_ERROR_ID,
      kind: 'error',
      oracle: ['peppol: boom'],
      ours: expect.arrayContaining(['BR-01', 'PEPPOL-EN16931-R001']),
    });
    // The Peppol rules the library reports are not compared with a file that did not run.
    expect(
      compared.differences.filter((difference) => difference.id.startsWith('PEPPOL-')),
    ).toEqual([]);
    expect(
      compared.differences.filter((difference) => difference.id.startsWith('BR-')),
    ).not.toEqual([]);
  });

  it('records an XSD difference when the verdicts differ through the XSD step alone', () => {
    const base = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');
    const ran = [
      { outcome: { asserts: [] }, source: 'cen' as const },
      { outcome: { asserts: [] }, source: 'peppol' as const },
    ];

    const accepted = compareOne({ name: 'base', part: 'probe', scope: 'peppol', xml: base }, ran, [
      'not expected',
    ]);
    expect(accepted.verdicts).toMatchObject({
      library: 'accept',
      official: 'reject',
      xsd: 'invalid',
    });
    expect(accepted.differences).toEqual([
      { id: XSD_ID, kind: 'missing', oracle: ['not expected'], ours: [] },
    ]);

    const unknown = base.replace(
      '<cbc:ID>Snippet1</cbc:ID>',
      '<cbc:ID>Snippet1</cbc:ID><cbc:Foo>1</cbc:Foo>',
    );
    const rejected = compareOne(
      { name: 'unknown', part: 'probe', scope: 'peppol', xml: unknown },
      ran,
    );
    expect(rejected.verdicts).toMatchObject({
      library: 'reject',
      official: 'accept',
      xsd: 'valid',
    });
    expect(rejected.differences).toEqual([
      { id: XSD_ID, kind: 'unexpected', oracle: [], ours: ['EINV-XML-UNKNOWN-ELEMENT'] },
    ]);

    // A fatal structural check is recorded even beside fatal rules the official pipeline lacks.
    const secondLegalEntity = base.replace(
      /<cac:PartyLegalEntity>\s*<cbc:RegistrationName>SupplierOfficialName Ltd<\/cbc:RegistrationName>/,
      '<cac:PartyLegalEntity><cbc:CompanyID>1</cbc:CompanyID></cac:PartyLegalEntity><cac:PartyLegalEntity>',
    );
    const stricter = compareOne(
      { name: 'second', part: 'probe', scope: 'peppol', xml: secondLegalEntity },
      ran,
    );
    expect(stricter.verdicts).toMatchObject({ library: 'reject', official: 'accept' });
    expect(stricter.issues.some((issue) => issue.id === 'BR-06')).toBe(true);
    expect(stricter.differences).toContainEqual({
      id: XSD_ID,
      kind: 'unexpected',
      oracle: [],
      ours: ['EINV-XML-CARDINALITY'],
    });
  });

  it('knows the Schematron context of the index ids', () => {
    expect(contextOf('BR-01')).toBe('/ubl:Invoice | /cn:CreditNote');
    expect(contextOf('NOT-AN-ID')).toBeUndefined();
  });
});

describe('verdictMismatches / unallowedMismatches', () => {
  const acceptable: KnownOracleDifference = {
    category: 'postponed-national',
    link: 'https://example.test/17',
    matches: (difference) => difference.id === 'NL-R-001',
    reason: 'postponed',
    title: 'postponed',
  };
  const tracked: KnownOracleDifference = {
    allowsAcceptance: true,
    category: 'library-bug',
    link: 'https://example.test/83',
    matches: (difference) => difference.id === 'BR-CL-14',
    reason: 'tracked',
    title: 'tracked',
  };
  const untracked: KnownOracleDifference = {
    ...tracked,
    allowsAcceptance: false,
    title: 'untracked',
  };
  const rejects: Verdicts = { ...ACCEPTED, official: 'reject', schematron: 'reject' };
  const accepted = (id: string): ParityDocument => ({
    ...document(id, [{ id, kind: 'missing', oracle: ['/ubl:Invoice[1]'], ours: [] }], [], rejects),
    asserts: [{ flag: 'fatal', id, location: '/ubl:Invoice[1]' }],
  });

  it('explains a mismatch by the known differences on the fatal ids behind it', () => {
    const documents = [accepted('NL-R-001'), accepted('BR-CL-14'), accepted('BR-99')];
    const mismatches = verdictMismatches(documents, classify(documents, [acceptable, tracked]));

    expect(mismatches.map((mismatch) => [mismatch.name, mismatch.explainedBy])).toEqual([
      [
        'NL-R-001',
        [
          {
            allowsAcceptance: true,
            allowsRejection: false,
            category: 'postponed-national',
            title: 'postponed',
          },
        ],
      ],
      [
        'BR-CL-14',
        [
          {
            allowsAcceptance: true,
            allowsRejection: false,
            category: 'library-bug',
            title: 'tracked',
          },
        ],
      ],
      ['BR-99', []],
    ]);
    expect(unallowedMismatches(mismatches).map(formatMismatch)).toEqual([
      'BR-99: validateXml accepts, the official pipeline rejects (BR-99) - UNEXPLAINED',
    ]);
  });

  it('does not let a library bug without allowsAcceptance excuse an acceptance', () => {
    const documents = [accepted('BR-CL-14')];

    expect(
      unallowedMismatches(verdictMismatches(documents, classify(documents, [untracked]))),
    ).toHaveLength(1);
  });

  it('lets only an entry marked allowsRejection excuse a rejection, however many other entries explain it', () => {
    const dropped: KnownOracleDifference = {
      category: 'dropped-element',
      link: 'https://example.test/42',
      matches: (difference) => difference.id === 'BR-06',
      reason: 'dropped',
      title: 'dropped',
    };
    const stricter: KnownOracleDifference = {
      allowsRejection: true,
      category: 'library-bug',
      link: 'https://example.test/87',
      matches: (difference) => difference.id === XSD_ID,
      reason: 'stricter',
      title: 'stricter',
    };
    const rejected: ParityDocument = {
      ...document(
        'rejected',
        [
          { id: 'BR-06', kind: 'unexpected', oracle: [], ours: ['/ubl:Invoice[1]'] },
          { id: XSD_ID, kind: 'unexpected', oracle: [], ours: ['EINV-XML-CARDINALITY'] },
        ],
        [],
        { ...ACCEPTED, library: 'reject', xsdStandIns: ['EINV-XML-CARDINALITY'] },
      ),
      issues: [
        { id: 'BR-06', severity: 'fatal', xpath: '/ubl:Invoice' },
        { id: 'EINV-XML-CARDINALITY', severity: 'fatal', xpath: '/ubl:Invoice' },
      ] as unknown as ParityDocument['issues'],
    };
    const unallowed = (known: KnownOracleDifference[]) =>
      unallowedMismatches(verdictMismatches([rejected], classify([rejected], known))).map(
        formatMismatch,
      );

    expect(unallowed([dropped])).toEqual([
      'rejected: validateXml rejects, the official pipeline accepts ((xsd), BR-06) - dropped-element: dropped',
    ]);
    expect(unallowed([dropped, stricter])).toEqual([]);
  });
});
