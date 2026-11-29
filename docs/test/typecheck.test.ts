/**
 * The snippets as a reader meets them.
 *
 * - As modules: the TypeScript compiler checks the whole docs package, so `pnpm test:docs` fails on
 *   a type error, not only `pnpm typecheck`.
 * - As copied from a page: every region a page shows must compile with only what the page showed
 *   before it. That is the module's imports, the regions of the same module shown earlier, and the
 *   `helper-*` regions of other modules shown earlier. A snippet that leans on a function or a
 *   constant the page never shows fails here, although its module runs.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { DOCS, includes, regions } from './site.ts';

const config = ts.getParsedCommandLineOfConfigFile(
  join(DOCS, 'tsconfig.json'),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  },
);
if (config === undefined) {
  throw new Error('docs/tsconfig.json could not be read');
}
const { fileNames, options } = config;

/**
 * Renders diagnostics as `file:line message`, with a label in place of generated file names.
 *
 * @param diagnostics - The diagnostics.
 * @param labels - Display names of in-memory files, by file name.
 * @returns One line per diagnostic.
 */
function report(
  diagnostics: readonly ts.Diagnostic[],
  labels: ReadonlyMap<string, string> = new Map(),
): string[] {
  return diagnostics.map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    const { file, start } = diagnostic;
    if (file === undefined || start === undefined) {
      return message;
    }
    const line = file.getLineAndCharacterOfPosition(start).line + 1;
    const name = labels.get(file.fileName) ?? file.fileName.slice(DOCS.length);
    return `${name}:${String(line)} ${message}`;
  });
}

/**
 * The import declarations of a snippet that sit outside every region: the imports a page takes as
 * given ("imports are as on that page").
 *
 * @param file - The snippet file, relative to `docs/`.
 * @returns The declarations' text.
 */
function importsOutsideRegions(file: string): string[] {
  const source = readFileSync(`${DOCS}${file}`, 'utf8');
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const ranges = regions(source);
  return sourceFile.statements
    .filter(ts.isImportDeclaration)
    .filter(
      (statement) =>
        !ranges.some(
          (range) => statement.getStart(sourceFile) >= range.start && statement.end <= range.end,
        ),
    )
    .map((statement) => statement.getText(sourceFile));
}

describe('documentation snippets, as a reader meets them', () => {
  it('type-check as modules', { timeout: 120_000 }, () => {
    const program = ts.createProgram({ options, rootNames: fileNames });

    expect(report(ts.getPreEmitDiagnostics(program))).toEqual([]);
  });

  it(
    'type-check region by region, with only what the page shows before',
    { timeout: 120_000 },
    () => {
      const copies = new Map<string, string>();
      const labels = new Map<string, string>();

      for (const page of new Set(includes.map((include) => include.page))) {
        const shown: { file: string; name: string; text: string }[] = [];
        for (const [position, include] of includes
          .filter((candidate) => candidate.page === page)
          .entries()) {
          const current = regions(readFileSync(`${DOCS}${include.file}`, 'utf8')).find(
            (candidate) => candidate.name === include.region,
          );
          if (current === undefined) {
            continue; // a whole-file include, or a missing region the include test reports
          }
          const context = shown.filter(
            (earlier) => earlier.file === include.file || earlier.name.startsWith('helper'),
          );
          const imports = new Set(
            [include.file, ...context.map((earlier) => earlier.file)].flatMap(
              importsOutsideRegions,
            ),
          );
          const fileName = `${DOCS}${dirname(include.file)}/__copied-${page.replace(/\W/g, '-')}-${String(position)}.ts`;
          copies.set(
            fileName,
            [
              ...imports,
              ...context.map((earlier) => earlier.text),
              current.text,
              'export {};',
            ].join('\n'),
          );
          labels.set(fileName, `${page} #${current.name}`);
          shown.push({ file: include.file, name: current.name, text: current.text });
        }
      }

      const host = ts.createCompilerHost(options);
      const fileExists = host.fileExists.bind(host);
      const getSourceFile = host.getSourceFile.bind(host);
      const readFile = host.readFile.bind(host);
      host.fileExists = (fileName) => copies.has(fileName) || fileExists(fileName);
      host.readFile = (fileName) => copies.get(fileName) ?? readFile(fileName);
      host.getSourceFile = (fileName, language, ...rest) => {
        const text = copies.get(fileName);
        return text === undefined
          ? getSourceFile(fileName, language, ...rest)
          : ts.createSourceFile(fileName, text, language);
      };
      const program = ts.createProgram({ host, options, rootNames: [...copies.keys()] });
      const diagnostics = [...copies.keys()].flatMap((fileName) => {
        const sourceFile = program.getSourceFile(fileName);
        return sourceFile === undefined
          ? []
          : [
              ...program.getSyntacticDiagnostics(sourceFile),
              ...program.getSemanticDiagnostics(sourceFile),
            ];
      });

      expect(copies.size).toBeGreaterThan(40);
      expect(report(diagnostics, labels)).toEqual([]);
    },
  );
});
