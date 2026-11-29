import { describe, expect, it } from 'vitest';

import {
  collapseLineBreaks,
  compareRuleIds,
  normalizeSpace,
  parseSchematron,
  readSchematron,
  SCH_SOURCES,
  schSources,
} from './sch.ts';

/**
 * Wraps Schematron body markup in the `<schema>` element the parser expects.
 *
 * @param body - The markup that goes inside `<schema>`.
 * @returns A Schematron document.
 */
const schema = (body: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>
<schema xmlns="http://purl.oclc.org/dsdl/schematron" queryBinding="xslt2">
  <title>Test rules</title>
  ${body}
</schema>`;

describe('normalizeSpace', () => {
  it('collapses every run of whitespace and trims', () => {
    expect(normalizeSpace('  a\n\t b  c ')).toBe('a b c');
  });
});

describe('collapseLineBreaks', () => {
  it('collapses runs containing a line break, keeping spaces inside literals', () => {
    expect(collapseLineBreaks("contains(' 1  2 ',\r\n\t\t  concat(.))")).toBe(
      "contains(' 1  2 ', concat(.))",
    );
  });
});

describe('parseSchematron', () => {
  it('extracts every assert with its rule context, pattern and message', () => {
    const document = parseSchematron(
      schema(`<pattern id="Model">
    <rule context="cac:LegalMonetaryTotal">
      <assert id="BR-12" flag="fatal" test="exists(cbc:LineExtensionAmount)">[BR-12]-An Invoice
        shall have the Sum of Invoice line net amount (BT-106).</assert>
    </rule>
  </pattern>`),
      'test.sch',
    );

    expect(document.title).toBe('Test rules');
    expect(document.asserts).toEqual([
      {
        context: 'cac:LegalMonetaryTotal',
        flag: 'fatal',
        id: 'BR-12',
        message: '[BR-12]-An Invoice shall have the Sum of Invoice line net amount (BT-106).',
        pattern: 'Model',
        status: 'active',
        test: 'exists(cbc:LineExtensionAmount)',
      },
    ]);
  });

  it('keeps `>` and resolves entities inside a test, which a regex parser cannot', () => {
    const [assert] = parseSchematron(
      schema(`<pattern>
    <rule context="/ubl:Invoice">
      <assert id="BR-CO-25" flag="fatal" test="(. > 0) and (. &lt;= 9)">[BR-CO-25]-Due.</assert>
    </rule>
  </pattern>`),
      'test.sch',
    ).asserts;

    expect(assert?.test).toBe('(. > 0) and (. <= 9)');
    expect(assert?.pattern).toBeUndefined();
  });

  it('records commented-out asserts as disabled', () => {
    const document = parseSchematron(
      schema(`<pattern id="Peppol">
    <rule context="cbc:EndpointID[@schemeID = '0211']">
      <assert id="PEPPOL-COMMON-R047" test="u:checkPIVAseIT(.)" flag="warning">[PEPPOL-COMMON-R047]-Italian VAT.</assert>
    </rule>
    <!--    <rule context="cbc:EndpointID[@schemeID = '9906']">
      <assert id="PEPPOL-COMMON-R048" test="u:checkPIVAseIT(.)" flag="warning">[PEPPOL-COMMON-R048]-Italian
    VAT Code must be stated in the correct format</assert>
    </rule> -->
  </pattern>`),
      'test.sch',
    );

    expect(document.asserts.map((assert) => [assert.id, assert.status])).toEqual([
      ['PEPPOL-COMMON-R047', 'active'],
      ['PEPPOL-COMMON-R048', 'disabled'],
    ]);
    expect(document.asserts[1]).toMatchObject({
      context: "cbc:EndpointID[@schemeID = '9906']",
      message: '[PEPPOL-COMMON-R048]-Italian VAT Code must be stated in the correct format',
      pattern: 'Peppol',
    });
  });

  it('ignores comments that are not markup and comments without asserts', () => {
    const document = parseSchematron(
      schema(`<!-- Parameters -->
  <!-- <rule context="cac:Item"> unterminated -->
  <pattern>
    <!-- <let name="unused" value="'x'" /> -->
    <rule context="cac:Item">
      <assert id="BR-25" flag="fatal" test="exists(cbc:Name)">[BR-25]-Name.</assert>
    </rule>
  </pattern>`),
      'test.sch',
    );

    expect(document.asserts.map((assert) => assert.id)).toEqual(['BR-25']);
    expect(document.lets).toEqual([]);
  });

  it('captures let variables with their scope and the embedded XSLT function names', () => {
    const document = parseSchematron(
      schema(`<let name="profile" value="if (/*/cbc:ProfileID = 'x')&#xD;&#xA;    then '01'&#xD;&#xA;    else 'Unknown'" />
  <function xmlns="http://www.w3.org/1999/XSL/Transform" name="u:gln" as="xs:boolean">
    <param name="val" />
  </function>
  <pattern>
    <let name="dateRegExp" value="'^[0-9]{2}'" />
    <rule context="cac:InvoiceLine">
      <let name="quantity" value="xs:decimal(cbc:InvoicedQuantity)" />
      <assert id="PEPPOL-EN16931-R120" flag="fatal" test="$quantity > 0">[PEPPOL-EN16931-R120]-Amount.</assert>
    </rule>
  </pattern>`),
      'test.sch',
    );

    expect(document.lets).toEqual([
      {
        name: 'profile',
        scope: 'schema',
        value: "if (/*/cbc:ProfileID = 'x') then '01' else 'Unknown'",
      },
      { name: 'dateRegExp', scope: 'pattern', value: "'^[0-9]{2}'" },
      { name: 'quantity', scope: 'rule', value: 'xs:decimal(cbc:InvoicedQuantity)' },
    ]);
    expect(document.functions).toEqual(['u:gln']);
  });

  it('rejects a document that is not a Schematron schema', () => {
    expect(() => parseSchematron('<CodeList />', 'test.sch')).toThrow(
      'test.sch: expected a <schema> root element, found <CodeList>.',
    );
    // parse-xml rejects a document without a root element before the schema check runs.
    expect(() => parseSchematron('<!-- nothing -->', 'test.sch')).toThrow();
  });

  it('rejects a rule without a context and an assert without id, flag or test', () => {
    expect(() => parseSchematron(schema('<pattern><rule /></pattern>'), 'test.sch')).toThrow(
      'test.sch: a <rule> has no @context.',
    );
    expect(() =>
      parseSchematron(
        schema('<pattern><rule context="/*"><assert flag="fatal" test="." /></rule></pattern>'),
        'test.sch',
      ),
    ).toThrow('test.sch: an <assert> has no @id.');
    expect(() =>
      parseSchematron(
        schema('<pattern><rule context="/*"><assert id="BR-01" test="." /></rule></pattern>'),
        'test.sch',
      ),
    ).toThrow('test.sch: <assert> `BR-01` has no @flag or no @test.');
    expect(() =>
      parseSchematron(
        schema('<pattern><rule context="/*"><assert id="BR-01" flag="fatal" /></rule></pattern>'),
        'test.sch',
      ),
    ).toThrow('test.sch: <assert> `BR-01` has no @flag or no @test.');
  });

  it('rejects an assert outside a rule, a nameless let and a nameless function', () => {
    expect(() =>
      parseSchematron(
        schema('<pattern><assert id="BR-01" flag="fatal" test="." /></pattern>'),
        'test.sch',
      ),
    ).toThrow('test.sch: <assert> `BR-01` is not inside a <rule>.');
    expect(() => parseSchematron(schema('<let value="1" />'), 'test.sch')).toThrow(
      'test.sch: a <let> has no @name or no @value.',
    );
    expect(() => parseSchematron(schema('<let name="a" />'), 'test.sch')).toThrow(
      'test.sch: a <let> has no @name or no @value.',
    );
    expect(() => parseSchematron(schema('<function as="xs:boolean" />'), 'test.sch')).toThrow(
      'test.sch: an <xsl:function> has no @name.',
    );
  });

  it('ignores a comment whose markup does not parse, and keeps live variables out of it', () => {
    const document = parseSchematron(
      schema(`<pattern>
    <!-- <rule context="cac:Item"><assert id="BR-99" flag="fatal" test="." -->
    <!-- <rule context="cac:Item">
      <let name="dead" value="'x'" />
      <assert id="BR-98" flag="fatal" test=".">[BR-98]-Dead.</assert>
    </rule> -->
  </pattern>`),
      'test.sch',
    );

    expect(document.asserts.map((assert) => assert.id)).toEqual(['BR-98']);
    expect(document.lets).toEqual([]);
  });

  it('reads the version the file states about itself, when it states one', () => {
    expect(
      parseSchematron(
        '<!--Schematron version 1.3.15 - Last update: 2025-10-16--><schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern /></schema>',
        'test.sch',
      ).declaredVersion,
    ).toBe('1.3.15');
    expect(parseSchematron(schema('<pattern />'), 'test.sch').declaredVersion).toBeUndefined();
    expect(
      parseSchematron(
        '<!-- Last update: 2026 May release --><schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern /></schema>',
        'test.sch',
      ).declaredVersion,
    ).toBeUndefined();
  });

  it('strips a byte order mark and defaults the title', () => {
    const document = parseSchematron(
      '﻿<schema xmlns="http://purl.oclc.org/dsdl/schematron"><pattern /></schema>',
      'test.sch',
    );

    expect(document.title).toBe('');
    expect(document.asserts).toEqual([]);
  });
});

describe('compareRuleIds', () => {
  it('orders numeric segments as numbers', () => {
    expect(['BR-10', 'BR-2', 'BR-1'].sort(compareRuleIds)).toEqual(['BR-1', 'BR-2', 'BR-10']);
    expect(['BR-CL-01', 'BR-01', 'BR-CO-01'].sort(compareRuleIds)).toEqual([
      'BR-01',
      'BR-CL-01',
      'BR-CO-01',
    ]);
    expect(['PEPPOL-COMMON-R056-2', 'PEPPOL-COMMON-R056-1'].sort(compareRuleIds)).toEqual([
      'PEPPOL-COMMON-R056-1',
      'PEPPOL-COMMON-R056-2',
    ]);
    expect(['BR-01-X', 'BR-01'].sort(compareRuleIds)).toEqual(['BR-01', 'BR-01-X']);
    expect(compareRuleIds('BR-01', 'BR-01')).toBe(0);
    expect(compareRuleIds('', 'BR-01')).toBe(-2);
    expect(compareRuleIds('BR-01', '')).toBe(2);
  });
});

describe('schSources', () => {
  it('names each file, with the version it declares', () => {
    expect(
      schSources(
        ['cen', 'peppol'],
        [
          { asserts: [], declaredVersion: '1.3.15', functions: [], lets: [], title: '' },
          { asserts: [], declaredVersion: undefined, functions: [], lets: [], title: '' },
        ],
      ),
    ).toBe(
      'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15), rules/sch/PEPPOL-EN16931-UBL.sch',
    );
  });

  it('reports what the pinned files declare', () => {
    const documents = SCH_SOURCES.map((source) => readSchematron(source));

    expect(documents[0]?.declaredVersion).toBe('1.3.15');
    expect(documents[1]?.declaredVersion).toBeUndefined();
    expect(schSources(SCH_SOURCES, documents)).toBe(
      'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15), rules/sch/PEPPOL-EN16931-UBL.sch',
    );
  });
});
