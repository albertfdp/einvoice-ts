/**
 * The XSD step of the official pipeline, run for real: every document is validated against the
 * pinned OASIS UBL 2.1 schema of its kind (`spec/vendor/ubl-2.1`) with `xmllint-wasm`, so the
 * official verdict does not depend on the library's own structural diagnostics.
 *
 * All 15 schema modules are preloaded under their `maindoc/` and `common/` paths, because the main
 * schemas import the common modules by relative location; xmllint resolves them in its in-memory
 * file system, without the network. Documents are validated in batches, one xmllint run per batch.
 */
import { parseXml } from '@rgrove/parse-xml';
import { readFileSync } from 'node:fs';
import { validateXML } from 'xmllint-wasm';

import { listSpecFiles, specFile } from '../../scripts/lib/spec-files.ts';

/** How many documents one xmllint run validates. */
const BATCH = 250;

/** A document to validate. */
export interface XsdDocument {
  /** A unique name. */
  readonly name: string;
  /** The document. */
  readonly xml: string;
}

/**
 * The pinned schema modules, read once.
 *
 * @returns The modules, by source-relative path.
 */
function schemaModules(): { contents: string; fileName: string }[] {
  return listSpecFiles('ubl-2.1', '**/*.xsd').map((path) => ({
    contents: readFileSync(specFile('ubl-2.1', path), 'utf8'),
    fileName: path,
  }));
}

/**
 * Which main schema a document is validated against: the credit note schema for a `CreditNote`
 * document element, the invoice schema otherwise.
 *
 * @param xml - The document.
 * @returns The kind.
 */
function kindOf(xml: string): 'CreditNote' | 'Invoice' {
  const name = parseXml(xml).root?.name ?? '';
  return name.slice(name.indexOf(':') + 1) === 'CreditNote' ? 'CreditNote' : 'Invoice';
}

/**
 * Validates documents against the UBL 2.1 XSDs.
 *
 * @param documents - The documents; names must be unique.
 * @returns The schema errors of every document, by name; empty for a valid document.
 * @throws {Error} When a schema is not pinned, or xmllint reports an error it does not attribute
 *   to a document.
 */
export async function xsdErrors(
  documents: readonly XsdDocument[],
): Promise<Map<string, readonly string[]>> {
  const modules = schemaModules();
  const errors = new Map<string, string[]>(documents.map((document) => [document.name, []]));
  for (const kind of ['Invoice', 'CreditNote'] as const) {
    const main = modules.find((module) => module.fileName === `maindoc/UBL-${kind}-2.1.xsd`);
    if (main === undefined) {
      throw new Error(`maindoc/UBL-${kind}-2.1.xsd is not pinned in spec/spec.lock.json.`);
    }
    const ofKind = documents.filter((document) => kindOf(document.xml) === kind);
    for (let start = 0; start < ofKind.length; start += BATCH) {
      const batch = ofKind.slice(start, start + BATCH);
      const result = await validateXML({
        maxMemoryPages: 16_384,
        preload: modules,
        schema: [main],
        xml: batch.map((document, index) => ({
          contents: document.xml,
          fileName: `document-${String(index)}.xml`,
        })),
      });
      let previous: undefined | XsdDocument;
      for (const error of result.errors) {
        // Schema errors carry a location; xmllint's closing `<file> fails to validate` line only
        // names the file.
        const fileName =
          error.loc?.fileName ?? /^(document-\d+\.xml)\s/.exec(error.rawMessage)?.[1] ?? '';
        const index = /^document-(\d+)\.xml$/.exec(fileName)?.[1];
        if (index === undefined && previous !== undefined) {
          // A message that quotes a value holding a line break goes on over the next lines.
          const messages = errors.get(previous.name) ?? [];
          messages.push(`${messages.pop() ?? ''}\n${error.rawMessage}`);
          continue;
        }
        const document = index === undefined ? undefined : batch[Number(index)];
        if (document === undefined) {
          throw new Error(`xmllint reported an error for no document: ${error.rawMessage}`);
        }
        previous = document;
        errors
          .get(document.name)
          ?.push(
            error.loc === null
              ? error.rawMessage.slice(fileName.length).trim()
              : error.message.trim(),
          );
      }
    }
  }
  // Keep the closing line only for a document without a more precise message.
  return new Map(
    [...errors].map(([name, messages]) => {
      const precise = messages.filter((message) => message !== 'fails to validate');
      return [name, precise.length > 0 ? precise : messages];
    }),
  );
}
