import { beforeAll, describe, expect, it } from 'vitest';

import { formatGenerated } from '../lib/codegen.ts';
import {
  CODE_LIST_SPECS,
  codeListNames,
  parseCodeListXml,
  renderCodeListIndex,
  renderCodeListModule,
  renderCodeListType,
} from './generate-codelists.ts';

const PROVENANCE = 'OpenPEPPOL/peppol-bis-invoice-3@0123456789abcdef (3.0.21)';

const taxCategoryXml = `<?xml version="1.0" encoding="UTF-8"?>
<CodeList xmlns="urn:fdc:difi.no:2017:vefa:structure:CodeList-1">
	<Title>Duty or tax or fee
        category code (Subset of UNCL5305)</Title>
	<Identifier>UNCL5305</Identifier>
	<Version>D.16B</Version>
	<Agency>UN/CEFACT</Agency>
	<Subset>OpenPEPPOL</Subset>
	<Code>
		<Id>AE</Id>
		<Name>Vat Reverse Charge</Name>
		<Description>The standard VAT rate is levied from the invoicee.</Description>
	</Code>
	<Code>
		<Id>S</Id>
		<Name>Standard rate</Name>
	</Code>
</CodeList>`;

const easXml = `<?xml version="1.0" encoding="UTF-8"?>
<CodeList xmlns="urn:fdc:difi.no:2017:vefa:structure:CodeList-1">
	<Title>Electronic Address Scheme (EAS)</Title>
	<Identifier>eas</Identifier>
	<Agency>CEF</Agency>
	<Code>
		<Id>0002</Id>
		<Name>SIRENE</Name>
	</Code>
</CodeList>`;

describe('CODE_LIST_SPECS', () => {
  it('covers the 17 VEFA code lists of Peppol BIS Billing 3.0', () => {
    expect(CODE_LIST_SPECS).toHaveLength(17);
  });

  it('maps each list to a unique source file, module and type name', () => {
    const files = CODE_LIST_SPECS.map((spec) => spec.file);
    const types = CODE_LIST_SPECS.map((spec) => spec.type);
    const modules = CODE_LIST_SPECS.map((spec) => codeListNames(spec.type).module);

    expect(new Set(files).size).toBe(17);
    expect(new Set(types).size).toBe(17);
    expect(new Set(modules).size).toBe(17);
  });

  it('gives the semantic names the specification does not (UNCL5305 is the tax category)', () => {
    expect(CODE_LIST_SPECS.find((spec) => spec.file === 'UNCL5305.xml')?.type).toBe(
      'TaxCategoryCode',
    );
    expect(CODE_LIST_SPECS.find((spec) => spec.file === 'UNECERec20-11e.xml')?.type).toBe(
      'UnitCode',
    );
  });
});

describe('codeListNames', () => {
  it('derives the module, constant, guard and code-list names from the type name', () => {
    expect(codeListNames('TaxCategoryCode')).toEqual({
      constant: 'TAX_CATEGORY_CODES',
      guard: 'isTaxCategoryCode',
      list: 'taxCategoryCodeList',
      module: 'tax-category',
      set: 'TAX_CATEGORY_CODE_SET',
      type: 'TaxCategoryCode',
    });
  });

  it('keeps acronym-only names readable', () => {
    expect(codeListNames('EasCode').constant).toBe('EAS_CODES');
    expect(codeListNames('EasCode').module).toBe('eas');
    expect(codeListNames('IcdCode').guard).toBe('isIcdCode');
    expect(codeListNames('MimeCode').list).toBe('mimeCodeList');
    expect(codeListNames('CreditNoteTypeCode').module).toBe('credit-note-type');
  });
});

