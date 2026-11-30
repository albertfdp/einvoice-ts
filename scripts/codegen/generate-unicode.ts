/**
 * Generates `packages/validator/src/xpath/unicode.generated.ts`: Saxon-HE's own characters of the
 * Unicode general categories that the regular expressions of the pinned Schematrons the XPath
 * evaluator runs (the CEN Schematron of Peppol BIS, the compiled OIOUBL 2.1 Schematron) reach.
 *
 * Saxon's tables are of about Unicode 6 and a JavaScript runtime's of its own version, so `\d` in
 * the runtime matches digits Saxon does not know (OIOUBL's `[^\d]+` would then differ from Saxon
 * on an XSD-valid invoice). The tables come from `tools/oracle/saxon-unicode.json`, which the
 * oracle asks the pinned Saxon for and keeps current (`pnpm test:oracle -u`); this generator
 * fails when a pinned Schematron's pattern reaches a category the file has no table for, or an
 * escape no table can serve (`\i`, `\c`, a block escape), so a re-pin that needs one cannot pass
 * `pnpm codegen:check` without it.
 */
import { readFileSync } from 'node:fs';

import type { SaxonUnicode } from '../../tools/oracle/saxon-unicode.ts';
import type { Generator } from '../lib/codegen.ts';
import type { SpecSource } from '../lib/spec-lock.ts';

import { formatGenerated, writeGenerated } from '../lib/codegen.ts';
import { readSpecFile, specProvenance } from '../lib/spec-files.ts';
import { REPO_ROOT } from '../lib/spec-lock.ts';

/** The generated module. */
export const UNICODE_PATH = 'packages/validator/src/xpath/unicode.generated.ts';

/** Saxon's answers, which the oracle keeps current. */
export const SAXON_UNICODE_JSON = 'tools/oracle/saxon-unicode.json';

const GENERATOR = 'scripts/codegen/generate-unicode.ts';

/** The pinned Schematrons the evaluator runs, as their regular expressions are read. */
export const REGEX_SOURCES: readonly { readonly path: string; readonly source: SpecSource }[] = [
  { path: 'rules/sch/CEN-EN16931-UBL.sch', source: 'peppol-bis' },
  { path: 'Stylesheets/OIOUBL_CreditNote_Schematron.xsl', source: 'oioubl' },
  { path: 'Stylesheets/OIOUBL_Invoice_Schematron.xsl', source: 'oioubl' },
];

/** The general categories XML Schema names, by their one-letter group. */
const GROUPS: Readonly<Record<string, readonly string[]>> = {
  C: ['Cc', 'Cf', 'Cn', 'Co'],
  L: ['Ll', 'Lm', 'Lo', 'Lt', 'Lu'],
  M: ['Mc', 'Me', 'Mn'],
  N: ['Nd', 'Nl', 'No'],
  P: ['Pc', 'Pd', 'Pe', 'Pf', 'Pi', 'Po', 'Ps'],
  S: ['Sc', 'Sk', 'Sm', 'So'],
  Z: ['Zl', 'Zp', 'Zs'],
};

/** The functions whose second argument is a regular expression. */
const REGEX_CALL = /\b(?:matches|replace|tokenize)\s*\(/gu;

/** The XML entity references an attribute value may hold. */
const ENTITY = /&(?:lt|gt|amp|quot|apos|#\d+|#x[\da-f]+);/giu;

/**
 * The patterns of the regular-expression calls in a Schematron or stylesheet: the string
 * literal, maybe with predicates, each `matches()`, `replace()` and `tokenize()` takes as its
 * second argument.
 *
 * @param text - The file's text.
 * @returns The patterns, in order.
 * @throws {Error} When a pattern is not a string literal, which no table could be made for.
 * @example
 * ```ts
 * regexPatterns(`<assert test="matches(cbc:ID, '[^\\d]+')"/>`); // ['[^\\d]+']
 * ```
 */
export function regexPatterns(text: string): string[] {
  const xpath = text.replaceAll(ENTITY, decodeEntity);
  const patterns: string[] = [];
  for (const call of xpath.matchAll(REGEX_CALL)) {
    const argument = secondArgument(xpath, call.index + call[0].length);
    // A string literal, maybe filtered (OIOUBL writes '[^\d]+'[.]).
    const literal = /^(?:'((?:[^']|'')*)'|"((?:[^"]|"")*)")(?:\s*\[[^\]]*\])*$/u.exec(argument);
    if (literal === null) {
      throw new Error(
        `A regular expression of a pinned Schematron is not a string literal (${argument}), so no table of Saxon's characters can be made for it.`,
      );
    }
    const [, single, double] = literal;
    patterns.push(
      single === undefined ? (double ?? '').replaceAll('""', '"') : single.replaceAll("''", "'"),
    );
  }
  return patterns;
}

/**
 * Decodes an XML entity reference.
 *
 * @param reference - The reference, `&lt;` or `&#60;`.
 * @returns The character.
 */
function decodeEntity(reference: string): string {
  const named: Readonly<Record<string, string>> = {
    amp: '&',
    apos: "'",
    gt: '>',
    lt: '<',
    quot: '"',
  };
  const name = reference.slice(1, -1).toLowerCase();
  if (name.startsWith('#')) {
    return String.fromCodePoint(
      name.startsWith('#x') ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1)),
    );
  }
  return named[name] ?? reference;
}

/**
 * The second argument of a call, as written.
 *
 * @param xpath - The text.
 * @param start - Where the call's first argument starts, after its `(`.
 * @returns The second argument, trimmed; empty when the call has one.
 */
