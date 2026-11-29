/**
 * Test-only helper: validates XML against the OASIS UBL 2.1 XSDs with `xmllint-wasm`.
 *
 * All 15 pinned schema modules are preloaded under their `maindoc/` and `common/` paths, because
 * `UBL-Invoice-2.1.xsd` imports the common modules by relative location; `xmllint` then resolves
 * them inside its in-memory file system without touching the network.
 */
import type { DocumentKind } from '@einvoice-ts/core';

import { readFileSync } from 'node:fs';
import { validateXML } from 'xmllint-wasm';

import { listSpecFiles, specFile } from '../../../scripts/lib/spec-files.ts';

/** Every pinned UBL 2.1 schema module, keyed by its source-relative path. */
const schemaModules = listSpecFiles('ubl-2.1', '**/*.xsd').map((path) => ({
  contents: readFileSync(specFile('ubl-2.1', path), 'utf8'),
  fileName: path,
}));

/** The main document schema of each document kind. */
const MAIN_SCHEMA: Readonly<Record<DocumentKind, string>> = {
  CreditNote: 'maindoc/UBL-CreditNote-2.1.xsd',
  Invoice: 'maindoc/UBL-Invoice-2.1.xsd',
};

/** How many schema modules were preloaded (asserted by the test, so a bad pin is visible). */
export const UBL_SCHEMA_MODULE_COUNT = schemaModules.length;

/**
 * Validates a document against the OASIS UBL 2.1 XSD of its kind.
 *
 * @param xml - The serialized document.
 * @param kind - Which main schema to validate against.
 * @returns The messages xmllint produced; empty when the document is valid.
 */
export async function ublSchemaErrors(xml: string, kind: DocumentKind): Promise<string[]> {
  const main = schemaModules.find((module) => module.fileName === MAIN_SCHEMA[kind]);
  if (main === undefined) {
    throw new Error(`${MAIN_SCHEMA[kind]} is not pinned in spec/spec.lock.json.`);
  }
  const result = await validateXML({
    preload: schemaModules,
    schema: [main],
    xml: [{ contents: xml, fileName: `${kind}.xml` }],
  });
  return result.valid ? [] : result.errors.map((error) => error.rawMessage);
}