describe('parseCodeListXml', () => {
  it('reads the metadata and the codes, in document order', () => {
    expect(parseCodeListXml(taxCategoryXml, 'UNCL5305.xml')).toEqual({
      agency: 'UN/CEFACT',
      codes: ['AE', 'S'],
      docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/',
      id: 'UNCL5305',
      names: ['Vat Reverse Charge', 'Standard rate'],
      title: 'Duty or tax or fee category code (Subset of UNCL5305)',
      version: 'D.16B',
    });
  });

  it('keeps an empty name for a code without one, so names stay parallel to the codes', () => {
    const xml =
      '<CodeList><Identifier>X</Identifier><Code><Id>A</Id></Code><Code><Id>B</Id><Name>Bee</Name></Code></CodeList>';

    expect(parseCodeListXml(xml, 'x.xml').names).toEqual(['', 'Bee']);
  });

  it('omits the version for the lists that do not state one', () => {
    const parsed = parseCodeListXml(easXml, 'eas.xml');

    expect(parsed.version).toBeUndefined();
    expect(parsed.docsUrl).toBe('https://docs.peppol.eu/poacc/billing/3.0/codelist/eas/');
  });

  it('rejects a document that is not a VEFA code list', () => {
    expect(() => parseCodeListXml('<Structure><Title>x</Title></Structure>', 'x.xml')).toThrow(
      'x.xml: expected a <CodeList> root element, found <Structure>.',
    );
  });

  it('rejects a code list without an identifier', () => {
    const xml = '<CodeList><Title>x</Title><Code><Id>A</Id></Code></CodeList>';

    expect(() => parseCodeListXml(xml, 'x.xml')).toThrow('x.xml: <Identifier> is missing.');
  });

  it('rejects a code without an id', () => {
    const xml =
      '<CodeList><Title>x</Title><Identifier>X</Identifier><Code><Name>a</Name></Code></CodeList>';

    expect(() => parseCodeListXml(xml, 'x.xml')).toThrow('x.xml: a <Code> has no <Id>.');
  });

  it('rejects an empty code list, which would silently produce an unusable type', () => {
    const xml = '<CodeList><Title>x</Title><Identifier>X</Identifier></CodeList>';

    expect(() => parseCodeListXml(xml, 'x.xml')).toThrow('x.xml: the code list is empty.');
  });

  it('rejects duplicate codes, which would produce a misleading count', () => {
    const xml =
      '<CodeList><Title>x</Title><Identifier>X</Identifier><Code><Id>A</Id></Code><Code><Id>A</Id></Code></CodeList>';

    expect(() => parseCodeListXml(xml, 'x.xml')).toThrow('x.xml: duplicate code `A`.');
  });
});

describe('renderCodeListModule', () => {
  const spec = { file: 'UNCL5305.xml', type: 'TaxCategoryCode' } as const;
  // Assertions run against the prettier-formatted output, which is what gets committed.
  let source = '';

  beforeAll(async () => {
    source = await formatGenerated(
      'packages/core/src/codelists/tax-category.ts',
      renderCodeListModule(spec, parseCodeListXml(taxCategoryXml, spec.file), PROVENANCE),
    );
  });

  it('starts with an AUTO-GENERATED header naming the source commit and the generator', () => {
    expect(source.split('\n')[0]).toBe(
      `// AUTO-GENERATED from ${PROVENANCE} by scripts/codegen/generate-codelists.ts — do not edit.`,
    );
  });

  it('exports the codes, the type, the Set-backed guard and the CodeList value', () => {
    expect(source).toContain("export const TAX_CATEGORY_CODES = ['AE', 'S'] as const;");
    expect(source).toContain('export type TaxCategoryCode = (typeof TAX_CATEGORY_CODES)[number];');
    expect(source).toContain(
      'const TAX_CATEGORY_CODE_SET: ReadonlySet<string> = new Set(TAX_CATEGORY_CODES);',
    );
    expect(source).toContain(
      'export function isTaxCategoryCode(value: string): value is TaxCategoryCode {',
    );
    expect(source).toContain('return TAX_CATEGORY_CODE_SET.has(value);');
    expect(source).toContain('export const taxCategoryCodeList: CodeList = {');
    expect(source).toContain("id: 'UNCL5305',");
    expect(source).toContain("version: 'D.16B',");
    expect(source).toContain('codes: TAX_CATEGORY_CODES,');
  });

  it('carries no descriptions into the runtime, only codes', () => {
    expect(source).not.toContain('Vat Reverse Charge');
    expect(source).not.toContain('levied from the invoicee');
  });

  it('omits the version key for a list that has none', async () => {
    const easSpec = { file: 'eas.xml', type: 'EasCode' } as const;
    const easSource = await formatGenerated(
      'packages/core/src/codelists/eas.ts',
      renderCodeListModule(easSpec, parseCodeListXml(easXml, easSpec.file), PROVENANCE),
    );

    expect(easSource).toContain('export const easCodeList: CodeList = {');
    expect(easSource).not.toContain('version:');
  });
});

describe('renderCodeListIndex', () => {
  let source = '';

  beforeAll(async () => {
    source = await formatGenerated(
      'packages/core/src/codelists/index.ts',
      renderCodeListIndex(CODE_LIST_SPECS, PROVENANCE),
    );
  });

  it('re-exports the CodeList type and every generated module', () => {
    expect(source).toContain("export type { CodeList } from './code-list';");
    for (const spec of CODE_LIST_SPECS) {
      expect(source).toContain(`export * from './${codeListNames(spec.type).module}';`);
    }
  });
});

describe('renderCodeListType', () => {
  it('declares the CodeList interface with an optional version', async () => {
    const source = await formatGenerated(
      'packages/core/src/codelists/code-list.ts',
      renderCodeListType(PROVENANCE),
    );

    expect(source).toContain('export interface CodeList {');
    expect(source).toContain('readonly codes: readonly string[];');
    expect(source).toContain('readonly version?: string;');
  });
});
