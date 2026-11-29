import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { RuleCoverage, RuleCoverageEntry } from './generate-rule-coverage.ts';
import type { SpecIndex } from './generate-rule-index.ts';

import { nodeAt } from '../../packages/core/src/schema/index.ts';
import { RULE_COVERAGE_PATH } from '../lib/generated-paths.ts';
import { REPO_ROOT } from '../lib/spec-lock.ts';
import { parseCodeListXml } from './generate-codelists.ts';
import {
  buildBusinessTermMap,
  renderBusinessTermPage,
  renderCodeListIndexPage,
  renderCodeListPage,
  renderRulesIndexPage,
} from './generate-docs.ts';
import { SPEC_INDEX_PATH } from './generate-rule-index.ts';
import { loadStructureDocuments } from './lib/spec-sources.ts';
import { FIXTURE_PROVENANCE, fixtureDocuments } from './lib/structure-fixture.ts';

const INDEX: SpecIndex = {
  'BR-CO-10': {
    context: 'cac:LegalMonetaryTotal',
    family: 'BR-CO',
    flag: 'fatal',
    message: 'Sum of Invoice line net amount (BT-106) <= Σ line amounts.',
    source: 'cen',
    status: 'active',
    test: 'true()',
  },
  'PEPPOL-COMMON-R048': {
    context: 'cbc:EndpointID',
    family: 'PEPPOL-COMMON',
    flag: 'warning',
    message: 'Italian VAT Code | correct format',
    source: 'peppol',
    status: 'disabled',
    test: 'u:checkPIVAseIT(.)',
  },
};
const SOURCES = 'rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15)';

describe('renderRulesIndexPage', () => {
  const page = renderRulesIndexPage(INDEX, FIXTURE_PROVENANCE, SOURCES);

  it('links each rule and escapes what markdown or Vue would read inside a message', () => {
    expect(page).toContain(
      '| [BR-CO-10](https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/) | BR-CO | fatal | Sum of Invoice line net amount (BT-106) &lt;= Σ line amounts. |',
    );
    expect(page).toContain('| PEPPOL-COMMON | warning | Italian VAT Code \\| correct format |');
  });

  it('separates the disabled rules and says how many of each there are', () => {
    expect(page).toContain('1 are in force and 1 is commented out upstream.');
    expect(page).toContain('## Disabled upstream');
    expect(page.startsWith('<!-- AUTO-GENERATED from')).toBe(true);
    expect(page).toContain('by scripts/codegen/generate-docs.ts — do not edit. -->');
    expect(page).toContain(
      '<!-- Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.15). -->',
    );
  });

  it('keeps Vue interpolation off inside the tables', () => {
    expect(page.match(/^::: v-pre$/gm)).toHaveLength(2);
  });

  it('has no coverage columns until coverage data is passed in', () => {
    expect(page).toContain('| Rule | Family | Severity | Message |');
    expect(page).not.toContain('Oracle parity');
  });

  it('says coverage joins later only while it is absent', () => {
    expect(page).toContain('join this table in a later release');
    expect(renderRulesIndexPage(INDEX, FIXTURE_PROVENANCE, SOURCES, {})).not.toContain(
      'join this table in a later release',
    );
  });
});

