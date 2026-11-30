/**
 * Finds the text of the OIOUBL rule table (#92) in files and in command output, so CI publishes
 * it nowhere: not in an artifact, a report, a coverage page or a job log. The table reproduces the
 * OIOUBL Schematron's tests and messages, whose licence is open, and this repository is public.
 *
 * What it looks for is the table's mark (`NEVER_COMMIT_MARK`) and every string of its checks that
 * is long enough to be the table's own: tests, selections, grouping keys, message parts and
 * message values of at least {@link MIN_TABLE_STRING} characters. It looks in the forms CI writes
 * them in: as written, inside HTML (a coverage page: tags dropped, entities decoded), inside
 * JavaScript or JSON strings (a source map, a report), with terminal colours, and with whitespace
 * runs collapsed (Saxon's report writes a message over several lines). A hit is named by file and
 * by the ids of the checks whose strings it holds, never shown.
 *
 * `scripts/table-text.ts` is the command CI runs: `scan` over what it uploads, `run` around the
 * steps that load the table.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

import type { RuleTables } from '../../packages/validator/src/rule-table.ts';

import { NEVER_COMMIT_MARK, OIOUBL_RULES_PATH } from './generated-paths.ts';
import { REPO_ROOT } from './spec-lock.ts';

/** A string that identifies the table's text, with what it is: the label is what a report shows. */
export interface TableString {
  /** What the string is, by check id: `the test of F-INV012`. */
  readonly label: string;
  /** The string, its whitespace runs collapsed. */
  readonly text: string;
}

/** The shortest string of a check that is looked for: shorter ones are too common to be its own. */
export const MIN_TABLE_STRING = 40;

/**
 * The strings of the table that committed files of this repository hold too, so their presence
 * shows nothing:
 *
 * - F-LIB385's test and message value, and F-LIB404's message values, are EN 16931's (BR-CO-14
 *   and its kin), which `rules/en16931/co.ts`, the generated spec index and the XPath conformance
 *   table of the validator hold;
 * - F-LIB401's message value, a rounding of a tax amount, is one case of that conformance table
 *   (`packages/validator/test/xpath/conformance.ts`).
 *
 * `table-text.test.ts` fails when a committed file holds any other string of the table.
 */
export const SHARED_TABLE_STRINGS: readonly string[] = [
  'a message value of F-LIB385',
  'a message value of F-LIB401',
  'a message value of F-LIB404',
  'the test of F-LIB385',
];

/** Terminal colour and style sequences: ESC, `[`, parameters, `m`. */
const ANSI = new RegExp(`${String.fromCodePoint(0x1b)}\\[[\\d;]*m`, 'gu');

/** A named or numeric character reference of HTML or XML. */
const ENTITY = /&(?:#x([\da-f]+)|#(\d+)|(amp|apos|gt|lt|quot));/giu;

/** The characters of the named references. */
const NAMED: Readonly<Record<string, string>> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  quot: '"',
};

/**
 * A text with its whitespace runs collapsed to single spaces.
 *
 * @param text - The text.
 * @returns It, collapsed.
 */
function collapse(text: string): string {
  return text.replaceAll(/\s+/gu, ' ');
}

/**
 * The strings that identify a table's text.
 *
 * @param tables - The rule tables.
 * @param options - What to leave out.
 * @param options.min - The shortest string of a check looked for; {@link MIN_TABLE_STRING} by
 *   default.
 * @param options.shared - Labels of strings committed sources hold too; {@link SHARED_TABLE_STRINGS}
 *   by default.
 * @returns The mark, then the strings of the checks, each once.
 * @example
 * ```ts
 * tableStrings(OIOUBL_RULES).length; // a few hundred
 * ```
 */
export function tableStrings(
  tables: RuleTables<string>,
  options: { min?: number; shared?: readonly string[] } = {},
): TableString[] {
  const { min = MIN_TABLE_STRING, shared = SHARED_TABLE_STRINGS } = options;
  const found = new Map<string, string>([[NEVER_COMMIT_MARK, 'the never-commit mark']]);
  const add = (text: string, label: string): void => {
    const collapsed = collapse(text).trim();
    if (collapsed.length >= min && !shared.includes(label) && !found.has(collapsed)) {
      found.set(collapsed, label);
    }
  };
  for (const check of tables.checks) {
    if (check.kind === 'group') {
      add(check.select, `the selection of ${check.id}`);
      add(check.groupBy, `the grouping key of ${check.id}`);
    } else {
      add(check.test, `the test of ${check.id}`);
    }
    for (const part of check.message) {
      if (typeof part === 'string') {
        add(part, `a message part of ${check.id}`);
      } else {
        add(part.select, `a message value of ${check.id}`);
      }
    }
  }
  return [...found].map(([text, label]) => ({ label, text }));
}

/**
 * The forms a text may hold the table's strings in: as written, as HTML or XML shows it, and as a
 * JavaScript or JSON string holds it, each without terminal colours and with whitespace runs
 * collapsed.
 *
 * @param text - The text.
 * @returns Its forms.
 */
