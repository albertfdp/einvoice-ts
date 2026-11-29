/**
 * `PEPPOL-EN16931-R002` and `R100` on parsed documents, with the parser diagnostics passed to
 * `validate()`. Document-level `cbc:Note` is repeatable in the model (UBL 2.1), so the parser
 * keeps every note and `R002` counts the model's notes. The parser drops a line
 * `cac:DocumentReference` over its cap of one and reports it, and `R100` counts those reports
 * (matched by id and path) next to the occurrences the model holds.
 */
import type { Issue, UncheckedInvoice } from '@einvoice-ts/core';

import { parseInvoice } from '@einvoice-ts/parser';
import { describe, expect, it } from 'vitest';

import type { ValidationResult } from '../../../src/index.ts';

import { readSpecFile } from '../../../../../scripts/lib/spec-files.ts';
import { validate } from '../../../src/index.ts';
import { mismatches, pass, patch } from '../../fixtures/builders.ts';
import { PEPPOL } from '../../fixtures/rulesets.ts';

const BASE_XML = readSpecFile('peppol-bis', 'rules/examples/base-example.xml');

const TYPE_CODE = '<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>';
const LINE_ORDER_REFERENCE = '</cac:OrderLineReference>';
const DOCUMENT_REFERENCE =
  '<cac:DocumentReference><cbc:ID>ref</cbc:ID><cbc:DocumentTypeCode>130</cbc:DocumentTypeCode></cac:DocumentReference>';

/**
 * The base example with text inserted after the nth occurrence of a marker.
 *
 * @param marker - The text to insert after.
 * @param occurrence - Which occurrence, from 1.
 * @param text - The text to insert.
 * @returns The XML.
 */
function insertAfter(marker: string, occurrence: number, text: string): string {
  let index = -1;
  for (let seen = 0; seen < occurrence; seen += 1) {
    index = BASE_XML.indexOf(marker, index + 1);
  }
  if (index === -1) {
    throw new Error(`No occurrence ${String(occurrence)} of ${marker} in the base example.`);
  }
  const end = index + marker.length;
  return `${BASE_XML.slice(0, end)}${text}${BASE_XML.slice(end)}`;
}

/**
 * Parses an invoice and validates it with its parser diagnostics.
 *
 * @param xml - The invoice.
 * @param adjust - A change to the parsed document before validation.
 * @returns The diagnostics and the validation result.
 */
function validateParsed(
  xml: string,
  adjust: (document: UncheckedInvoice) => UncheckedInvoice = (document) => document,
): { readonly diagnostics: readonly Issue[]; readonly result: ValidationResult } {
  const parsed = parseInvoice(xml);
  return {
    diagnostics: parsed.diagnostics,
    result: validate(adjust(parsed.document), {
      diagnostics: parsed.diagnostics,
      ruleset: PEPPOL,
    }),
  };
}

/**
 * Where a rule was reported.
 *
 * @param result - The validation result.
 * @param id - The rule id.
 * @returns The rendered paths, one per issue.
 */
function reportedAt(result: ValidationResult, id: string): string[] {
  return result.issues.filter((issue) => issue.id === id).map((issue) => issue.pathString);
}

