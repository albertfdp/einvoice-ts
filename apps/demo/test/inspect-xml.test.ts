import { dkRuleset, en16931Ruleset, peppolRuleset } from 'einvoice-ts';
import { describe, expect, it } from 'vitest';

import { type InspectOptions, inspectXml } from '@/inspect/inspect-xml';
import { brokenSampleXml, validSampleXml } from '@/inspect/samples';
import {
  AUTO_RULES,
  compositionFor,
  HIDE_UBL_CR_ID,
  withHideUblCr,
  withMode,
} from '@/lib/rules-choice';

function parsed(xml: string | Uint8Array, options: InspectOptions = {}) {
  const result = inspectXml(xml, options);
  if (result.status !== 'parsed') throw new Error(result.message);
  return result;
}

describe('inspectXml', () => {
  it('parses and validates the valid sample without issues', () => {
    expect(parsed(validSampleXml())).toMatchObject({
      document: { id: 'INV-2026-0042', kind: 'Invoice' },
      issues: [],
      validation: { diagnostics: [], ok: true, ruleset: { id: 'en16931+peppol' } },
    });
  });

  it('reports every mistake planted in the broken sample as one list', () => {
    const result = parsed(brokenSampleXml());

    expect(result.issues.map(({ id }) => id).sort()).toEqual([
      'BR-CO-16',
      'EINV-XML-UNKNOWN-ELEMENT',
      'EINV-XSD-LEXICAL',
      'PEPPOL-EN16931-F001',
      'PEPPOL-EN16931-R003',
    ]);
    expect(result.validation.diagnostics).toEqual([
      expect.objectContaining({
        id: 'EINV-XML-UNKNOWN-ELEMENT',
        location: expect.objectContaining({ column: 3, line: 9 }),
      }),
    ]);
    // `ok` and `fatal` come from the merged list, structural diagnostics included.
    expect(result.validation.fatal.map(({ id }) => id)).toContain('EINV-XML-UNKNOWN-ELEMENT');
    expect(result.validation).toMatchObject({ document: undefined, ok: false });
  });

  it('keeps the unchecked document of an invalid file for the model view and the PDF', () => {
    expect(parsed(brokenSampleXml()).document).toMatchObject({
      id: 'INV-2026-0042',
      issueDate: '2026-02-30',
      kind: 'Invoice',
    });
  });

  it('validates with the chosen rulesets', () => {
    const ruleset = [en16931Ruleset, peppolRuleset, dkRuleset];

    expect(parsed(validSampleXml(), { ruleset }).validation.ruleset.id).toBe('en16931+peppol+dk');
  });

  it('hides UBL-CR warnings from the issues on request, keeping the raw diagnostics', () => {
    const xml = validSampleXml().replace(
      /(\s*)<cbc:IssueDate>/,
      '$1<cbc:UUID>0b6f3c1e-1f7a-4c5e-9d2b-7a1e2c3d4f50</cbc:UUID>$1<cbc:IssueDate>',
    );
    const shown = parsed(xml);
    const hidden = parsed(xml, {
      ruleset: compositionFor(withHideUblCr(withMode(AUTO_RULES, 'custom'), true)),
    });

    expect(shown.issues).toEqual([
      expect.objectContaining({ id: 'UBL-CR-005', severity: 'warning' }),
    ]);
    expect(hidden.issues).toEqual([]);
    expect(hidden.validation.ruleset.ids).toEqual(['en16931', 'peppol', HIDE_UBL_CR_ID]);
    expect(hidden.validation.diagnostics).toEqual(shown.validation.diagnostics);
    expect(hidden.validation.diagnostics).toEqual([expect.objectContaining({ id: 'UBL-CR-005' })]);
  });

  it.each([
    {
      expected: { location: { column: 19, line: 1 }, title: 'Not well-formed XML' },
      name: 'malformed XML',
      xml: '<Invoice><cbc:ID>1</Invoice>',
    },
    {
      expected: { location: { column: 1, line: 1 }, title: 'Not well-formed XML' },
      name: 'an empty file',
      xml: '',
    },
    {
      expected: { title: 'Not a UBL invoice or credit note' },
      name: 'a root outside UBL',
      xml: '<Order xmlns="urn:x"/>',
    },
    {
      expected: { title: 'Not a UBL invoice or credit note' },
      name: 'another UBL document',
      xml: '<Order xmlns="urn:oasis:names:specification:ubl:schema:xsd:Order-2"/>',
    },
    {
      expected: { title: 'Not a UBL invoice or credit note' },
      name: 'an Invoice without the UBL namespace',
      xml: '<Invoice/>',
    },
  ])('rejects $name', ({ expected, xml }) => {
    expect(inspectXml(xml)).toMatchObject({ status: 'rejected', ...expected });
  });

  it('rejects a file nested too deep as not well-formed instead of throwing', () => {
    const depth = 20_000;
    const deep = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">${'<a>'.repeat(depth)}${'</a>'.repeat(depth)}</Invoice>`;

    expect(inspectXml(deep)).toMatchObject({
      status: 'rejected',
      title: 'Not well-formed XML',
    });
  });

  describe('a file read as bytes', () => {
    const accented = validSampleXml().replace(
      /<cbc:RegistrationName>[^<]*</,
      '<cbc:RegistrationName>Café Ñandú ApS<',
    );
    const utf8 = new TextEncoder().encode(accented);
    const latin1 = Uint8Array.from(accented, (char) => char.charCodeAt(0));
    const utf16 = Uint8Array.from(
      [0xfeff, ...Array.from(accented, (char) => char.charCodeAt(0))].flatMap((unit) => [
        unit & 0xff,
        unit >> 8,
      ]),
    );

    it('decodes UTF-8, with or without a byte order mark', () => {
      const withBom = Uint8Array.from([0xef, 0xbb, 0xbf, ...utf8]);

      expect(parsed(utf8)).toMatchObject({ issues: [], xml: accented });
      expect(parsed(withBom)).toMatchObject({ issues: [], xml: accented });
    });

    it.each([
      { bytes: latin1, name: 'Latin-1' },
      { bytes: utf16, name: 'UTF-16' },
    ])('rejects $name, because Peppol requires UTF-8', ({ bytes }) => {
      expect(inspectXml(bytes)).toEqual({
        message: expect.stringContaining('Peppol BIS Billing 3.0 requires UTF-8'),
        status: 'rejected',
        title: 'Not a UTF-8 file',
      });
    });
  });

  it('only locates syntax errors', () => {
    expect(inspectXml('<Order xmlns="urn:x"/>')).not.toHaveProperty('location');
  });
});
