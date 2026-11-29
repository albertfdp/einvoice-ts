/// <reference types="vite/client" />
/**
 * Every code sample of the documentation site is a real module under `docs/snippets/`, included
 * into a page with `<<< @/snippets/<page>/<file>.ts#region`. This test runs each module and holds
 * the samples to what the pages claim:
 *
 * - every `Invoice` or `CreditNote` a snippet exports validates with no fatal issue, against the
 *   snippet's exported `ruleset` when it has one, else the composition its customization id
 *   resolves to; so does every exported UBL document (a string starting with `<?xml`), through
 *   `validateXml()`. Exports named `invalid*` are the deliberate counter-examples and are exempt;
 * - every include names an existing snippet and region, and every snippet is included somewhere,
 *   so a page never shows code that is not tested and no tested code goes unshown.
 *
 * `typecheck.test.ts` checks that the same regions compile the way a reader copies them.
 */
import type { RulesetComposition, UncheckedDocument } from '@albertfdp/einvoice';

import { validate, validateXml } from '@albertfdp/einvoice';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DOCS, includes, regions } from './site.ts';

const snippets = import.meta.glob<Record<string, unknown>>('../snippets/**/*.ts', { eager: true });

/**
 * Whether a value is a built or parsed invoice or credit note.
 *
 * @param value - An export of a snippet.
 * @returns `true` for a document.
 */
function isDocument(value: unknown): value is UncheckedDocument {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    (value.kind === 'Invoice' || value.kind === 'CreditNote')
  );
}

describe('documentation snippets', () => {
  const modules = Object.entries(snippets).map(([path, exports]) => ({
    exports,
    file: path.replace(/^\.\.\//, ''),
  }));

  it('finds the snippets', () => {
    expect(modules.length).toBeGreaterThan(0);
  });

  it.each(modules)('$file produces only valid documents', ({ exports }) => {
    const ruleset = exports['ruleset'] as RulesetComposition | undefined;
    const options = ruleset === undefined ? {} : { ruleset };
    const fatal = Object.entries(exports)
      .filter(([name]) => !name.startsWith('invalid'))
      .flatMap(([name, value]) => {
        if (isDocument(value)) {
          return validate(value, options).fatal.map(
            (issue) => `${name}: ${issue.id} ${issue.message}`,
          );
        }
        if (typeof value === 'string' && value.startsWith('<?xml')) {
          return validateXml(value, options).fatal.map(
            (issue) => `${name}: ${issue.id} ${issue.message}`,
          );
        }
        return [];
      });

    expect(fatal).toEqual([]);
  });

  it('includes only snippets and regions that exist', () => {
    const broken = includes.filter(({ file, region }) => {
      if (!(`../${file}` in snippets)) {
        return true;
      }
      return (
        region !== undefined &&
        !regions(readFileSync(`${DOCS}${file}`, 'utf8')).some(({ name }) => name === region)
      );
    });

    expect(broken).toEqual([]);
  });

  it('shows every snippet on some page', () => {
    const shown = new Set(includes.map(({ file }) => file));

    expect(modules.map(({ file }) => file).filter((file) => !shown.has(file))).toEqual([]);
  });
});
