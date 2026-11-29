/**
 * Runtime smoke test for the packed tarballs.
 *
 * Installs every `*.tgz` from the given directory into a fresh temporary npm project, imports
 * each package through its real `exports` map, exactly as a consumer would, then runs the
 * library's flows through `einvoice-ts`: create, serialize, parse and `validateXml`.
 * Runs on plain Node (no dev dependencies): `node tools/smoke/smoke.ts <tarball-dir>`.
 *
 * The invoice is built in the script rather than read from `spec/vendor`: the CI `smoke` job has
 * only the tarballs, and the specification's example files are never redistributed.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const PACKAGES = [
  '@einvoice-ts/core',
  '@einvoice-ts/parser',
  '@einvoice-ts/serializer',
  '@einvoice-ts/validator',
  'einvoice-ts',
];

/**
 * Maps a package name to the tarball `pnpm pack` produces for it (`@scope/name` -> `scope-name-`).
 *
 * @param packageName - The npm package name.
 * @param tarballs - File names found in the tarball directory.
 * @returns The matching tarball file name.
 * @throws {Error} If no tarball matches the package.
 */
function tarballFor(packageName: string, tarballs: readonly string[]): string {
  const prefix = `${packageName.replace(/^@/, '').replace('/', '-')}-`;
  const match = tarballs.find((name) => name.startsWith(prefix) && name.endsWith('.tgz'));
  if (match === undefined) {
    throw new Error(`No tarball for ${packageName} among: ${tarballs.join(', ')}`);
  }
  return match;
}

/**
 * Runs an ES module in the temporary project, so that its imports resolve against the installed
 * tarballs.
 *
 * @param project - The temporary project directory.
 * @param name - File name for the module, for stack traces.
 * @param source - The module's source.
 * @throws {Error} When the module exits with a non-zero status.
 */
function runModule(project: string, name: string, source: string): void {
  const file = join(project, name);
  writeFileSync(file, source);
  execFileSync(process.execPath, [file], { cwd: project, stdio: 'inherit' });
}

const tarballDir = resolve(process.argv[2] ?? 'artifacts');
const tarballs = readdirSync(tarballDir);
const project = mkdtempSync(join(tmpdir(), 'einvoice-smoke-'));

const dependencies = Object.fromEntries(
  PACKAGES.map((name) => [name, `file:${join(tarballDir, tarballFor(name, tarballs))}`]),
);
writeFileSync(
  join(project, 'package.json'),
  JSON.stringify({ dependencies, name: 'einvoice-smoke', private: true, type: 'module' }, null, 2),
);

console.log(`Installing ${String(PACKAGES.length)} tarballs into ${project}`);
execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
  cwd: project,
  stdio: 'inherit',
});

for (const name of PACKAGES) {
  const script = [
    `import * as api from '${name}';`,
    `import pkg from '${name}/package.json' with { type: 'json' };`,
    `const exported = Object.keys(api);`,
    `if (exported.length === 0) throw new Error('${name} exports nothing');`,
    `if (pkg.name !== '${name}') throw new Error('package.json name is ' + pkg.name);`,
    `console.log('ok', pkg.name, pkg.version, exported.length + ' exports');`,
  ].join('\n');
  execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd: project,
    stdio: 'inherit',
  });
}

// The packed runtime primitives must also work, not just import.
runModule(
  project,
  'core-primitives.mjs',
  `import { Decimal, PEPPOL_BIS_BILLING_3_PROFILE_ID, pathToString } from '@einvoice-ts/core';

const rounded = Decimal.from('2.5').round().toString();
if (rounded !== '3') throw new Error('Decimal.round() returned ' + rounded);
const path = pathToString(['invoiceLine', 2, 'price', 'priceAmount']);
if (path !== 'invoiceLine[2].price.priceAmount') throw new Error('pathToString returned ' + path);
if (!PEPPOL_BIS_BILLING_3_PROFILE_ID.endsWith('billing:01:1.0')) throw new Error('profile id');
console.log('ok @einvoice-ts/core runtime primitives');
`,
);

