/**
 * How the pages of the site use the snippets: the `<<< @/snippets/...#region` includes of every
 * page, in page order, and the regions of a snippet file, read the way VitePress reads them.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The `docs/` directory, with a trailing slash. */
export const DOCS = fileURLToPath(new URL('..', import.meta.url));

/** Directories that hold no hand-written pages: generated API docs and tooling. */
const SKIPPED_DIRECTORIES = new Set(['.vitepress', 'api', 'node_modules']);

/**
 * The markdown pages of the site, relative to `docs/`.
 *
 * @param directory - Directory to walk, relative to `docs/`.
 * @returns The page paths.
 */
export function pages(directory = ''): string[] {
  return readdirSync(`${DOCS}${directory}`, { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}${entry.name}`;
    if (entry.isDirectory()) {
      return SKIPPED_DIRECTORIES.has(entry.name) ? [] : pages(`${path}/`);
    }
    return entry.name.endsWith('.md') ? [path] : [];
  });
}

/** One `<<< @/snippets/...` include of a page. */
export interface Include {
  /** The snippet file, relative to `docs/`. */
  readonly file: string;
  /** The page, relative to `docs/`. */
  readonly page: string;
  /** The region shown, or `undefined` for the whole file. */
  readonly region: string | undefined;
}

/** Every include of every page, in page order. */
export const includes: readonly Include[] = pages().flatMap((page) =>
  [
    ...readFileSync(`${DOCS}${page}`, 'utf8').matchAll(
      /^<<< @\/(snippets\/[^\s#{]+)(?:#(\w[\w-]*))?/gm,
    ),
  ].map((match) => ({ file: String(match[1]), page, region: match[2] })),
);

/** A region of a snippet file. */
export interface Region {
  /** Offset just after the `// #endregion` line. */
  readonly end: number;
  /** The region's name. */
  readonly name: string;
  /** Offset of the `// #region` line. */
  readonly start: number;
  /** The lines between the markers: what the page shows. */
  readonly text: string;
}

/**
 * The regions of a snippet file, in file order.
 *
 * @param source - The file's text.
 * @returns The regions whose markers are both present.
 */
export function regions(source: string): Region[] {
  return [...source.matchAll(/^\/\/ #region (\S+)\n/gm)].flatMap((open) => {
    const name = String(open[1]);
    const close = `// #endregion ${name}\n`;
    const end = source.indexOf(close, open.index);
    return end === -1
      ? []
      : [
          {
            end: end + close.length,
            name,
            start: open.index,
            text: source.slice(open.index + open[0].length, end),
          },
        ];
  });
}