describe('renderRulesIndexPage with coverage data', () => {
  const active = (family: string): SpecIndex[string] => ({
    context: '/ubl:Invoice',
    family,
    flag: 'fatal',
    message: 'm',
    source: 'cen',
    status: 'active',
    test: 'true()',
  });
  const index: SpecIndex = {
    'BR-CO-10': active('BR-CO'),
    'BR-CO-11': active('BR-CO'),
    'DE-R-001': active('national:DE'),
    'PEPPOL-COMMON-R048': { ...active('PEPPOL-COMMON'), status: 'disabled' },
    'UBL-CR-001': active('UBL-CR'),
    'UBL-SR-12': active('UBL-SR'),
    'UBL-SR-23': active('UBL-SR'),
  };
  const parity = (status: RuleCoverageEntry['parity']['status'], documents = 0) => ({
    documents,
    knownDifferences: [],
    reports: documents,
    status,
  });
  const PARSER_TABLE = 'packages/parser/src/generated/structural.generated.ts';
  const covered = renderRulesIndexPage(index, FIXTURE_PROVENANCE, SOURCES, {
    'BR-CO-10': {
      family: 'BR-CO',
      files: ['packages/validator/src/rules/en16931/co.ts'],
      implementedBy: ['validator'],
      officialTests: 9,
      parity: parity('exercised', 113),
      status: 'implemented',
    },
    'DE-R-001': {
      family: 'national:DE',
      files: [],
      implementedBy: [],
      note: 'postponed: the national pack is still to be implemented (#1)',
      officialTests: 2,
      parity: { ...parity('postponed', 3), knownDifferences: ['postponed-national'] },
      status: 'postponed',
    },
    'PEPPOL-COMMON-R048': {
      family: 'PEPPOL-COMMON',
      files: [],
      implementedBy: [],
      officialTests: 0,
      parity: parity('disabled'),
      status: 'disabled',
    },
    'UBL-CR-001': {
      family: 'UBL-CR',
      files: [PARSER_TABLE],
      implementedBy: ['parser'],
      officialTests: 0,
      parity: parity('not-exercised'),
      status: 'implemented',
    },
    'UBL-SR-12': {
      family: 'UBL-SR',
      files: [PARSER_TABLE, 'packages/validator/src/rules/ubl/sr-bespoke.ts'],
      implementedBy: ['parser', 'validator'],
      officialTests: 3,
      parity: { ...parity('exercised', 1), knownDifferences: ['dropped-element', 'library-bug'] },
      status: 'implemented',
    },
    'UBL-SR-23': {
      family: 'UBL-SR',
      files: [PARSER_TABLE],
      implementedBy: ['parser'],
      note: 'unreachable: no schema-valid document has the path',
      officialTests: 0,
      parity: parity('unreachable'),
      status: 'implemented',
    },
  });
  const row = (id: string) => covered.split('\n').find((line) => line.startsWith(`| [${id}](`));

  it('adds the implementation, official tests and oracle parity columns', () => {
    expect(covered).toContain(
      '| Rule | Family | Severity | Message | Implemented in | Official tests | Oracle parity |',
    );
    expect(row('BR-CO-10')).toMatch(
      /\| validator: `packages\/validator\/src\/rules\/en16931\/co\.ts` \| 9 \| agrees in 113 documents \|$/,
    );
  });

  it('shows a rule implemented in both packages with every file, and its known differences', () => {
    expect(row('UBL-SR-12')).toContain(
      `| parser and validator: \`${PARSER_TABLE}\`<br>\`packages/validator/src/rules/ubl/sr-bespoke.ts\` | 3 | reported in 1 document; known differences: dropped-element, library-bug |`,
    );
  });

  it('says a rule agrees only when no known difference was seen on it', () => {
    expect(row('BR-CO-10')).toContain('| agrees in 113 documents |');
    expect(row('UBL-SR-12')).not.toContain('agrees');
  });

  it('words every verdict that is not a comparison explicitly, with the reason when there is one', () => {
    expect(row('UBL-CR-001')).toMatch(/\| 0 \| not reported in the corpus \|$/);
    expect(row('UBL-SR-23')).toMatch(
      /\| 0 \| not compared<br>unreachable: no schema-valid document has the path \|$/,
    );
    expect(row('DE-R-001')).toMatch(
      /\| not implemented yet \| 2 \| not compared<br>postponed: the national pack is still to be implemented \(#1\) \|$/,
    );
    expect(row('PEPPOL-COMMON-R048')).toMatch(
      /\| disabled upstream \| 0 \| not compared: disabled upstream \|$/,
    );
  });

  it('says so when a rule has no coverage data, rather than leaving the cells blank', () => {
    expect(row('BR-CO-11')).toMatch(
      /\| no coverage data \| no coverage data \| no coverage data \|$/,
    );
  });

  it('explains the columns and drops the "later release" sentence', () => {
    expect(covered).toContain('**Oracle parity**');
    expect(covered).not.toContain('join this table in a later release');
  });
});

describe('renderRulesIndexPage with the committed coverage data', () => {
  const index = JSON.parse(readFileSync(join(REPO_ROOT, SPEC_INDEX_PATH), 'utf8')) as SpecIndex;
  const coverage = JSON.parse(
    readFileSync(join(REPO_ROOT, RULE_COVERAGE_PATH), 'utf8'),
  ) as RuleCoverage;
  const page = renderRulesIndexPage(index, FIXTURE_PROVENANCE, SOURCES, coverage.rules);
  const row = (id: string) => page.split('\n').find((line) => line.startsWith(`| [${id}](`));

  it('says where the oracle agrees, where it saw known differences, and why a rule is not compared', () => {
    expect(row('BR-CO-10')).toMatch(/\| agrees in [1-9]\d* documents \|$/);
    expect(row('BR-CL-10')).toMatch(
      /\| reported in [1-9]\d* documents?; known differences: [a-z-, ]*dropped-element[a-z-, ]* \|$/,
    );
    expect(row('DE-R-001')).toMatch(
      /\| not implemented yet \| \d+ \| not compared<br>postponed: the national pack is still to be implemented \(https:\/\/github\.com\/[\w-]+\/einvoice-ts\/issues\/1\) \|$/,
    );
    expect(row('PEPPOL-COMMON-R048')).toMatch(
      /\| 0 \| not compared<br>disabled upstream: the assert .* is commented out in the pinned Peppol Schematron, .* \|$/,
    );
    expect(row('UBL-CR-674')).toMatch(/\| agrees in [1-9]\d* documents? \|$/);
  });
});

const TAX_CATEGORY_XML = `<CodeList>
  <Title>Duty or tax or fee category code (Subset of UNCL5305)</Title>
  <Identifier>UNCL5305</Identifier>
  <Version>D.16B</Version>
  <Agency>UN/CEFACT</Agency>
  <Code><Id>AE</Id><Name>Vat Reverse Charge</Name></Code>
  <Code><Id>S</Id><Name>Standard rate | &lt;b&gt;high&lt;/b&gt;</Name></Code>
</CodeList>`;

const EAS_XML = `<CodeList>
  <Title>Electronic Address Scheme (EAS)</Title>
  <Identifier>eas</Identifier>
  <Agency>CEF</Agency>
  <Code><Id>0088</Id><Name>Global Location Number</Name></Code>
</CodeList>`;

const taxCategory = {
  parsed: parseCodeListXml(TAX_CATEGORY_XML, 'UNCL5305.xml'),
  spec: { file: 'UNCL5305.xml', type: 'TaxCategoryCode' },
};
const eas = {
  parsed: parseCodeListXml(EAS_XML, 'eas.xml'),
  spec: { file: 'eas.xml', type: 'EasCode' },
};

describe('renderCodeListPage', () => {
  const page = renderCodeListPage(taxCategory.spec, taxCategory.parsed, FIXTURE_PROVENANCE);

  it('titles the page and states the identifier, version, agency and size of the list', () => {
    expect(page).toContain('\n# Duty or tax or fee category code (Subset of UNCL5305)\n');
    expect(page).toContain(
      '`UNCL5305`, version D.16B, published by UN/CEFACT: 2 codes. [Specification page](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL5305/).',
    );
  });

  it('shows the subpath import of the list module', () => {
    expect(page).toContain(
      "import { isTaxCategoryCode, TAX_CATEGORY_CODES, taxCategoryCodeList } from '@einvoice-ts/core/codelists/tax-category';",
    );
  });

  it('lists every code with its name, escaped', () => {
    expect(page).toContain('| `AE` | Vat Reverse Charge |');
    expect(page).toContain('| `S` | Standard rate \\| &lt;b&gt;high&lt;/b&gt; |');
  });

  it('leaves the version out for a list that states none', () => {
    expect(renderCodeListPage(eas.spec, eas.parsed, FIXTURE_PROVENANCE)).toContain(
      '`eas`, published by CEF: 1 code. [Specification page]',
    );
  });
});

describe('renderCodeListIndexPage', () => {
  it('links every list page with its identifier, size and import path', () => {
    const page = renderCodeListIndexPage([eas, taxCategory], FIXTURE_PROVENANCE);

    expect(page).toContain(
      '| [Duty or tax or fee category code (Subset of UNCL5305)](./tax-category.md) | `UNCL5305` | 2 | `@einvoice-ts/core/codelists/tax-category` |',
    );
    expect(page.indexOf('(./eas.md)')).toBeLessThan(page.indexOf('(./tax-category.md)'));
  });
});

describe('buildBusinessTermMap', () => {
  const map = buildBusinessTermMap(fixtureDocuments());
  const entry = (id: string) => map.find((term) => term.id === id);

  it('maps a business term to its property path in each document', () => {
    expect(entry('BT-1')).toEqual({
      creditNote: [
        {
          docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cbc-ID/',
          path: 'id',
        },
      ],
      id: 'BT-1',
      invoice: [
        {
          docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-ID/',
          path: 'id',
        },
      ],
      name: 'Invoice number',
    });
  });

  it('marks repeated elements with [] and follows attributes', () => {
    expect(entry('BT-130')?.invoice.map((use) => use.path)).toEqual([
      'invoiceLine[].invoicedQuantity.unitCode',
    ]);
    expect(entry('BT-130')?.creditNote.map((use) => use.path)).toEqual([
      'creditNoteLine[].creditedQuantity.unitCode',
    ]);
    expect(entry('BG-25')?.invoice.map((use) => use.path)).toEqual(['invoiceLine[]']);
    expect(entry('BT-130')?.invoice[0]?.docsUrl).toBe(
      'https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/cbc-InvoicedQuantity/',
    );
  });

  it('lists every element a term appears on, and terms that only one document has', () => {
    expect(entry('BT-9')?.invoice.map((use) => use.path)).toEqual(['dueDate']);
    expect(entry('BT-9')?.creditNote.map((use) => use.path)).toEqual([
      'paymentMeans[].paymentDueDate',
    ]);
    expect(entry('BT-31')?.invoice.map((use) => use.path)).toEqual([
      'accountingSupplierParty.party.partyTaxScheme[].companyId',
    ]);
    expect(entry('BT-11')?.creditNote).toEqual([]);
  });

  it('orders groups before terms, numerically', () => {
    const ids = map.map((term) => term.id);

    expect(ids.indexOf('BG-4')).toBeLessThan(ids.indexOf('BG-25'));
    expect(ids.indexOf('BG-25')).toBeLessThan(ids.indexOf('BT-1'));
    expect(ids.indexOf('BT-9')).toBeLessThan(ids.indexOf('BT-11'));
  });
});

describe('renderBusinessTermPage', () => {
  it('renders one row per term with linked paths for both documents', () => {
    const page = renderBusinessTermPage(
      buildBusinessTermMap(fixtureDocuments()),
      FIXTURE_PROVENANCE,
    );

    expect(page).toContain('| Term | Name | Invoice | Credit note |');
    expect(page).toContain(
      '| BT-9 | Payment due date | [`dueDate`](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-DueDate/) | [`paymentMeans[].paymentDueDate`](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-creditnote/cac-PaymentMeans/cbc-PaymentDueDate/) |',
    );
    expect(page).toContain('| BT-11 | Project reference | [`projectReference.id`]');
    expect(page).toMatch(/\| BT-11 \| Project reference \| \[[^|]+\) \| - \|/);
  });
});

describe('the business term map of the pinned structure', () => {
  const map = buildBusinessTermMap(loadStructureDocuments());

  it('resolves every path in the runtime schema of its document', () => {
    const unresolved = map.flatMap((term) =>
      (
        [
          ['Invoice', term.invoice],
          ['CreditNote', term.creditNote],
        ] as const
      ).flatMap(([kind, uses]) =>
        uses
          .filter((use) => {
            const segments = use.path.replace(/\[\]/g, '').split('.');
            const node = nodeAt(segments, kind);
            if (node !== undefined) {
              return false;
            }
            const parent = nodeAt(segments.slice(0, -1), kind);
            return !(parent?.attrs ?? []).some((attr) => attr.prop === segments.at(-1));
          })
          .map((use) => `${kind} ${term.id} ${use.path}`),
      ),
    );

    expect(unresolved).toEqual([]);
  });

  it('knows the common terms', () => {
    expect(map.find((term) => term.id === 'BT-131')?.invoice.map((use) => use.path)).toEqual([
      'invoiceLine[].lineExtensionAmount',
    ]);
    expect(map.find((term) => term.id === 'BT-5')?.creditNote.map((use) => use.path)).toEqual([
      'documentCurrencyCode',
    ]);
  });
});
