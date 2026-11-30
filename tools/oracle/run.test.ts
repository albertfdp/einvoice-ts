import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { RunProcess } from './saxon.ts';

import { compileSchematron } from './compile.ts';
import { failureReason, formatOutcomes, runSchematron } from './run.ts';
import { saxon } from './saxon.ts';

const runtime = { classpath: 'saxon.jar', java: 'java' };
const stylesheet = { digest: 'a'.repeat(64), path: '/rules.xsl', source: 'cen' as const };

/**
 * A stand-in for Saxon in directory mode: one SVRL report per input, reporting `BR-01` for a
 * document containing `fail`, and failing like SchXslt2's terminating message for one containing
 * `boom`.
 *
 * @param calls - Receives the arguments of each call.
 * @returns The runner.
 */
function fakeSaxon(calls: string[][]): RunProcess {
  return (_command, args) => {
    calls.push([...args]);
    const input = args.find((arg) => arg.startsWith('-s:'))!.slice(3);
    const output = args.find((arg) => arg.startsWith('-o:'))!.slice(3);
    let stderr = '';
    for (const file of readdirSync(input)) {
      const xml = readFileSync(join(input, file), 'utf8');
      if (xml.includes('boom')) {
        writeFileSync(join(output, file), '');
        stderr += `Running the ISO Schematron validation failed with a dynamic error. Error code: err:FORG0001 Reason: boom\nWhile processing ${file}: Processing terminated by xsl:message\n`;
        continue;
      }
      const assert = xml.includes('fail')
        ? '<svrl:failed-assert id="BR-01" flag="fatal" location="/Q{urn:x}Invoice[1]"/>'
        : '';
      writeFileSync(
        join(output, file),
        `<svrl:schematron-output xmlns:svrl="http://purl.oclc.org/dsdl/svrl">${assert}</svrl:schematron-output>`,
      );
    }
    return { status: stderr === '' ? 0 : 2, stderr };
  };
}

let cacheDir: string;

beforeEach(() => {
  cacheDir = mkdtempSync(join(tmpdir(), 'oracle-run-'));
});

afterEach(() => {
  rmSync(cacheDir, { force: true, recursive: true });
});

describe('runSchematron', () => {
  it('runs every document in one directory-mode call, and serves repeats from the cache', () => {
    const calls: string[][] = [];
    const documents = [
      { name: 'ok', xml: '<Invoice/>' },
      { name: 'failing', xml: '<Invoice>fail</Invoice>' },
      { name: 'same as ok', xml: '<Invoice/>' },
    ];

    const outcomes = runSchematron(documents, stylesheet, runtime, {
      cacheDir,
      run: fakeSaxon(calls),
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]!.find((arg) => arg.startsWith('-xsl:'))).toBe('-xsl:/rules.xsl');
    expect([...outcomes]).toEqual([
      ['ok', { asserts: [] }],
      ['failing', { asserts: [{ flag: 'fatal', id: 'BR-01', location: '/Q{urn:x}Invoice[1]' }] }],
      ['same as ok', { asserts: [] }],
    ]);

    runSchematron(documents, stylesheet, runtime, { cacheDir, run: fakeSaxon(calls) });
    expect(calls).toHaveLength(1);
  });

  it('returns a document the Schematron cannot evaluate as an error, keeps the others, and caches only reports', () => {
    const calls: string[][] = [];
    const documents = [
      { name: 'broken', xml: '<Invoice>boom</Invoice>' },
      { name: 'ok', xml: '<Invoice/>' },
    ];
    const outcomes = runSchematron(documents, stylesheet, runtime, {
      cacheDir,
      run: fakeSaxon(calls),
    });

    expect(outcomes.get('broken')).toEqual({
      error:
        'Running the ISO Schematron validation failed with a dynamic error. Error code: err:FORG0001 Reason: boom',
    });
    expect(outcomes.get('ok')).toEqual({ asserts: [] });

    // The error is recomputed, so a transient failure never sticks; the report comes from the cache.
    const again = runSchematron(documents, stylesheet, runtime, {
      cacheDir,
      run: fakeSaxon(calls),
    });
    expect(calls).toHaveLength(2);
    expect(again.get('broken')).toEqual(outcomes.get('broken'));
  });

  it('fails on an infrastructure failure instead of blaming a document', () => {
    expect(() =>
      runSchematron([{ name: 'ok', xml: '<Invoice/>' }], stylesheet, runtime, {
        cacheDir,
        run: (command, args) => ({
          ...fakeSaxon([])(command, args),
          status: 1,
          stderr: 'JVM crashed',
        }),
      }),
    ).toThrow('Saxon exited with 1');
    expect(() =>
      runSchematron([{ name: 'lost', xml: '<Invoice>lost</Invoice>' }], stylesheet, runtime, {
        cacheDir,
        run: () => ({ status: 2, stderr: 'java.lang.OutOfMemoryError' }),
      }),
    ).toThrow('Saxon wrote no report for document');
  });
});

