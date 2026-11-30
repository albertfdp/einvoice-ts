/**
 * The search for the OIOUBL rule table's text in what CI publishes: unit tests over a made-up
 * table (no OIOUBL test or message is kept here), then the real table, read from disk, against
 * every committed file.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { RuleTable, RuleTables } from '../../packages/validator/src/rule-table.ts';

import { OIOUBL_RULES } from '../../packages/validator/src/generated/oioubl.rules.generated.ts';
import rootConfig from '../../vitest.config.ts';
import { isGitCheckout } from './codegen.ts';
import { NEVER_COMMIT_MARK, UNCOMMITTED_GENERATED_FILES } from './generated-paths.ts';
import { REPO_ROOT } from './spec-lock.ts';
import {
  findTableText,
  lineFilter,
  loadTableStrings,
  scanFiles,
  SHARED_TABLE_STRINGS,
  tableStrings,
} from './table-text.ts';

const TEST = 'count(t:made-up-element) = 1 and t:another-made-up-element';
const LITERAL = 'A made-up message, long enough to be looked for in a file: ';
const VALUE = 'string-join(t:made-up-element/@t:attribute, " and ")';
const SELECT = "t:made-up-group[normalize-space(.) != '' and @t:kind]";
const GLOBAL = "concat(',', 'MADE-UP-CODE-ONE', ',', 'MADE-UP-CODE-TWO', ',')";
const BRANCH = "t:made-up-element[@t:attribute = 'a made-up value']";
const BRANCH_TEXT = 'A made-up branch text, long enough to be looked for';
const CONTEXT = 't:made-up-root/t:made-up-party/t:made-up-identifier';
const LET = 'normalize-space(t:made-up-party/t:made-up-identifier/@t:scheme)';
const UNAPPLIED = 't:made-up-unapplied-element/t:made-up-child-element';

const document: RuleTable = {
  globals: [
    { name: 'Codes', select: GLOBAL },
    {
      choose: [{ test: BRANCH, value: [BRANCH_TEXT] }, { value: [{ select: 'cbc:ID' }] }],
      name: 'Pick',
    },
  ],
  namespaces: {},
  patterns: [
    [
      { checks: [0, 1], context: CONTEXT, lets: [{ name: 'scheme', select: LET }] },
      { checks: [], context: `${UNAPPLIED}/t:no-check`, lets: [] },
    ],
  ],
  unapplied: [{ checks: [2], context: UNAPPLIED, lets: [] }],
};
const tables: RuleTables<'Invoice'> = {
  checks: [
    {
      id: 'F-X001',
      kind: 'assert',
      message: [LITERAL, { select: VALUE }, '.'],
      severity: 'fatal',
      test: TEST,
    },
    {
      groupBy: '@languageID',
      id: 'W-X002',
      kind: 'group',
      message: ['Twice'],
      select: SELECT,
      severity: 'warning',
    },
    { id: 'F-X003', kind: 'report', message: ['Short'], severity: 'fatal', test: 'cbc:ID' },
  ],
  documents: { Invoice: document },
  ruleset: 'made-up@0.0.1',
};
const strings = tableStrings(tables);

describe('tableStrings', () => {
  it('takes the long tests, selections, keys and message parts of each check, labelled by its id', () => {
    expect(strings.map(({ label }) => label).filter((label) => /[FW]-X/u.test(label))).toEqual([
      'the test of F-X001',
      'a message part of F-X001',
      'a message value of F-X001',
      'the selection of W-X002',
      'the context of Invoice rule 1.1 (F-X001)',
      '$scheme of Invoice rule 1.1 (F-X001)',
      'the context of Invoice unapplied rule 1 (F-X003)',
    ]);
    expect(strings.find(({ label }) => label === 'the never-commit mark')?.text).toBe(
      NEVER_COMMIT_MARK,
    );
  });

  it('takes the long globals, lets and rule contexts of each document type, labelled by their place', () => {
    expect(strings.map(({ label }) => label).filter((label) => !/[FW]-X/u.test(label))).toEqual([
      'the never-commit mark',
      'the global $Codes of Invoice',
      'the global $Pick of Invoice',
      'the global $Pick of Invoice',
      'the context of Invoice rule 1.2',
    ]);
    expect(strings.filter(({ label }) => label.includes('$Pick')).map(({ text }) => text)).toEqual([
      BRANCH,
      BRANCH_TEXT,
    ]);
  });

  it('leaves out what is shorter than the minimum, and the strings this repository shares', () => {
    expect(tableStrings(tables, { min: 10 }).map(({ label }) => label)).toContain(
      'the grouping key of W-X002',
    );
    expect(
      tableStrings(tables, { shared: ['the test of F-X001'] }).map(({ label }) => label),
    ).not.toContain('the test of F-X001');
  });
});

describe('findTableText', () => {
  it('finds a string as written, and names it by its label only', () => {
    expect(findTableText(`before ${TEST} after`, strings)).toEqual(['the test of F-X001']);
    expect(findTableText(`// ${NEVER_COMMIT_MARK}\n`, strings)).toEqual(['the never-commit mark']);
    expect(findTableText('nothing of the table', strings)).toEqual([]);
  });

  it('finds it in a coverage page, escaped and split by highlighting tags', () => {
    const html = `<span class="cstat-no">test</span>: <span>"${TEST.replace('=', '<span>=</span>')}"</span> ${LITERAL.replace(',', '&#x2c;').replace(':', '&#58;')} ${SELECT.replaceAll("'", '&#39;').replace('!=', '!&#x3D;')}`;
    expect(findTableText(html, strings)).toEqual([
      'a message part of F-X001',
      'the selection of W-X002',
      'the test of F-X001',
    ]);
    expect(findTableText(VALUE.replaceAll('"', '&quot;'), strings)).toEqual([
      'a message value of F-X001',
    ]);
  });

  it('finds it in JavaScript or JSON strings, in coloured output and across lines', () => {
    expect(findTableText(JSON.stringify({ value: VALUE }), strings)).toEqual([
      'a message value of F-X001',
    ]);
    expect(findTableText(`'${SELECT.replaceAll("'", "\\'")}'`, strings)).toEqual([
      'the selection of W-X002',
    ]);
    expect(findTableText(JSON.stringify([TEST.replace(' and ', '\n  and\t')]), strings)).toEqual([
      'the test of F-X001',
    ]);
    expect(findTableText(`\u001B[31m${TEST}\u001B[39m`, strings)).toEqual(['the test of F-X001']);
    expect(
      findTableText(`[F-X001] ${LITERAL.replace(', long', ',\n            long')}`, strings),
    ).toEqual(['a message part of F-X001']);
  });
});

describe('scanFiles', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'einvoice-table-text-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('names each file holding the text, in directories and in gzipped tarballs', async () => {
    mkdirSync(join(dir, 'coverage/validator'), { recursive: true });
    writeFileSync(join(dir, 'coverage/validator/rules.ts.html'), `<pre>${TEST}</pre>`);
    writeFileSync(join(dir, 'coverage/index.html'), '<p>All files</p>');
    writeFileSync(join(dir, 'validator-0.0.0.tgz'), gzipSync(`package/dist/index.js\0${LITERAL}`));
    writeFileSync(join(dir, 'parity.md'), 'No difference.');

    expect(
      await scanFiles([join(dir, 'coverage'), join(dir, 'validator-0.0.0.tgz')], strings),
    ).toEqual([
      { file: join(dir, 'coverage/validator/rules.ts.html'), labels: ['the test of F-X001'] },
      { file: join(dir, 'validator-0.0.0.tgz'), labels: ['a message part of F-X001'] },
    ]);
    expect(
      await scanFiles([join(dir, 'parity.md'), join(dir, 'coverage/index.html')], strings),
    ).toEqual([]);
  });

  it('counts the files it read', async () => {
    writeFileSync(join(dir, 'a.txt'), 'a');
    const counted: string[] = [];

    await scanFiles([dir], strings, (file) => counted.push(file));
    expect(counted).toEqual([join(dir, 'a.txt')]);
  });
});

describe('lineFilter', () => {
  it('passes the lines through and withholds each one holding the text, naming what it held', () => {
    const written: string[] = [];
    const filter = lineFilter(strings, (text) => written.push(text));

    filter.push(`ok 1\nexpected '${TEST.slice(0, 10)}`);
    filter.push(`${TEST.slice(10)}' to be true\nok 2\nlast, unterminated`);
    filter.end();
    expect(written.join('')).toBe(
      [
        'ok 1',
        '[table-text] withheld a line holding text of the OIOUBL rule table (the test of F-X001)',
        'ok 2',
        'last, unterminated',
      ].join('\n'),
    );
    expect(filter.withheld).toBe(1);
  });

  it('writes nothing for no output', () => {
    const written: string[] = [];
    const filter = lineFilter(strings, (text) => written.push(text));

    filter.end();
    expect(written).toEqual([]);
    expect(filter.withheld).toBe(0);
  });
});

describe('the OIOUBL rule table and what CI publishes', () => {
  it('stays out of the coverage reports CI uploads', () => {
    expect(rootConfig.test?.coverage?.exclude).toEqual(
      expect.arrayContaining([...UNCOMMITTED_GENERATED_FILES]),
    );
  });

  it('is read from disk, with its mark', async () => {
    const loaded = await loadTableStrings();
    // Compared as a boolean: a failing diff would print the strings.
    expect(JSON.stringify(loaded) === JSON.stringify(tableStrings(OIOUBL_RULES))).toBe(true);
    expect(loaded?.length).toBeGreaterThan(700);
    expect(await loadTableStrings(`${tmpdir()}/`)).toBeUndefined();
  });

  it('has no string in any committed file, except those this repository shares with it', async ({
    skip,
  }) => {
    skip(!isGitCheckout(), 'needs a git checkout to list the committed files');
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: REPO_ROOT, encoding: 'utf8' })
      .split('\0')
      .filter((path) => path !== '')
      .map((path) => `${REPO_ROOT}${path}`);
    const all = tableStrings(OIOUBL_RULES, { shared: [] });

    const hits = await scanFiles(tracked, all);
    expect(
      hits.map(({ file, labels }) => ({ file: file.slice(REPO_ROOT.length), labels })),
    ).toEqual([
      {
        file: 'packages/validator/src/generated/spec-index.generated.json',
        labels: ['a message value of F-LIB385', 'a message value of F-LIB404'],
      },
      {
        file: 'packages/validator/src/rules/en16931/co.ts',
        labels: ['a message value of F-LIB385', 'the test of F-LIB385'],
      },
    ]);
    expect([...new Set(hits.flatMap(({ labels }) => labels))].sort()).toEqual([
      ...SHARED_TABLE_STRINGS,
    ]);
    expect(
      readFileSync(`${REPO_ROOT}packages/validator/src/rules/en16931/co.ts`, 'utf8'),
    ).toContain('BR-CO-14');
  });
});