// The umbrella's flows, end to end, including its subpaths.
runModule(
  project,
  'einvoice-flows.mjs',
  `import { createInvoice, parse, serialize, validateXml } from 'einvoice-ts';
import { isTaxCategoryCode } from 'einvoice-ts/codelists';
import { toXPath } from 'einvoice-ts/schema';
import { readUbl } from 'einvoice-ts/ubl';

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const invoice = createInvoice({
  accountingCustomerParty: {
    party: {
      endpointId: { schemeId: '0002', value: '4598375937' },
      partyLegalEntity: { registrationName: 'Buyer AB' },
      postalAddress: { cityName: 'Stockholm', country: { identificationCode: 'SE' } },
    },
  },
  accountingSupplierParty: {
    party: {
      endpointId: { schemeId: '0088', value: '7300010000001' },
      partyLegalEntity: { registrationName: 'Seller Ltd' },
      partyTaxScheme: [{ companyId: 'GB1232434' }],
      postalAddress: { cityName: 'London', country: { identificationCode: 'GB' } },
    },
  },
  buyerReference: 'PO-4711',
  documentCurrencyCode: 'EUR',
  dueDate: '2026-10-12',
  id: 'INV-1',
  invoiceLine: [
    {
      id: '1',
      invoicedQuantity: { unitCode: 'C62', value: 10 },
      item: { classifiedTaxCategory: { id: 'S', percent: 25 }, name: 'Widget' },
      price: { priceAmount: 41 },
    },
  ],
  invoiceTypeCode: '380',
  issueDate: '2026-09-12',
});
check(invoice.legalMonetaryTotal.payableAmount.value === '512.50', 'createInvoice computed ' + JSON.stringify(invoice.legalMonetaryTotal));

const xml = serialize(invoice);
check(xml.startsWith('<?xml'), 'serialize wrote no XML declaration');

const parsed = parse(xml);
check(parsed.ok && parsed.diagnostics.length === 0, 'parse reported ' + JSON.stringify(parsed.diagnostics));
check(parsed.document.id === 'INV-1', 'parse read id ' + parsed.document.id);
check(serialize(parsed.document) === xml, 'serialize(parse(xml).document) differs from xml');

const result = validateXml(xml);
check(result.ok, 'validateXml reported ' + result.issues.map((issue) => issue.id).join(', '));
check(result.ruleset.ids.join('+') === 'en16931+peppol', 'validateXml ran ' + result.ruleset.id);

const payable = '<cbc:PayableAmount currencyID="EUR">512.50</cbc:PayableAmount>';
check(xml.includes(payable), 'serialize wrote no ' + payable);
const mutated = validateXml(xml.replace(payable, '<cbc:PayableAmount currencyID="EUR">500.00</cbc:PayableAmount>'));
const brCo16 = mutated.fatal.find((issue) => issue.id === 'BR-CO-16');
check(!mutated.ok && brCo16 !== undefined, 'validateXml missed BR-CO-16: ' + mutated.issues.map((issue) => issue.id).join(', '));
check(brCo16.xpath === toXPath(['legalMonetaryTotal', 'payableAmount'], 'Invoice'), 'BR-CO-16 at ' + brCo16.xpath);

check(isTaxCategoryCode('S') && !isTaxCategoryCode('X'), 'isTaxCategoryCode from ./codelists');

const oioubl = parse(\`<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>OIOUBL-2.02</cbc:CustomizationID>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>31</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>2026-12-01</cbc:PaymentDueDate>
  </cac:PaymentMeans>
</Invoice>\`);
const dueDate = readUbl(oioubl).paymentMeans?.[0]?.paymentDueDate;
check(dueDate === '2026-12-01', 'readUbl from ./ubl read the due date ' + dueDate);
console.log('ok einvoice-ts create, serialize, parse, validateXml and readUbl');
`,
);

console.log('Smoke test passed for', PACKAGES.join(', '));