describe('formatOutcomes', () => {
  it('prints one line per failed assert and per document the Schematron could not evaluate', () => {
    const outcomes = new Map([
      ['a.xml', { asserts: [{ flag: 'fatal', id: 'F-INV012', location: '/Invoice[1]' }] }],
      ['b.xml', { asserts: [] }],
      ['c.xml', { error: 'Error code: FORG0001' }],
    ]);

    expect(formatOutcomes('oioubl', outcomes)).toEqual([
      'a.xml\toioubl\tfatal\tF-INV012\t/Invoice[1]',
      'c.xml\toioubl\terror\tError code: FORG0001',
    ]);
  });
});

describe('failureReason', () => {
  it('finds the reason before the file, or says the report is missing', () => {
    expect(
      failureReason('Error code: X Reason: y\nstuff\nWhile processing a.xml: z', 'a.xml'),
    ).toBe('Error code: X Reason: y');
    expect(failureReason('While processing a.xml: z', 'a.xml')).toBe('While processing a.xml: z');
    expect(failureReason('', 'a.xml')).toBe('Saxon wrote no report for a.xml');
  });
});

describe('compileSchematron', () => {
  it('transpiles each Schematron file once per set of inputs', () => {
    const calls: string[][] = [];
    const run: RunProcess = (_command, args) => {
      calls.push([...args]);
      writeFileSync(args.find((arg) => arg.startsWith('-o:'))!.slice(3), '<xsl:stylesheet/>');
      return { status: 0, stderr: '' };
    };
    const readSchematron = (source: 'cen' | 'peppol') => ({
      path: `/${source}.sch`,
      text: `<schema>${source}</schema>`,
    });
    const artifacts = {
      digest: 'd'.repeat(64),
      transpiler: 'jar:file:///x.jar!/content/transpile.xsl',
    };

    const sheets = compileSchematron(runtime, artifacts, { cacheDir, readSchematron, run });
    compileSchematron(runtime, artifacts, { cacheDir, readSchematron, run });

    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual(
      expect.arrayContaining(['-s:/cen.sch', '-xsl:jar:file:///x.jar!/content/transpile.xsl']),
    );
    expect(sheets.cen.path).toMatch(/xsl\/cen-[0-9a-f]{16}\.xsl$/);
    expect(sheets.peppol.digest).not.toBe(sheets.cen.digest);

    const bumped = compileSchematron(
      runtime,
      { ...artifacts, digest: 'e'.repeat(64) },
      { cacheDir, readSchematron, run },
    );
    expect(calls).toHaveLength(4);
    expect(bumped.cen.path).not.toBe(sheets.cen.path);
  });

  it('reports a failed compilation', () => {
    expect(() => {
      saxon(runtime, ['-s:x'], () => ({ status: 2, stderr: 'no such file' }));
    }).toThrow('Saxon -s:x exited with 2:\nno such file');
  });
});
