/**
 * Saxon's own character tables, as the XPath evaluator needs them to answer as Saxon does, asked
 * of the pinned Saxon-HE itself: the characters of each Unicode general category the pinned
 * Schematrons' regular expressions reach (Saxon's tables are of about Unicode 6, the JavaScript
 * runtime's of its own version), and the characters outside ASCII that Saxon's `upper-case()`
 * maps to ASCII text.
 *
 * The answers are committed as `saxon-unicode.json`, from which `pnpm codegen` writes the
 * evaluator's tables (`scripts/codegen/generate-unicode.ts`); the oracle test
 * (`saxon-unicode.test.ts`) asks Saxon again on every run and fails when the file is stale, and
 * `pnpm test:oracle -u` rewrites it.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { RunProcess, SaxonRuntime } from './saxon.ts';

import { ORACLE_DIR } from './lock.ts';
import { runProcess, saxon } from './saxon.ts';

/** Where the answers are committed. */
export const SAXON_UNICODE_PATH = join(ORACLE_DIR, 'saxon-unicode.json');

/** What Saxon answers. */
export interface SaxonUnicode {
  /** The characters of each category asked for, as a table `decodeRanges()` of the evaluator reads. */
  readonly categories: Readonly<Record<string, string>>;
  /** The Saxon that answered. */
  readonly saxon: string;
  /** Each character outside ASCII that `upper-case()` maps to ASCII, by code point. */
  readonly upperCaseToAscii: Readonly<Record<string, string>>;
}

/**
 * The stylesheet that asks Saxon: for each category, the runs of consecutive XML characters that
 * `\p{..}` matches; then every character outside ASCII whose `upper-case()` is all ASCII.
 *
 * @param categories - The two-letter category names.
 * @returns The stylesheet.
 */
export function unicodeStylesheet(categories: readonly string[]): string {
  const names = categories.map((name) => `'${name}'`).join(', ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="3.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:xs="http://www.w3.org/2001/XMLSchema">
  <xsl:output method="text"/>
  <xsl:template name="xsl:initial-template">
    <xsl:variable name="chars" as="xs:integer*" select="(9, 10, 13, 32 to 55295, 57344 to 65533, 65536 to 1114111)"/>
    <xsl:for-each select="(${names})">
      <xsl:variable name="pattern" select="'^\\p{' || . || '}$'"/>
      <xsl:text>category </xsl:text>
      <xsl:value-of select="."/>
      <xsl:for-each-group select="$chars[matches(codepoints-to-string(.), $pattern)]" group-adjacent=". - position()">
        <xsl:value-of select="' ' || current-group()[1] || '-' || current-group()[last()]"/>
      </xsl:for-each-group>
      <xsl:text>&#10;</xsl:text>
    </xsl:for-each>
    <xsl:for-each select="$chars[. ge 128]">
      <xsl:variable name="upper" select="string-to-codepoints(upper-case(codepoints-to-string(.)))"/>
      <xsl:if test="every $code in $upper satisfies $code lt 128">
        <xsl:value-of select="'upper ' || . || ' ' || string-join($upper ! string(.), ' ')"/>
        <xsl:text>&#10;</xsl:text>
      </xsl:if>
    </xsl:for-each>
  </xsl:template>
</xsl:stylesheet>
`;
}

/**
 * Reads what the stylesheet wrote.
 *
 * @param output - The stylesheet's output.
 * @param saxonVersion - The Saxon that answered.
 * @returns The answers.
 * @throws {Error} On a line the stylesheet does not write.
 * @example
 * ```ts
 * parseUnicodeOutput('category Nd 48-57\nupper 223 83 83\n', 'Saxon-HE 12.10');
 * ```
 */
export function parseUnicodeOutput(output: string, saxonVersion: string): SaxonUnicode {
  const categories: Record<string, string> = {};
  const upperCaseToAscii: Record<string, string> = {};
  for (const line of output.split('\n').filter((each) => each !== '')) {
    const [kind, name = '', ...rest] = line.split(' ');
    if (kind === 'category') {
      categories[name] = encodeRanges(
        rest.map((run) => {
          const [first = '', last = ''] = run.split('-');
          return [Number(first), Number(last)] as const;
        }),
      );
    } else if (kind === 'upper') {
      upperCaseToAscii[name] = String.fromCodePoint(...rest.map(Number));
    } else {
      throw new Error(`Unexpected line from Saxon's character tables: ${JSON.stringify(line)}.`);
    }
  }
  return { categories, saxon: saxonVersion, upperCaseToAscii };
}

/**
 * Writes ranges as the evaluator's `decodeRanges()` reads them: for each range, the gap after the
 * previous one and its length less one, in base 36, joined by `.`, the ranges by `,`.
 *
 * @param ranges - The ranges, first and last code point, in order.
 * @returns The table.
 * @example
 * ```ts
 * encodeRanges([[48, 57], [1632, 1641]]); // '1c.9,17q.9'
 * ```
 */
export function encodeRanges(ranges: readonly (readonly [number, number])[]): string {
  let next = 0;
  return ranges
    .map(([first, last]) => {
      const range = `${(first - next).toString(36)}.${(last - first).toString(36)}`;
      next = last + 1;
      return range;
    })
    .join(',');
}

/**
 * Asks Saxon for its tables.
 *
 * @param categories - The two-letter category names to ask for.
 * @param runtime - Java and the classpath of the pinned Saxon.
 * @param saxonVersion - The pinned Saxon's name and version, for the record.
 * @param run - Runs the Java process (injected by tests).
 * @returns The answers.
 */
export function askSaxon(
  categories: readonly string[],
  runtime: SaxonRuntime,
  saxonVersion: string,
  run: RunProcess = runProcess,
): SaxonUnicode {
  const dir = mkdtempSync(join(tmpdir(), 'einv-unicode-'));
  try {
    const stylesheet = join(dir, 'unicode.xsl');
    const output = join(dir, 'unicode.txt');
    writeFileSync(stylesheet, unicodeStylesheet(categories));
    saxon(runtime, [`-xsl:${stylesheet}`, '-it', `-o:${output}`], run);
    return parseUnicodeOutput(readFileSync(output, 'utf8'), saxonVersion);
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

/**
 * The committed answers as the file holds them.
 *
 * @param unicode - The answers.
 * @returns The file's text.
 */
export function unicodeFile(unicode: SaxonUnicode): string {
  return `${JSON.stringify(unicode, undefined, 2)}\n`;
}
