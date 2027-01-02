/**
 * The umbrella's public names, types included, checked with the TypeScript compiler: every name
 * of the four packages reaches the same declaration through `einvoice-ts`, nothing is
 * ambiguous, and the umbrella adds only `validateXml`, its types and its own `PACKAGE_NAME`.
 *
 * Runtime values are compared in `index.test.ts`; this test is what covers the type-only exports
 * (the model types, `ValidationResult`, `ParseResult`, ...), which do not exist at runtime.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const packages = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The umbrella's entry points, by subpath. */
const UMBRELLA: Readonly<Record<string, string>> = {
  '.': join(packages, 'einvoice/src/index.ts'),
  './codelists': join(packages, 'einvoice/src/codelists.ts'),
  './oioubl': join(packages, 'einvoice/src/oioubl.ts'),
  './schema': join(packages, 'einvoice/src/schema.ts'),
  './ubl': join(packages, 'einvoice/src/ubl.ts'),
};

/** The packages the umbrella's main entry re-exports, by name. */
const PACKAGES: Readonly<Record<string, string>> = {
  '@einvoice-ts/core': join(packages, 'core/src/index.ts'),
  '@einvoice-ts/parser': join(packages, 'parser/src/index.ts'),
  '@einvoice-ts/serializer': join(packages, 'serializer/src/index.ts'),
  '@einvoice-ts/validator': join(packages, 'validator/src/index.ts'),
};

/** The `@einvoice-ts/core` modules the umbrella's subpaths re-expose, by subpath. */
const SUBPATHS: Readonly<Record<string, string>> = {
  './codelists': join(packages, 'core/src/codelists/index.ts'),
  './schema': join(packages, 'core/src/schema/index.ts'),
  './ubl': join(packages, 'core/src/ubl/index.ts'),
};

/** The `./oioubl` subpaths of the packages the umbrella's `./oioubl` re-exposes, by package. */
const OIOUBL: Readonly<Record<string, string>> = {
  '@einvoice-ts/parser/oioubl': join(packages, 'parser/src/oioubl/index.ts'),
  '@einvoice-ts/validator/oioubl': join(packages, 'validator/src/oioubl/index.ts'),
};

const config = ts.getParsedCommandLineOfConfigFile(
  join(packages, 'einvoice/tsconfig.json'),
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  },
)!;
const program = ts.createProgram({
  options: config.options,
  rootNames: [
    ...config.fileNames,
    ...Object.values(PACKAGES),
    ...Object.values(SUBPATHS),
    ...Object.values(OIOUBL),
  ],
});
const checker = program.getTypeChecker();

/**
 * The public names of a module, each with the symbol it finally refers to.
 *
 * @param path - The module's file.
 * @returns The names, with aliases resolved to their declarations' symbols.
 */
function publicNames(path: string): Map<string, ts.Symbol> {
  const module = checker.getSymbolAtLocation(program.getSourceFile(path)!)!;
  return new Map(
    checker
      .getExportsOfModule(module)
      .map((symbol) => [
        symbol.name,
        (symbol.flags & ts.SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol),
      ]),
  );
}

/**
 * The names of a module that another module does not expose as the same declaration.
 *
 * @param reexporting - The re-exporting module's names.
 * @param original - The re-exported module's names.
 * @returns The names of `original` missing from `reexporting` or bound to something else there.
 */
function differences(
  reexporting: ReadonlyMap<string, ts.Symbol>,
  original: ReadonlyMap<string, ts.Symbol>,
): string[] {
  return [...original]
    .filter(([name, symbol]) => name !== 'PACKAGE_NAME' && reexporting.get(name) !== symbol)
    .map(([name]) => name);
}

describe('the public names of einvoice-ts', () => {
  const umbrella = publicNames(UMBRELLA['.']!);

  it('type-check without an ambiguous re-export', () => {
    const messages = Object.values(UMBRELLA).flatMap((path) =>
      program
        .getSemanticDiagnostics(program.getSourceFile(path))
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')),
    );

    expect(messages).toEqual([]);
  });

  it.each(Object.entries(PACKAGES))(
    'include every public name of %s, types included, as the same declaration',
    (_name, path) => {
      expect(differences(umbrella, publicNames(path))).toEqual([]);
    },
  );

  it('add validateXml and its two types, and declare their own PACKAGE_NAME', () => {
    const reexported = new Set(
      Object.values(PACKAGES).flatMap((path) => [...publicNames(path).keys()]),
    );

    expect([...umbrella.keys()].filter((name) => !reexported.has(name)).sort()).toEqual([
      'ValidateXmlOptions',
      'XmlValidationResult',
      'validateXml',
    ]);
    // Every package exports a PACKAGE_NAME; the umbrella's own declaration shadows them all.
    expect(
      umbrella.get('PACKAGE_NAME')?.declarations?.map((node) => node.getSourceFile().fileName),
    ).toEqual([UMBRELLA['.']]);
  });

  it.each(Object.entries(SUBPATHS))(
    'of the %s subpath are those of @einvoice-ts/core',
    (subpath, path) => {
      const own = publicNames(UMBRELLA[subpath]!);
      const original = publicNames(path);

      expect([...own.keys()].sort()).toEqual([...original.keys()].sort());
      expect(differences(own, original)).toEqual([]);
    },
  );

  it('of ./ubl leave out the XML tree and the grammar’s types, which only the packages share', () => {
    const names = publicNames(UMBRELLA['./ubl']!);

    expect(
      ['UblDocument', 'UblOf', 'UblParseResult', 'UblSource', 'childrenOf', 'readUbl'].filter(
        (name) => !names.has(name),
      ),
    ).toEqual([]);
    expect(
      [
        'UBL_NAMESPACE_URIS',
        'UblElement',
        'UblNode',
        'UblParticle',
        'UblPlace',
        'UblTerm',
        'UblTree',
        'UblTypeName',
        'wildcardOf',
      ].filter((name) => names.has(name)),
    ).toEqual([]);
  });

  it('of the ./oioubl subpath are parse, validate, the validator’s names and the view’s types', () => {
    const own = publicNames(UMBRELLA['./oioubl']!);
    const ubl = publicNames(SUBPATHS['./ubl']!);

    expect([...own.keys()].sort()).toEqual([
      'OIOUBL_RULESET',
      'OioublValidationResult',
      'UblCreditNote',
      'UblDocument',
      'UblInvoice',
      'UblParseResult',
      'parse',
      'validate',
    ]);
    expect(own.get('parse')).toBe(publicNames(OIOUBL['@einvoice-ts/parser/oioubl']!).get('parse'));
    expect(
      differences(
        own,
        new Map(
          [...publicNames(OIOUBL['@einvoice-ts/validator/oioubl']!)].filter(
            ([name]) => name !== 'validateParsed',
          ),
        ),
      ),
    ).toEqual([]);
    expect(
      differences(
        own,
        new Map(
          ['UblCreditNote', 'UblDocument', 'UblInvoice', 'UblParseResult'].map((name) => [
            name,
            ubl.get(name)!,
          ]),
        ),
      ),
    ).toEqual([]);
  });
});
