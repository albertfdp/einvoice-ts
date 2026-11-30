import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { RunProcess } from './saxon.ts';

import {
  OIOUBL_STYLESHEETS,
  oioublDocumentType,
  oioublExamples,
  oioublRuleId,
  oioublStylesheets,
  parseOioublReport,
  runOioubl,
} from './oioubl.ts';

const INVOICE_NS = 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
const CREDIT_NOTE_NS = 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2';

/**
 * A report as the compiled OIOUBL stylesheets write it.
 *
 * @param errors - The `<Error>` elements.
 * @returns The report.
 */
const report = (...errors: string[]): string =>
  `<?xml version="1.0" encoding="utf-8"?><Schematron xmlns:cbc="urn:x"><Information>Checking OIOUBL-2.1 Invoice,2026-05-01, Version 1.17.2.ec0bcd89</Information>${errors.join('')}</Schematron>`;

/**
 * One failed assert as the compiled OIOUBL stylesheets write it.
 *
 * @param description - The assert's message.
 * @param xpath - The context node.
 * @returns The `<Error>` element.
 */
const error = (description: string, xpath = '/Invoice[1]'): string =>
  `<Error context="Invoice"><Pattern>cbc:ID</Pattern><Description>${description}</Description><Xpath>${xpath}</Xpath></Error>`;

describe('oioublRuleId', () => {
  it('reads the id from the bracketed prefix and the flag from its letter', () => {
    expect(oioublRuleId('[F-INV012] There is a LineExtensionAmount …')).toEqual({
      flag: 'fatal',
      id: 'F-INV012',
    });
    expect(oioublRuleId('[W-LIB008] Invalid unitCode')).toEqual({
      flag: 'warning',
      id: 'W-LIB008',
    });
  });

  it('skips the whitespace of a message that starts on its own line', () => {
    expect(oioublRuleId("\n            [F-LIB382] When 'TaxCategory\\ID' = …")).toEqual({
      flag: 'fatal',
      id: 'F-LIB382',
    });
  });

  it('counts an id without the F-/W- letter, the emission-data rules, as fatal', () => {
    expect(oioublRuleId(' [OIOUBL-Common-GP008] If AdditionalItemProperty/Name equals')).toEqual({
      flag: 'fatal',
      id: 'OIOUBL-Common-GP008',
    });
  });

  it('refuses a message without a bracketed id', () => {
    expect(() => oioublRuleId('Invalid ID. [F-INV001]')).toThrow(
      'OIOUBL failed assert without a rule id: "Invalid ID. [F-INV001]".',
    );
  });
});

describe('parseOioublReport', () => {
  it('reads every failed assert, in report order', () => {
    const xml = report(
      error('[F-INV012] There is a LineExtensionAmount', '/Invoice[1]/cbc:DocumentCurrencyCode[1]'),
      error("[W-INV005] Name 'x' &amp; more", '/Invoice[1]/cbc:Note[1]'),
    );

    expect(parseOioublReport(xml)).toEqual([
      { flag: 'fatal', id: 'F-INV012', location: '/Invoice[1]/cbc:DocumentCurrencyCode[1]' },
      { flag: 'warning', id: 'W-INV005', location: '/Invoice[1]/cbc:Note[1]' },
    ]);
  });

  it('skips the stray <Description> a report writes before its <Error>, as F-INV171 does', () => {
    const xml = report(
      '<Description>[F-X171] A made-up message</Description>',
      error('[F-X171] A made-up message', '/Invoice[1]/cbc:Note[1]'),
      error('[W-X172] Another', '/Invoice[1]'),
    );

    expect(parseOioublReport(xml)).toEqual([
      { flag: 'fatal', id: 'F-X171', location: '/Invoice[1]/cbc:Note[1]' },
      { flag: 'warning', id: 'W-X172', location: '/Invoice[1]' },
    ]);
  });

  it('returns nothing for a report with only its title', () => {
    expect(parseOioublReport(report())).toEqual([]);
  });

  it('refuses what is not an OIOUBL report, and an element it does not know', () => {
    expect(() =>
      parseOioublReport('<svrl:schematron-output xmlns:svrl="http://purl.oclc.org/dsdl/svrl"/>'),
    ).toThrow('Not an OIOUBL Schematron report: <svrl:schematron-output>.');
    expect(() => parseOioublReport('<Schematron><Warning/></Schematron>')).toThrow(
      'Unexpected <Warning> in an OIOUBL Schematron report.',
    );
  });

  it('refuses a failed assert without its message or location', () => {
    expect(() =>
      parseOioublReport(report('<Error><Description>[F-INV001] x</Description></Error>')),
    ).toThrow('OIOUBL failed assert F-INV001 without an Xpath.');
    expect(() => parseOioublReport(report('<Error><Xpath>/Invoice[1]</Xpath></Error>'))).toThrow(
      'OIOUBL failed assert without a rule id: "".',
    );
  });
});