describe('PEPPOL-EN16931-R002 with parser diagnostics', () => {
  const TWO_NOTES = insertAfter(
    TYPE_CODE,
    1,
    '<cbc:Note>First</cbc:Note><cbc:Note>Second</cbc:Note>',
  );
  // The base example's supplier is in GB and its customer in SE, by address.
  const GERMAN_TWO_NOTES = TWO_NOTES.replace(
    '<cbc:IdentificationCode>GB</cbc:IdentificationCode>',
    '<cbc:IdentificationCode>DE</cbc:IdentificationCode>',
  ).replace(
    '<cbc:IdentificationCode>SE</cbc:IdentificationCode>',
    '<cbc:IdentificationCode>DE</cbc:IdentificationCode>',
  );

  it('accepts two notes between German parties: no fatal from parsing or validation', () => {
    const parsed = parseInvoice(GERMAN_TWO_NOTES);
    const result = validate(parsed.document, { diagnostics: parsed.diagnostics });

    expect(parsed.document.note).toEqual(['First', 'Second']);
    expect(parsed.document.accountingSupplierParty?.party?.postalAddress?.country).toEqual({
      identificationCode: 'DE',
    });
    expect(parsed.document.accountingCustomerParty?.party?.postalAddress?.country).toEqual({
      identificationCode: 'DE',
    });
    expect(parsed.diagnostics.filter((issue) => issue.severity === 'fatal')).toEqual([]);
    expect(result.issues.filter((issue) => issue.severity === 'fatal')).toEqual([]);
    expect(mismatches(result, [pass('PEPPOL-EN16931-R002')])).toEqual([]);
  });

  it('keeps both notes and reports R002 on the same document between non-German parties', () => {
    const { diagnostics, result } = validateParsed(TWO_NOTES);

    expect(diagnostics.filter((issue) => issue.pathString.startsWith('note'))).toEqual([]);
    expect(reportedAt(result, 'PEPPOL-EN16931-R002')).toEqual(['note[1]']);
  });

  it('allows the notes when only the model, not the XML, places both parties in Germany', () => {
    const { result } = validateParsed(TWO_NOTES, (document) =>
      patch(
        patch(
          document,
          'accountingSupplierParty.party.postalAddress.country.identificationCode',
          'DE',
        ),
        'accountingCustomerParty.party.postalAddress.country.identificationCode',
        'DE',
      ),
    );

    expect(mismatches(result, [pass('PEPPOL-EN16931-R002')])).toEqual([]);
  });

  it('does not count the empty-element diagnostic of a single note', () => {
    const { diagnostics, result } = validateParsed(insertAfter(TYPE_CODE, 1, '<cbc:Note/>'));

    expect(
      diagnostics.some(
        (diagnostic) => diagnostic.id === 'EINV-XML-EMPTY' && diagnostic.pathString === 'note[0]',
      ),
    ).toBe(true);
    expect(reportedAt(result, 'PEPPOL-EN16931-R002')).toEqual([]);
  });

  it('reports an empty extra note once', () => {
    const { result } = validateParsed(
      insertAfter(TYPE_CODE, 1, '<cbc:Note>First</cbc:Note><cbc:Note/>'),
    );

    expect(reportedAt(result, 'PEPPOL-EN16931-R002')).toEqual(['note[1]']);
  });
});

describe('PEPPOL-EN16931-R008 with parser diagnostics', () => {
  it('reports an empty element inside an element the parser dropped', () => {
    const { diagnostics, result } = validateParsed(
      insertAfter(TYPE_CODE, 1, '<cac:Signature><cbc:ID/></cac:Signature>'),
    );

    expect(diagnostics.map((diagnostic) => diagnostic.id)).toEqual([
      'UBL-CR-137',
      'EINV-XML-EMPTY',
    ]);
    expect(
      result.issues
        .filter((issue) => issue.id === 'PEPPOL-EN16931-R008')
        .map((issue) => [issue.severity, issue.pathString, issue.data?.['xpath']]),
    ).toEqual([['fatal', '', '/ubl:Invoice/cac:Signature/cbc:ID']]);
  });
});

describe('PEPPOL-EN16931-R100 with parser diagnostics', () => {
  it('counts a second document reference on the line it belongs to', () => {
    const { diagnostics, result } = validateParsed(
      insertAfter(LINE_ORDER_REFERENCE, 2, `${DOCUMENT_REFERENCE}${DOCUMENT_REFERENCE}`),
    );

    expect(
      diagnostics.some(
        (diagnostic) =>
          diagnostic.id === 'UBL-SR-52' &&
          diagnostic.pathString === 'invoiceLine[1].documentReference',
      ),
    ).toBe(true);
    expect(reportedAt(result, 'PEPPOL-EN16931-R100')).toEqual(['invoiceLine[1]']);
  });

  it('passes a single document reference', () => {
    const { result } = validateParsed(insertAfter(LINE_ORDER_REFERENCE, 1, DOCUMENT_REFERENCE));

    expect(mismatches(result, [pass('PEPPOL-EN16931-R100')])).toEqual([]);
  });
});