function forms(text: string): string[] {
  const plain = text.replaceAll(ANSI, '');
  const html = plain
    .replaceAll(/<[^<>]*>/gu, '')
    .replaceAll(ENTITY, (_match, hex?: string, decimal?: string, name?: string) =>
      name === undefined
        ? String.fromCodePoint(Number.parseInt(hex ?? decimal ?? '', hex === undefined ? 10 : 16))
        : (NAMED[name.toLowerCase()] ?? ''),
    );
  const script = plain.replaceAll(/\\(["'\\/])/gu, '$1');
  return [plain, html, script].map(collapse);
}

/**
 * Which of the table's strings a text holds, in any form CI writes them in.
 *
 * @param text - The text: a file, a line of output.
 * @param strings - The table's strings.
 * @returns The labels of those it holds, sorted; empty when it holds none.
 * @example
 * ```ts
 * findTableText(readFileSync('coverage/index.html', 'utf8'), tableStrings(OIOUBL_RULES)); // []
 * ```
 */
export function findTableText(text: string, strings: readonly TableString[]): string[] {
  // Every string but the mark is at least as long as the shortest one, so most lines need no search.
  const shortest = Math.min(...strings.map((entry) => entry.text.length));
  if (text.length < shortest) {
    return [];
  }
  const all = forms(text);
  const labels = strings
    .filter((entry) => all.some((form) => form.includes(entry.text)))
    .map((entry) => entry.label);
  return [...new Set(labels)].sort();
}

/**
 * The files a path covers: itself, or every file below it.
 *
 * @param path - A file or a directory.
 * @returns The files; none when the path does not exist.
 */
async function filesOf(path: string): Promise<string[]> {
  const info = await stat(path).catch(() => undefined);
  if (info === undefined) {
    return [];
  }
  if (!info.isDirectory()) {
    return [path];
  }
  const entries = await readdir(path, { withFileTypes: true });
  const nested = await Promise.all(
    entries
      .toSorted((a, b) => (a.name < b.name ? -1 : 1))
      .map((entry) => filesOf(join(path, entry.name))),
  );
  return nested.flat();
}

/**
 * Looks for the table's text in files: each file below a directory, a gzipped file (a `.tgz`
 * tarball) unpacked first.
 *
 * @param paths - Files and directories; a path that does not exist covers nothing.
 * @param strings - The table's strings.
 * @param read - Called with each file read.
 * @returns The files holding any of them, with the labels of what they hold, in path order.
 * @example
 * ```ts
 * await scanFiles(['coverage', 'artifacts'], tableStrings(OIOUBL_RULES)); // []
 * ```
 */
export async function scanFiles(
  paths: readonly string[],
  strings: readonly TableString[],
  read: (file: string) => void = () => undefined,
): Promise<{ file: string; labels: string[] }[]> {
  const hits: { file: string; labels: string[] }[] = [];
  for (const file of (await Promise.all(paths.map(filesOf))).flat()) {
    read(file);
    const bytes = await readFile(file);
    const gzipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
    const labels = findTableText((gzipped ? gunzipSync(bytes) : bytes).toString('utf8'), strings);
    if (labels.length > 0) {
      hits.push({ file, labels });
    }
  }
  return hits;
}

/**
 * Passes output through line by line, withholding each line that holds the table's text: in its
 * place goes a line naming what it held.
 *
 * @param strings - The table's strings.
 * @param write - Writes what passes, each line with its line break.
 * @returns `push` for each chunk of output, `end` once it is over, and how many lines it withheld.
 * @example
 * ```ts
 * const filter = lineFilter(strings, (text) => process.stdout.write(text));
 * child.stdout.on('data', (chunk) => filter.push(String(chunk)));
 * ```
 */
export function lineFilter(
  strings: readonly TableString[],
  write: (text: string) => void,
): { end: () => void; push: (chunk: string) => void; readonly withheld: number } {
  let pending = '';
  let withheld = 0;
  const pass = (line: string, end: string): void => {
    const labels = findTableText(line, strings);
    if (labels.length === 0) {
      write(`${line}${end}`);
      return;
    }
    withheld += 1;
    write(
      `[table-text] withheld a line holding text of the OIOUBL rule table (${labels.join(', ')})${end}`,
    );
  };
  return {
    end() {
      if (pending !== '') {
        pass(pending, '');
        pending = '';
      }
    },
    push(chunk) {
      const lines = `${pending}${chunk}`.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        pass(line, '\n');
      }
    },
    get withheld() {
      return withheld;
    },
  };
}

/**
 * The strings of the OIOUBL rule table on disk.
 *
 * @param root - The repository root, ending with `/`; this repository by default.
 * @returns Its strings, or nothing when the table has not been generated.
 * @example
 * ```ts
 * const strings = await loadTableStrings(); // undefined before `pnpm spec:fetch`
 * ```
 */
export async function loadTableStrings(root = REPO_ROOT): Promise<TableString[] | undefined> {
  const path = `${root}${OIOUBL_RULES_PATH}`;
  if ((await stat(path).catch(() => undefined)) === undefined) {
    return undefined;
  }
  const module = (await import(pathToFileURL(path).href)) as {
    OIOUBL_RULES: RuleTables<string>;
  };
  return tableStrings(module.OIOUBL_RULES);
}