function secondArgument(xpath: string, start: number): string {
  const commas: number[] = [];
  let depth = 0;
  let quote: string | undefined;
  let end = start;
  for (; end < xpath.length; end += 1) {
    const char = xpath.charAt(end);
    if (quote !== undefined) {
      quote = char === quote ? undefined : quote;
    } else if (char === "'" || char === '"') {
      quote = char;
    } else if (char === '(' || char === '[') {
      depth += 1;
    } else if (char === ')' || char === ']') {
      if (depth === 0) {
        break;
      }
      depth -= 1;
    } else if (char === ',' && depth === 0) {
      commas.push(end);
    }
  }
  const [first, second = end] = commas;
  return first === undefined ? '' : xpath.slice(first + 1, second).trim();
}

/**
 * The two-letter general categories a pattern's escapes reach: `Nd` for `\d` and `\D`, the `P`,
 * `Z` and `C` ones for `\w` and `\W`, a category's own or its group's for `\p{..}` and `\P{..}`.
 *
 * @param pattern - The XPath pattern.
 * @returns The categories, in order of first use.
 * @throws {Error} For an escape no table can serve: `\i`, `\I`, `\c`, `\C`, a block escape.
 * @example
 * ```ts
 * patternCategories('[^\\d]+'); // ['Nd']
 * ```
 */
export function patternCategories(pattern: string): string[] {
  const categories = new Set<string>();
  const add = (name: string): void => {
    for (const member of GROUPS[name] ?? [name]) {
      categories.add(member);
    }
  };
  for (let index = 0; index < pattern.length; index += 1) {
    if (pattern.charAt(index) !== '\\') {
      continue;
    }
    index += 1;
    const escape = pattern.charAt(index);
    if ('dD'.includes(escape)) {
      add('Nd');
    } else if ('wW'.includes(escape)) {
      ['P', 'Z', 'C'].forEach(add);
    } else if ('pP'.includes(escape)) {
      const name = /^\{([^}]*)\}/u.exec(pattern.slice(index + 1))?.[1] ?? '';
      if (name.startsWith('Is')) {
        throw new Error(
          `The pattern ${JSON.stringify(pattern)} has a block escape, which no table serves.`,
        );
      }
      add(name);
      index += name.length + 2;
    } else if ('iIcC'.includes(escape)) {
      throw new Error(
        `The pattern ${JSON.stringify(pattern)} has \\${escape}, which no table serves.`,
      );
    }
  }
  return [...categories];
}

/**
 * The categories the pinned Schematrons' patterns reach.
 *
 * @param read - Reads a pinned file (injected by tests).
 * @returns The two-letter category names, sorted.
 */
export function pinnedRegexCategories(
  read: (source: SpecSource, path: string) => string = readSpecFile,
): string[] {
  const categories = REGEX_SOURCES.flatMap(({ path, source }) =>
    regexPatterns(read(source, path)).flatMap(patternCategories),
  );
  return [...new Set(categories)].toSorted();
}

/**
 * The generated module.
 *
 * @param categories - The categories the pinned Schematrons reach.
 * @param unicode - Saxon's answers.
 * @param provenance - Where the Schematrons come from, for the header.
 * @returns The module's source, unformatted.
 * @throws {Error} When Saxon's answers have no table for a category.
 */
export function renderUnicode(
  categories: readonly string[],
  unicode: SaxonUnicode,
  provenance: string,
): string {
  const missing = categories.filter((name) => unicode.categories[name] === undefined);
  if (missing.length > 0) {
    throw new Error(
      `The pinned Schematrons reach \\p{${missing.join('}, \\p{')}}, which ${SAXON_UNICODE_JSON} has no table of Saxon's characters for: run \`pnpm test:oracle -u\` (it needs Java), then \`pnpm codegen\`.`,
    );
  }
  const tables = categories.map((name) => `  ${name}: '${unicode.categories[name] ?? ''}',`);
  return [
    `// AUTO-GENERATED from ${SAXON_UNICODE_JSON} (${unicode.saxon}) by ${GENERATOR} — do not edit.`,
    `// Source: what the regular expressions of ${provenance} reach.`,
    '// The characters are facts of the Unicode Character Database, as Saxon-HE has them.',
    '',
    '/**',
    " * Saxon's characters of each Unicode general category the pinned Schematrons' regular",
    ' * expressions reach, of about Unicode 6, as `decodeRanges()` of `regex.ts` reads them. The',
    " * evaluator takes these for those categories, and the runtime's for any other.",
    ' */',
    'export const CATEGORY_RANGES: Readonly<Record<string, string>> = {',
    ...tables,
    '};',
    '',
  ].join('\n');
}

/** The generator, as `scripts/codegen.ts` runs it. */
export const generateUnicode: Generator = {
  name: 'unicode',
  outputs: [UNICODE_PATH],
  /**
   * Writes the tables of the categories the pinned Schematrons reach.
   *
   * @returns The path written.
   */
  run: async () => {
    const unicode = JSON.parse(
      readFileSync(`${REPO_ROOT}${SAXON_UNICODE_JSON}`, 'utf8'),
    ) as SaxonUnicode;
    const provenance = `${specProvenance('peppol-bis')} (rules/sch/CEN-EN16931-UBL.sch) and ${specProvenance('oioubl')} (Stylesheets/OIOUBL_*_Schematron.xsl)`;
    const source = renderUnicode(pinnedRegexCategories(), unicode, provenance);
    await writeGenerated(UNICODE_PATH, await formatGenerated(UNICODE_PATH, source));
    return [UNICODE_PATH];
  },
};