describe('oioublDocumentType', () => {
  it('tells an Invoice from a CreditNote by the root element and its namespace', () => {
    expect(oioublDocumentType(`<Invoice xmlns="${INVOICE_NS}"/>`)).toBe('Invoice');
    expect(oioublDocumentType(`<cn:CreditNote xmlns:cn="${CREDIT_NOTE_NS}"/>`)).toBe('CreditNote');
  });

  it('refuses any other document', () => {
    expect(() => oioublDocumentType(`<Invoice xmlns="${CREDIT_NOTE_NS}"/>`)).toThrow(
      `Not an OIOUBL Invoice or CreditNote: <Q{${CREDIT_NOTE_NS}}Invoice>.`,
    );
    expect(() => oioublDocumentType('<x:Order xmlns:y="urn:y"/>')).toThrow(
      'Not an OIOUBL Invoice or CreditNote: <Q{}Order>.',
    );
  });
});

describe('the pinned OIOUBL release', () => {
  it('has the Invoice and CreditNote examples, each of which one of the stylesheets checks', () => {
    const examples = oioublExamples();

    expect(examples.map((example) => example.name)).toEqual([
      'Eksempelfiler/OIOUBL_CreditNoteCertificate.xml',
      'Eksempelfiler/OIOUBL_CreditNote_v2p2.xml',
      'Eksempelfiler/OIOUBL_InvoiceCerticate.xml',
      'Eksempelfiler/OIOUBL_Invoice_UBLExtensions_v2p2.xml',
      'Eksempelfiler/OIOUBL_Invoice_v2p2.xml',
    ]);
    expect(examples.map((example) => oioublDocumentType(example.xml))).toEqual([
      'CreditNote',
      'CreditNote',
      'Invoice',
      'Invoice',
      'Invoice',
    ]);
  });

  it('keys each compiled stylesheet by its text and the pinned jars', () => {
    const sheets = oioublStylesheets('d'.repeat(64));
    const bumped = oioublStylesheets('e'.repeat(64));

    expect(sheets.Invoice.path).toMatch(
      /spec\/vendor\/oioubl\/Stylesheets\/OIOUBL_Invoice_Schematron\.xsl$/,
    );
    expect(sheets.CreditNote.path.endsWith(OIOUBL_STYLESHEETS.CreditNote)).toBe(true);
    expect(sheets.Invoice.digest).not.toBe(sheets.CreditNote.digest);
    expect(bumped.Invoice.digest).not.toBe(sheets.Invoice.digest);
  });
});

describe('runOioubl', () => {
  let cacheDir: string;

  beforeEach(() => {
    cacheDir = mkdtempSync(join(tmpdir(), 'oracle-oioubl-'));
  });

  afterEach(() => {
    rmSync(cacheDir, { force: true, recursive: true });
  });

  it('runs each document through the stylesheet of its type and reads the OIOUBL report', () => {
    const calls: string[][] = [];
    // A stand-in for Saxon: reports F-INV012 for an invoice containing `fail`.
    const run: RunProcess = (_command, args) => {
      calls.push([...args]);
      const input = args.find((arg) => arg.startsWith('-s:'))!.slice(3);
      const output = args.find((arg) => arg.startsWith('-o:'))!.slice(3);
      for (const file of readdirSync(input)) {
        const xml = readFileSync(join(input, file), 'utf8');
        writeFileSync(
          join(output, file),
          report(...(xml.includes('fail') ? [error('[F-INV012] x', '/Invoice[1]')] : [])),
        );
      }
      return { status: 0, stderr: '' };
    };
    const stylesheets = {
      CreditNote: { digest: 'c'.repeat(64), path: '/cn.xsl' },
      Invoice: { digest: 'i'.repeat(64), path: '/inv.xsl' },
    };
    const documents = [
      { name: 'invoice', xml: `<Invoice xmlns="${INVOICE_NS}">fail</Invoice>` },
      { name: 'credit note', xml: `<CreditNote xmlns="${CREDIT_NOTE_NS}"/>` },
      { name: 'clean invoice', xml: `<Invoice xmlns="${INVOICE_NS}"/>` },
    ];

    const outcomes = runOioubl(documents, { classpath: 'saxon.jar', java: 'java' }, stylesheets, {
      cacheDir,
      run,
    });

    expect(calls.map((args) => args.find((arg) => arg.startsWith('-xsl:')))).toEqual([
      '-xsl:/cn.xsl',
      '-xsl:/inv.xsl',
    ]);
    expect([...outcomes]).toEqual([
      ['invoice', { asserts: [{ flag: 'fatal', id: 'F-INV012', location: '/Invoice[1]' }] }],
      ['credit note', { asserts: [] }],
      ['clean invoice', { asserts: [] }],
    ]);
  });
});
